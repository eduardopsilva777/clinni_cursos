// Tempo e salto em vídeos incorporados, pelas mensagens públicas dos players do YouTube e do Vimeo.

export const embedSrc = (src: string) => src.includes('youtube-nocookie.com') ? `${src}?enablejsapi=1&rel=0` : `${src}?api=1`;
const isYouTube = (src: string) => src.includes('youtube-nocookie.com');

/** Lê o segundo atual de uma mensagem do player; null quando a mensagem é outra coisa. */
export function readTime(data: unknown): number | null {
  let m: unknown = data;
  if (typeof m === 'string') { try { m = JSON.parse(m); } catch { return null; } }
  if (!m || typeof m !== 'object') return null;
  const o = m as { event?: string; info?: { currentTime?: unknown }; data?: { seconds?: unknown } };
  const t = o.event === 'infoDelivery' ? o.info?.currentTime : o.event === 'timeupdate' || o.event === 'playProgress' ? o.data?.seconds : null;
  return typeof t === 'number' && Number.isFinite(t) ? t : null;
}
export const listenMessages = (src: string) => isYouTube(src)
  ? [JSON.stringify({ event: 'listening', id: 'clinni', channel: 'widget' })]
  : [JSON.stringify({ method: 'addEventListener', value: 'timeupdate' })];
export const seekMessages = (src: string, t: number) => isYouTube(src)
  ? [JSON.stringify({ event: 'command', func: 'seekTo', args: [t, true] }), JSON.stringify({ event: 'command', func: 'playVideo', args: [] })]
  : [JSON.stringify({ method: 'setCurrentTime', value: t }), JSON.stringify({ method: 'play' })];
