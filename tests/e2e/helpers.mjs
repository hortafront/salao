// Infraestrutura E2E compartilhada: abre as páginas por file:// num Chromium headless.
import { after } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

export const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

let navegador = null;
async function obterNavegador() {
  if (!navegador) navegador = await chromium.launch();
  return navegador;
}
// Um navegador por arquivo de teste; fechado ao fim do arquivo.
after(async () => {
  if (navegador) { await navegador.close(); navegador = null; }
});

export function existe(caminhoRelativo) {
  return fs.existsSync(path.join(raiz, caminhoRelativo));
}

// 'agendar.html?servico=corte' → 'file:///…/agendar.html?servico=corte'
export function url(caminho) {
  const corte = caminho.search(/[?#]/);
  const arquivo = corte === -1 ? caminho : caminho.slice(0, corte);
  const resto = corte === -1 ? '' : caminho.slice(corte);
  return pathToFileURL(path.join(raiz, arquivo)).href + resto;
}

export async function abrir(caminho, {
  largura = 1366, altura = 900, agora = '2026-11-17T08:00:00', reducedMotion, bloquearCdn = false, contexto,
} = {}) {
  const proprio = !contexto;
  const ctx = contexto || await (await obterNavegador()).newContext({
    viewport: { width: largura, height: altura },
    ...(reducedMotion ? { reducedMotion } : {}),
  });
  const page = await ctx.newPage();
  if (!proprio) {
    await page.setViewportSize({ width: largura, height: altura });
    if (reducedMotion) await page.emulateMedia({ reducedMotion });
  }
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  if (bloquearCdn) await page.route(/cdnjs\.cloudflare\.com|unpkg\.com/, (r) => r.abort());
  await page.clock.install({ time: new Date(agora) });
  await page.goto(url(caminho), { waitUntil: 'domcontentloaded' });
  return {
    page,
    contexto: ctx,
    erros,
    fechar: () => (proprio ? ctx.close() : page.close()),
  };
}

// Mede o layout final: espera o 'load' (abrir() só espera domcontentloaded).
export async function semRolagemHorizontal(page) {
  await page.waitForLoadState('load');
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

// Faz o login real pelo formulário; termina em admin/index.html com sessão aberta nesta aba.
export async function loginAdmin(page) {
  await page.goto(url('admin/login.html'));
  await page.fill('input[name="usuario"]', 'admin');
  await page.fill('input[name="senha"]', 'two2026');
  await Promise.all([page.waitForURL(/admin\/index\.html$/), page.click('button[type="submit"]')]);
}

// Lê uma coleção do localStorage (aplica o seed via TWO.store se ainda não existir).
export function lerStore(page, col) {
  return page.evaluate((c) => {
    const bruto = localStorage.getItem('two:v1:' + c);
    if (bruto !== null) return JSON.parse(bruto);
    const s = window.TWO && window.TWO.store;
    if (!s) return null;
    return c === 'horarios' || c === 'conteudo' ? s.getObj(c) : s.list(c);
  }, col);
}

export function gravarStore(page, col, valor) {
  return page.evaluate(([c, v]) => localStorage.setItem('two:v1:' + c, JSON.stringify(v)), [col, valor]);
}
