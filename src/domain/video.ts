export type Video = { kind: 'embed' | 'file'; src: string };

/** Aceita só YouTube, Vimeo ou um arquivo de vídeo em https. Qualquer outra coisa vira null. */
export function parseVideo(raw: string): Video | null {
  let url: URL;
  try { url = new URL(raw.trim()); } catch { return null; }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^(www|m)\./, '');
  if (host === 'youtube.com' || host === 'youtu.be') {
    const id = host === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') ?? '';
    return /^[\w-]{11}$/.test(id) ? { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (host === 'vimeo.com') {
    const id = url.pathname.split('/')[1] ?? '';
    return /^\d+$/.test(id) ? { kind: 'embed', src: `https://player.vimeo.com/video/${id}` } : null;
  }
  return /\.(mp4|webm)$/i.test(url.pathname) ? { kind: 'file', src: url.href } : null;
}
