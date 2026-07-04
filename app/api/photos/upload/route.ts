import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { createClient } from '@/lib/supabase/server';
import { PHOTO_BUCKET, FREE_PLAN } from '@/lib/constants';
import type { WatermarkPosition } from '@/lib/types';

export const runtime = 'nodejs';
// Uploads can be large, so give the resize work room to breathe.
export const maxDuration = 60;

// Builds an SVG watermark sized to the image and positioned per the
// photographer's preference. Returned as a buffer sharp can composite.
function watermarkSvg(
  text: string,
  width: number,
  height: number,
  position: WatermarkPosition
): Buffer {
  const fontSize = Math.max(16, Math.round(width * 0.03));
  const pad = Math.round(fontSize * 0.8);

  let x = width - pad;
  let y = height - pad;
  let anchor = 'end';
  if (position === 'bottom_left') {
    x = pad;
    anchor = 'start';
  } else if (position === 'top_right') {
    y = pad + fontSize;
  } else if (position === 'top_left') {
    x = pad;
    y = pad + fontSize;
    anchor = 'start';
  } else if (position === 'center') {
    x = width / 2;
    y = height / 2;
    anchor = 'middle';
  }

  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${fontSize}"
        fill="white" fill-opacity="0.55" text-anchor="${anchor}"
        style="paint-order: stroke; stroke: rgba(0,0,0,0.35); stroke-width: ${Math.max(
          1,
          Math.round(fontSize * 0.04)
        )}px;">${text.replace(/[<>&]/g, '')}</text>
    </svg>`;
  return Buffer.from(svg);
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await request.formData();
  const files = formData.getAll('photos') as File[];
  const galleryId = formData.get('galleryId') as string;

  if (!galleryId || files.length === 0) {
    return NextResponse.json({ error: 'Missing gallery or files' }, { status: 400 });
  }

  // Confirm the gallery is this photographer's, and pull the watermark context.
  const { data: gallery } = await supabase
    .from('galleries')
    .select('id, watermark_override')
    .eq('id', galleryId)
    .eq('photographer_id', user.id)
    .maybeSingle();
  if (!gallery) {
    return NextResponse.json({ error: 'Gallery not found' }, { status: 404 });
  }

  const { data: profile } = await supabase
    .from('photographers')
    .select('studio_name, display_name, watermark_enabled, watermark_text, watermark_position')
    .eq('user_id', user.id)
    .maybeSingle();

  const watermarkOn =
    gallery.watermark_override !== null && gallery.watermark_override !== undefined
      ? gallery.watermark_override
      : profile?.watermark_enabled ?? false;
  const watermarkText =
    profile?.watermark_text || profile?.studio_name || profile?.display_name || '';

  // Free plan photo ceiling across all of the photographer's galleries.
  const { count: existingCount } = await supabase
    .from('photos')
    .select('id', { count: 'exact', head: true })
    .eq('photographer_id', user.id);
  let remaining = FREE_PLAN.maxPhotos - (existingCount ?? 0);

  // Continue numbering sort_order after whatever is already in this gallery.
  const { data: last } = await supabase
    .from('photos')
    .select('sort_order')
    .eq('gallery_id', galleryId)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();
  let nextOrder = (last?.sort_order ?? -1) + 1;

  const results = [];

  for (const file of files) {
    if (remaining <= 0) break;

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileId = crypto.randomUUID();
    const basePath = `${user.id}/${galleryId}/${fileId}`;

    let metadata;
    try {
      metadata = await sharp(buffer).metadata();
    } catch {
      continue; // Not a decodable image, skip it.
    }

    // Preview: max 2000px, optional watermark composited on top.
    let previewPipeline = sharp(buffer)
      .rotate()
      .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true });

    if (watermarkOn && watermarkText) {
      const resized = await previewPipeline.toBuffer();
      const meta = await sharp(resized).metadata();
      const overlay = watermarkSvg(
        watermarkText,
        meta.width ?? 2000,
        meta.height ?? 2000,
        (profile?.watermark_position as WatermarkPosition) ?? 'bottom_right'
      );
      previewPipeline = sharp(resized).composite([{ input: overlay }]);
    }

    const previewBuffer = await previewPipeline
      .jpeg({ quality: 85, progressive: true })
      .toBuffer();

    const thumbBuffer = await sharp(buffer)
      .rotate()
      .resize(400, 400, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 75 })
      .toBuffer();

    const [origUpload, previewUpload, thumbUpload] = await Promise.all([
      supabase.storage
        .from(PHOTO_BUCKET)
        .upload(`originals/${basePath}.jpg`, buffer, { contentType: 'image/jpeg' }),
      supabase.storage
        .from(PHOTO_BUCKET)
        .upload(`previews/${basePath}.jpg`, previewBuffer, { contentType: 'image/jpeg' }),
      supabase.storage
        .from(PHOTO_BUCKET)
        .upload(`thumbnails/${basePath}.jpg`, thumbBuffer, { contentType: 'image/jpeg' }),
    ]);

    if (origUpload.error || previewUpload.error || thumbUpload.error) {
      console.error('Upload failed', {
        orig: origUpload.error,
        preview: previewUpload.error,
        thumb: thumbUpload.error,
      });
      continue;
    }

    const { data: photo } = await supabase
      .from('photos')
      .insert({
        gallery_id: galleryId,
        photographer_id: user.id,
        filename: file.name,
        original_path: origUpload.data.path,
        preview_path: previewUpload.data.path,
        thumbnail_path: thumbUpload.data.path,
        file_size_bytes: file.size,
        width: metadata.width,
        height: metadata.height,
        sort_order: nextOrder,
      })
      .select()
      .single();

    if (photo) {
      results.push(photo);
      nextOrder += 1;
      remaining -= 1;
    }
  }

  // Refresh the gallery's photo count from the source of truth.
  const { count } = await supabase
    .from('photos')
    .select('id', { count: 'exact', head: true })
    .eq('gallery_id', galleryId);

  await supabase
    .from('galleries')
    .update({ photo_count: count ?? 0, updated_at: new Date().toISOString() })
    .eq('id', galleryId)
    .eq('photographer_id', user.id);

  return NextResponse.json({ data: results, uploaded: results.length });
}
