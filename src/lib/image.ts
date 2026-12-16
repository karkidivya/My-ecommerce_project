// Cloudinary URLs get on-the-fly transforms: modern format (WebP/AVIF),
// automatic quality, and a width cap. A 4 MB phone photo becomes ~40 KB.
// Non-Cloudinary URLs pass through unchanged.

const UPLOAD = '/image/upload/';

export function cld(url: string, width: number, extra = ''): string {
  if (!url.includes('res.cloudinary.com') || !url.includes(UPLOAD)) return url;
  const t = ['f_auto', 'q_auto:eco', `w_${width}`, 'c_limit', extra].filter(Boolean).join(',');
  return url.replace(UPLOAD, `${UPLOAD}${t}/`);
}

export function cldSrcSet(url: string, widths: number[]): string | undefined {
  if (!url.includes('res.cloudinary.com')) return undefined;
  return widths.map((w) => `${cld(url, w)} ${w}w`).join(', ');
}
