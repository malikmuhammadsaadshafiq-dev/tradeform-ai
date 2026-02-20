import { 
  TextractClient, 
  AnalyzeDocumentCommand, 
  FeatureType,
  Block,
  Relationship
} from '@aws-sdk/client-textract';
import { 
  TradeExtraction, 
  ExtractedField, 
  TradeData, 
  HSCodeEntry, 
  IncotermEntry, 
  DutiableValue,
  BoundingBox 
} from '../types';
import { generateId, validateHSCode, validateIncoterm } from '../utils';

const textractClient = new TextractClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

// Custom adapter patterns for trade documents
const TRADE_PATTERNS = {
  hsCode: /\b\d{4}[.]\d{2}(?:[.]\d{2})?\b/g,
  incoterm: /\b(EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF)\b/gi,
  currency: /\b(USD|EUR|GBP|JPY|CAD|AUD|CHF)\b/g,
  amount: /\b\d{1,3}(?:,\d{3})*\.?\d{0,2}\b/g,
  invoiceNumber: /(?:invoice|inv)[\s#:]*([A-Z0-9-]+)/i,
  date: /\b\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}\b/g,
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
};

interface TextractResult {
  blocks: Block[];
  documentMetadata: { pages: number };
}

export async function analyzeDocumentWithTextract(
  documentBytes: Buffer
): Promise<TextractResult> {
  const command = new AnalyzeDocumentCommand({
    Document: {
      Bytes: documentBytes,
    },
    FeatureTypes: [FeatureType.FORMS, FeatureType.TABLES],
  });
  
  const response = await textractClient.send(command);
  
  return {
    blocks: response.Blocks || [],
    documentMetadata: response.DocumentMetadata || { pages: 1 },
  };
}

function extractTextFromBlocks(blocks: Block[]): Map<string, Block> {
  const blockMap = new Map<string, Block>();
  const textBlocks: Block[] = [];
  
  blocks.forEach(block => {
    blockMap.set(block.Id!, block);
    if (block.BlockType === 'LINE' || block.BlockType === 'WORD') {
      textBlocks.push(block);
    }
  });
  
  return blockMap;
}

function findKeyValuePairs(blocks: Block[]): Map<string, string> {
  const keyValues = new Map<string, string>();
  const blockMap = extractTextFromBlocks(blocks);
  
  blocks.forEach(block => {
    if (block.BlockType === 'KEY_VALUE_SET' && block.EntityTypes?.includes('KEY')) {
      const keyText = getTextFromRelationships(block, blockMap, 'CHILD');
      const valueBlock = findValueBlock(block, blocks);
      
      if (valueBlock) {
        const valueText = getTextFromRelationships(valueBlock, blockMap, 'CHILD');
        if (keyText && valueText) {
          keyValues.set(keyText.toLowerCase().trim(), valueText);
        }
      }
    }
  });
  
  return keyValues;
}

function getTextFromRelationships(
  block: Block, 
  blockMap: Map<string, Block>, 
  relationshipType: string
): string {
  if (!block.Relationships) return '';
  
  const texts: string[] = [];
  
  block.Relationships.forEach(rel => {
    if (rel.Type === relationshipType && rel.Ids) {
      rel.Ids.forEach(id => {
        const childBlock = blockMap.get(id);
        if (childBlock?.Text) {
          texts.push(childBlock.Text);
        }
      });
    }
  });
  
  return texts.join(' ');
}

function findValueBlock(keyBlock: Block, allBlocks: Block[]): Block | null {
  if (!keyBlock.Relationships) return null;
  
  for (const rel of keyBlock.Relationships) {
    if (rel.Type === 'VALUE' && rel.Ids) {
      for (const id of rel.Ids) {
        const block = allBlocks.find(b => b.Id === id);
        if (block) return block;
      }
    }
  }
  
  return null;
}

function extractHSCodes(text: string): HSCodeEntry[] {
  const codes: HSCodeEntry[] = [];
  const matches = text.matchAll(TRADE_PATTERNS.hsCode);
  
  for (const match of matches) {
    const code = match[0];
    if (validateHSCode(code)) {
      codes.push({
        code,
        description: '', // Would need NLP to extract description
        confidence: 0.95,
      });
    }
  }
  
  return codes;
}

function extractIncoterms(text: string): IncotermEntry[] {
  const terms: IncotermEntry[] = [];
  const matches = text.matchAll(TRADE_PATTERNS.incoterm);
  
  for (const match of matches) {
    const term = match[0].toUpperCase();
    if (validateIncoterm(term)) {
      // Try to extract location (usually follows the term)
      const afterTerm = text.substring(match.index! + term.length, match.index! + term.length + 50);
      const locationMatch = afterTerm.match(/^[\s:]+([A-Za-z\s]+)/);
      
      terms.push({
        term,
        location: locationMatch ? locationMatch[1].trim() : '',
        confidence: 0.90,
      });
    }
  }
  
  return terms;
}

function extractDutiableValues(text: string, keyValues: Map<string, string>): DutiableValue[] {
  const values: DutiableValue[] = [];
  
  // Look for specific keys
  const valueKeys = ['total', 'amount', 'value', 'dutiable value', 'customs value', 'fob value'];
  
  keyValues.forEach((value, key) => {
    if (valueKeys.some(vk => key.includes(vk))) {
      const numMatch = value.match(/[\d,]+\.?\d*/);
      const currencyMatch = value.match(/\b(USD|EUR|GBP)\b/) || 
                             text.substring(0, 500).match(/\b(USD|EUR|GBP)\b/);
      
      if (numMatch) {
        values.push({
          amount: parseFloat(numMatch[0].replace(/,/g, '')),
          currency: currencyMatch ? currencyMatch[0] : 'USD',
          confidence: 0.85,
        });
      }
    }
  });
  
  return values;
}

function calculateConfidenceScore(extractions: ExtractedField[]): number {
  if (extractions.length === 0) return 0;
  
  const sum = extractions.reduce((acc, curr) => acc + curr.confidence, 0);
  return sum / extractions.length;
}

export async function extractTradeData(
  documentId: string,
  documentBytes: Buffer
): Promise<TradeExtraction> {
  const startTime = Date.now();
  
  // Analyze with Textract
  const textractResult = await analyzeDocumentWithTextract(documentBytes);
  
  // Extract key-value pairs
  const keyValues = findKeyValuePairs(textractResult.blocks);
  
  // Get full text for pattern matching
  const fullText = textractResult.blocks
    .filter(b => b.BlockType === 'LINE' && b.Text)
    .map(b => b.Text)
    .join(' ');
  
  const extractions: ExtractedField[] = [];
  
  // Extract HS Codes
  const hsCodes = extractHSCodes(fullText);
  hsCodes.forEach((code, index) => {
    extractions.push({
      fieldName: `hs_code_${index + 1}`,
      value: code.code,
      confidence: code.confidence,
      pageNumber: 1,
      validationStatus: code.confidence > 0.9 ? 'valid' : 'uncertain',
    });
  });
  
  // Extract Incoterms
  const incoterms = extractIncoterms(fullText);
  incoterms.forEach((term, index) => {
    extractions.push({
      fieldName: `incoterm_${index + 1}`,
      value: `${term.term} ${term.location}`.trim(),
      confidence: term.confidence,
      pageNumber: 1,
      validationStatus: term.confidence > 0.9 ? 'valid' : 'uncertain',
    });
  });
  
  // Extract Dutiable Values
  const values = extractDutiableValues(fullText, keyValues);
  values.forEach((val, index) => {
    extractions.push({
      fieldName: `dutiable_value_${index + 1}`,
      value: `${val.currency} ${val.amount}`,
      confidence: val.confidence,
      pageNumber: 1,
      validationStatus: val.confidence > 0.85 ? 'valid' : 'uncertain',
    });
  });
  
  // Extract Invoice Details
  const invoiceMatch = fullText.match(TRADE_PATTERNS.invoiceNumber);
  if (invoiceMatch) {
    extractions.push({
      fieldName: 'invoice_number',
      value: invoiceMatch[1],
      confidence: 0.88,
      pageNumber: 1,
      validationStatus: 'valid',
    });
  }
  
  // Extract Dates
  const dateMatches = fullText.matchAll(TRADE_PATTERNS.date);
  let dateIndex = 0;
  for (const match of dateMatches) {
    if (dateIndex < 3) { // Limit to first 3 dates
      extractions.push({
        fieldName: `date_${dateIndex === 0 ? 'invoice' : 'reference_' + dateIndex}`,
        value: match[0],
        confidence: 0.82,
        pageNumber: 1,
        validationStatus: 'valid',
      });
      dateIndex++;
    }
  }
  
  const confidenceScore = calculateConfidenceScore(extractions);
  
  return {
    documentId,
    extractions,
    confidenceScore,
    requiresReview: confidenceScore < 0.9,
    extractedAt: new Date(),
  };
}

export async function getExtractionForReview(
  documentId: string
): Promise<{ extraction: TradeExtraction; documentUrl: string } | null> {
  // In production, fetch from database
  // For now, return null to indicate not found
  return null;
}
