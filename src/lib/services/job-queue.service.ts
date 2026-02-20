import Queue from 'bull';
import { BatchJob, JobProgressUpdate, JobStatus, ProcessedDocument } from '../types';
import { processDocument } from './document.service';
import { extractTradeData } from './textract.service';
import { generateCustomsDeclaration } from './form-mapping.service';
import { sendNotificationEmail } from './notification.service';
import { broadcastProgress } from './websocket.service';
import { generateId } from '../utils';

// Redis configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
};

// Initialize queues
export const documentProcessingQueue = new Queue('document-processing', {
  redis: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

// Store job status in memory (use Redis in production)
const jobStore = new Map<string, BatchJob>();

export async function createBatchJob(
  userId: string,
  documentInputs: Array<{ fileName: string; mimeType: string; content: string }>,
  webhookUrl?: string
): Promise<BatchJob> {
  const jobId = generateId();
  const documentIds = documentInputs.map(() => generateId());
  
  const job: BatchJob = {
    id: jobId,
    userId,
    status: 'pending',
    documentIds,
    processedCount: 0,
    failedCount: 0,
    totalCount: documentInputs.length,
    progress: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    webhookUrl,
  };
  
  jobStore.set(jobId, job);
  
  // Add to queue
  await documentProcessingQueue.add(
    'process-batch',
    {
      jobId,
      userId,
      documents: documentInputs.map((doc, index) => ({
        ...doc,
        documentId: documentIds[index],
      })),
    },
    {
      jobId,
    }
  );
  
  return job;
}

export async function getJobStatus(jobId: string): Promise<BatchJob | null> {
  return jobStore.get(jobId) || null;
}

export async function updateJobProgress(
  jobId: string,
  update: Partial<JobProgressUpdate>
): Promise<void> {
  const job = jobStore.get(jobId);
  if (!job) return;
  
  if (update.progress !== undefined) {
    job.progress = update.progress;
  }
  
  if (update.status) {
    job.status = update.status;
    job.updatedAt = new Date();
    
    if (update.status === 'completed' || update.status === 'failed') {
      job.completedAt = new Date();
    }
  }
  
  jobStore.set(jobId, job);
  
  // Broadcast to WebSocket
  await broadcastProgress(job.userId, {
    jobId,
    userId: job.userId,
    progress: job.progress,
    status: job.status,
    message: update.message,
    timestamp: new Date(),
  });
}

// Process individual document
async function processSingleDocument(
  jobId: string,
  userId: string,
  documentData: { documentId: string; fileName: string; mimeType: string; content: string },
  index: number,
  total: number
): Promise<void> {
  try {
    // Update progress - starting
    await updateJobProgress(jobId, {
      progress: Math.round((index / total) * 100),
      status: 'processing',
      message: `Processing ${documentData.fileName}...`,
      currentDocument: documentData.documentId,
    });
    
    // Step 1: Document ingestion
    const processedDoc = await processDocument({
      id: documentData.documentId,
      fileName: documentData.fileName,
      mimeType: documentData.mimeType,
      size: Buffer.byteLength(documentData.content, 'base64'),
      content: documentData.content,
      uploadedBy: userId,
      uploadedAt: new Date(),
    });
    
    // Step 2: Trade extraction (if document is valid)
    if (processedDoc.virusScanStatus === 'clean') {
      const buffer = Buffer.from(documentData.content, 'base64');
      const extraction = await extractTradeData(documentData.documentId, buffer);
      
      // Step 3: Generate customs forms if confidence is high enough
      if (extraction.confidenceScore > 0.7) {
        const tradeData = {
          hsCodes: extraction.extractions
            .filter(e => e.fieldName.includes('hs_code'))
            .map(e => ({ code: e.value, description: '', confidence: e.confidence })),
          incoterms: extraction.extractions
            .filter(e => e.fieldName.includes('incoterm'))
            .map(e => ({ term: e.value.split(' ')[0], location: e.value.split(' ')[1] || '', confidence: e.confidence })),
          dutiableValues: extraction.extractions
            .filter(e => e.fieldName.includes('value'))
            .map(e => ({ amount: parseFloat(e.value.replace(/[^0-9.]/g, '')) || 0, currency: 'USD', confidence: e.confidence })),
          vendorInfo: { name: 'Extracted Vendor', address: '', confidence: 0.8 },
          invoiceDetails: {
            invoiceNumber: extraction.extractions.find(e => e.fieldName === 'invoice_number')?.value || 'UNKNOWN',
            invoiceDate: new Date(),
            totalAmount: 0,
            currency: 'USD',
          },
        };
        
        await generateCustomsDeclaration(
          documentData.documentId,
          tradeData,
          'CBP7501',
          userId
        );
      }
    }
    
    // Update job counters
    const job = jobStore.get(jobId);
    if (job) {
      job.processedCount++;
      jobStore.set(jobId, job);
    }
    
  } catch (error) {
    console.error(`Error processing document ${documentData.documentId}:`, error);
    
    const job = jobStore.get(jobId);
    if (job) {
      job.failedCount++;
      jobStore.set(jobId, job);
    }
    
    throw error;
  }
}

// Queue processor
documentProcessingQueue.process('process-batch', async (job) => {
  const { jobId, userId, documents } = job.data;
  
  try {
    await updateJobProgress(jobId, { status: 'processing', progress: 0 });
    
    // Process documents sequentially to avoid overwhelming services
    for (let i = 0; i < documents.length; i++) {
      await processSingleDocument(jobId, userId, documents[i], i, documents.length);
      
      // Update progress
      const progress = Math.round(((i + 1) / documents.length) * 100);
      await updateJobProgress(jobId, { progress });
      
      // Add small delay to prevent rate limiting
      if (i < documents.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
    
    // Mark as completed
    await updateJobProgress(jobId, {
      status: 'completed',
      progress: 100,
      message: `Processed ${documents.length} documents successfully`,
    });
    
    // Send email notification
    const completedJob = jobStore.get(jobId);
    if (completedJob) {
      await sendNotificationEmail(userId, {
        subject: 'TradeForm AI - Batch Processing Complete',
        body: `Your batch job ${jobId} has completed. ${completedJob.processedCount} documents processed, ${completedJob.failedCount} failed.`,
      });
    }
    
    // Call webhook if provided
    if (job.data.webhookUrl) {
      try {
        await fetch(job.data.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId,
            status: 'completed',
            processedCount: completedJob?.processedCount,
            failedCount: completedJob?.failedCount,
          }),
        });
      } catch (webhookError) {
        console.error('Webhook call failed:', webhookError);
      }
    }
    
  } catch (error) {
    await updateJobProgress(jobId, {
      status: 'failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
    
    throw error;
  }
});

// Handle queue events
documentProcessingQueue.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

documentProcessingQueue.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed:`, err);
});

export async function cancelJob(jobId: string): Promise<boolean> {
  const job = await documentProcessingQueue.getJob(jobId);
  if (job) {
    await job.remove();
    await updateJobProgress(jobId, { status: 'cancelled', message: 'Job cancelled by user' });
    return true;
  }
  return false;
}
