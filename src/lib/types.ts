import { z } from 'zod';

// Document Types
export interface DocumentInput {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  content: Buffer | string;
  uploadedBy: string;
  uploadedAt: Date;
}

export interface ProcessedDocument {
  id: string;
  originalName: string;
  sanitizedName: string;
  mimeType: string;
  size: number;
  virusScanStatus: 'clean' | 'infected' | 'error';
  virusScanDetails?: string;
  convertedImages: string[];
  s3Key: string;
  encryptionKeyId: string;
  createdAt: Date;
  metadata: DocumentMetadata;
}

export interface DocumentMetadata {
  pageCount?: number;
  dimensions?: { width: number; height: number };
  fileHash: string;
  processingDuration: number;
}

// Trade Extraction Types
export interface TradeExtraction {
  documentId: string;
  extractions: ExtractedField[];
  confidenceScore: number;
  requiresReview: boolean;
  extractedAt: Date;
}

export interface ExtractedField {
  fieldName: string;
  value: string;
  confidence: number;
  pageNumber: number;
  boundingBox?: BoundingBox;
  validationStatus: 'valid' | 'invalid' | 'uncertain';
}

export interface BoundingBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface TradeData {
  hsCodes: HSCodeEntry[];
  incoterms: IncotermEntry[];
  dutiableValues: DutiableValue[];
  vendorInfo: VendorInfo;
  invoiceDetails: InvoiceDetails;
}

export interface HSCodeEntry {
  code: string;
  description: string;
  confidence: number;
  countryOfOrigin?: string;
}

export interface IncotermEntry {
  term: string;
  location: string;
  confidence: number;
}

export interface DutiableValue {
  amount: number;
  currency: string;
  confidence: number;
}

export interface VendorInfo {
  name: string;
  address: string;
  taxId?: string;
  confidence: number;
}

export interface InvoiceDetails {
  invoiceNumber: string;
  invoiceDate: Date;
  poNumber?: string;
  totalAmount: number;
  currency: string;
}

// Customs Form Types
export type CustomsFormType = 'CBP7501' | 'EUR1' | 'COMMERCIAL_INVOICE' | 'CERTIFICATE_OF_ORIGIN';

export interface CustomsDeclaration {
  formType: CustomsFormType;
  documentId: string;
  entries: FormEntry[];
  generatedPdfUrl: string;
  submittedBy?: string;
  submittedAt?: Date;
  status: 'draft' | 'pending' | 'submitted' | 'approved' | 'rejected';
}

export interface FormEntry {
  fieldId: string;
  fieldName: string;
  value: string | number | boolean;
  section: string;
  required: boolean;
}

// Job Queue Types
export interface BatchJob {
  id: string;
  userId: string;
  status: JobStatus;
  documentIds: string[];
  processedCount: number;
  failedCount: number;
  totalCount: number;
  progress: number;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  errorMessage?: string;
  webhookUrl?: string;
}

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface JobProgressUpdate {
  jobId: string;
  userId: string;
  progress: number;
  currentDocument?: string;
  status: JobStatus;
  message?: string;
  timestamp: Date;
}

// Accounting Types
export interface AccountingSync {
  id: string;
  vendorId: string;
  platform: 'quickbooks' | 'xero';
  status: 'pending' | 'synced' | 'failed' | 'duplicate';
  mappedData: AccountingMappedData;
  glCode: string;
  duplicateCheckHash: string;
  syncedAt?: Date;
  errorDetails?: string;
}

export interface AccountingMappedData {
  vendorName: string;
  amount: number;
  currency: string;
  invoiceDate: Date;
  invoiceNumber: string;
  lineItems: AccountingLineItem[];
}

export interface AccountingLineItem {
  description: string;
  amount: number;
  accountCode: string;
  taxCode?: string;
}

// Compliance Types
export interface ComplianceArchive {
  id: string;
  documentId: string;
  s3Key: string;
  encryptionKeyId: string;
  retentionUntil: Date;
  immutable: boolean;
  auditLog: AuditEntry[];
  createdAt: Date;
}

export interface AuditEntry {
  action: string;
  performedBy: string;
  performedAt: Date;
  ipAddress: string;
  details: Record<string, unknown>;
}

// RBAC Types
export interface User {
  id: string;
  email: string;
  role: UserRole;
  permissions: Permission[];
  companyId: string;
}

export type UserRole = 'owner' | 'accountant' | 'viewer' | 'admin';

export type Permission = 
  | 'documents:upload' 
  | 'documents:delete' 
  | 'extractions:read' 
  | 'extractions:review' 
  | 'forms:submit' 
  | 'forms:approve' 
  | 'accounting:sync' 
  | 'admin:manage';

// WebSocket Types
export interface WebSocketMessage {
  type: 'progress' | 'completion' | 'error' | 'notification';
  payload: unknown;
  timestamp: Date;
  userId: string;
}

// API Response Types
export interface ApiResponse<T> {
  result: T;
  metadata: {
    timestamp: string;
    requestId: string;
    duration: number;
    rateLimit: {
      limit: number;
      remaining: number;
      reset: number;
    };
  };
}

export interface ApiError {
  error: string;
  code: string;
  details?: unknown;
  timestamp: string;
  requestId: string;
}

// Item Model (as requested)
export interface Item {
  id: string;
  data: unknown;
  createdAt: Date;
}
