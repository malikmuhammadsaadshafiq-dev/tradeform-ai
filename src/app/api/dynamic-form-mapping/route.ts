import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateCustomsDeclaration, validateFormMapping } from '@/lib/services/form-mapping.service';
import { authenticateUser, checkPermission, requireApprovalWorkflow } from '@/lib/services/rbac.service';
import { logDocumentAccess } from '@/lib/services/compliance.service';
import { 
  validateRequest, 
  handleApiError, 
  createRateLimitHeaders,
  checkRateLimit 
} from '@/lib/utils';
import { ApiResponse, CustomsDeclaration, CustomsFormType, TradeData } from '@/lib/types';

const formMappingSchema = z.object({
  input: z.string().min(1, 'Extraction data or document ID is required'),
  options: z.object({
    formType: z.enum(['CBP7501', 'EUR1', 'COMMERCIAL_INVOICE', 'CERTIFICATE_OF_ORIGIN'] as const),
    documentId: z.string(),
    tradeData: z.object({
      hsCodes: z.array(z.object({
        code: z.string(),
        description: z.string(),
        countryOfOrigin: z.string().optional(),
      })),
      incoterms: z.array(z.object({
        term: z.string(),
        location: z.string(),
      })),
      dutiableValues: z.array(z.object({
        amount: z.number(),
        currency: z.string(),
      })),
      vendorInfo: z.object({
        name: z.string(),
        address: z.string(),
      }),
      invoiceDetails: z.object({
        invoiceNumber: z.string(),
        invoiceDate: z.string().transform((str) => new Date(str)),
        totalAmount: z.number(),
        currency: z.string(),
      }),
    }).optional(),
    submitForApproval: z.boolean().default(false),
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
    await checkPermission(user, 'forms:submit');
    
    // Validation
    const body = await validateRequest(request, formMappingSchema);
    
    if (!body.options) {
      return NextResponse.json(
        { error: 'Options are required', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }
    
    const { formType, documentId, tradeData } = body.options;
    
    // Check approval workflow requirements
    const needsApproval = await requireApprovalWorkflow(user, formType);
    if (needsApproval && !body.options.submitForApproval) {
      return NextResponse.json(
        { 
          error: 'This form requires approval workflow', 
          code: 'APPROVAL_REQUIRED',
          details: { requiresApproval: true, approverRoles: ['owner', 'admin'] }
        },
        { status: 403 }
      );
    }
    
    // Construct trade data from input or options
    const data: TradeData = tradeData || {
      hsCodes: [],
      incoterms: [],
      dutiableValues: [],
      vendorInfo: { name: '', address: '' },
      invoiceDetails: {
        invoiceNumber: '',
        invoiceDate: new Date(),
        totalAmount: 0,
        currency: 'USD',
      },
    };
    
    // Validate form mapping
    const validation = await validateFormMapping(
      data.hsCodes.map((h, i) => ({
        fieldId: `hs_${i}`,
        fieldName: 'hs_code',
        value: h.code,
        section: 'line_items',
        required: true,
      }))
    );
    
    if (!validation.valid) {
      return NextResponse.json(
        { 
          error: 'Form validation failed', 
          code: 'VALIDATION_ERROR',
          details: validation.errors 
        },
        { status: 400 }
      );
    }
    
    // Generate customs declaration
    const declaration = await generateCustomsDeclaration(
      documentId,
      data,
      formType as CustomsFormType,
      user.id
    );
    
    // Set status based on approval workflow
    if (needsApproval) {
      declaration.status = 'pending';
    } else {
      declaration.status = 'submitted';
      declaration.submittedAt = new Date();
    }
    
    // Log for compliance
    await logDocumentAccess(
      documentId,
      user.id,
      needsApproval ? 'MODIFY' : 'VIEW',
      request.ip || 'unknown',
      { 
        action: 'FORM_GENERATED', 
        formType,
        status: declaration.status,
        needsApproval 
      }
    );
    
    const response: ApiResponse<CustomsDeclaration> = {
      result: declaration,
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
  try {
    const user = await authenticateUser(request);
    await checkPermission(user, 'forms:submit');
    
    // Return available form templates
    const templates = [
      { type: 'CBP7501', name: 'CBP Form 7501 - Entry Summary', description: 'US Customs entry summary form' },
      { type: 'EUR1', name: 'EUR.1 Movement Certificate', description: 'EU origin certificate' },
      { type: 'COMMERCIAL_INVOICE', name: 'Commercial Invoice', description: 'Standard commercial invoice' },
      { type: 'CERTIFICATE_OF_ORIGIN', name: 'Certificate of Origin', description: 'Generic certificate of origin' },
    ];
    
    return NextResponse.json({
      result: templates,
      metadata: {
        timestamp: new Date().toISOString(),
        requestId: crypto.randomUUID(),
        duration: 0,
        rateLimit: {
          limit: 100,
          remaining: 99,
          reset: Math.ceil(Date.now() / 1000) + 60,
        },
      },
    }, {
      headers: createRateLimitHeaders(request),
    });
    
  } catch (error) {
    return handleApiError(error);
  }
}
