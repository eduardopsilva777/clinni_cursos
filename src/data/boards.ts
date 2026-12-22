// Quadros do aluno. Ficam em IndexedDB, porque fotos não cabem no localStorage.
// Se o navegador bloquear, valem só nesta visita.

export interface SavedBoard {
  elements: readonly unknown[];
  files: Record<string, unknown>;
  background: string;
  /** Miniatura em data URL, usada na mesa. */
  thumb: string;
}
export const boardKey = (courseId: string, moduleId: string) => `${courseId}/${moduleId}`;

const memory = new Map<string, SavedBoard>();
const listeners = new Set<(key: string) => void>();
export const onBoardSaved = (f: (key: string) => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

let opening: Promise<IDBDatabase | null> | null = null;
const open = () => opening ??= new Promise((done) => {
  try {
    const r = indexedDB.open('clinni', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('quadros');
    r.onsuccess = () => done(r.result);
    r.onerror = r.onblocked = () => done(null);
  } catch { done(null); }
});
const request = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> => {
  const db = await open();
  if (!db) return undefined;
  return new Promise((done) => {
    try {
      const r = f(db.transaction('quadros', mode).objectStore('quadros'));
      r.onsuccess = () => done(r.result);
      r.onerror = () => done(undefined);
    } catch { done(undefined); }
  });
};

const valid = (b: SavedBoard | undefined) => (b && Array.isArray(b.elements) && b.files && typeof b.files === 'object' ? b : undefined);
export const getBoard = async (key: string) => memory.get(key) ?? valid(await request<SavedBoard>('readonly', (s) => s.get(key)));
export async function saveBoard(key: string, board: SavedBoard) {
  memory.set(key, board);
  listeners.forEach((f) => f(key));
  await request('readwrite', (s) => s.put(board, key));
}
export async function clearBoards() { memory.clear(); await request('readwrite', (s) => s.clear()); }
