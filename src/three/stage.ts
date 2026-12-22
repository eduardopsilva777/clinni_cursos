import * as T from 'three';
import { disposeTree } from './pieces';

/** Estúdio fotográfico: painéis de luz que aparecem como reflexo no metal e no esmalte. */
function studio(renderer: T.WebGLRenderer) {
  const s = new T.Scene();
  s.background = new T.Color('#B98A9C');
  const panel = (w: number, h: number, x: number, y: number, z: number, color: string, power: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(7, 5, 0, 8, 1, '#ffffff', 5);
  panel(2.2, 9, -7, 1, 4, '#ffffff', 5);
  panel(1.4, 8, 7, 1, 3, '#fff2f5', 6);
  panel(9, 3, 0, -7, 2, '#ffc6d4', 1.4);
  panel(3, 9, 3, 0, 9, '#3a0d24', 1);
  panel(8, 7, 0, 0, -9, '#5a2038', 1);
  const gen = new T.PMREMGenerator(renderer), tex = gen.fromScene(s, 0.02).texture;
  gen.dispose(); disposeTree(s);
  return tex;
}

export interface Stage {
  scene: T.Scene; camera: T.PerspectiveCamera; renderer: T.WebGLRenderer;
  /** Pede um quadro; necessário só quando o movimento está reduzido. */
  invalidate(): void;
  dispose(): void;
}

export function createStage(canvas: HTMLCanvasElement, calm: boolean, frame: (time: number, dt: number, s: Stage) => void): Stage {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 10;
  const env = studio(renderer);
  scene.environment = env;
  const key = new T.DirectionalLight('#ffffff', 1.5);
  key.position.set(-3, 5, 6);
  scene.add(key);

  // Aparelho lento: baixa a nitidez em dois passos e depois congela as sombras, para manter o movimento.
  const steps = [Math.min(devicePixelRatio, 2), Math.min(devicePixelRatio, 1), 0.7];
  let level = 0, slow = 0, seenFrames = 0;
  const pace = (ms: number) => {
    if (calm || ++seenFrames < 8 || level > steps.length - 1) return;
    slow = ms > 45 ? slow + 1 : Math.max(0, slow - 2);
    if (slow < 10) return;
    slow = 0; level++;
    while (level < steps.length && steps[level] >= renderer.getPixelRatio()) level++;
    if (level < steps.length) { renderer.setPixelRatio(steps[level]); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); }
    else renderer.shadowMap.autoUpdate = false;
  };
  let raf = 0, last = 0, clock = 0, visible = false;
  const draw = (now: number) => {
    raf = 0;
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
    if (last) pace(now - last);
    last = now; clock += calm ? 0 : dt;
    frame(clock, calm ? 1 : dt, stage);
    renderer.render(scene, camera);
    if (!calm && visible) raf = requestAnimationFrame(draw);
  };
  const invalidate = () => { if (!raf && visible) raf = requestAnimationFrame(draw); };
  const size = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    invalidate();
  });
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; invalidate(); });
  const stage: Stage = {
    scene, camera, renderer, invalidate,
    dispose() {
      cancelAnimationFrame(raf); visible = false;
      size.disconnect(); seen.disconnect(); disposeTree(scene); env.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
  size.observe(canvas); seen.observe(canvas);
  return stage;
}
