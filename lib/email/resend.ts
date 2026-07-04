import { Resend } from 'resend';

// Single shared Resend client. Guarded so that a missing key surfaces a clear
// error at send time rather than a confusing undefined later.
let client: Resend | null = null;

export function getResend(): Resend {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not set');
  }
  if (!client) {
    client = new Resend(process.env.RESEND_API_KEY);
  }
  return client;
}
