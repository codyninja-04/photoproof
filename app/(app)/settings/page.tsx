import { getOrCreatePhotographer } from '@/lib/photographer';
import { updateProfile } from '../actions';
import { WATERMARK_POSITIONS } from '@/lib/constants';
import SettingsForm from '@/components/dashboard/SettingsForm';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const photographer = await getOrCreatePhotographer();
  if (!photographer) return null;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-serif text-3xl">Studio settings</h1>
      <p className="mt-1 text-sm text-muted">
        Your branding and defaults. These appear on your galleries and the emails
        your clients receive.
      </p>
      <SettingsForm
        photographer={photographer}
        action={updateProfile}
        watermarkPositions={WATERMARK_POSITIONS}
      />
    </div>
  );
}
