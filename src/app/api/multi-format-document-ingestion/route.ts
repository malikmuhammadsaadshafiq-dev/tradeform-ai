import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { processDocument } from '@/lib/services/document.service';
import { authenticateUser, checkPermission } from '@/lib/services/rbac.service';
import { 
  validateRequest, 
  handleApiError, 
  createRateLimitHeaders,
  checkRateLimit 
} from '@/lib/utils';
import { ApiResponse, ProcessedDocument } from '@/lib/types';

const ingestionSchema = z.object({
  input: z.string().min(1, 'Document content is required'),
  options: z.object({
    fileName: z.string().min(1),
    mimeType: z.enum([
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/tiff',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]),
    size: z.number().int().positive(),
    skipVirusScan: z.boolean().optional().default(false),
  }).optional(),
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Rate limiting check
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
    const body = await validateRequest(request, ingestionSchema);
    
    // Decode base64 content
    const buffer = Buffer.from(body.input, 'base64');
    
    // Validate file size matches
    if (body.options && buffer.length !== body.options.size) {
      return NextResponse.json(
        { error: 'File size mismatch', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }
    
    // Process document
    const processedDoc = await processDocument({
      id: '', // Will be generated
      fileName: body.options?.fileName || 'unnamed-document',
      mimeType: body.options?.mimeType || 'application/pdf',
      size: buffer.length,
      content: buffer,
      uploadedBy: user.id,
      uploadedAt: new Date(),
    });
    
    const response: ApiResponse<ProcessedDocument> = {
      result: processedDoc,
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
      status: 200,
      headers: createRateLimitHeaders(request),
    });
    
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' },
    { status: 405 }
  );
}
