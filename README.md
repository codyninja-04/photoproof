# PhotoProof

A client gallery delivery platform for Singapore event and wedding photographers.
After a shoot, upload your edited photos to a branded gallery, send the client a
password protected link, and let them download their selects, favourite the shots
they love, and leave notes, all in one place. No more expiring WeTransfer links,
confusing Drive folders, or photos over WhatsApp at 2am.

## Stack

- Next.js 14 (App Router) with TypeScript in strict mode
- Supabase for Postgres, Auth (photographers) and Storage (photo files)
- `sharp` for on-upload preview and thumbnail generation plus optional watermarks
- Resend for the gallery delivery email
- Tailwind CSS and Framer Motion for the gallery experience
- JSZip for "download all"

Photographers sign in with Supabase Auth. Clients need no account: every gallery
is reached through a random access token, optionally behind a password, and all
client actions (views, favourites, comments, downloads) are authorised by that
token through a service-role client rather than by a logged in user.

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project, then run `supabase/schema.sql` in the SQL editor.

3. Create a **private** storage bucket named `photos`
   (Storage → New bucket → leave "Public bucket" unchecked). Originals, previews
   and thumbnails all live in this one bucket under separate folders, and are
   served to clients through short lived signed URLs.

4. Copy `.env.local.example` to `.env.local` and fill in:

   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
     `SUPABASE_SERVICE_ROLE_KEY` from Project Settings → API
   - `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (a verified sender)
   - `NEXT_PUBLIC_APP_URL` (e.g. `http://localhost:3000` in development)

5. Run the dev server:

   ```bash
   npm run dev
   ```

## How it fits together

- `app/(app)` — the photographer dashboard: gallery list, upload, settings, and
  the per-gallery manage screen. Guarded by auth and RLS.
- `app/gallery/[token]` — the public client gallery: hero, masonry grid,
  lightbox with favourite / comment / download, and a "download all" zip.
- `app/api/photos/upload` — multipart upload that resizes each photo to a 2000px
  preview and a 400px thumbnail, watermarks the preview if enabled, and stores
  all three.
- `app/api/gallery/[token]/*` — the account-free client actions: password check,
  favourite, comment, view tracking, and the zip download.
- `lib/gallery-access.ts` — token lookup, password hashing/verification, and the
  per-gallery unlock cookie.

## Plans

- **Free**: 3 galleries, 200 photos, 1 GB storage, basic gallery.
- **Pro** ($25/month): unlimited galleries, 50 GB storage, watermarking, custom
  branding, password protection, download analytics, gallery expiry settings.

The free-plan ceilings are enforced softly on gallery creation and photo upload.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run typecheck` — TypeScript, no emit
- `npm run lint` — Next lint
