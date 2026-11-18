import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function carregarStore({ agora, storage = new Map() } = {}) {
  const localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => { storage.set(k, String(v)); },
    removeItem: (k) => { storage.delete(k); },
  };
  const window = { localStorage };
  const ctx = vm.createContext({ window, localStorage, Intl, Date, JSON, Math, encodeURIComponent });
  for (const arq of ['format.js', 'seed.js', 'store.js', 'relatorios.js']) {
    vm.runInContext(fs.readFileSync(path.join(raiz, 'js', arq), 'utf8'), ctx, { filename: arq });
  }
  const TWO = window.TWO;
  if (agora) TWO.store.setAgora(() => new Date(agora));
  return TWO;
}
