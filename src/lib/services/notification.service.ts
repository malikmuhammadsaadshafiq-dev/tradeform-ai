import nodemailer from 'nodemailer';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

// Configure email transport
const useSES = process.env.USE_AWS_SES === 'true';

const sesClient = useSES ? new SESClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
}) : null;

const smtpTransporter = !useSES ? nodemailer.createTransporter({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
}) : null;

interface EmailOptions {
  to?: string;
  subject: string;
  body: string;
  html?: string;
}

export async function sendNotificationEmail(
  userId: string,
  options: EmailOptions
): Promise<void> {
  // In production, fetch user email from database
  const toEmail = options.to || `user-${userId}@example.com`;
  const fromEmail = process.env.FROM_EMAIL || 'notifications@tradeform.ai';
  
  try {
    if (useSES && sesClient) {
      const command = new SendEmailCommand({
        Source: fromEmail,
        Destination: {
          ToAddresses: [toEmail],
        },
        Message: {
          Subject: {
            Data: options.subject,
            Charset: 'UTF-8',
          },
          Body: {
            Text: {
              Data: options.body,
              Charset: 'UTF-8',
            },
            ...(options.html && {
              Html: {
                Data: options.html,
                Charset: 'UTF-8',
              },
            }),
          },
        },
      });
      
      await sesClient.send(command);
    } else if (smtpTransporter) {
      await smtpTransporter.sendMail({
        from: fromEmail,
        to: toEmail,
        subject: options.subject,
        text: options.body,
        html: options.html,
      });
    }
    
    console.log(`Email sent to ${toEmail}: ${options.subject}`);
  } catch (error) {
    console.error('Failed to send email:', error);
    throw error;
  }
}

export async function sendExtractionReviewNotification(
  userId: string,
  documentId: string,
  confidenceScore: number
): Promise<void> {
  await sendNotificationEmail(userId, {
    subject: 'TradeForm AI - Document Requires Review',
    body: `Document ${documentId} has been processed with a confidence score of ${(confidenceScore * 100).toFixed(1)}%, which is below the 90% threshold. Please review the extraction in the dashboard.`,
    html: `
      <h2>Document Review Required</h2>
      <p>Document ID: <strong>${documentId}</strong></p>
      <p>Confidence Score: <strong>${(confidenceScore * 100).toFixed(1)}%</strong></p>
      <p>This extraction requires manual review due to low confidence scores.</p>
      <a href="${process.env.APP_URL}/review/${documentId}" style="padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px;">Review Document</a>
    `,
  });
}

export async function sendComplianceAlert(
  userId: string,
  alertType: 'retention' | 'audit' | 'error',
  details: string
): Promise<void> {
  const subjects = {
    retention: 'TradeForm AI - Retention Policy Alert',
    audit: 'TradeForm AI - Audit Log Alert',
    error: 'TradeForm AI - System Error',
  };
  
  await sendNotificationEmail(userId, {
    subject: subjects[alertType],
    body: `Alert Type: ${alertType}\nDetails: ${details}\nTimestamp: ${new Date().toISOString()}`,
  });
}
