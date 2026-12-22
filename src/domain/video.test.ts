import { expect, it } from 'vitest';
import { parseVideo } from './video';

it('reconhece YouTube, Vimeo e arquivo de vídeo', () => {
  expect(parseVideo('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3')).toEqual({ kind: 'embed', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' });
  expect(parseVideo('https://youtu.be/dQw4w9WgXcQ')?.kind).toBe('embed');
  expect(parseVideo('https://vimeo.com/76979871')).toEqual({ kind: 'embed', src: 'https://player.vimeo.com/video/76979871' });
  expect(parseVideo('https://cdn.exemplo.com/aula.mp4')?.kind).toBe('file');
});
it('recusa o resto', () => {
  for (const u of ['', 'aula', 'javascript:alert(1)', 'http://x.com/a.mp4', 'https://x.com/pagina', 'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/"onload'])
    expect(parseVideo(u)).toBeNull();
});
