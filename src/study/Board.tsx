import { useEffect, useMemo, useRef, useState } from 'react';
import { CaptureUpdateAction, convertToExcalidrawElements, Excalidraw, exportToCanvas, getSceneVersion, MainMenu } from '@excalidraw/excalidraw';
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { BinaryFileData, BinaryFiles, ExcalidrawImperativeAPI, ExcalidrawInitialDataState } from '@excalidraw/excalidraw/types';
import '@excalidraw/excalidraw/index.css';
import { boardKey, getBoard, saveBoard } from '../data/boards';
import type { CourseContent, Module } from '../domain/types';
import { toast } from '../ui/bits';
import { actions } from '../data/store';
import { STAMP_IDS, STAMPS, TEMPLATE_IDS, TEMPLATES, templateFor, templateUrl, type StampId, type TemplateId } from './templates';

(window as unknown as { EXCALIDRAW_ASSET_PATH: string }).EXCALIDRAW_ASSET_PATH = new URL('./excalidraw/', location.href.split('#')[0]).href;

const PLUM = '#3a0d24';
export interface BoardHandle { paste(title: string, lines: string[]): void }
type Skeleton = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>;

const fileOf = (id: TemplateId): BinaryFileData =>
  ({ id: `molde-${id}`, dataURL: templateUrl(id), mimeType: 'image/svg+xml', created: 1 }) as unknown as BinaryFileData;
const templateAt = (id: TemplateId, x: number, y: number) =>
  ({ type: 'image', fileId: `molde-${id}`, status: 'saved', x, y, width: TEMPLATES[id].w, height: TEMPLATES[id].h, locked: true }) as unknown as Skeleton[number];

const firstElements = (c: CourseContent, m: Module) => convertToExcalidrawElements([
  { type: 'text', x: 0, y: -90, text: m.title, fontSize: 36, strokeColor: PLUM },
  templateAt(templateFor[c.category], 0, 0),
]);
function firstScene(c: CourseContent, m: Module): ExcalidrawInitialDataState {
  const id = templateFor[c.category];
  return { elements: firstElements(c, m), files: { [fileOf(id).id]: fileOf(id) }, scrollToContent: true, appState: { viewBackgroundColor: '#ffffff', currentItemStrokeColor: '#c8143c', currentItemRoughness: 1 } };
}

/** Um quadro por módulo. Salva sozinho e guarda uma miniatura para a mesa. */
export default function Board({ courseId, content, module, onReady }: { courseId: string; content: CourseContent; module: Module; onReady?: (h: BoardHandle) => void }) {
  const key = boardKey(courseId, module.id);
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const [picking, setPicking] = useState<'' | 'moldes' | 'carimbos'>(''), photo = useRef<HTMLInputElement>(null);
  const blank = useRef(false), ready = useRef(false);
  const version = useRef<number | null>(null), timer = useRef(0), pending = useRef<(() => void) | null>(null), thumb = useRef('');

  const initial = useMemo(() => getBoard(key).then((b): ExcalidrawInitialDataState => {
    if (!b) { blank.current = true; return firstScene(content, module); }
    thumb.current = b.thumb;
    return { elements: b.elements as ExcalidrawElement[], files: b.files as BinaryFiles, scrollToContent: true, appState: { viewBackgroundColor: b.background, currentItemStrokeColor: '#c8143c' } };
  }), [key]);

  // Quem sai logo depois de desenhar não perde o último traço.
  useEffect(() => {
    const flush = () => { clearTimeout(timer.current); pending.current?.(); };
    window.addEventListener('pagehide', flush);
    return () => { window.removeEventListener('pagehide', flush); flush(); };
  }, []);

  const changed = (elements: readonly ExcalidrawElement[], background: string, files: BinaryFiles) => {
    const v = getSceneVersion(elements);
    if (!ready.current || version.current === v) { version.current = v; return; }
    version.current = v;
    pending.current = () => {
      pending.current = null;
      const live = elements.filter((e) => !e.isDeleted), used = new Set(live.map((e) => (e.type === 'image' ? e.fileId : null)));
      const kept = Object.fromEntries(Object.entries(files).filter(([id]) => used.has(id as never)));
      const save = () => saveBoard(key, { elements: live, files: kept, background, thumb: thumb.current });
      void save();
      if (live.length) actions.markDrew(courseId, module.id);
      void exportToCanvas({ elements: live, files: kept, maxWidthOrHeight: 640, exportPadding: 24, appState: { exportBackground: true, viewBackgroundColor: background } })
        .then((c: HTMLCanvasElement) => { thumb.current = c.toDataURL('image/webp', 0.8); return save(); })
        .catch(() => { /* a miniatura é opcional, o desenho já foi salvo */ });
    };
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => pending.current?.(), 700);
  };

  const add = (list: Skeleton) => {
    if (!api) return;
    const fresh = convertToExcalidrawElements(list);
    api.updateScene({ elements: [...api.getSceneElementsIncludingDeleted(), ...fresh], captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    api.scrollToContent(fresh, { fitToContent: true, animate: true });
  };
  /** Espaço livre à direita do que já existe. */
  const free = () => Math.max(0, ...(api?.getSceneElements() ?? []).map((e) => e.x + e.width)) + 60;

  const useTemplate = (id: TemplateId) => {
    api?.addFiles([fileOf(id)]);
    add([templateAt(id, free(), 0)]);
    setPicking('');
  };
  /** Coloca uma imagem no meio do que está visível, já selecionada para ajustar. */
  const drop = (file: BinaryFileData, width: number, height: number) => {
    if (!api) return;
    const st = api.getAppState(), x = st.width / 2 / st.zoom.value - st.scrollX - width / 2, y = st.height / 2 / st.zoom.value - st.scrollY - height / 2;
    api.addFiles([file]);
    const [el] = convertToExcalidrawElements([{ type: 'image', fileId: file.id, status: 'saved', x, y, width, height } as unknown as Skeleton[number]]);
    api.setActiveTool({ type: 'selection' });
    api.updateScene({ elements: [...api.getSceneElementsIncludingDeleted(), el], appState: { selectedElementIds: { [el.id]: true } }, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    setPicking('');
  };
  const useStamp = (id: StampId) => drop({ id: `carimbo-${id}`, dataURL: STAMPS[id].url, mimeType: 'image/svg+xml', created: 1 } as unknown as BinaryFileData, STAMPS[id].w, STAMPS[id].h);
  const usePhoto = async (f: File | undefined) => {
    if (!f) return;
    try {
      // Reduz antes de guardar: foto de celular passa fácil de 5 MB.
      const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      const s = 420 / Math.max(c.width, c.height);
      drop({ id: `foto-${crypto.randomUUID?.() ?? Date.now()}`, dataURL: c.toDataURL('image/jpeg', 0.85), mimeType: 'image/jpeg', created: Date.now() } as unknown as BinaryFileData, c.width * s, c.height * s);
    } catch { toast('Não foi possível abrir esta imagem. Use uma foto JPG ou PNG.'); }
  };
  // O texto é medido com a fonte já carregada; antes disso o título sairia cortado.
  useEffect(() => {
    if (!api) return;
    let gone = false;
    const view = () => { if (!gone) api.scrollToContent(undefined, { fitToViewport: true, viewportZoomFactor: 0.78, maxZoom: 1 }); };
    const start = async () => {
      await initial;
      await Promise.race([document.fonts.load('36px Excalifont', module.title).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
      if (gone) return;
      if (blank.current && api.getSceneElements().length <= 2) {
        const elements = firstElements(content, module);
        api.updateScene({ elements, captureUpdate: CaptureUpdateAction.NEVER });
      }
      api.setActiveTool({ type: 'freedraw' });
      // Só a partir daqui o quadro grava e aceita colagens: antes, a cena salva ainda estava entrando.
      requestAnimationFrame(() => { if (gone) return; version.current = getSceneVersion(api.getSceneElements()); ready.current = true; view(); onReady?.(handle); });
    };
    const h = setTimeout(() => void start(), 60);
    return () => { gone = true; clearTimeout(h); };
  }, [api]);
  const handle: BoardHandle = {
      paste(title, lines) {
        const x = free(), text = lines.map((l) => `• ${l}`).join('\n');
        add([
          { type: 'rectangle', x, y: 0, width: 360, height: 80 + lines.reduce((n, l) => n + 27 * Math.ceil(l.length / 30), 0), backgroundColor: content.modules.indexOf(module) % 2 ? '#cfe3ea' : '#f7b4c6', fillStyle: 'solid', strokeColor: PLUM, roundness: { type: 3 },
            label: { text: text ? `${title}\n\n${text}` : title, fontSize: 20, textAlign: 'left', verticalAlign: 'top', strokeColor: PLUM } },
        ]);
        toast('Colado no quadro');
      },
  };

  return (
    <div className="board">
      <div className="board-bar">
        <button className="btn btn-line btn-small" aria-expanded={picking === 'moldes'} onClick={() => setPicking(picking === 'moldes' ? '' : 'moldes')}>Moldes</button>
        <button className="btn btn-line btn-small" aria-expanded={picking === 'carimbos'} onClick={() => setPicking(picking === 'carimbos' ? '' : 'carimbos')}>Carimbos</button>
        <button className="btn btn-line btn-small" onClick={() => photo.current?.click()}><span>Foto<span className="wide-only"> da prática</span></span></button>
        <input ref={photo} type="file" accept="image/*" hidden onChange={(e) => { void usePhoto(e.target.files?.[0]); e.target.value = ''; }} />
        <small className="wide-only">Tudo fica só neste aparelho.</small>
        {picking === 'carimbos' && <div className="molds stamps">{STAMP_IDS.map((id) => <button key={id} onClick={() => useStamp(id)}><img src={STAMPS[id].url} alt="" />{STAMPS[id].name}</button>)}</div>}
        {picking === 'moldes' && (
          <div className="molds">{TEMPLATE_IDS.map((id) => <button key={id} onClick={() => useTemplate(id)}><img src={templateUrl(id)} alt="" />{TEMPLATES[id].name}</button>)}</div>
        )}
      </div>
      <div className="board-canvas">
        <Excalidraw excalidrawAPI={setApi} initialData={initial} langCode="pt-BR" theme="light" name={`Quadro ${module.title}`} autoFocus={false} aiEnabled={false}
          UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false, export: false, toggleTheme: false } }}
          onChange={(els, st, files) => changed(els, st.viewBackgroundColor, files)}>
          <MainMenu><MainMenu.DefaultItems.SaveAsImage /><MainMenu.DefaultItems.ClearCanvas /><MainMenu.DefaultItems.ChangeCanvasBackground /><MainMenu.DefaultItems.Help /></MainMenu>
        </Excalidraw>
      </div>
    </div>
  );
}
