import { test as base, createBdd } from 'playwright-bdd';
import type { Request } from '@playwright/test';

/**
 * Data "congelada" no dia seguinte à emissão dos exemplos (27/10/2026).
 * Sem isso, a regra 228 (data de emissão muito atrasada) faz as notas de exemplo
 * serem rejeitadas depois de 30 dias e os testes quebram sozinhos com o passar do tempo.
 */
export const DATA_DOS_EXEMPLOS = new Date('2026-10-27T12:00:00-03:00');

type Fixtures = {
  /** Requisições que a página fez durante o cenário. */
  rede: Request[];
};

export const test = base.extend<Fixtures>({
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(DATA_DOS_EXEMPLOS);
    await use(page);
  },
  rede: [
    async ({ page }, use) => {
      const requisicoes: Request[] = [];
      page.on('request', (r) => requisicoes.push(r));
      await use(requisicoes);
    },
    { auto: true },
  ],
});

export const { Given: Dado, When: Quando, Then: Entao } = createBdd(test);
