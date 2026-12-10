import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Dado, Quando, Entao } from './fixtures';

const EXEMPLOS = path.resolve('exemplos');

// O validador já abre com um exemplo carregado. Para saber que a análise de um
// arquivo novo terminou, esperamos o nome dele aparecer no resumo e o resumo sair do estado "ocupado".
async function esperarAnalise(page: import('@playwright/test').Page, nome: string) {
  const resumo = page.locator('.summary');
  await expect(resumo).toContainText(nome, { timeout: 20_000 });
  await expect(resumo).not.toHaveAttribute('aria-busy', 'true', { timeout: 20_000 });
}

/* ---------- Dado ---------- */

Dado('que abri o validador', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Validador DF-e' })).toBeVisible();
  // A página abre analisando um exemplo. Esperar essa análise terminar evita que ela
  // sobrescreva a tela no meio do cenário (foi o primeiro bug de teste que apareceu).
  await expect(page.locator('.summary')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.summary')).not.toHaveAttribute('aria-busy', 'true');
});

/* ---------- Quando ---------- */

Quando('eu abro o arquivo {string}', async ({ page }, arquivo: string) => {
  await page.locator('#arquivo').setInputFiles(path.join(EXEMPLOS, arquivo));
  await esperarAnalise(page, arquivo);
});

Quando('eu escolho o exemplo {string}', async ({ page }, rotulo: string) => {
  await page.getByLabel('Abrir um exemplo').selectOption({ label: rotulo });
  await expect(page.locator('.sample-note')).toContainText(rotulo);
});

Quando('eu clico em {string}', async ({ page }, botao: string) => {
  await page.getByRole('button', { name: botao, exact: true }).click();
});

Quando('eu colo o conteúdo do arquivo {string} e mando validar', async ({ page }, arquivo: string) => {
  const conteudo = readFileSync(path.join(EXEMPLOS, arquivo), 'latin1');
  await page.getByLabel('Conteúdo do XML ou TX2').fill(conteudo);
  await page.getByRole('button', { name: 'Validar', exact: true }).click();
  await esperarAnalise(page, 'conteúdo colado');
});

Quando('eu colo o texto {string} e mando validar', async ({ page }, texto: string) => {
  await page.getByLabel('Conteúdo do XML ou TX2').fill(texto);
  await page.getByRole('button', { name: 'Validar', exact: true }).click();
});

Quando('eu escondo os {string}', async ({ page }, filtro: string) => {
  await page.locator('.filters .chip', { hasText: filtro }).click();
});

/* ---------- Então ---------- */

Entao('o veredito é {string}', async ({ page }, veredito: string) => {
  await expect(page.locator('.summary .verdict .v')).toHaveText(veredito);
});

Entao('o resumo aponta a rejeição {string}', async ({ page }, codigo: string) => {
  await expect(page.locator('.summary .stamps .stamp b', { hasText: new RegExp(`^${codigo}$`) })).toBeVisible();
});

Entao('o resumo não aponta nenhuma rejeição', async ({ page }) => {
  await expect(page.locator('.summary .stamps')).toHaveCount(0);
});

Entao('o filtro de erros mostra {int}', async ({ page }, n: number) => {
  await expect(page.locator('.filters .chip.erro')).toHaveText(`Erros ${n}`);
});

Entao('vejo o problema {string}', async ({ page }, titulo: string) => {
  await expect(page.locator('.findings .card h3', { hasText: titulo })).toBeVisible();
});

Entao('o problema {string} sugere a correção {string}', async ({ page }, titulo: string, valor: string) => {
  const card = page.locator('.findings .card', { has: page.locator('h3', { hasText: titulo }) });
  await expect(card.locator('.fix .val code')).toHaveText(valor);
});

Entao('nenhum problema do tipo erro aparece na lista', async ({ page }) => {
  await expect(page.locator('.findings .card .stamp.erro')).toHaveCount(0);
});

Entao('vejo a área para colar o conteúdo', async ({ page }) => {
  await expect(page.getByLabel('Conteúdo do XML ou TX2')).toBeVisible();
  await expect(page.locator('.summary')).toHaveCount(0);
});

Entao('vejo o aviso de exemplo com dados fictícios', async ({ page }) => {
  await expect(page.locator('.sample-note')).toContainText('dados fictícios');
});

Entao('nenhum dado da nota saiu do navegador', async ({ page, rede }) => {
  const origem = new URL(page.url()).origin;
  // Únicos destinos externos aceitos: as fontes do Google, que a página carrega ao abrir.
  const permitidos = new Set([origem, 'https://fonts.googleapis.com', 'https://fonts.gstatic.com']);
  const suspeitas = rede.filter((r) => {
    const destino = new URL(r.url());
    if (destino.protocol === 'data:' || destino.protocol === 'blob:') return false;
    return r.method() !== 'GET' || !!r.postData() || !permitidos.has(destino.origin);
  });
  expect(suspeitas.map((r) => `${r.method()} ${r.url()}`)).toEqual([]);
});

Entao('a página não tem problemas graves de acessibilidade', async ({ page }) => {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const graves = resultado.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.length} elemento(s)`);
  expect(graves).toEqual([]);
});
