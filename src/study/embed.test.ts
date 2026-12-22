import { expect, it } from 'vitest';
import { embedSrc, readTime, seekMessages } from './embed';

it('lê o tempo do YouTube e do Vimeo e ignora o resto', () => {
  expect(readTime('{"event":"infoDelivery","info":{"currentTime":12.5}}')).toBe(12.5);
  expect(readTime({ event: 'timeupdate', data: { seconds: 7 } })).toBe(7);
  for (const m of ['oi', null, '{"event":"infoDelivery","info":{}}', { event: 'timeupdate', data: { seconds: '7' } }, '"x"']) expect(readTime(m)).toBeNull();
});
it('monta o salto para cada player', () => {
  expect(seekMessages('https://www.youtube-nocookie.com/embed/x', 9)[0]).toContain('"seekTo","args":[9,true]');
  expect(seekMessages('https://player.vimeo.com/video/1', 9)[0]).toContain('"setCurrentTime","value":9');
  expect(embedSrc('https://www.youtube-nocookie.com/embed/x')).toContain('enablejsapi=1');
});
