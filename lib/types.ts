// Shared row shapes, kept in step with supabase/schema.sql. These are hand
// written rather than generated so the app has one readable place to look up
// what a gallery or a photo actually contains.

export type EventType =
  | 'wedding'
  | 'corporate'
  | 'portrait'
  | 'family'
  | 'commercial'
  | 'maternity'
  | 'birthday'
  | 'other';

export type GalleryStatus = 'draft' | 'sent' | 'viewed' | 'archived';

export type WatermarkPosition =
  | 'bottom_right'
  | 'bottom_left'
  | 'top_right'
  | 'top_left'
  | 'center';

export interface Photographer {
  user_id: string;
  updated_at: string;
  studio_name: string | null;
  display_name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  logo_url: string | null;
  brand_color: string;
  watermark_enabled: boolean;
  watermark_text: string | null;
  watermark_position: WatermarkPosition;
  default_gallery_expiry_days: number;
  default_download_enabled: boolean;
}

export interface Gallery {
  id: string;
  photographer_id: string;
  created_at: string;
  updated_at: string;
  title: string;
  event_date: string | null;
  event_type: EventType | null;
  description: string | null;
  client_name: string;
  client_email: string | null;
  access_token: string;
  password_hash: string | null;
  download_enabled: boolean;
  download_original: boolean;
  comments_enabled: boolean;
  watermark_override: boolean | null;
  expires_at: string | null;
  view_count: number;
  download_count: number;
  photo_count: number;
  status: GalleryStatus;
}

export interface Photo {
  id: string;
  gallery_id: string;
  photographer_id: string;
  uploaded_at: string;
  original_path: string;
  preview_path: string;
  thumbnail_path: string;
  filename: string;
  file_size_bytes: number | null;
  width: number | null;
  height: number | null;
  taken_at: string | null;
  sort_order: number;
  is_cover: boolean;
  favorite_count: number;
}

export interface PhotoComment {
  id: string;
  photo_id: string;
  gallery_id: string;
  created_at: string;
  author_name: string;
  comment: string;
  is_resolved: boolean;
}

export interface PhotoFavorite {
  id: string;
  photo_id: string;
  gallery_id: string;
  session_id: string;
  created_at: string;
}
