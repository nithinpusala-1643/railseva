import { config } from '../config';
import type { Repository } from '../repo/types';
import type { NotificationRecord } from '../types';
import { newId } from '../lib/utils';

type NotificationType = NotificationRecord['type'];

/**
 * Email + SMS delivery.
 *
 * In demo mode both adapters print to the API console — nothing leaves the
 * machine. Wire SMTP / MSG91 by setting EMAIL_PROVIDER / SMS_PROVIDER and the
 * matching credentials; the call sites do not change.
 */
export interface MessageResult {
  channel: 'email' | 'sms';
  provider: string;
  delivered: boolean;
  preview: string;
  error?: string;
}

export async function sendEmail(to: string, subject: string, body: string): Promise<MessageResult> {
  const provider = config.notifications.emailProvider;
  const preview = `To: ${to}\nSubject: ${subject}\n\n${body}`;
  if (provider === 'console' || provider === 'mock') {
    console.log(`\n[RailSeva email:${provider}] ${preview}\n`);
    return { channel: 'email', provider, delivered: true, preview };
  }
  if (provider === 'smtp') {
    if (!config.notifications.smtp.host) {
      return { channel: 'email', provider, delivered: false, preview, error: 'SMTP_HOST is not configured' };
    }
    // Plug nodemailer here: it is deliberately not a dependency of the demo.
    console.log(`[RailSeva email:smtp] queued for ${to} via ${config.notifications.smtp.host}`);
    return { channel: 'email', provider, delivered: false, preview, error: 'SMTP transport not installed in this build' };
  }
  return { channel: 'email', provider, delivered: false, preview, error: `Unknown EMAIL_PROVIDER "${provider}"` };
}

export async function sendSms(to: string, body: string): Promise<MessageResult> {
  const provider = config.notifications.smsProvider;
  const preview = `To: ${to}\n${body}`;
  if (provider === 'console' || provider === 'mock') {
    console.log(`\n[RailSeva sms:${provider}] ${preview}\n`);
    return { channel: 'sms', provider, delivered: true, preview };
  }
  if (provider === 'msg91') {
    if (!config.notifications.msg91.authKey) {
      return { channel: 'sms', provider, delivered: false, preview, error: 'MSG91_AUTH_KEY is not configured' };
    }
    return { channel: 'sms', provider, delivered: false, preview, error: 'MSG91 transport not installed in this build' };
  }
  return { channel: 'sms', provider, delivered: false, preview, error: `Unknown SMS_PROVIDER "${provider}"` };
}

export async function notify(
  repo: Repository,
  userId: string,
  title: string,
  body: string,
  type: NotificationType = 'INFO',
): Promise<NotificationRecord> {
  return repo.createNotification({
    id: newId('ntf-'),
    userId,
    title,
    body,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export async function sendOtp(to: string, channel: 'email' | 'sms', code: string): Promise<MessageResult> {
  const body = `Your RailSeva verification code is ${code}. It expires in 10 minutes.`;
  return channel === 'email' ? sendEmail(to, 'RailSeva verification code', body) : sendSms(to, body);
}
