// Email and SMS utility functions for notifications
// Supports both database settings (singleton Settings document) and environment variables

import nodemailer from 'nodemailer';
import twilio from 'twilio';
import connectDB from '@/lib/mongodb';
import Settings from '@/models/Settings';
import { getCurrencySymbol } from '@/lib/currency';

export interface SmtpConfigOverrides {
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  pass?: string;
  from?: string;
}

export interface InvoiceEmailItem {
  name: string;
  quantity: number;
  price: number;
  total: number;
  itemModel?: string;
}

export interface InvoiceEmailParams {
  customer: {
    name: string;
    email: string;
    phone?: string;
  };
  invoice: {
    invoiceNumber: string;
    date?: Date | string;
    items: InvoiceEmailItem[];
    subtotal: number;
    tax?: number;
    discount?: number;
    totalAmount: number;
    amountPaid?: number;
    status?: string;
    paymentMethod?: string;
    notes?: string;
  };
}

export interface PaymentReceiptEmailParams {
  customer: {
    name: string;
    email: string;
  };
  payment: {
    amount: number;
    paymentMethod: string;
    date?: Date | string;
    notes?: string;
  };
  invoice: {
    invoiceNumber: string;
    totalAmount: number;
    amountPaid: number;
    status?: string;
  };
}

export interface AppointmentBookingEmailParams {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  staffName: string;
  date: Date | string;
  startTime: string;
  endTime?: string;
  services: Array<{ name: string; price?: number; duration?: number }>;
  totalAmount?: number;
  status?: string;
  notes?: string;
  source?: 'dashboard' | 'website';
}

export interface OrderConfirmationEmailItem {
  name: string;
  quantity: number;
  price: number;
  total: number;
  itemModel?: string;
}

export interface OrderConfirmationEmailParams {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  invoiceNumber: string;
  orderDate?: Date | string;
  items: OrderConfirmationEmailItem[];
  subtotal: number;
  tax?: number;
  shippingFee?: number;
  totalAmount: number;
  paymentMethod?: string;
  notes?: string;
}

// Get settings directly from database
export async function getSettings() {
  try {
    await connectDB();
    const settings = await Settings.findOne().lean();
    return settings;
  } catch (error) {
    console.error('Error fetching settings from database:', error);
    return null;
  }
}

// Initialize Twilio client (from settings or env)
export async function getTwilioClient() {
  const settings = await getSettings();

  if (settings?.smsEnabled && settings.twilioAccountSid && settings.twilioAuthToken) {
    return twilio(settings.twilioAccountSid, settings.twilioAuthToken);
  }

  // Fallback to environment variables
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }

  return null;
}

// Get formatted "from" email address
export async function getFromEmail(settings?: any, overrideFrom?: string): Promise<string | null> {
  const currentSettings = settings || (await getSettings());
  const from = overrideFrom || currentSettings?.smtpFrom || process.env.SMTP_FROM || currentSettings?.smtpUser || process.env.SMTP_USER;
  const storeName = currentSettings?.storeName || process.env.SALON_NAME || 'SalonNext';

  if (!from) return null;

  if (from.includes('<') && from.includes('>')) {
    return from;
  }

  return `"${storeName}" <${from}>`;
}

// Initialize SMTP transporter (from settings, customConfig, or env)
export async function getEmailTransporter(customConfig?: SmtpConfigOverrides) {
  const settings = await getSettings();

  const host = customConfig?.host || settings?.smtpHost || process.env.SMTP_HOST;
  const port = Number(customConfig?.port ?? (settings?.smtpPort || process.env.SMTP_PORT || 587));
  const secure = customConfig?.secure ?? (settings?.smtpSecure ?? (process.env.SMTP_SECURE === 'true' || port === 465));
  const user = customConfig?.user || settings?.smtpUser || process.env.SMTP_USER;
  const pass = customConfig?.pass || settings?.smtpPassword || process.env.SMTP_PASS || process.env.SMTP_PASSWORD;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }

  return null;
}

// SMS Functions
export async function sendSMS(to: string, message: string): Promise<boolean> {
  const twilioClient = await getTwilioClient();
  const settings = await getSettings();

  if (!twilioClient) {
    console.warn('Twilio not configured. SMS not sent.');
    return false;
  }

  const phoneNumber = settings?.twilioPhoneNumber || process.env.TWILIO_PHONE_NUMBER;
  if (!phoneNumber) {
    console.warn('TWILIO_PHONE_NUMBER not set. SMS not sent.');
    return false;
  }

  try {
    await twilioClient.messages.create({
      body: message,
      from: phoneNumber,
      to: to,
    });
    console.log(`SMS sent to ${to}`);
    return true;
  } catch (error) {
    console.error('Error sending SMS:', error);
    return false;
  }
}

// Email Functions
export async function sendEmail(
  to: string,
  subject: string,
  html: string,
  text?: string
): Promise<boolean> {
  try {
    const settings = await getSettings();
    const emailTransporter = await getEmailTransporter();

    if (!emailTransporter) {
      console.warn('⚠️ SMTP not configured (host, user, or password missing). Email not sent to:', to);
      return false;
    }

    const fromEmail = await getFromEmail(settings);
    if (!fromEmail) {
      console.warn('⚠️ SMTP "from" address not configured. Email not sent to:', to);
      return false;
    }

    const info = await emailTransporter.sendMail({
      from: fromEmail,
      to: to,
      subject: subject,
      text: text || '',
      html: html,
    });

    console.log(`✅ Email sent successfully to ${to} (Message ID: ${info.messageId})`);
    return true;
  } catch (error: any) {
    console.error('❌ Error sending email to', to, ':', error?.message || error);
    return false;
  }
}

// User Registration Email Template
export function getUserRegistrationEmail(
  name: string = 'Valued Customer',
  email: string,
  password: string,
  loginUrl: string,
  salonName: string = 'SalonNext',
  salonPhone?: string,
  salonAddress?: string
): { subject: string; html: string; text: string } {
  const subject = `Welcome to ${salonName} - Your Account Details`;

  const text = `Hi ${name},\n\nWelcome to ${salonName}! Your account has been created successfully.\n\nHere are your login credentials:\nEmail: ${email}\nPassword: ${password}\nLogin URL: ${loginUrl}\n\nFor security reasons, we recommend that you change your password after logging in for the first time.\n\nBest regards,\n${salonName}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
        .wrapper { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff; padding: 36px 24px; text-align: center; }
        .header h1 { margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }
        .header p { margin: 8px 0 0 0; opacity: 0.9; font-size: 15px; }
        .content { padding: 32px 28px; }
        .greeting { font-size: 18px; font-weight: 600; color: #0f172a; margin-bottom: 12px; }
        .credentials-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin: 24px 0; }
        .card-title { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-top: 0; margin-bottom: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
        .btn-container { text-align: center; margin: 32px 0 24px 0; }
        .btn { display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff !important; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3); }
        .subtext { font-size: 13px; color: #64748b; text-align: center; word-break: break-all; margin-top: 12px; }
        .notice-box { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px; border-radius: 0 6px 6px 0; font-size: 13px; color: #92400e; margin: 24px 0 16px 0; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; padding: 24px 20px; font-size: 13px; color: #94a3b8; }
        .footer p { margin: 4px 0; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1>Welcome to ${salonName}</h1>
          <p>Your account has been created successfully</p>
        </div>
        <div class="content">
          <p class="greeting">Hello ${name || 'there'},</p>
          <p style="color: #475569; font-size: 15px; margin-bottom: 20px;">
            Thank you for registering with <strong>${salonName}</strong>! Below are your account login credentials to access the portal:
          </p>

          <div class="credentials-card">
            <div class="card-title">Your Login Credentials</div>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; color: #64748b; font-size: 14px; font-weight: 600; border-bottom: 1px dashed #e2e8f0;">Email:</td>
                <td style="padding: 10px 0; text-align: right; color: #0f172a; font-size: 14px; font-family: monospace; font-weight: 600; border-bottom: 1px dashed #e2e8f0;">${email}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; color: #64748b; font-size: 14px; font-weight: 600;">Password:</td>
                <td style="padding: 10px 0; text-align: right; color: #0f172a; font-size: 14px; font-family: monospace; font-weight: 600;">${password}</td>
              </tr>
            </table>
          </div>

          <div class="btn-container">
            <a href="${loginUrl}" class="btn" target="_blank" style="color: #ffffff;">Sign In to Your Account</a>
            <p class="subtext">
              Direct Login Link:<br/>
              <a href="${loginUrl}" style="color: #4f46e5;">${loginUrl}</a>
            </p>
          </div>

          <div class="notice-box">
            <strong>🔒 Security Note:</strong> For your security, please log in and change your password after your first sign in. Never share your password with anyone.
          </div>

          ${salonPhone || salonAddress ? `
          <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9; font-size: 13px; color: #64748b;">
            ${salonPhone ? `<p style="margin: 2px 0;"><strong>Phone:</strong> ${salonPhone}</p>` : ''}
            ${salonAddress ? `<p style="margin: 2px 0;"><strong>Address:</strong> ${salonAddress}</p>` : ''}
          </div>
          ` : ''}
        </div>
        <div class="footer">
          <p>Best regards,<br/><strong>${salonName} Team</strong></p>
          <p style="font-size: 12px; margin-top: 12px;">This is an automated message. Please do not reply directly to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, html, text };
}

// Send User Registration Email
export async function sendUserRegistrationEmail(params: {
  to: string;
  name?: string;
  password: string;
  loginUrl?: string;
}): Promise<boolean> {
  try {
    const settings = await getSettings();
    const storeName = settings?.storeName || process.env.SALON_NAME || 'SalonNext';
    const loginUrl = params.loginUrl || `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`;

    const { subject, html, text } = getUserRegistrationEmail(
      params.name,
      params.to,
      params.password,
      loginUrl,
      storeName,
      settings?.phone,
      settings?.address
    );

    return await sendEmail(params.to, subject, html, text);
  } catch (error) {
    console.error('Failed to send user registration email:', error);
    return false;
  }
}

// Invoice Email Template
export function getInvoiceEmailTemplate(
  params: InvoiceEmailParams,
  settings?: any
): { subject: string; html: string; text: string } {
  const storeName = settings?.storeName || 'SalonNext';
  const currencyCode = settings?.currency || 'USD';
  const symbol = getCurrencySymbol(currencyCode);
  const { customer, invoice } = params;

  const dateStr = invoice.date
    ? new Date(invoice.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : new Date().toLocaleDateString();

  const amountPaid = invoice.amountPaid || 0;
  const balanceDue = Math.max(0, invoice.totalAmount - amountPaid);
  const statusUpper = (invoice.status || 'paid').toUpperCase();
  const statusColor =
    statusUpper === 'PAID'
      ? '#16a34a'
      : statusUpper === 'PARTIALLY_PAID' || statusUpper === 'PARTIALLY PAID'
      ? '#f59e0b'
      : '#3b82f6';

  const subject = `Invoice ${invoice.invoiceNumber} from ${storeName}`;

  const itemsHtml = (invoice.items || []).map((item) => `
    <tr>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b;">
        <strong>${item.name}</strong>
        ${item.itemModel ? `<span style="font-size: 11px; color: #64748b; margin-left: 6px; padding: 2px 6px; background: #f1f5f9; border-radius: 4px;">${item.itemModel}</span>` : ''}
      </td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #475569; text-align: center;">
        ${item.quantity}
      </td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #475569; text-align: right;">
        ${symbol}${Number(item.price || 0).toFixed(2)}
      </td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b; font-weight: 600; text-align: right;">
        ${symbol}${Number(item.total || (item.price * item.quantity)).toFixed(2)}
      </td>
    </tr>
  `).join('');

  const itemsText = (invoice.items || []).map((i) =>
    `- ${i.name} x ${i.quantity} @ ${symbol}${Number(i.price || 0).toFixed(2)} = ${symbol}${Number(i.total || (i.price * i.quantity)).toFixed(2)}`
  ).join('\n');

  const text = `Hi ${customer.name},\n\nThank you for choosing ${storeName}! Here is the summary of your invoice ${invoice.invoiceNumber}:\n\nDate: ${dateStr}\nStatus: ${statusUpper}\n\nItems:\n${itemsText}\n\nSubtotal: ${symbol}${invoice.subtotal.toFixed(2)}\nDiscount: -${symbol}${(invoice.discount || 0).toFixed(2)}\nTax: ${symbol}${(invoice.tax || 0).toFixed(2)}\nTotal Amount: ${symbol}${invoice.totalAmount.toFixed(2)}\nAmount Paid: ${symbol}${amountPaid.toFixed(2)}\nBalance Due: ${symbol}${balanceDue.toFixed(2)}\nPayment Method: ${invoice.paymentMethod || 'Cash'}\n\n${settings?.receiptFooter || 'Thank you for your business!'}\n\n${storeName}\n${settings?.phone ? `Phone: ${settings.phone}\n` : ''}${settings?.address ? `Address: ${settings.address}\n` : ''}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
        .wrapper { max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: #ffffff; padding: 28px 24px; }
        .header h1 { margin: 0; font-size: 22px; font-weight: 700; }
        .header p { margin: 4px 0 0 0; opacity: 0.9; font-size: 13px; }
        .content { padding: 28px 24px; }
        .table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .table th { background: #f8fafc; padding: 10px 12px; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: 700; border-bottom: 2px solid #e2e8f0; }
        .totals-table { width: 100%; max-width: 320px; margin-left: auto; margin-top: 16px; border-collapse: collapse; }
        .totals-table td { padding: 6px 0; font-size: 14px; }
        .totals-total { font-size: 16px; font-weight: 700; color: #0f172a; border-top: 2px solid #e2e8f0; padding-top: 10px !important; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700; color: #ffffff; background-color: ${statusColor}; text-transform: uppercase; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; padding: 20px; font-size: 13px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <table style="width: 100%; border-collapse: collapse; color: #ffffff;">
            <tr>
              <td>
                <h1 style="margin: 0; font-size: 22px;">${storeName}</h1>
                <p style="margin: 4px 0 0 0; opacity: 0.9; font-size: 13px;">Official Invoice Receipt</p>
              </td>
              <td style="text-align: right;">
                <div class="badge">${statusUpper}</div>
                <p style="margin: 6px 0 0 0; font-size: 13px; font-weight: 600;">${invoice.invoiceNumber}</p>
              </td>
            </tr>
          </table>
        </div>
        <div class="content">
          <p style="font-size: 15px; margin-top: 0;">Hi <strong>${customer.name}</strong>,</p>
          <p style="color: #475569; font-size: 14px; margin-bottom: 20px;">
            Thank you for your visit! Here is your invoice summary from <strong>${storeName}</strong>.
          </p>

          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; background: #f8fafc; padding: 12px; border-radius: 8px;">
            <tr>
              <td style="padding: 10px; width: 50%; vertical-align: top;">
                <span style="color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700;">Customer Details</span><br/>
                <strong style="color: #0f172a; font-size: 14px;">${customer.name}</strong><br/>
                ${customer.email ? `<span style="color: #475569;">${customer.email}</span><br/>` : ''}
                ${customer.phone ? `<span style="color: #475569;">${customer.phone}</span>` : ''}
              </td>
              <td style="padding: 10px; width: 50%; vertical-align: top; text-align: right;">
                <span style="color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700;">Invoice Info</span><br/>
                <strong>Invoice #:</strong> ${invoice.invoiceNumber}<br/>
                <strong>Date:</strong> ${dateStr}<br/>
                <strong>Payment Method:</strong> ${invoice.paymentMethod || 'Cash'}
              </td>
            </tr>
          </table>

          <table class="table">
            <thead>
              <tr>
                <th style="text-align: left;">Item</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <table class="totals-table">
            <tr>
              <td style="color: #64748b;">Subtotal:</td>
              <td style="text-align: right; color: #1e293b; font-weight: 600;">${symbol}${invoice.subtotal.toFixed(2)}</td>
            </tr>
            ${invoice.discount && invoice.discount > 0 ? `
            <tr>
              <td style="color: #64748b;">Discount:</td>
              <td style="text-align: right; color: #16a34a; font-weight: 600;">-${symbol}${invoice.discount.toFixed(2)}</td>
            </tr>
            ` : ''}
            ${invoice.tax && invoice.tax > 0 ? `
            <tr>
              <td style="color: #64748b;">Tax:</td>
              <td style="text-align: right; color: #1e293b; font-weight: 600;">${symbol}${invoice.tax.toFixed(2)}</td>
            </tr>
            ` : ''}
            <tr class="totals-total">
              <td style="font-weight: 700; color: #0f172a;">Total:</td>
              <td style="text-align: right; font-weight: 700; color: #0f172a;">${symbol}${invoice.totalAmount.toFixed(2)}</td>
            </tr>
            <tr>
              <td style="color: #64748b;">Amount Paid:</td>
              <td style="text-align: right; color: #16a34a; font-weight: 600;">${symbol}${amountPaid.toFixed(2)}</td>
            </tr>
            ${balanceDue > 0 ? `
            <tr>
              <td style="color: #dc2626; font-weight: 600;">Balance Due:</td>
              <td style="text-align: right; color: #dc2626; font-weight: 700;">${symbol}${balanceDue.toFixed(2)}</td>
            </tr>
            ` : `
            <tr>
              <td style="color: #16a34a; font-weight: 600;">Balance Due:</td>
              <td style="text-align: right; color: #16a34a; font-weight: 700;">${symbol}0.00 (PAID)</td>
            </tr>
            `}
          </table>

          ${invoice.notes ? `
          <div style="margin-top: 20px; padding: 10px 14px; background: #f8fafc; border-left: 3px solid #3b82f6; border-radius: 4px; font-size: 13px; color: #475569;">
            <strong>Notes:</strong> ${invoice.notes}
          </div>
          ` : ''}

          <div style="margin-top: 28px; padding-top: 16px; border-top: 1px solid #e2e8f0; text-align: center; color: #64748b; font-size: 13px;">
            <p style="margin: 0; font-weight: 600; color: #1e293b;">${settings?.receiptFooter || 'Thank you for your business!'}</p>
            ${settings?.phone ? `<p style="margin: 4px 0 0 0; font-size: 12px;">Tel: ${settings.phone}</p>` : ''}
            ${settings?.address ? `<p style="margin: 2px 0 0 0; font-size: 12px;">${settings.address}</p>` : ''}
          </div>
        </div>
        <div class="footer">
          <p style="margin: 0;">${storeName} • Automated Invoice Notification</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, html, text };
}

// Send Invoice Email
export async function sendInvoiceEmail(params: InvoiceEmailParams): Promise<boolean> {
  try {
    if (!params.customer?.email) {
      console.log('Customer has no email address. Skipping invoice email.');
      return false;
    }
    const settings = await getSettings();
    const { subject, html, text } = getInvoiceEmailTemplate(params, settings);
    return await sendEmail(params.customer.email, subject, html, text);
  } catch (error) {
    console.error('Failed to send invoice email:', error);
    return false;
  }
}

// Payment Receipt Email Template
export function getPaymentReceiptEmailTemplate(
  params: PaymentReceiptEmailParams,
  settings?: any
): { subject: string; html: string; text: string } {
  const storeName = settings?.storeName || 'SalonNext';
  const currencyCode = settings?.currency || 'USD';
  const symbol = getCurrencySymbol(currencyCode);
  const { customer, payment, invoice } = params;

  const dateStr = payment.date
    ? new Date(payment.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleString();

  const balanceDue = Math.max(0, invoice.totalAmount - invoice.amountPaid);
  const subject = `Payment Receipt: ${symbol}${payment.amount.toFixed(2)} for ${invoice.invoiceNumber}`;

  const text = `Hi ${customer.name},\n\nWe have received your payment of ${symbol}${payment.amount.toFixed(2)} for Invoice ${invoice.invoiceNumber}.\n\nPayment Details:\nDate: ${dateStr}\nAmount Paid: ${symbol}${payment.amount.toFixed(2)}\nPayment Method: ${payment.paymentMethod}\nInvoice Total: ${symbol}${invoice.totalAmount.toFixed(2)}\nTotal Paid: ${symbol}${invoice.amountPaid.toFixed(2)}\nRemaining Balance: ${symbol}${balanceDue.toFixed(2)}\nStatus: ${(invoice.status || 'paid').toUpperCase()}\n${payment.notes ? `Notes: ${payment.notes}\n` : ''}\n${settings?.receiptFooter || 'Thank you for your business!'}\n\n${storeName}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
        .wrapper { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: #ffffff; padding: 28px 24px; text-align: center; }
        .amount-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 18px; text-align: center; margin: 20px 0; }
        .amount-value { font-size: 32px; font-weight: 800; color: #15803d; }
        .content { padding: 28px 24px; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; padding: 18px; font-size: 13px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1 style="margin: 0; font-size: 22px;">Payment Receipt</h1>
          <p style="margin: 6px 0 0 0; opacity: 0.9; font-size: 14px;">${storeName}</p>
        </div>
        <div class="content">
          <p style="margin-top: 0; font-size: 15px;">Hi <strong>${customer.name}</strong>,</p>
          <p style="color: #475569; font-size: 14px;">
            Thank you for your payment! Here is your official payment confirmation:
          </p>

          <div class="amount-box">
            <span style="font-size: 11px; color: #166534; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">Amount Received</span>
            <div class="amount-value">${symbol}${payment.amount.toFixed(2)}</div>
            <span style="font-size: 13px; color: #15803d; font-weight: 600;">Paid via ${payment.paymentMethod}</span>
          </div>

          <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
            <tr style="border-bottom: 1px dashed #e2e8f0;">
              <td style="padding: 9px 0; color: #64748b; font-size: 14px; font-weight: 600;">Receipt Date:</td>
              <td style="padding: 9px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${dateStr}</td>
            </tr>
            <tr style="border-bottom: 1px dashed #e2e8f0;">
              <td style="padding: 9px 0; color: #64748b; font-size: 14px; font-weight: 600;">Invoice Number:</td>
              <td style="padding: 9px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${invoice.invoiceNumber}</td>
            </tr>
            <tr style="border-bottom: 1px dashed #e2e8f0;">
              <td style="padding: 9px 0; color: #64748b; font-size: 14px; font-weight: 600;">Total Invoice Amount:</td>
              <td style="padding: 9px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${symbol}${invoice.totalAmount.toFixed(2)}</td>
            </tr>
            <tr style="border-bottom: 1px dashed #e2e8f0;">
              <td style="padding: 9px 0; color: #64748b; font-size: 14px; font-weight: 600;">Total Paid to Date:</td>
              <td style="padding: 9px 0; text-align: right; color: #15803d; font-size: 14px; font-weight: 600;">${symbol}${invoice.amountPaid.toFixed(2)}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #0f172a; font-size: 14px; font-weight: 700;">Remaining Balance:</td>
              <td style="padding: 10px 0; text-align: right; color: ${balanceDue > 0 ? '#dc2626' : '#15803d'}; font-size: 15px; font-weight: 700;">
                ${symbol}${balanceDue.toFixed(2)} ${balanceDue === 0 ? '(PAID IN FULL)' : ''}
              </td>
            </tr>
          </table>

          ${payment.notes ? `
          <div style="margin-top: 16px; padding: 10px; background: #f8fafc; border-left: 3px solid #10b981; border-radius: 4px; font-size: 13px; color: #475569;">
            <strong>Notes:</strong> ${payment.notes}
          </div>
          ` : ''}

          <div style="margin-top: 24px; text-align: center; color: #64748b; font-size: 13px;">
            <p style="margin: 0; font-weight: 600; color: #1e293b;">${settings?.receiptFooter || 'Thank you for your business!'}</p>
            ${settings?.phone ? `<p style="margin: 4px 0 0 0; font-size: 12px;">Tel: ${settings.phone}</p>` : ''}
          </div>
        </div>
        <div class="footer">
          <p style="margin: 0;">${storeName} • Automated Payment Confirmation</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, html, text };
}

// Send Payment Receipt Email
export async function sendPaymentReceiptEmail(params: PaymentReceiptEmailParams): Promise<boolean> {
  try {
    if (!params.customer?.email) {
      console.log('Customer has no email address. Skipping payment receipt email.');
      return false;
    }
    const settings = await getSettings();
    const { subject, html, text } = getPaymentReceiptEmailTemplate(params, settings);
    return await sendEmail(params.customer.email, subject, html, text);
  } catch (error) {
    console.error('Failed to send payment receipt email:', error);
    return false;
  }
}

// Appointment Booking Email Template (For User Panel & Website Bookings)
export function getAppointmentBookingEmail(
  params: AppointmentBookingEmailParams,
  settings?: any
): { subject: string; html: string; text: string } {
  const storeName = settings?.storeName || 'SalonNext';
  const currencyCode = settings?.currency || 'USD';
  const symbol = getCurrencySymbol(currencyCode);
  const isPending = params.status === 'pending';
  const statusLabel = isPending ? 'Pending Confirmation' : 'Confirmed';
  const statusColor = isPending ? '#f59e0b' : '#16a34a';

  const dateObj = new Date(params.date);
  const dateStr = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : String(params.date);

  const subject = isPending
    ? `Appointment Request Received: ${dateStr} at ${params.startTime} - ${storeName}`
    : `Appointment Confirmed: ${dateStr} at ${params.startTime} - ${storeName}`;

  const timeDisplay = params.endTime ? `${params.startTime} - ${params.endTime}` : params.startTime;

  const servicesListText = params.services
    .map(
      (s) =>
        `- ${s.name}${s.duration ? ` (${s.duration} min)` : ''}${
          s.price !== undefined ? ` - ${symbol}${Number(s.price).toFixed(2)}` : ''
        }`
    )
    .join('\n');

  const servicesListHtml = params.services
    .map(
      (s) => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b;">
          <strong>${s.name}</strong>
          ${s.duration ? `<span style="font-size: 12px; color: #64748b; margin-left: 6px;">(${s.duration} min)</span>` : ''}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b; text-align: right; font-weight: 600;">
          ${s.price !== undefined ? `${symbol}${Number(s.price).toFixed(2)}` : ''}
        </td>
      </tr>
    `
    )
    .join('');

  const text = `Hi ${params.customerName},\n\n${
    isPending
      ? `Thank you for booking with ${storeName}! We have received your appointment request.`
      : `Your appointment with ${storeName} is confirmed!`
  }\n\nAppointment Details:\n- Date: ${dateStr}\n- Time: ${timeDisplay}\n- Specialist: ${params.staffName}\n- Status: ${statusLabel}\n\nServices:\n${servicesListText}\n${
    params.totalAmount !== undefined ? `\nTotal: ${symbol}${params.totalAmount.toFixed(2)}\n` : ''
  }${params.notes ? `\nNotes: ${params.notes}\n` : ''}\nPlease arrive 5-10 minutes prior to your appointment time.\n\nBest regards,\n${storeName}\n${
    settings?.phone ? `Phone: ${settings.phone}\n` : ''
  }${settings?.address ? `Location: ${settings.address}\n` : ''}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
        .wrapper { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: #ffffff; padding: 32px 24px; text-align: center; }
        .content { padding: 32px 28px; }
        .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin: 20px 0; }
        .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; color: #ffffff; background-color: ${statusColor}; text-transform: uppercase; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; padding: 20px; font-size: 13px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1 style="margin: 0; font-size: 24px;">${storeName}</h1>
          <p style="margin: 8px 0 0 0; opacity: 0.9; font-size: 14px;">Appointment Booking ${isPending ? 'Request' : 'Confirmation'}</p>
        </div>
        <div class="content">
          <p style="font-size: 16px; margin-top: 0;">Hi <strong>${params.customerName}</strong>,</p>
          <p style="color: #475569; font-size: 14px;">
            ${
              isPending
                ? `Thank you for choosing <strong>${storeName}</strong>! We have received your booking request. Our team will review and confirm your slot.`
                : `Your appointment at <strong>${storeName}</strong> is confirmed! We look forward to providing you with an exceptional experience.`
            }
          </p>

          <div style="text-align: center; margin: 16px 0;">
            <span class="badge">${statusLabel}</span>
          </div>

          <div class="card">
            <h3 style="margin: 0 0 14px 0; font-size: 14px; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">Booking Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">📅 Date:</td>
                <td style="padding: 8px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${dateStr}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">⏰ Time:</td>
                <td style="padding: 8px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${timeDisplay}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">💇 Specialist:</td>
                <td style="padding: 8px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${params.staffName}</td>
              </tr>
              ${settings?.address ? `
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">📍 Location:</td>
                <td style="padding: 8px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${settings.address}</td>
              </tr>
              ` : ''}
            </table>
          </div>

          <h3 style="margin: 20px 0 10px 0; font-size: 14px; color: #1e293b;">Services Reserved</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <thead>
              <tr style="background: #f8fafc;">
                <th style="padding: 10px 12px; text-align: left; font-size: 12px; color: #64748b; text-transform: uppercase;">Service</th>
                <th style="padding: 10px 12px; text-align: right; font-size: 12px; color: #64748b; text-transform: uppercase;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${servicesListHtml}
            </tbody>
          </table>

          ${params.totalAmount !== undefined ? `
          <div style="text-align: right; margin-bottom: 20px; font-size: 15px; font-weight: 700; color: #0f172a;">
            Total Estimated: ${symbol}${params.totalAmount.toFixed(2)}
          </div>
          ` : ''}

          ${params.notes ? `
          <div style="padding: 12px; background: #f8fafc; border-left: 3px solid #3b82f6; border-radius: 4px; font-size: 13px; color: #475569; margin: 16px 0;">
            <strong>Special Requests:</strong> ${params.notes}
          </div>
          ` : ''}

          <div style="margin-top: 24px; padding: 16px; background: #eff6ff; border-radius: 8px; font-size: 13px; color: #1e40af;">
            <p style="margin: 0 0 6px 0; font-weight: 700;">📌 Helpful Information</p>
            <p style="margin: 0 0 4px 0;">• Please arrive 5–10 minutes before your scheduled appointment time.</p>
            <p style="margin: 0;">• Need to reschedule or cancel? Please contact us as soon as possible${settings?.phone ? ` at <strong>${settings.phone}</strong>` : ''}.</p>
          </div>
        </div>
        <div class="footer">
          <p style="margin: 0; font-weight: 600; color: #64748b;">${storeName}</p>
          ${settings?.phone ? `<p style="margin: 4px 0 0 0; font-size: 12px;">Tel: ${settings.phone}</p>` : ''}
          ${settings?.address ? `<p style="margin: 2px 0 0 0; font-size: 12px;">${settings.address}</p>` : ''}
          <p style="font-size: 11px; margin-top: 12px;">This is an automated notification. Please contact us directly for changes or inquiries.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, html, text };
}

export async function sendAppointmentBookingEmail(params: AppointmentBookingEmailParams): Promise<boolean> {
  try {
    if (!params.customerEmail) {
      console.log('No email for appointment customer. Skipping booking email.');
      return false;
    }
    const settings = await getSettings();
    const { subject, html, text } = getAppointmentBookingEmail(params, settings);
    return await sendEmail(params.customerEmail, subject, html, text);
  } catch (error) {
    console.error('Failed to send appointment booking email:', error);
    return false;
  }
}

// Appointment Status Update Email Template (Confirmed, Completed, Cancelled)
export function getAppointmentStatusEmail(
  params: AppointmentBookingEmailParams,
  settings?: any
): { subject: string; html: string; text: string } {
  const storeName = settings?.storeName || 'SalonNext';
  const currencyCode = settings?.currency || 'USD';
  const symbol = getCurrencySymbol(currencyCode);

  const status = (params.status || 'confirmed').toLowerCase();
  const isCompleted = status === 'completed';
  const isConfirmed = status === 'confirmed';
  const isCancelled = status === 'cancelled';

  let statusLabel = 'Confirmed';
  let statusColor = '#16a34a';
  let headerGradient = 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)';
  let headline = 'Appointment Confirmed!';
  let subheadline = `Your appointment with ${storeName} has been confirmed.`;

  if (isCompleted) {
    statusLabel = 'Completed';
    statusColor = '#2563eb';
    headerGradient = 'linear-gradient(135deg, #1e40af 0%, #0284c7 100%)';
    headline = 'Thank You for Visiting Us!';
    subheadline = `Your appointment has been completed. We hope you loved your service today!`;
  } else if (isCancelled) {
    statusLabel = 'Cancelled';
    statusColor = '#dc2626';
    headerGradient = 'linear-gradient(135deg, #991b1b 0%, #ef4444 100%)';
    headline = 'Appointment Cancelled';
    subheadline = `Your appointment scheduled with ${storeName} has been cancelled.`;
  }

  const dateObj = new Date(params.date);
  const dateStr = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : String(params.date);

  const timeDisplay = params.endTime ? `${params.startTime} - ${params.endTime}` : params.startTime;

  let subject = `Appointment Confirmed: ${dateStr} at ${params.startTime} - ${storeName}`;
  if (isCompleted) {
    subject = `Appointment Completed: Thank you for visiting ${storeName}!`;
  } else if (isCancelled) {
    subject = `Appointment Cancelled - ${storeName}`;
  }

  const servicesListText = (params.services || [])
    .map(
      (s) =>
        `- ${s.name}${s.duration ? ` (${s.duration} min)` : ''}${
          s.price !== undefined ? ` - ${symbol}${Number(s.price).toFixed(2)}` : ''
        }`
    )
    .join('\n');

  const servicesListHtml = (params.services || [])
    .map(
      (s) => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b;">
          <strong>${s.name}</strong>
          ${s.duration ? `<span style="font-size: 12px; color: #64748b; margin-left: 6px;">(${s.duration} min)</span>` : ''}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b; text-align: right; font-weight: 600;">
          ${s.price !== undefined ? `${symbol}${Number(s.price).toFixed(2)}` : ''}
        </td>
      </tr>
    `
    )
    .join('');

  const text = isCompleted
    ? `Hi ${params.customerName},\n\nThank you for choosing ${storeName}! Your appointment today has been completed. We truly appreciate your visit and hope you loved your experience.\n\nVisit Details:\n- Date: ${dateStr}\n- Specialist: ${params.staffName}\n- Status: Completed\n\nServices Received:\n${servicesListText}\n${
        params.totalAmount !== undefined ? `\nTotal: ${symbol}${params.totalAmount.toFixed(2)}\n` : ''
      }\nWe look forward to pampering you again soon!\n\nBest regards,\n${storeName}\n${
        settings?.phone ? `Phone: ${settings.phone}\n` : ''
      }${settings?.address ? `Location: ${settings.address}\n` : ''}`
    : `Hi ${params.customerName},\n\n${subheadline}\n\nAppointment Details:\n- Date: ${dateStr}\n- Time: ${timeDisplay}\n- Specialist: ${params.staffName}\n- Status: ${statusLabel}\n\nServices:\n${servicesListText}\n${
        params.totalAmount !== undefined ? `\nTotal: ${symbol}${params.totalAmount.toFixed(2)}\n` : ''
      }${params.notes ? `\nNotes: ${params.notes}\n` : ''}\n${isConfirmed ? 'Please arrive 5-10 minutes prior to your appointment time.\n\n' : ''}Best regards,\n${storeName}\n${
        settings?.phone ? `Phone: ${settings.phone}\n` : ''
      }${settings?.address ? `Location: ${settings.address}\n` : ''}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
        .wrapper { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background: ${headerGradient}; color: #ffffff; padding: 32px 24px; text-align: center; }
        .content { padding: 32px 28px; }
        .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin: 20px 0; }
        .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; color: #ffffff; background-color: ${statusColor}; text-transform: uppercase; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; padding: 20px; font-size: 13px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1 style="margin: 0; font-size: 24px; font-weight: 700;">${storeName}</h1>
          <p style="margin: 8px 0 0 0; opacity: 0.9; font-size: 15px;">${headline}</p>
        </div>
        <div class="content">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <p style="margin: 0; font-size: 16px;">Dear <strong>${params.customerName}</strong>,</p>
            <span class="badge">${statusLabel}</span>
          </div>

          <p style="color: #475569; margin-top: 0; font-size: 15px;">
            ${subheadline}
          </p>

          <div class="card">
            <h3 style="margin: 0 0 14px 0; font-size: 14px; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">Appointment Summary</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">📅 Date:</td>
                <td style="padding: 8px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${dateStr}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">⏰ Time:</td>
                <td style="padding: 8px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${timeDisplay}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">💇 Specialist:</td>
                <td style="padding: 8px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${params.staffName}</td>
              </tr>
              ${settings?.address ? `
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">📍 Location:</td>
                <td style="padding: 8px 0; text-align: right; color: #0f172a; font-size: 14px; font-weight: 600;">${settings.address}</td>
              </tr>
              ` : ''}
            </table>
          </div>

          <h3 style="margin: 20px 0 10px 0; font-size: 14px; color: #1e293b;">${isCompleted ? 'Services Provided' : 'Services Reserved'}</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <thead>
              <tr style="background: #f8fafc;">
                <th style="padding: 10px 12px; text-align: left; font-size: 12px; color: #64748b; text-transform: uppercase;">Service</th>
                <th style="padding: 10px 12px; text-align: right; font-size: 12px; color: #64748b; text-transform: uppercase;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${servicesListHtml}
            </tbody>
          </table>

          ${params.totalAmount !== undefined ? `
          <div style="text-align: right; margin-bottom: 20px; font-size: 15px; font-weight: 700; color: #0f172a;">
            Total: ${symbol}${params.totalAmount.toFixed(2)}
          </div>
          ` : ''}

          ${isCompleted ? `
          <div style="margin-top: 24px; padding: 16px; background: #f0fdf4; border-radius: 8px; font-size: 13px; color: #166534; text-align: center;">
            <p style="margin: 0; font-weight: 600; font-size: 14px;">✨ Thank you for choosing us! We hope to see you again soon.</p>
          </div>
          ` : isConfirmed ? `
          <div style="margin-top: 24px; padding: 16px; background: #eff6ff; border-radius: 8px; font-size: 13px; color: #1e40af;">
            <p style="margin: 0 0 6px 0; font-weight: 700;">📌 Helpful Information</p>
            <p style="margin: 0 0 4px 0;">• Please arrive 5–10 minutes before your scheduled appointment time.</p>
            <p style="margin: 0;">• Need to reschedule or cancel? Please contact us as soon as possible${settings?.phone ? ` at <strong>${settings.phone}</strong>` : ''}.</p>
          </div>
          ` : ''}
        </div>
        <div class="footer">
          <p style="margin: 0; font-weight: 600; color: #64748b;">${storeName}</p>
          ${settings?.phone ? `<p style="margin: 4px 0 0 0; font-size: 12px;">Tel: ${settings.phone}</p>` : ''}
          ${settings?.address ? `<p style="margin: 2px 0 0 0; font-size: 12px;">${settings.address}</p>` : ''}
          <p style="font-size: 11px; margin-top: 12px;">Automated Status Notification • ${storeName}</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, html, text };
}

export async function sendAppointmentStatusEmail(params: AppointmentBookingEmailParams): Promise<boolean> {
  try {
    if (!params.customerEmail) {
      console.log('No email for appointment customer. Skipping status update email.');
      return false;
    }
    const settings = await getSettings();
    const { subject, html, text } = getAppointmentStatusEmail(params, settings);
    return await sendEmail(params.customerEmail, subject, html, text);
  } catch (error) {
    console.error('Failed to send appointment status email:', error);
    return false;
  }
}

// Order Confirmation Email Template (For Website Checkout with Product Purchases)
export function getOrderConfirmationEmail(
  params: OrderConfirmationEmailParams,
  settings?: any
): { subject: string; html: string; text: string } {
  const storeName = settings?.storeName || 'SalonNext';
  const currencyCode = settings?.currency || 'USD';
  const symbol = getCurrencySymbol(currencyCode);

  const dateObj = params.orderDate ? new Date(params.orderDate) : new Date();
  const dateStr = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleDateString();

  const subject = `Order Confirmed: ${params.invoiceNumber} - ${storeName}`;

  const itemsHtml = params.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b;">
          <strong>${item.name}</strong>
          ${item.itemModel ? `<span style="font-size: 11px; color: #64748b; margin-left: 6px; padding: 2px 6px; background: #f1f5f9; border-radius: 4px;">${item.itemModel}</span>` : ''}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #475569; text-align: center;">
          ${item.quantity}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #475569; text-align: right;">
          ${symbol}${Number(item.price || 0).toFixed(2)}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b; font-weight: 600; text-align: right;">
          ${symbol}${Number(item.total || item.price * item.quantity).toFixed(2)}
        </td>
      </tr>
    `
    )
    .join('');

  const itemsText = params.items
    .map((i) => `- ${i.name} x ${i.quantity} @ ${symbol}${Number(i.price).toFixed(2)} = ${symbol}${Number(i.total).toFixed(2)}`)
    .join('\n');

  const shippingDisplay = params.shippingFee && params.shippingFee > 0 ? `${symbol}${params.shippingFee.toFixed(2)}` : 'FREE';

  const text = `Hi ${params.customerName},\n\nThank you for your order from ${storeName}! We have received your order and are processing it.\n\nOrder Details:\nOrder Number: ${params.invoiceNumber}\nDate: ${dateStr}\nPayment Method: ${params.paymentMethod || 'Cash on Delivery (COD)'}\nDelivery Address: ${params.shippingAddress}\nContact Phone: ${params.customerPhone}\n\nItems:\n${itemsText}\n\nSubtotal: ${symbol}${params.subtotal.toFixed(2)}\nShipping: ${shippingDisplay}\nTax: ${symbol}${(params.tax || 0).toFixed(2)}\nTotal Amount: ${symbol}${params.totalAmount.toFixed(2)}\n\n${params.notes ? `Order Notes: ${params.notes}\n\n` : ''}${settings?.receiptFooter || 'Thank you for shopping with us!'}\n\n${storeName}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
        .wrapper { max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: #ffffff; padding: 32px 24px; text-align: center; }
        .content { padding: 32px 28px; }
        .info-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; margin: 20px 0; }
        .table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .table th { background: #f8fafc; padding: 10px 12px; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: 700; border-bottom: 2px solid #e2e8f0; }
        .totals-table { width: 100%; max-width: 320px; margin-left: auto; margin-top: 16px; border-collapse: collapse; }
        .totals-table td { padding: 6px 0; font-size: 14px; }
        .totals-total { font-size: 16px; font-weight: 700; color: #0f172a; border-top: 2px solid #e2e8f0; padding-top: 10px !important; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; padding: 20px; font-size: 13px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1 style="margin: 0; font-size: 24px;">${storeName}</h1>
          <p style="margin: 6px 0 0 0; opacity: 0.95; font-size: 14px;">🛍️ Order Confirmed</p>
        </div>
        <div class="content">
          <p style="font-size: 16px; margin-top: 0;">Hi <strong>${params.customerName}</strong>,</p>
          <p style="color: #475569; font-size: 14px;">
            Thank you for your purchase! We have received your order and are packing your items for delivery.
          </p>

          <div class="info-card">
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 40%;">Order Number:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 700; text-align: right;">${params.invoiceNumber}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Order Date:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 600; text-align: right;">${dateStr}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Payment Method:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 600; text-align: right;">${params.paymentMethod || 'Cash on Delivery (COD)'}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Contact Phone:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 600; text-align: right;">${params.customerPhone}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600; vertical-align: top;">Delivery Address:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 600; text-align: right;">${params.shippingAddress}</td>
              </tr>
            </table>
          </div>

          <h3 style="margin: 20px 0 10px 0; font-size: 14px; color: #1e293b;">Items in Your Order</h3>
          <table class="table">
            <thead>
              <tr>
                <th style="text-align: left;">Product</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <table class="totals-table">
            <tr>
              <td style="color: #64748b;">Subtotal:</td>
              <td style="text-align: right; color: #1e293b; font-weight: 600;">${symbol}${params.subtotal.toFixed(2)}</td>
            </tr>
            <tr>
              <td style="color: #64748b;">Shipping Fee:</td>
              <td style="text-align: right; color: #16a34a; font-weight: 600;">${shippingDisplay}</td>
            </tr>
            ${params.tax && params.tax > 0 ? `
            <tr>
              <td style="color: #64748b;">Tax:</td>
              <td style="text-align: right; color: #1e293b; font-weight: 600;">${symbol}${params.tax.toFixed(2)}</td>
            </tr>
            ` : ''}
            <tr class="totals-total">
              <td style="font-weight: 700; color: #0f172a;">Total Due:</td>
              <td style="text-align: right; font-weight: 700; color: #0f172a;">${symbol}${params.totalAmount.toFixed(2)}</td>
            </tr>
          </table>

          ${params.notes ? `
          <div style="margin-top: 20px; padding: 12px; background: #f8fafc; border-left: 3px solid #10b981; border-radius: 4px; font-size: 13px; color: #475569;">
            <strong>Order Notes:</strong> ${params.notes}
          </div>
          ` : ''}

          <div style="margin-top: 28px; padding: 14px; background: #f0fdf4; border-radius: 8px; font-size: 13px; color: #166534; text-align: center;">
            🚚 Our delivery team will call you at <strong>${params.customerPhone}</strong> when your order is out for delivery.
          </div>
        </div>
        <div class="footer">
          <p style="margin: 0; font-weight: 600; color: #64748b;">${storeName}</p>
          ${settings?.phone ? `<p style="margin: 4px 0 0 0; font-size: 12px;">Tel: ${settings.phone}</p>` : ''}
          ${settings?.email ? `<p style="margin: 2px 0 0 0; font-size: 12px;">Email: ${settings.email}</p>` : ''}
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, html, text };
}

export async function sendOrderConfirmationEmail(params: OrderConfirmationEmailParams): Promise<boolean> {
  try {
    if (!params.customerEmail) {
      console.log('No email for checkout customer. Skipping order confirmation email.');
      return false;
    }
    const settings = await getSettings();
    const { subject, html, text } = getOrderConfirmationEmail(params, settings);
    return await sendEmail(params.customerEmail, subject, html, text);
  } catch (error) {
    console.error('Failed to send order confirmation email:', error);
    return false;
  }
}

// Send Test Email (for verifying SMTP settings)
export async function sendTestEmail(
  to: string,
  customConfig?: SmtpConfigOverrides
): Promise<{ success: boolean; message: string }> {
  try {
    const transporter = await getEmailTransporter(customConfig);
    if (!transporter) {
      return {
        success: false,
        message: 'SMTP credentials (host, user, and password) are not configured. Please fill them in.',
      };
    }

    // Verify transporter connection
    await transporter.verify();

    const settings = await getSettings();
    const fromEmail = await getFromEmail(settings, customConfig?.from);

    if (!fromEmail) {
      return {
        success: false,
        message: 'Could not determine a valid "From" address for SMTP.',
      };
    }

    const storeName = settings?.storeName || 'SalonNext';
    const info = await transporter.sendMail({
      from: fromEmail,
      to,
      subject: `SMTP Test Successful - ${storeName}`,
      text: `Hello,\n\nThis is a test email confirming that your SMTP email settings for ${storeName} are configured correctly and fully functional.\n\nTime: ${new Date().toISOString()}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #16a34a; margin-top: 0;">✓ SMTP Test Successful!</h2>
          <p style="color: #334155;">Your SMTP configuration for <strong>${storeName}</strong> is working properly.</p>
          <p style="color: #64748b; font-size: 13px;">Test sent on: ${new Date().toLocaleString()}</p>
        </div>
      `,
    });

    return {
      success: true,
      message: `Test email sent successfully to ${to} (Message ID: ${info.messageId})`,
    };
  } catch (error: any) {
    console.error('SMTP test email error:', error);
    return {
      success: false,
      message: error?.message || 'Failed to send test email',
    };
  }
}

// Appointment Reminder Templates
export function getAppointmentReminderSMS(
  customerName: string,
  staffName: string,
  date: string,
  time: string,
  salonName: string = 'Our Salon'
): string {
  return `Hi ${customerName}! Reminder: You have an appointment with ${staffName} at ${salonName} on ${date} at ${time}. See you soon!`;
}

export function getAppointmentReminderEmail(
  customerName: string,
  staffName: string,
  date: string,
  time: string,
  services: string[],
  salonName: string = 'Our Salon',
  salonPhone?: string,
  salonAddress?: string
): { subject: string; html: string; text: string } {
  const servicesList = services.join(', ');

  const subject = `Appointment Reminder - ${date}`;

  const text = `Hi ${customerName},\n\nThis is a friendly reminder about your upcoming appointment:\n\nDate: ${date}\nTime: ${time}\nStaff: ${staffName}\nServices: ${servicesList}\n\nWe look forward to seeing you!\n\nBest regards,\n${salonName}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
        .appointment-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .detail-row { display: flex; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
        .detail-label { font-weight: bold; width: 120px; color: #6b7280; }
        .detail-value { color: #111827; }
        .services { background: #eff6ff; padding: 15px; border-radius: 6px; margin: 15px 0; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="margin: 0;">Appointment Reminder</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">We're looking forward to seeing you!</p>
        </div>
        <div class="content">
          <p style="font-size: 16px;">Hi <strong>${customerName}</strong>,</p>
          <p>This is a friendly reminder about your upcoming appointment at <strong>${salonName}</strong>.</p>
          
          <div class="appointment-card">
            <h2 style="margin-top: 0; color: #1e3a8a;">Appointment Details</h2>
            <div class="detail-row">
              <div class="detail-label">📅 Date:</div>
              <div class="detail-value">${date}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">🕐 Time:</div>
              <div class="detail-value">${time}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">💇 Staff:</div>
              <div class="detail-value">${staffName}</div>
            </div>
            <div class="services">
              <strong>Services:</strong><br/>
              ${servicesList}
            </div>
          </div>
          
          ${salonPhone ? `<p><strong>Contact:</strong> ${salonPhone}</p>` : ''}
          ${salonAddress ? `<p><strong>Location:</strong> ${salonAddress}</p>` : ''}
          
          <p style="margin-top: 30px;">If you need to reschedule or cancel, please contact us as soon as possible.</p>
          <p>We look forward to seeing you!</p>
        </div>
        <div class="footer">
          <p>Best regards,<br/><strong>${salonName}</strong></p>
          <p style="font-size: 12px; color: #9ca3af;">This is an automated reminder. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, html, text };
}

// Verify configuration
export async function isEmailConfigured(): Promise<boolean> {
  const settings = await getSettings();

  const host = settings?.smtpHost || process.env.SMTP_HOST;
  const user = settings?.smtpUser || process.env.SMTP_USER;
  const pass = settings?.smtpPassword || process.env.SMTP_PASS || process.env.SMTP_PASSWORD;

  return !!(host && user && pass);
}

export async function isSMSConfigured(): Promise<boolean> {
  const settings = await getSettings();

  // Check database settings first
  if (settings?.smsEnabled && settings.twilioAccountSid && settings.twilioAuthToken && settings.twilioPhoneNumber) {
    return true;
  }

  // Fallback to environment variables
  return !!(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_PHONE_NUMBER
  );
}
