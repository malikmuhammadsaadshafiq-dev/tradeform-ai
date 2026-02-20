import { PDFDocument, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { CustomsDeclaration, CustomsFormType, FormEntry, TradeData } from '../types';
import { generateId } from '../utils';
import { uploadToS3 } from './document.service';

interface FormTemplate {
  width: number;
  height: number;
  fields: FormFieldDefinition[];
}

interface FormFieldDefinition {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'text' | 'checkbox' | 'date';
  required: boolean;
}

// CBP Form 7501 Template (Entry Summary)
const CBP7501_TEMPLATE: FormTemplate = {
  width: 612, // Letter size
  height: 792,
  fields: [
    { name: 'entry_number', x: 50, y: 720, width: 100, height: 20, type: 'text', required: true },
    { name: 'entry_date', x: 200, y: 720, width: 100, height: 20, type: 'date', required: true },
    { name: 'importer_number', x: 50, y: 680, width: 150, height: 20, type: 'text', required: true },
    { name: 'importer_name', x: 250, y: 680, width: 200, height: 20, type: 'text', required: true },
    { name: 'vendor_name', x: 50, y: 640, width: 200, height: 20, type: 'text', required: true },
    { name: 'country_of_origin', x: 300, y: 640, width: 100, height: 20, type: 'text', required: true },
    { name: 'hs_code', x: 50, y: 600, width: 100, height: 20, type: 'text', required: true },
    { name: 'description', x: 200, y: 600, width: 300, height: 40, type: 'text', required: true },
    { name: 'entered_value', x: 50, y: 540, width: 100, height: 20, type: 'text', required: true },
    { name: 'currency', x: 200, y: 540, width: 50, height: 20, type: 'text', required: true },
    { name: 'incoterm', x: 300, y: 540, width: 50, height: 20, type: 'text', required: true },
    { name: 'total_duty', x: 400, y: 540, width: 100, height: 20, type: 'text', required: false },
  ],
};

// EUR.1 Movement Certificate Template
const EUR1_TEMPLATE: FormTemplate = {
  width: 612,
  height: 792,
  fields: [
    { name: 'exporter_name', x: 50, y: 700, width: 250, height: 60, type: 'text', required: true },
    { name: 'exporter_country', x: 350, y: 700, width: 100, height: 20, type: 'text', required: true },
    { name: 'consignee_name', x: 50, y: 620, width: 250, height: 60, type: 'text', required: true },
    { name: 'consignee_country', x: 350, y: 620, width: 100, height: 20, type: 'text', required: true },
    { name: 'transport_details', x: 50, y: 540, width: 400, height: 40, type: 'text', required: true },
    { name: 'item_description', x: 50, y: 480, width: 300, height: 40, type: 'text', required: true },
    { name: 'hs_code', x: 400, y: 480, width: 100, height: 20, type: 'text', required: true },
    { name: 'country_of_origin', x: 50, y: 420, width: 100, height: 20, type: 'text', required: true },
    { name: 'invoice_number', x: 200, y: 420, width: 150, height: 20, type: 'text', required: true },
    { name: 'invoice_date', x: 400, y: 420, width: 100, height: 20, type: 'date', required: true },
  ],
};

// Commercial Invoice Template
const COMMERCIAL_INVOICE_TEMPLATE: FormTemplate = {
  width: 612,
  height: 792,
  fields: [
    { name: 'invoice_number', x: 400, y: 720, width: 150, height: 20, type: 'text', required: true },
    { name: 'invoice_date', x: 400, y: 690, width: 150, height: 20, type: 'date', required: true },
    { name: 'exporter_name', x: 50, y: 650, width: 250, height: 60, type: 'text', required: true },
    { name: 'importer_name', x: 50, y: 560, width: 250, height: 60, type: 'text', required: true },
    { name: 'terms_of_sale', x: 400, y: 560, width: 150, height: 20, type: 'text', required: true },
    { name: 'line_1_description', x: 50, y: 480, width: 200, height: 20, type: 'text', required: true },
    { name: 'line_1_hs_code', x: 280, y: 480, width: 80, height: 20, type: 'text', required: true },
    { name: 'line_1_quantity', x: 380, y: 480, width: 50, height: 20, type: 'text', required: true },
    { name: 'line_1_value', x: 450, y: 480, width: 100, height: 20, type: 'text', required: true },
    { name: 'total_value', x: 450, y: 400, width: 100, height: 20, type: 'text', required: true },
    { name: 'currency', x: 400, y: 400, width: 40, height: 20, type: 'text', required: true },
    { name: 'country_of_origin', x: 50, y: 350, width: 100, height: 20, type: 'text', required: true },
  ],
};

const FORM_TEMPLATES: Record<CustomsFormType, FormTemplate> = {
  CBP7501: CBP7501_TEMPLATE,
  EUR1: EUR1_TEMPLATE,
  COMMERCIAL_INVOICE: COMMERCIAL_INVOICE_TEMPLATE,
  CERTIFICATE_OF_ORIGIN: CBP7501_TEMPLATE, // Simplified for demo
};

function mapTradeDataToFormEntries(
  tradeData: TradeData,
  formType: CustomsFormType
): FormEntry[] {
  const entries: FormEntry[] = [];
  
  switch (formType) {
    case 'CBP7501':
      entries.push(
        { fieldId: '1', fieldName: 'entry_number', value: `E-${generateId().substring(0, 8)}`, section: 'header', required: true },
        { fieldId: '2', fieldName: 'entry_date', value: new Date().toISOString().split('T')[0], section: 'header', required: true },
        { fieldId: '3', fieldName: 'importer_name', value: tradeData.vendorInfo.name, section: 'importer', required: true },
        { fieldId: '4', fieldName: 'vendor_name', value: tradeData.vendorInfo.name, section: 'vendor', required: true },
        { fieldId: '5', fieldName: 'hs_code', value: tradeData.hsCodes[0]?.code || '', section: 'line_item', required: true },
        { fieldId: '6', fieldName: 'entered_value', value: tradeData.dutiableValues[0]?.amount.toString() || '0', section: 'valuation', required: true },
        { fieldId: '7', fieldName: 'currency', value: tradeData.dutiableValues[0]?.currency || 'USD', section: 'valuation', required: true },
        { fieldId: '8', fieldName: 'incoterm', value: tradeData.incoterms[0]?.term || '', section: 'terms', required: true },
        { fieldId: '9', fieldName: 'country_of_origin', value: tradeData.hsCodes[0]?.countryOfOrigin || 'CN', section: 'origin', required: true },
      );
      break;
      
    case 'EUR1':
      entries.push(
        { fieldId: '1', fieldName: 'exporter_name', value: tradeData.vendorInfo.name, section: 'exporter', required: true },
        { fieldId: '2', fieldName: 'exporter_country', value: tradeData.hsCodes[0]?.countryOfOrigin || 'EU', section: 'exporter', required: true },
        { fieldId: '3', fieldName: 'item_description', value: 'Commercial Goods', section: 'items', required: true },
        { fieldId: '4', fieldName: 'hs_code', value: tradeData.hsCodes[0]?.code || '', section: 'items', required: true },
        { fieldId: '5', fieldName: 'country_of_origin', value: tradeData.hsCodes[0]?.countryOfOrigin || 'EU', section: 'origin', required: true },
        { fieldId: '6', fieldName: 'invoice_number', value: tradeData.invoiceDetails.invoiceNumber, section: 'reference', required: true },
        { fieldId: '7', fieldName: 'invoice_date', value: tradeData.invoiceDetails.invoiceDate.toISOString().split('T')[0], section: 'reference', required: true },
      );
      break;
      
    case 'COMMERCIAL_INVOICE':
      entries.push(
        { fieldId: '1', fieldName: 'invoice_number', value: tradeData.invoiceDetails.invoiceNumber, section: 'header', required: true },
        { fieldId: '2', fieldName: 'invoice_date', value: tradeData.invoiceDetails.invoiceDate.toISOString().split('T')[0], section: 'header', required: true },
        { fieldId: '3', fieldName: 'exporter_name', value: tradeData.vendorInfo.name, section: 'parties', required: true },
        { fieldId: '4', fieldName: 'terms_of_sale', value: tradeData.incoterms[0]?.term || 'FOB', section: 'terms', required: true },
        { fieldId: '5', fieldName: 'line_1_description', value: 'Goods per HS Code', section: 'line_items', required: true },
        { fieldId: '6', fieldName: 'line_1_hs_code', value: tradeData.hsCodes[0]?.code || '', section: 'line_items', required: true },
        { fieldId: '7', fieldName: 'line_1_value', value: tradeData.dutiableValues[0]?.amount.toString() || '0', section: 'line_items', required: true },
        { fieldId: '8', fieldName: 'total_value', value: tradeData.invoiceDetails.totalAmount.toString(), section: 'totals', required: true },
        { fieldId: '9', fieldName: 'currency', value: tradeData.invoiceDetails.currency, section: 'totals', required: true },
        { fieldId: '10', fieldName: 'country_of_origin', value: tradeData.hsCodes[0]?.countryOfOrigin || '', section: 'origin', required: true },
      );
      break;
  }
  
  return entries;
}

async function generatePDFForm(
  formType: CustomsFormType,
  entries: FormEntry[]
): Promise<Buffer> {
  const template = FORM_TEMPLATES[formType];
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([template.width, template.height]);
  const { width, height } = page.getSize();
  
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  
  // Draw form title
  const title = formType === 'CBP7501' ? 'CBP Form 7501 - Entry Summary' :
                formType === 'EUR1' ? 'EUR.1 - Movement Certificate' :
                'Commercial Invoice';
  
  page.drawText(title, {
    x: 50,
    y: height - 50,
    size: 16,
    font: boldFont,
    color: rgb(0, 0, 0),
  });
  
  // Draw form fields
  entries.forEach(entry => {
    const fieldDef = template.fields.find(f => f.name === entry.fieldName);
    
    if (fieldDef) {
      // Draw field label
      page.drawText(`${entry.fieldName.replace(/_/g, ' ').toUpperCase()}:`, {
        x: fieldDef.x,
        y: fieldDef.y + 15,
        size: 8,
        font: font,
        color: rgb(0.3, 0.3, 0.3),
      });
      
      // Draw field value
      page.drawText(String(entry.value).substring(0, 50), {
        x: fieldDef.x,
        y: fieldDef.y,
        size: 10,
        font: font,
        color: rgb(0, 0, 0),
      });
      
      // Draw border
      page.drawRectangle({
        x: fieldDef.x - 2,
        y: fieldDef.y - 2,
        width: fieldDef.width,
        height: fieldDef.height,
        borderColor: rgb(0.5, 0.5, 0.5),
        borderWidth: 1,
      });
    }
  });
  
  // Add footer
  page.drawText(`Generated by TradeForm AI - ${new Date().toISOString()}`, {
    x: 50,
    y: 30,
    size: 8,
    font: font,
    color: rgb(0.5, 0.5, 0.5),
  });
  
  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

export async function generateCustomsDeclaration(
  documentId: string,
  tradeData: TradeData,
  formType: CustomsFormType,
  submittedBy: string
): Promise<CustomsDeclaration> {
  // Map extracted data to form entries
  const entries = mapTradeDataToFormEntries(tradeData, formType);
  
  // Generate PDF
  const pdfBuffer = await generatePDFForm(formType, entries);
  
  // Upload to S3
  const s3Key = `forms/${submittedBy}/${generateId()}.pdf`;
  await uploadToS3(pdfBuffer, s3Key, 'application/pdf');
  
  return {
    formType,
    documentId,
    entries,
    generatedPdfUrl: s3Key,
    submittedBy,
    submittedAt: new Date(),
    status: 'draft',
  };
}

export async function validateFormMapping(
  entries: FormEntry[]
): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = [];
  
  entries.forEach(entry => {
    if (entry.required && !entry.value) {
      errors.push(`Required field ${entry.fieldName} is empty`);
    }
  });
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
