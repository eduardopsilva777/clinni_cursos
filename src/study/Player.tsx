import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { lines } from '../domain/format';
import { clock } from '../domain/study';
import type { CourseContent, Lesson } from '../domain/types';
import { parseVideo } from '../domain/video';
import { Piece3D } from '../ui/Piece';
import { embedSrc, listenMessages, readTime, seekMessages } from './embed';

export interface PlayerHandle { time(): number; seek(t: number): void }
interface Props { c: CourseContent; l: Lesson; marks: number[]; ref: Ref<PlayerHandle> }

export function Player(props: Props) {
  const v = parseVideo(props.l.videoUrl);
  if (v?.kind === 'embed') return <EmbedPlayer {...props} src={v.src} />;
  if (v) return <FilePlayer {...props} src={v.src} />;
  return <DemoPlayer {...props} />;
}

function FilePlayer({ src, ref }: Props & { src: string }) {
  const el = useRef<HTMLVideoElement>(null);
  useImperativeHandle(ref, () => ({
    time: () => el.current?.currentTime ?? 0,
    seek: (t) => { if (el.current) { el.current.currentTime = t; void el.current.play().catch(() => {}); } },
  }), []);
  return <div className="player"><video ref={el} src={src} controls playsInline /></div>;
}

function EmbedPlayer({ src, l, ref }: Props & { src: string }) {
  const el = useRef<HTMLIFrameElement>(null), now = useRef(0), origin = new URL(src).origin;
  const send = (list: string[]) => list.forEach((m) => el.current?.contentWindow?.postMessage(m, origin));
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== el.current?.contentWindow || e.origin !== origin) return;
      const t = readTime(e.data);
      if (t !== null) now.current = t;
      else if (String(e.data).includes('ready')) send(listenMessages(src));
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [src]);
  useImperativeHandle(ref, () => ({ time: () => now.current, seek: (t) => { now.current = t; send(seekMessages(src, t)); } }), [src]);
  return <div className="player"><iframe ref={el} src={embedSrc(src)} title={l.title} onLoad={() => send(listenMessages(src))} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>;
}

/** Ocupa o lugar do vídeo enquanto a clínica não envia o link: tópicos da aula com a peça em cena. */
function DemoPlayer({ c, l, marks, ref }: Props) {
  const scenes = [l.title, ...lines(l.points)], total = scenes.length * 6;
  const [t, setT] = useState(0), [on, setOn] = useState(false), [rate, setRate] = useState(1), last = useRef(0), now = useRef(0);
  now.current = t;
  useImperativeHandle(ref, () => ({ time: () => now.current, seek: (x) => { setT(Math.min(x, total)); setOn(true); } }), [total]);
  useEffect(() => {
    if (!on) return;
    last.current = performance.now();
    const h = setInterval(() => {
      const n = performance.now(), dt = ((n - last.current) / 1000) * rate;
      last.current = n;
      setT((x) => Math.min(total, x + dt));
    }, 100);
    return () => clearInterval(h);
  }, [on, rate, total]);
  useEffect(() => { if (t >= total) setOn(false); }, [t, total]);
  const i = Math.min(scenes.length - 1, Math.floor(t / 6));
  const toggle = () => { if (t >= total) setT(0); setOn(!on); };
  return (
    <div className="player demo-player">
      <div className="demo-art"><Piece3D category={c.category} variant={c.variant} spin={on ? 2 : 0.4} /></div>
      <p className="demo-line" key={i}>{scenes[i]}</p>
      <span className="demo-tag">Vídeo de demonstração</span>
      <div className="controls">
        <button onClick={toggle} aria-label={on ? 'Pausar' : 'Reproduzir'}><svg viewBox="0 0 20 20" aria-hidden="true">{on ? <path d="M5 3h4v14H5zM11 3h4v14h-4z" /> : <path d="M5 3v14l12-7z" />}</svg></button>
        <span className="track">
          <input type="range" min={0} max={total} step={0.1} value={t} onChange={(e) => setT(+e.target.value)} aria-label="Posição do vídeo" aria-valuetext={clock(t)} style={{ ['--p' as string]: `${(t / total) * 100}%` }} />
          {marks.map((m, k) => <i key={k} style={{ left: `calc(9px + (100% - 18px) * ${Math.min(1, m / total)})` }} />)}
        </span>
        <span>{clock(t)} de {clock(total)}</span>
        <button onClick={() => setRate(rate === 2 ? 1 : rate + 0.5)} aria-label={`Velocidade ${rate} vezes`}>{rate.toLocaleString('pt-BR')}x</button>
      </div>
    </div>
  );
}
