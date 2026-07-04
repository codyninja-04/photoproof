import { getResend } from './resend';

interface SendGalleryParams {
  clientName: string;
  clientEmail: string;
  galleryTitle: string;
  eventDate: string;
  galleryUrl: string;
  photographerName: string;
  studioName: string | null;
  logoUrl: string | null;
  photoCount: number;
  expiresAt: string | null;
  password: string | null;
}

// The one email PhotoProof sends: the gallery is ready link that lands in the
// client's inbox after a shoot. Deliberately warm and plain, as if the
// photographer wrote it themselves.
export async function sendGalleryLink(params: SendGalleryParams) {
  const from = `${params.studioName || params.photographerName} <${
    process.env.RESEND_FROM_EMAIL || 'noreply@photoproof.app'
  }>`;

  const expiryLine = params.expiresAt
    ? `<p style="font-size: 13px; color: #9CA3AF;">Your gallery stays online until ${new Date(
        params.expiresAt
      ).toLocaleDateString('en-SG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })}, so do save any favourites before then.</p>`
    : '';

  const passwordLine = params.password
    ? `<p style="color: #374151; line-height: 1.7;">Your gallery is private. When it asks for a password, enter <strong>${params.password}</strong>.</p>`
    : '';

  const header = params.logoUrl
    ? `<img src="${params.logoUrl}" alt="${params.studioName || params.photographerName}" style="height: 48px; margin-bottom: 32px;">`
    : `<h2 style="margin-bottom: 32px; color: #111827;">${params.studioName || params.photographerName}</h2>`;

  return getResend().emails.send({
    from,
    to: params.clientEmail,
    subject: `Your ${params.galleryTitle} photos are ready`,
    html: `
<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 24px; background: #F9FAFB;">
  <div style="background: white; border-radius: 12px; padding: 40px; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
    ${header}

    <h1 style="font-size: 22px; color: #111827; margin: 0 0 8px;">Your photos are ready, ${params.clientName}</h1>
    <p style="color: #6B7280; margin: 0 0 24px;">${params.galleryTitle} &middot; ${params.eventDate}</p>

    <p style="color: #374151; line-height: 1.7;">I have finished editing your ${params.photoCount} photos and they are ready to view. Tap the button below to open your private gallery, where you can favourite the ones you love, leave a note on any shot, and download your selects.</p>

    ${passwordLine}

    <a href="${params.galleryUrl}" style="display: block; background: #111827; color: white; text-align: center; padding: 16px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 28px 0;">View your photos</a>

    ${expiryLine}

    <p style="font-size: 13px; color: #9CA3AF; margin-top: 24px;">Having trouble with the button? Copy and paste this link into your browser: <br>${params.galleryUrl}</p>
  </div>
</body>
</html>`,
  });
}
