'use client';

import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

type Status = 'pending' | 'uploading' | 'done' | 'error';

interface Item {
  id: string;
  name: string;
  status: Status;
  progress: number;
}

// Drag and drop uploader. Files are sent one at a time so we get honest
// per-file progress and one failure never sinks the whole batch. The server
// route does the resize work, then we refresh so the new photos appear.
export default function PhotoUploader({ galleryId }: { galleryId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const uploadOne = useCallback(
    (file: File, id: string) =>
      new Promise<void>((resolve) => {
        const form = new FormData();
        form.append('photos', file);
        form.append('galleryId', galleryId);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/photos/upload');
        xhr.upload.onprogress = (e) => {
          if (!e.lengthComputable) return;
          const progress = Math.round((e.loaded / e.total) * 100);
          setItems((prev) =>
            prev.map((it) =>
              it.id === id ? { ...it, status: 'uploading', progress } : it
            )
          );
        };
        xhr.onload = () => {
          const ok = xhr.status >= 200 && xhr.status < 300;
          setItems((prev) =>
            prev.map((it) =>
              it.id === id
                ? { ...it, status: ok ? 'done' : 'error', progress: 100 }
                : it
            )
          );
          resolve();
        };
        xhr.onerror = () => {
          setItems((prev) =>
            prev.map((it) =>
              it.id === id ? { ...it, status: 'error', progress: 100 } : it
            )
          );
          resolve();
        };
        xhr.send(form);
      }),
    [galleryId]
  );

  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const files = Array.from(fileList).filter((f) =>
        f.type.startsWith('image/')
      );
      if (files.length === 0) return;

      const newItems: Item[] = files.map((f) => ({
        id: crypto.randomUUID(),
        name: f.name,
        status: 'pending',
        progress: 0,
      }));
      setItems((prev) => [...prev, ...newItems]);
      setBusy(true);

      for (let i = 0; i < files.length; i++) {
        await uploadOne(files[i], newItems[i].id);
      }

      setBusy(false);
      router.refresh();
    },
    [router, uploadOne]
  );

  const doneCount = items.filter((i) => i.status === 'done').length;
  const total = items.length;

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-16 text-center transition ${
          dragging
            ? 'border-accent bg-accent/5'
            : 'border-border bg-surface hover:border-muted'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className="text-4xl">📷</div>
        <p className="mt-4 font-serif text-xl text-ink">
          Drop your photos here
        </p>
        <p className="mt-1 text-sm text-muted">
          or click to select. JPEGs, PNGs and HEICs welcome.
        </p>
      </div>

      {total > 0 && (
        <div className="mt-4 rounded-xl border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="text-ink">
              {busy
                ? `Uploading ${doneCount} of ${total} photos…`
                : `Uploaded ${doneCount} of ${total} photos`}
            </span>
            {!busy && (
              <button
                onClick={() => setItems([])}
                className="text-muted hover:text-ink"
              >
                Clear
              </button>
            )}
          </div>
          <div className="max-h-48 space-y-2 overflow-y-auto">
            {items.map((it) => (
              <div key={it.id} className="flex items-center gap-3 text-xs">
                <span className="w-40 truncate text-muted">{it.name}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-background">
                  <div
                    className={`h-full transition-all ${
                      it.status === 'error' ? 'bg-favorite' : 'bg-accent'
                    }`}
                    style={{ width: `${it.progress}%` }}
                  />
                </div>
                <span className="w-12 text-right text-muted">
                  {it.status === 'error'
                    ? 'Failed'
                    : it.status === 'done'
                      ? 'Done'
                      : `${it.progress}%`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
