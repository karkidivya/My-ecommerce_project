'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Link as LinkIcon, Loader2, X } from 'lucide-react';
import { cld } from '@/lib/image';

// Shrinks a phone photo (often 3–6 MB) to ≤1600px JPEG before upload, so it
// goes up quickly on mobile data. Cloudinary then serves tiny WebP/AVIF copies.
async function shrink(file: File, max = 1600): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob((b) => res(b ?? file), 'image/jpeg', 0.86));
  } catch {
    return file;
  }
}

export function ImageUploader({ name, initial = [] }: { name: string; initial?: string[] }) {
  const [images, setImages] = useState<string[]>(initial);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState('');
  const [paste, setPaste] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  const ready = !!cloud && !!preset;

  async function upload(files: FileList | null) {
    if (!files?.length || !ready) return;
    setError('');
    setBusy((b) => b + files.length);
    await Promise.all(
      [...files].map(async (file) => {
        try {
          const body = new FormData();
          body.append('file', await shrink(file));
          body.append('upload_preset', preset!);
          body.append('folder', 'pahiran/products');
          const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body });
          const json = await res.json();
          if (!res.ok) throw new Error(json?.error?.message || 'Upload failed');
          setImages((prev) => [...prev, json.secure_url as string]);
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Upload failed');
        } finally {
          setBusy((b) => b - 1);
        }
      })
    );
    if (fileRef.current) fileRef.current.value = '';
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    setImages(next);
  };

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(images)} />

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {images.map((url, i) => (
          <div key={url + i} className="relative aspect-[3/4] overflow-hidden rounded-sm border bg-secondary">
            <img src={cld(url, 240)} alt="" className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute left-1 top-1 rounded-sm bg-foreground px-1.5 py-0.5 text-[10px] text-background">Main</span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-foreground/60 p-1">
              <button type="button" onClick={() => move(i, i - 1)} className="grid h-7 w-7 place-items-center text-white" aria-label="Move left">
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setImages(images.filter((_, x) => x !== i))} className="grid h-7 w-7 place-items-center text-white" aria-label="Remove">
                <X className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => move(i, i + 1)} className="grid h-7 w-7 place-items-center text-white" aria-label="Move right">
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {ready && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-sm border border-dashed bg-card text-xs text-muted-foreground"
          >
            {busy > 0 ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            {busy > 0 ? `Uploading ${busy}…` : 'Add photos'}
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />

      {!ready && (
        <p className="rounded-sm border border-dashed bg-muted/40 p-3 text-xs text-muted-foreground">
          Photo upload needs <code>NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME</code> and <code>NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET</code>. You can paste image links below meanwhile.
        </p>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex gap-2">
        <div className="relative flex-1">
          <LinkIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="url"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (paste.trim()) setImages([...images, paste.trim()]);
                setPaste('');
              }
            }}
            placeholder="…or paste an image link"
            className="h-10 w-full rounded-sm border border-input bg-card pl-9 pr-3 text-sm focus-visible:outline-none"
          />
        </div>
        <button
          type="button"
          disabled={!paste.trim()}
          onClick={() => {
            setImages([...images, paste.trim()]);
            setPaste('');
          }}
          className="rounded-sm border bg-card px-3 text-sm disabled:opacity-50"
        >
          Add
        </button>
      </div>
      <p className="text-xs text-muted-foreground">First photo is the main one. Use the arrows to reorder.</p>
    </div>
  );
}
