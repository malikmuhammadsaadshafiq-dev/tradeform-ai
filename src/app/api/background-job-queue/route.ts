import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { 
  createBatchJob, 
  getJobStatus, 
  cancelJob 
} from '@/lib/services/job-queue.service';
import { authenticateUser, checkPermission } from '@/lib/services/rbac.service';
import { 
  validateRequest, 
  handleApiError, 
  createRateLimitHeaders,
  checkRateLimit 
} from '@/lib/utils';
import { ApiResponse, BatchJob } from '@/lib/types';

const jobQueueSchema = z.object({
  input: z.string().optional(), // Job ID for status check, or operation type
  options: z.object({
    operation: z.enum(['create', 'status', 'cancel']).default('create'),
    jobId: z.string().optional(),
    documents: z.array(z.object({
      fileName: z.string(),
      mimeType: z.string(),
      content: z.string(), // Base64 encoded
    })).optional(),
    webhookUrl: z.string().url().optional(),
    emailNotification: z.boolean().default(true),
  }).optional(),
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Rate limiting
    if (!checkRateLimit(request)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded', code: 'RATE_LIMITED' },
        { status: 429, headers: createRateLimitHeaders(request) }
      );
    }
    
    // Authentication
    const user = await authenticateUser(request);
    await checkPermission(user, 'documents:upload');
    
    // Validation
    const body = await validateRequest(request, jobQueueSchema);
    const operation = body.options?.operation || 'create';
    
    if (operation === 'create') {
      // Validate documents exist
      if (!body.options?.documents || body.options.documents.length === 0) {
        return NextResponse.json(
          { error: 'No documents provided for batch processing', code: 'VALIDATION_ERROR' },
          { status: 400 }
        );
      }
      
      // Validate document sizes
      for (const doc of body.options.documents) {
        const buffer = Buffer.from(doc.content, 'base64');
        if (buffer.length > 50 * 1024 * 1024) { // 50MB limit
          return NextResponse.json(
            { error: `File ${doc.fileName} exceeds 50MB limit`, code: 'VALIDATION_ERROR' },
            { status: 400 }
          );
        }
      }
      
      // Create batch job
      const job = await createBatchJob(
        user.id,
        body.options.documents,
        body.options.webhookUrl
      );
      
      const response: ApiResponse<BatchJob> = {
        result: job,
        metadata: {
          timestamp: new Date().toISOString(),
          requestId: crypto.randomUUID(),
          duration: Date.now() - startTime,
          rateLimit: {
            limit: 100,
            remaining: 99,
            reset: Math.ceil(Date.now() / 1000) + 60,
          },
        },
      };
      
      return NextResponse.json(response, {
        status: 201,
        headers: createRateLimitHeaders(request),
      });
      
    } else if (operation === 'cancel') {
      if (!body.options?.jobId) {
        return NextResponse.json(
          { error: 'Job ID required for cancellation', code: 'VALIDATION_ERROR' },
          { status: 400 }
        );
      }
      
      const cancelled = await cancelJob(body.options.jobId);
      
      if (!cancelled) {
        return NextResponse.json(
          { error: 'Job not found or already completed', code: 'NOT_FOUND' },
          { status: 404 }
        );
      }
      
      return NextResponse.json({
        result: { jobId: body.options.jobId, status: 'cancelled' },
        metadata: {
          timestamp: new Date().toISOString(),
          requestId: crypto.randomUUID(),
          duration: Date.now() - startTime,
          rateLimit: {
            limit: 100,
            remaining: 99,
            reset: Math.ceil(Date.now() / 1000) + 60,
          },
        },
      }, {
        headers: createRateLimitHeaders(request),
      });
    }
    
    return NextResponse.json(
      { error: 'Invalid operation', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
    
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Rate limiting
    if (!checkRateLimit(request)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded', code: 'RATE_LIMITED' },
        { status: 429, headers: createRateLimitHeaders(request) }
      );
    }
    
    // Authentication
    const user = await authenticateUser(request);
    await checkPermission(user, 'documents:upload');
    
    const jobId = request.nextUrl.searchParams.get('jobId');
    
    if (!jobId) {
      return NextResponse.json(
        { error: 'Job ID required', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }
    
    const job = await getJobStatus(jobId);
    
    if (!job) {
      return NextResponse.json(
        { error: 'Job not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }
    
    // Verify user owns this job
    if (job.userId !== user.id && user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Cannot access this job', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }
    
    const response: ApiResponse<BatchJob> = {
      result: job,
      metadata: {
        timestamp: new Date().toISOString(),
        requestId: crypto.randomUUID(),
        duration: Date.now() - startTime,
        rateLimit: {
          limit: 100,
          remaining: 99,
          reset: Math.ceil(Date.now() / 1000) + 60,
        },
      },
    };
    
    return NextResponse.json(response, {
      headers: createRateLimitHeaders(request),
    });
    
  } catch (error) {
    return handleApiError(error);
  }
}
