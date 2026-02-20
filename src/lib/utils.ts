import { NextRequest, NextResponse } from 'next/server';
import { z, ZodError } from 'zod';
import { ApiError } from './types';
import { randomUUID } from 'crypto';

// Rate Limiting Store (In production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export function createRateLimitHeaders(request: NextRequest) {
  const clientId = request.ip ?? 'anonymous';
  const now = Date.now();
  const windowMs = 60000; // 1 minute
  const maxRequests = 100;
  
  const record = rateLimitStore.get(clientId);
  let count = 1;
  let resetTime = now + windowMs;
  
  if (record && record.resetTime > now) {
    count = record.count + 1;
    resetTime = record.resetTime;
  }
  
  rateLimitStore.set(clientId, { count, resetTime });
  
  return {
    'X-RateLimit-Limit': maxRequests.toString(),
    'X-RateLimit-Remaining': Math.max(0, maxRequests - count).toString(),
    'X-RateLimit-Reset': Math.ceil(resetTime / 1000).toString(),
    'X-Request-ID': randomUUID(),
  };
}

export function checkRateLimit(request: NextRequest): boolean {
  const clientId = request.ip ?? 'anonymous';
  const now = Date.now();
  const record = rateLimitStore.get(clientId);
  
  if (!record || record.resetTime < now) {
    return true;
  }
  
  return record.count < 100;
}

export function handleApiError(error: unknown): NextResponse<ApiError> {
  const requestId = randomUUID();
  const timestamp = new Date().toISOString();
  
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: error.errors.map(e => ({
          path: e.path.join('.'),
          message: e.message,
        })),
        timestamp,
        requestId,
      },
      { status: 400 }
    );
  }
  
  if (error instanceof Error) {
    // Determine status code based on error message or type
    let status = 500;
    let code = 'INTERNAL_ERROR';
    
    if (error.message.includes('Unauthorized')) {
      status = 401;
      code = 'UNAUTHORIZED';
    } else if (error.message.includes('Forbidden')) {
      status = 403;
      code = 'FORBIDDEN';
    } else if (error.message.includes('Not found')) {
      status = 404;
      code = 'NOT_FOUND';
    } else if (error.message.includes('Rate limit')) {
      status = 429;
      code = 'RATE_LIMITED';
    }
    
    return NextResponse.json(
      {
        error: error.message,
        code,
        timestamp,
        requestId,
      },
      { status }
    );
  }
  
  return NextResponse.json(
    {
      error: 'An unknown error occurred',
      code: 'UNKNOWN_ERROR',
      timestamp,
      requestId,
    },
    { status: 500 }
  );
}

export async function validateRequest<T>(
  request: NextRequest,
  schema: z.ZodSchema<T>
): Promise<T> {
  const body = await request.json();
  return schema.parse(body);
}

export function generateId(): string {
  return randomUUID();
}

export function calculateHash(data: string): string {
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function encryptSensitiveData(data: string, key: string): string {
  const crypto = require('crypto');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv);
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
}

export function decryptSensitiveData(encryptedData: string, key: string): string {
  const crypto = require('crypto');
  const parts = encryptedData.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encrypted = parts[2];
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount);
}

export function validateHSCode(code: string): boolean {
  // HS Codes are typically 6-10 digits with periods (e.g., 8471.30.01)
  const hsCodePattern = /^\d{4}(\.\d{2})?(\.\d{2})?$/;
  return hsCodePattern.test(code);
}

export function validateIncoterm(term: string): boolean {
  const validIncoterms = [
    'EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP',
    'FAS', 'FOB', 'CFR', 'CIF'
  ];
  return validIncoterms.includes(term.toUpperCase());
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .replace(/_{2,}/g, '_')
    .substring(0, 255);
}

export function getMimeTypeExtension(mimeType: string): string {
  const map: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/tiff': 'tiff',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  };
  return map[mimeType] || 'bin';
}
