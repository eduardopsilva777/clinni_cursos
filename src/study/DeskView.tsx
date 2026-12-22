import { useEffect, useRef, useState } from 'react';
import type { DeskApi, DeskData, Hit } from '../three/desk';
import { calmMotion, canUse3D } from '../ui/Piece';

interface Props { data: DeskData; focus: number | null; inset?: [number, number]; thumbs?: Record<number, string>; embed?: boolean; onHit(h: Hit): void; onFocus?(i: number): void }

/** Cena da mesa. Sem 3D disponível fica vazia: o painel ao lado tem os mesmos links. */
export function DeskView({ data, focus, inset = [0, 0], thumbs = {}, embed = false, onHit, onFocus }: Props) {
  const ref = useRef<HTMLCanvasElement>(null), [api, setApi] = useState<DeskApi | null>(null);
  const [turned, setTurned] = useState(false);
  const cb = useRef({ onHit, onFocus });
  cb.current = { onHit, onFocus };
  useEffect(() => {
    if (!canUse3D()) return;
    let gone = false, scene: DeskApi | null = null;
    const fonts = Promise.all(['700 40px "Familjen Grotesk Variable"', '500 40px "Figtree Variable"'].map((f) => document.fonts.load(f))).catch(() => {});
    Promise.all([import('../three/desk'), fonts]).then(([m]) => {
      if (gone || !ref.current) return;
      scene = m.deskScene(ref.current, calmMotion(), data, {
        onHit: (h) => { if (!scene) return; if (h.kind === 'modulo') { scene.twirl(h.module); cb.current.onFocus?.(h.module); } else scene.dive(h, () => cb.current.onHit(h)); },
        onTurn: setTurned,
        onFocus: (i) => cb.current.onFocus?.(i),
      }, embed);
      setApi(scene);
    }).catch(() => {});
    return () => { gone = true; scene?.dispose(); setApi(null); };
  }, []);
  useEffect(() => { api?.inset(...inset); }, [api, inset[0], inset[1]]);
  useEffect(() => {
    if (!api) return;
    // Primeiro a mesa inteira, depois o voo até o módulo.
    const h = setTimeout(() => { if (focus === null) api.overview(); else api.focus(focus); }, api && first.current && !calmMotion() ? 900 : 0);
    first.current = false;
    return () => clearTimeout(h);
  }, [api, focus]);
  const first = useRef(true), sent = useRef<Record<number, string>>({});
  useEffect(() => {
    if (!api) { sent.current = {}; return; }
    for (const [i, url] of Object.entries(thumbs)) if (url && sent.current[+i] !== url) { sent.current[+i] = url; api.thumb(+i, url); }
  }, [api, thumbs]);
  return <>
    <canvas ref={ref} className={'desk-canvas' + (api ? ' is-ready' : '')} aria-hidden="true" />
    {turned && <button className="btn btn-small desk-center" onClick={() => api?.center()}>Voltar ao ângulo inicial</button>}
  </>;
}
