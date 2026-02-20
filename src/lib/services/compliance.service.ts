import { S3Client, PutObjectCommand, GlacierStorageClass } from '@aws-sdk/client-s3';
import { ComplianceArchive, AuditEntry } from '../types';
import { generateId } from '../utils';

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

const COMPLIANCE_BUCKET = process.env.COMPLIANCE_BUCKET || 'tradeform-compliance';
const RETENTION_YEARS = 5;

// In-memory store for demo (use database in production)
const archiveStore = new Map<string, ComplianceArchive>();
const auditLogStore = new Map<string, AuditEntry[]>();

interface ArchiveInput {
  documentId: string;
  s3Key: string;
  encryptionKeyId: string;
  uploadedBy: string;
  ipAddress: string;
}

export async function createComplianceArchive(
  input: ArchiveInput
): Promise<ComplianceArchive> {
  const retentionUntil = new Date();
  retentionUntil.setFullYear(retentionUntil.getFullYear() + RETENTION_YEARS);
  
  const archive: ComplianceArchive = {
    id: generateId(),
    documentId: input.documentId,
    s3Key: input.s3Key,
    encryptionKeyId: input.encryptionKeyId,
    retentionUntil,
    immutable: true,
    auditLog: [],
    createdAt: new Date(),
  };
  
  // Add initial audit entry
  await addAuditEntry(archive.id, {
    action: 'ARCHIVE_CREATED',
    performedBy: input.uploadedBy,
    performedAt: new Date(),
    ipAddress: input.ipAddress,
    details: {
      s3Key: input.s3Key,
      encryptionKeyId: input.encryptionKeyId,
    },
  });
  
  // In production: Apply S3 Object Lock with retention until date
  // and move to Glacier after 90 days
  
  archiveStore.set(archive.id, archive);
  
  return archive;
}

export async function addAuditEntry(
  archiveId: string,
  entry: AuditEntry
): Promise<void> {
  const archive = archiveStore.get(archiveId);
  if (archive) {
    archive.auditLog.push(entry);
    archiveStore.set(archiveId, archive);
  }
  
  // Also store in separate audit log for querying
  const existingLogs = auditLogStore.get(archiveId) || [];
  existingLogs.push(entry);
  auditLogStore.set(archiveId, existingLogs);
}

export async function logDocumentAccess(
  documentId: string,
  userId: string,
  action: 'VIEW' | 'DOWNLOAD' | 'DELETE' | 'MODIFY',
  ipAddress: string,
  details?: Record<string, unknown>
): Promise<void> {
  // Find archive by documentId
  const archive = Array.from(archiveStore.values()).find(
    a => a.documentId === documentId
  );
  
  if (archive) {
    await addAuditEntry(archive.id, {
      action: `DOCUMENT_${action}`,
      performedBy: userId,
      performedAt: new Date(),
      ipAddress,
      details: details || {},
    });
  }
}

export async function applyRetentionPolicy(
  archiveId: string
): Promise<void> {
  const archive = archiveStore.get(archiveId);
  if (!archive) return;
  
  const now = new Date();
  
  if (now > archive.retentionUntil) {
    // In production: Delete from S3 or mark for deletion
    await addAuditEntry(archiveId, {
      action: 'RETENTION_EXPIRED',
      performedBy: 'SYSTEM',
      performedAt: new Date(),
      ipAddress: 'system',
      details: { retentionUntil: archive.retentionUntil },
    });
  } else if (now > new Date(archive.createdAt.getTime() + 90 * 24 * 60 * 60 * 1000)) {
    // Move to Glacier after 90 days
    await addAuditEntry(archiveId, {
      action: 'MOVED_TO_GLACIER',
      performedBy: 'SYSTEM',
      performedAt: new Date(),
      ipAddress: 'system',
      details: { previousStorageClass: 'STANDARD' },
    });
  }
}

export async function getAuditTrail(
  documentId: string
): Promise<AuditEntry[]> {
  const archive = Array.from(archiveStore.values()).find(
    a => a.documentId === documentId
  );
  
  if (archive) {
    return auditLogStore.get(archive.id) || [];
  }
  
  return [];
}

export async function verifyImmutability(
  archiveId: string
): Promise<boolean> {
  const archive = archiveStore.get(archiveId);
  if (!archive) return false;
  
  // In production: Check S3 Object Lock legal hold status
  // and verify checksums
  
  return archive.immutable;
}

export async function exportComplianceReport(
  startDate: Date,
  endDate: Date
): Promise<{
  totalDocuments: number;
  activeRetentions: number;
  expiredRetentions: number;
  auditEntries: number;
}> {
  const archives = Array.from(archiveStore.values()).filter(
    a => a.createdAt >= startDate && a.createdAt <= endDate
  );
  
  const now = new Date();
  const expired = archives.filter(a => now > a.retentionUntil);
  
  let totalAuditEntries = 0;
  archives.forEach(a => {
    totalAuditEntries += (auditLogStore.get(a.id) || []).length;
  });
  
  return {
    totalDocuments: archives.length,
    activeRetentions: archives.length - expired.length,
    expiredRetentions: expired.length,
    auditEntries: totalAuditEntries,
  };
}
