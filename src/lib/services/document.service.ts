import { S3Client, PutObjectCommand, GetObjectCommand, ServerSideEncryption } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import NodeClam from 'clamscan';
import { fromBuffer } from 'pdf2pic';
import { PDFDocument } from 'pdf-lib';
import { ProcessedDocument, DocumentInput, DocumentMetadata } from '../types';
import { generateId, sanitizeFilename, calculateHash, getMimeTypeExtension } from '../utils';
import { createComplianceArchive } from './compliance.service';

// Initialize S3 Client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'tradeform-documents';
const ENCRYPTION_KEY_ID = process.env.KMS_KEY_ID || 'alias/tradeform-key';

// Initialize ClamAV
let clamScan: NodeClam | null = null;

async function initVirusScanner(): Promise<NodeClam> {
  if (clamScan) return clamScan;
  
  const ClamScan = require('clamscan');
  clamScan = await new ClamScan().init({
    removeInfected: false,
    quarantineInfected: false,
    scanLog: null,
    debugMode: false,
    fileList: null,
    scanRecursively: true,
    clamscan: {
      path: '/usr/bin/clamscan',
      db: '/var/lib/clamav',
      scanArchives: true,
      active: true,
    },
    preference: 'clamscan',
  });
  
  return clamScan;
}

export async function scanDocumentForViruses(
  buffer: Buffer,
  fileName: string
): Promise<{ status: 'clean' | 'infected' | 'error'; details?: string }> {
  try {
    const scanner = await initVirusScanner();
    const result = await scanner.scanBuffer(buffer);
    
    if (result.isInfected) {
      return {
        status: 'infected',
        details: `Virus detected: ${result.viruses.join(', ')}`,
      };
    }
    
    return { status: 'clean' };
  } catch (error) {
    console.error('Virus scan error:', error);
    return {
      status: 'error',
      details: error instanceof Error ? error.message : 'Scan failed',
    };
  }
}

export async function convertPDFToImages(
  pdfBuffer: Buffer,
  documentId: string
): Promise<string[]> {
  try {
    // Load PDF to get page count
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    const pageCount = pdfDoc.getPageCount();
    
    const convert = fromBuffer(pdfBuffer, {
      density: 300,
      format: 'png',
      width: 2480, // A4 at 300dpi
      height: 3508,
      savePath: `/tmp/${documentId}`,
    });
    
    const imagePaths: string[] = [];
    
    for (let i = 1; i <= pageCount; i++) {
      const result = await convert(i);
      if (result.path) {
        imagePaths.push(result.path);
      }
    }
    
    return imagePaths;
  } catch (error) {
    console.error('PDF conversion error:', error);
    throw new Error(`Failed to convert PDF to images: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function uploadToS3(
  buffer: Buffer,
  key: string,
  mimeType: string
): Promise<{ s3Key: string; encryptionKeyId: string }> {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: buffer,
    ContentType: mimeType,
    ServerSideEncryption: ServerSideEncryption.aws_kms,
    SSEKMSKeyId: ENCRYPTION_KEY_ID,
    Metadata: {
      'upload-timestamp': new Date().toISOString(),
      'checksum-sha256': calculateHash(buffer.toString('base64')),
    },
  });
  
  await s3Client.send(command);
  
  return {
    s3Key: key,
    encryptionKeyId: ENCRYPTION_KEY_ID,
  };
}

export async function processDocument(
  input: DocumentInput
): Promise<ProcessedDocument> {
  const startTime = Date.now();
  const documentId = generateId();
  const sanitizedName = sanitizeFilename(input.fileName);
  
  // Step 1: Virus Scan
  const virusScan = await scanDocumentForViruses(
    Buffer.isBuffer(input.content) ? input.content : Buffer.from(input.content, 'base64'),
    input.fileName
  );
  
  if (virusScan.status === 'infected') {
    throw new Error(`Document rejected: ${virusScan.details}`);
  }
  
  // Step 2: Convert PDF to images if needed
  let convertedImages: string[] = [];
  let pageCount = 1;
  
  if (input.mimeType === 'application/pdf') {
    const buffer = Buffer.isBuffer(input.content) 
      ? input.content 
      : Buffer.from(input.content, 'base64');
    
    convertedImages = await convertPDFToImages(buffer, documentId);
    
    // Get actual page count
    const pdfDoc = await PDFDocument.load(buffer);
    pageCount = pdfDoc.getPageCount();
  }
  
  // Step 3: Upload to S3 with encryption
  const buffer = Buffer.isBuffer(input.content) 
    ? input.content 
    : Buffer.from(input.content, 'base64');
  
  const s3Key = `documents/${input.uploadedBy}/${documentId}.${getMimeTypeExtension(input.mimeType)}`;
  const uploadResult = await uploadToS3(buffer, s3Key, input.mimeType);
  
  // Step 4: Create compliance archive entry
  await createComplianceArchive({
    documentId,
    s3Key: uploadResult.s3Key,
    encryptionKeyId: uploadResult.encryptionKeyId,
    uploadedBy: input.uploadedBy,
    ipAddress: 'unknown', // Should be passed from request
  });
  
  const processingDuration = Date.now() - startTime;
  
  const metadata: DocumentMetadata = {
    pageCount,
    fileHash: calculateHash(buffer.toString('base64')),
    processingDuration,
  };
  
  return {
    id: documentId,
    originalName: input.fileName,
    sanitizedName,
    mimeType: input.mimeType,
    size: input.size,
    virusScanStatus: virusScan.status,
    virusScanDetails: virusScan.details,
    convertedImages,
    s3Key: uploadResult.s3Key,
    encryptionKeyId: uploadResult.encryptionKeyId,
    createdAt: new Date(),
    metadata,
  };
}

export async function getDocumentUrl(s3Key: string, expiresIn: number = 3600): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: s3Key,
  });
  
  return getSignedUrl(s3Client, command, { expiresIn });
}
