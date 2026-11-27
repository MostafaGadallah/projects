export interface OrderNotificationData {
  orderId: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  shippingAddress: string;
  itemCount: number;
  placedAt: Date;
}

export abstract class NotificationService {
  abstract sendOrderConfirmation(data: OrderNotificationData): Promise<boolean>;
}

export class DevelopmentNotificationService extends NotificationService {
  async sendOrderConfirmation(data: OrderNotificationData): Promise<boolean> {
    console.log('\n==================================================');
    console.log('📧 [NOTIFICATION SERVICE] ORDER CONFIRMATION SENT');
    console.log('==================================================');
    console.log(`To: ${data.customerName} <${data.customerEmail}>`);
    console.log(`Order ID: #${data.orderId}`);
    console.log(`Total Amount: $${data.totalAmount}`);
    console.log(`Item Count: ${data.itemCount} items`);
    console.log(`Shipping Address: ${data.shippingAddress}`);
    console.log(`Date: ${data.placedAt.toISOString()}`);
    console.log('==================================================\n');
    return true;
  }
}

export const notificationService = new DevelopmentNotificationService();

/**
 * PRODUCTION EMAIL NOTIFICATION ADAPTER DOCUMENTATION:
 * 
 * To integrate SendGrid / SMTP / AWS SES in production:
 * 
 * 1. SendGrid Adapter:
 *    import sgMail from '@sendgrid/mail';
 *    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
 *    await sgMail.send({ to: data.customerEmail, from: 'orders@apexstore.com', templateId: '...', ... });
 * 
 * 2. Nodemailer (SMTP) Adapter:
 *    import nodemailer from 'nodemailer';
 *    const transporter = nodemailer.createTransport({ host: ..., auth: ... });
 *    await transporter.sendMail({ from: ..., to: data.customerEmail, subject: `Order #${data.orderId} Confirmed`, html: ... });
 */
