/**
 * Regras das notas técnicas de 2023 a 2026 (NT 2023.003, 2024.003, 2025.002, 2026.006, 2026.007)
 * e dígito verificador da IE. Cada caso parte de uma nota gerada válida e planta uma inconsistência.
 */
import { describe, it, expect } from 'vitest';
import { analyze } from '../src/core/analyze';
import { nfeDict, nfeSchemas } from '../src/core/engine-data';
import { ieOk } from '../src/core/rules/moc';
import { nodeRunner } from './node-runner';
import { genNote, toXml, toTx2 } from './gen/nota';

const eng = { dict: nfeDict, runner: nodeRunner, schemas: nfeSchemas, now: () => new Date('2026-10-28T12:00:00-03:00') };
const run = async (t: string) => (await analyze(t, eng))[0];
type M = any;
const ibsNote = genNote(601, { items: 1, crt: '3', csts: ['00'], ref: 'none', fin: '1', ibs: true });
async function xmlOf(change: (m: M) => void, g = ibsNote) {
  const m = structuredClone(g.model) as M;
  change(m);
  return run(toXml({ ...g, model: m }));
}
const has = (a: Awaited<ReturnType<typeof run>>, code: string) => a.findings.find((f) => f.code === code);
const gI = (m: M) => m.det[0].imposto.IBSCBS.gIBSCBS;

describe('IE (dígito verificador)', () => {
  it('RS, SC, PR e SP', () => {
    expect(ieOk('SP', '110042490114')).toBe(true);
    expect(ieOk('SP', '110042490115')).toBe(false);
    expect(ieOk('SP', 'P011004243002')).toBeUndefined(); // produtor rural de SP não confere
    expect(ieOk('MG', '0623079040081')).toBeUndefined(); // UF sem algoritmo: não confere
  });
  it('210: IE do destinatário inválida aponta o campo no TX2', async () => {
    const m = structuredClone(ibsNote.model) as M;
    m.dest.enderDest.UF = 'RS';
    m.dest.IE = '0960001231'; // DV certo seria outro
    expect(ieOk('RS', '0960001231')).toBe(false);
    const a = await run(toTx2({ ...ibsNote, model: m }));
    expect(has(a, '210')?.tx2Field).toBe('IE_E17');
  });
});

describe('NT 2025.002: IBS e CBS', () => {
  it('a nota gerada não aponta nada', async () => {
    const a = await xmlOf(() => {});
    expect(a.findings.filter((f) => f.sev !== 'info').map((f) => `${f.code} ${f.title}`)).toEqual([]);
  });
  it('1037: alíquota da CBS diferente de 0,9% em 2026, com o valor certo', async () => {
    const a = await xmlOf((m) => { gI(m).gCBS.pCBS = '1.0000'; });
    expect(has(a, '1037')?.fix?.value).toBe('0.9000');
  });
  it('1036: IBS municipal diferente de zero em 2026', async () => {
    const a = await xmlOf((m) => { gI(m).gIBSMun.pIBSMun = '0.0500'; });
    expect(has(a, '1036')?.sev).toBe('erro');
  });
  it('1069: vCBS fora da tolerância de 0,01 é erro com o valor calculado', async () => {
    const a = await xmlOf((m) => { const c = gI(m).gCBS; c.vCBS = (+c.vCBS + 0.05).toFixed(2); });
    const f = has(a, '1069')!;
    expect(f.sev).toBe('erro');
    expect(f.fix?.value).toBe((ibsNote.model as M).det[0].imposto.IBSCBS.gIBSCBS.gCBS.vCBS);
  });
  it('vCBS com 0,01 de diferença (arredondamento) passa', async () => {
    const a = await xmlOf((m) => { const c = gI(m).gCBS; c.vCBS = (+c.vCBS + 0.01).toFixed(2); });
    expect(has(a, '1069')).toBeFalsy();
  });
  it('alíquota da CBS zerada é aviso (exceção da área incentivada)', async () => {
    const a = await xmlOf((m) => { gI(m).gCBS.pCBS = '0.0000'; gI(m).gCBS.vCBS = '0.00'; });
    expect(has(a, '1037')?.sev).toBe('aviso');
  });
});

describe('NT 2023.003: CFOP na NFC-e', () => {
  const nfce = (cfop: string, uf?: string) => (m: M) => {
    m.ide.mod = '65'; m.ide.tpImp = '4'; delete m.ide.dhSaiEnt; m.ide.indFinal = '1';
    if (uf) m.emit.enderEmit.UF = uf;
    m.det[0].prod.CFOP = cfop;
  };
  it('725: CFOP fora da lista', async () => {
    expect(has(await xmlOf(nfce('5910')), '725')).toBeTruthy();
  });
  it('382: CST 00 com CFOP 5.405', async () => {
    expect(has(await xmlOf(nfce('5405')), '382')).toBeTruthy();
  });
});

describe('NT 2026.007: emitente sem IE', () => {
  it('antes de 16/11/2026 a IE do emitente é obrigatória; depois, NFC-e sem IE é 156', async () => {
    const semIE = (m: M) => { delete m.emit.IE; };
    const antes = await xmlOf((m) => { semIE(m); m.ide.dhEmi = m.ide.dhSaiEnt = '2026-11-10T10:00:00-03:00'; m.ide.tpAmb = '1'; });
    expect(antes.findings.some((f) => f.title === 'IE do emitente não informada')).toBe(true);
    const depois = await xmlOf((m) => { semIE(m); m.ide.mod = '65'; m.ide.tpImp = '4'; delete m.ide.dhSaiEnt; m.ide.indFinal = '1'; m.ide.dhEmi = '2026-11-18T10:00:00-03:00'; m.ide.tpAmb = '1'; });
    expect(has(depois, '156')).toBeTruthy();
    expect(has(depois, '161')).toBeTruthy();
  });
});

describe('NT 2024.003: agrotóxico', () => {
  const agro = (cpf: string) => (m: M) => {
    m.det[0].prod.NCM = '38085200';
    m.ide.indFinal = '1';
    m.agropecuario = { defensivo: [{ nReceituario: '02601024', CPFRespTec: cpf }] };
  };
  it('835: venda de agrotóxico a consumidor final sem receituário é aviso', async () => {
    const a = await xmlOf((m) => { m.det[0].prod.NCM = '38085200'; m.ide.indFinal = '1'; });
    expect(has(a, '835')?.sev).toBe('aviso');
  });
  it('308: CPF do responsável técnico inválido', async () => {
    const a = await xmlOf(agro('42010551088'));
    expect(has(a, '308')?.sev).toBe('erro');
    expect(has(a, '835')).toBeFalsy();
  });
});

describe('NT 2026.001 e 2026.002', () => {
  it('503: emitente CNPJ com série de produtor (920)', async () => {
    const a = await xmlOf((m) => { m.ide.serie = '920'; });
    expect(has(a, '503')?.sev).toBe('erro');
  });
  it('750: NFC-e acima de R$ 10.000,00 sem identificar o consumidor é aviso', async () => {
    const g = genNote(602, { items: 1, crt: '3', csts: ['00'], ref: 'none', fin: '1' });
    const a = await xmlOf((m) => { m.ide.mod = '65'; m.ide.tpImp = '4'; delete m.ide.dhSaiEnt; m.ide.indFinal = '1'; m.total.ICMSTot.vNF = '15000.00'; delete m.dest; }, g);
    expect(has(a, '750')?.sev).toBe('aviso');
  });
});
