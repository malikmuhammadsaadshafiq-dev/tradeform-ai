import { AccountingSync, AccountingMappedData, TradeData } from '../types';
import { generateId, calculateHash } from '../utils';

// Mock QuickBooks API integration
interface QuickBooksConfig {
  accessToken: string;
  realmId: string;
  environment: 'sandbox' | 'production';
}

// Mock Xero API integration
interface XeroConfig {
  accessToken: string;
  tenantId: string;
}

const quickBooksTokens = new Map<string, QuickBooksConfig>();
const xeroTokens = new Map<string, XeroConfig>();

// Store for accounting syncs (use database in production)
const accountingSyncStore = new Map<string, AccountingSync>();

export async function connectQuickBooks(
  userId: string,
  authCode: string
): Promise<{ success: boolean; companyName?: string }> {
  // In production: Exchange auth code for tokens via OAuth2 flow
  // POST to https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer
  
  // Mock successful connection
  quickBooksTokens.set(userId, {
    accessToken: 'mock-qb-token',
    realmId: 'mock-realm-123',
    environment: 'sandbox',
  });
  
  return { success: true, companyName: 'Mock QB Company' };
}

export async function connectXero(
  userId: string,
  authCode: string
): Promise<{ success: boolean; tenantName?: string }> {
  // In production: Exchange auth code for tokens
  // POST to https://identity.xero.com/connect/token
  
  xeroTokens.set(userId, {
    accessToken: 'mock-xero-token',
    tenantId: 'mock-tenant-123',
  });
  
  return { success: true, tenantName: 'Mock Xero Org' };
}

export async function syncToQuickBooks(
  userId: string,
  tradeData: TradeData,
  documentId: string
): Promise<AccountingSync> {
  const config = quickBooksTokens.get(userId);
  if (!config) {
    throw new Error('QuickBooks not connected');
  }
  
  // Map trade data to QuickBooks format
  const mappedData: AccountingMappedData = {
    vendorName: tradeData.vendorInfo.name,
    amount: tradeData.dutiableValues[0]?.amount || tradeData.invoiceDetails.totalAmount,
    currency: tradeData.dutiableValues[0]?.currency || tradeData.invoiceDetails.currency,
    invoiceDate: tradeData.invoiceDetails.invoiceDate,
    invoiceNumber: tradeData.invoiceDetails.invoiceNumber,
    lineItems: [
      {
        description: `Import - HS Code ${tradeData.hsCodes[0]?.code || 'N/A'}`,
        amount: tradeData.dutiableValues[0]?.amount || 0,
        accountCode: '5000', // Cost of Goods Sold
        taxCode: 'TAX',
      },
    ],
  };
  
  // Check for duplicates
  const duplicateHash = calculateHash(
    `${mappedData.vendorName}-${mappedData.invoiceNumber}-${mappedData.amount}`
  );
  
  const existingSync = Array.from(accountingSyncStore.values()).find(
    s => s.duplicateCheckHash === duplicateHash && s.platform === 'quickbooks'
  );
  
  if (existingSync) {
    return {
      ...existingSync,
      status: 'duplicate',
    };
  }
  
  // In production: POST to QuickBooks API
  // https://quickbooks.api.intuit.com/v3/company/{realmId}/bill
  
  const sync: AccountingSync = {
    id: generateId(),
    vendorId: tradeData.vendorInfo.name,
    platform: 'quickbooks',
    status: 'synced',
    mappedData,
    glCode: '5000',
    duplicateCheckHash: duplicateHash,
    syncedAt: new Date(),
  };
  
  accountingSyncStore.set(sync.id, sync);
  
  return sync;
}

export async function syncToXero(
  userId: string,
  tradeData: TradeData,
  documentId: string
): Promise<AccountingSync> {
  const config = xeroTokens.get(userId);
  if (!config) {
    throw new Error('Xero not connected');
  }
  
  const mappedData: AccountingMappedData = {
    vendorName: tradeData.vendorInfo.name,
    amount: tradeData.dutiableValues[0]?.amount || tradeData.invoiceDetails.totalAmount,
    currency: tradeData.dutiableValues[0]?.currency || tradeData.invoiceDetails.currency,
    invoiceDate: tradeData.invoiceDetails.invoiceDate,
    invoiceNumber: tradeData.invoiceDetails.invoiceNumber,
    lineItems: [
      {
        description: `Import - HS Code ${tradeData.hsCodes[0]?.code || 'N/A'}`,
        amount: tradeData.dutiableValues[0]?.amount || 0,
        accountCode: '310', // Cost of Goods Sold in Xero
        taxCode: 'INPUT',
      },
    ],
  };
  
  // Check for duplicates
  const duplicateHash = calculateHash(
    `${mappedData.vendorName}-${mappedData.invoiceNumber}-${mappedData.amount}`
  );
  
  const existingSync = Array.from(accountingSyncStore.values()).find(
    s => s.duplicateCheckHash === duplicateHash && s.platform === 'xero'
  );
  
  if (existingSync) {
    return {
      ...existingSync,
      status: 'duplicate',
    };
  }
  
  // In production: POST to Xero API
  // https://api.xero.com/api.xro/2.0/Bills
  
  const sync: AccountingSync = {
    id: generateId(),
    vendorId: tradeData.vendorInfo.name,
    platform: 'xero',
    status: 'synced',
    mappedData,
    glCode: '310',
    duplicateCheckHash: duplicateHash,
    syncedAt: new Date(),
  };
  
  accountingSyncStore.set(sync.id, sync);
  
  return sync;
}

export async function findDuplicateInvoices(
  vendorName: string,
  invoiceNumber: string,
  amount: number
): Promise<AccountingSync[]> {
  const hash = calculateHash(`${vendorName}-${invoiceNumber}-${amount}`);
  
  return Array.from(accountingSyncStore.values()).filter(
    sync => sync.duplicateCheckHash === hash
  );
}

export async function getGLCodeMapping(
  hsCode: string,
  incoterm: string
): Promise<string> {
  // Logic to map HS codes and Incoterms to GL codes
  const mappings: Record<string, string> = {
    '8471': '5000', // Computers
    '8703': '5100', // Cars
    '9999': '5200', // General merchandise
  };
  
  const prefix = hsCode.substring(0, 4);
  return mappings[prefix] || '5000';
}
