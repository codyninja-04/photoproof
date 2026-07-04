import type { EventType, WatermarkPosition } from './types';

// Photo bucket name in Supabase Storage. Originals, previews and thumbnails all
// live here under separate top level folders.
export const PHOTO_BUCKET = 'photos';

// Signed download URLs are short lived so a shared link cannot be scraped
// forever. One hour is comfortable for a client working through a gallery.
export const SIGNED_URL_TTL_SECONDS = 60 * 60;

// Cookie prefix used to remember that a client has cleared a gallery's
// password. Scoped per gallery id so unlocking one gallery never unlocks
// another.
export const GALLERY_UNLOCK_COOKIE_PREFIX = 'pp_unlock_';

export const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: 'wedding', label: 'Wedding' },
  { value: 'corporate', label: 'Corporate' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'family', label: 'Family' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'maternity', label: 'Maternity' },
  { value: 'birthday', label: 'Birthday' },
  { value: 'other', label: 'Other' },
];

export const WATERMARK_POSITIONS: { value: WatermarkPosition; label: string }[] = [
  { value: 'bottom_right', label: 'Bottom right' },
  { value: 'bottom_left', label: 'Bottom left' },
  { value: 'top_right', label: 'Top right' },
  { value: 'top_left', label: 'Top left' },
  { value: 'center', label: 'Center' },
];

// Free plan ceilings. Enforced softly in the UI and on upload so a free
// photographer knows when they have hit a limit rather than silently failing.
export const FREE_PLAN = {
  maxGalleries: 3,
  maxPhotos: 200,
  maxStorageBytes: 1024 * 1024 * 1024, // 1 GB
};
