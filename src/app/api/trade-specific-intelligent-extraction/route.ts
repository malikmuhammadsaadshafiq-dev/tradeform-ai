import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { extractTradeData } from '@/lib/services/textract.service';
import { authenticateUser, checkPermission } from '@/lib/services/rbac.service';
import { sendExtractionReviewNotification } from '@/lib/services/notification.service';
import { logDocumentAccess } from '@/lib/services/compliance.service';
import { 
  validateRequest, 
  handleApiError, 
  createRateLimitHeaders,
  checkRateLimit 
} from '@/lib/utils';
import { ApiResponse, TradeExtraction } from '@/lib/types';

const extractionSchema = z.object({
  input: z.string().min(1, 'Document ID or content is required'),
  options: z.object({
    documentId: z.string().optional(),
    documentContent: z.string().optional(), // Base64 encoded document
    extractionTypes: z.array(z.enum(['hs_codes', 'incoterms', 'dutiable_values', 'vendor_info', 'invoice_details'])).default(['hs_codes', 'incoterms', 'dutiable_values']),
    confidenceThreshold: z.number().min(0).max(1).default(0.9),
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
    await checkPermission(user, 'extractions:read');
    
    // Validation
    const body = await validateRequest(request, extractionSchema);
    
    // Get document content
    let documentBuffer: Buffer;
    let documentId: string;
    
    if (body.options?.documentContent) {
      documentBuffer = Buffer.from(body.options.documentContent, 'base64');
      documentId = body.options.documentId || crypto.randomUUID();
    } else {
      // In production: Fetch from S3 using document ID
      throw new Error('Document content is required for extraction');
    }
    
    // Perform extraction
    const extraction = await extractTradeData(documentId, documentBuffer);
    
    // Log access for compliance
    await logDocumentAccess(
      documentId,
      user.id,
      'VIEW',
      request.ip || 'unknown',
      { action: 'EXTRACTION_PERFORMED', confidenceScore: extraction.confidenceScore }
    );
    
    // Check confidence threshold and trigger review if needed
    const threshold = body.options?.confidenceThreshold || 0.9;
    if (extraction.confidenceScore < threshold) {
      // Trigger async notification for manual review
      await sendExtractionReviewNotification(user.id, documentId, extraction.confidenceScore);
      
      // Add review flag to response
      (extraction as any).reviewTriggered = true;
      (extraction as any).reviewReason = `Confidence score ${(extraction.confidenceScore * 100).toFixed(1)}% below threshold ${(threshold * 100).toFixed(1)}%`;
    }
    
    const response: ApiResponse<TradeExtraction> = {
      result: extraction,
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

export async function GET(request: NextRequest) {
  // GET endpoint for retrieving extraction status or results
  try {
    const user = await authenticateUser(request);
    await checkPermission(user, 'extractions:read');
    
    const documentId = request.nextUrl.searchParams.get('documentId');
    
    if (!documentId) {
      return NextResponse.json(
        { error: 'Document ID required', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }
    
    // In production: Fetch extraction from database
    return NextResponse.json({
      documentId,
      status: 'completed',
      message: 'Use POST to perform extraction',
    });
    
  } catch (error) {
    return handleApiError(error);
  }
}
