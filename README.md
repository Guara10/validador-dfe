# Validador DF-e

Valida **XML e TX2 de NF-e/NFC-e** direto no navegador e explica cada problema em português: em que linha está, qual valor foi encontrado, o que o leiaute espera e, quando dá para calcular, o valor corrigido.

**Teste online:** [guara10.github.io/validador-dfe](https://guara10.github.io/validador-dfe/). Roda inteiro no navegador: os arquivos não são enviados para nenhum servidor.

Nasceu do suporte técnico a um ERP fiscal: a SEFAZ devolve "225 – Falha no Schema XML" sem dizer onde, e o erro real costuma estar num campo vazio ou numa conta que não fecha dentro de um TX2 de centenas de linhas.

## O que ele confere

**Schema oficial (rejeição 225).** O XML é validado com o XSD oficial da NF-e 4.00 (PL_010g v1.03, com IBS/CBS, valor líquido do produto, ICMS previsto no pagamento antecipado e vinculação com a transação de pagamento), usando o próprio libxml2 compilado em WebAssembly. As mensagens do libxml2 são traduzidas:

| libxml2 diz | O validador mostra |
|---|---|
| `Element 'cEnq': [facet 'pattern'] The value '' ...` | Campo cEnq vazio. É obrigatório dentro de `<IPI>`: preencha ou não gere o grupo. |
| `Element 'mod': This element is not expected. Expected is ( natOp )` | Falta a tag `<natOp>` em `<ide>`. |
| `[facet 'pattern'] The value '1.500,00' ...` | Número com vírgula. Valor corrigido: `1500.00`. |

O libxml2 (como a SEFAZ) para de validar um grupo no primeiro erro. Uma varredura própria confere todos os campos contra o dicionário extraído do XSD, então os erros aparecem todos de uma vez.

**Contas.** Totais contra a soma dos itens (531–534, 564, 610), `qCom × vUnCom` (629), ICMS, ICMS ST, diferimento do CST 51, FCP, IPI, PIS/COFINS, IBS/CBS por esfera e totais de IBS/CBS (1076, 1080, 1084, 1085, 1091). A diferença é mostrada em reais, com o valor que fecha a conta e a linha antes/depois.

As contas são encadeadas: quando o total não fecha só porque um item está com a conta errada, a rejeição continua sendo apontada (a SEFAZ soma os itens como estão), mas a correção vai para o item, não para o total. Uma conta nunca usa como entrada um valor que outra conta já apontou como errado.

**Coerência.** Chave de acesso contra os campos da nota (502) e dígito verificador (inclusive CNPJ alfanumérico), CFOP contra tipo e destino da operação (518, 519, 772, 773), devolução e documentos referenciados (321, 327, 328, 547, referência à própria chave; a nota original pode estar no cabeçalho ou no item, `DFeReferenciado`, conforme a NT 2025.002-RTC), não contribuinte (508, 696), CST 51 sem `pRedBC`/`pDif` (929), item sem grupo IBS/CBS, prazos (228, 506, 703), fuso horário da UF, peso fora de escala, duplicatas e pagamentos que não fecham.

**Regras do MOC (Anexo I).** Regras de validação do *Anexo I – Leiaute e Regras de Validação da NF-e e da NFC-e* que dá para conferir só com o arquivo, cada uma com o código oficial (`src/core/rules/moc.ts`, com o ID da regra no comentário): dígito verificador de CNPJ (numérico e alfanumérico) e CPF de emitente, destinatário, transportador, autorizados e intermediador (207, 208, 237, 323, 325, 401, 440, 542, 543); GTIN (611, 612, 883, 885, 886, 888); `cNF` proibido ou igual ao `nNF` (897); município de outra UF (271, 273, 275); nome do destinatário em homologação (598, com o texto exigido); indicador de IE (728, 790, 791, 720, 925); NF-e complementar (254, 255); chave referenciada inconsistente ou repetida (522, 524, 679, 683, 680); CEST em item com ST (806); FCP zerado (880, 881); CST/CSOSN com destinatário isento ou não contribuinte (529, 600); alíquota interestadual (693); partilha do ICMS (694, 695); intermediador (434, 438, 439); referência a NF de produtor, NF modelo 1/2 e cupom fiscal vedada pela NT 2026.002 (682, a partir de 01/09/2026 em homologação e 05/10/2026 em produção) e NF-e de saída referenciando NFC-e/CF-e (679, produção a partir de 14/12/2026); pagamento em devolução (871, 904) e troco (869); `nItem` fora de sequência (927); e as restrições da NFC-e (705–718, 736, 742, 743, 753–763, 774, 789, 807, 814, 857, 899). Regra "Obrig." vira erro; "Facul." (a critério da UF) ou com exceções que dependem de tabelas que o validador não tem vira aviso. A tabela de textos oficiais está em `src/core/rej.ts`.

**Notas técnicas posteriores ao MOC.** Também entram as regras conferíveis no arquivo das NTs mais recentes:
- **NT 2025.002 (IBS/CBS):** alíquotas do período de teste (IBS UF 0,1%, IBS municipal 0% e CBS 0,9% em 2025-2026: 1026, 1036, 1037), valores de cada esfera com diferimento e devolução (1041, 1052, 1069), vIBS (1150), alíquota efetiva com redução e redutor de compra governamental (1035, 1047, 1064) e os totais de diferimento e devolução (1077, 1078, 1081, 1082, 1088, 1089).
- **NT 2026.002:** refNFP (682), refNF (681) e refECF (924) vedados; NF-e de saída referenciando NFC-e/CF-e (679) e CFOP 5.929/6.929 com NFC-e (375), com as datas de produção; NFC-e acima de R$ 10.000,00 sem destinatário (750).
- **NT 2026.007:** emitente sem IE (contribuinte exclusivo do IBS/CBS, a partir de 16/11/2026): 156, 157, 158, 161, 162.
- **NT 2023.003:** CFOP e CST/CSOSN aceitos na NFC-e (725, 382, 386), com as exceções de RS, ES, SP, AM e CE.
- **NT 2024.003 (agro):** agrotóxico sem receituário (835), receituário sem agrotóxico (309), CPF do responsável técnico (308), GTA de gado bovino em BA, GO, MA e MT (836).
- **NT 2026.001 e 2026.006:** série x emitente CNPJ/CPF (503, 495) e CNPJ do recebedor do pagamento (1274).
- **IE:** dígito verificador da inscrição estadual do emitente e do destinatário (209, 210) para RS, SC, PR e SP; as outras UFs não são conferidas.

O Anexo I usado é a versão de 2020; o que foi mudado por NT depois e confirmado com notas autorizadas foi ajustado (por exemplo, a regra 435 do `indIntermed` não é aplicada).

**Campos que faltam** aparecem encaixados na posição certa do arquivo enviado (linha `campo_ID=valor` no TX2, tag no XML). Quando o valor sai de conta com o próprio arquivo, ele já vem preenchido: `pRedBC` e `pDif` só quando o percentual é inteiro (com casas decimais, mais de um percentual fecha a mesma conta) e a base do IBS/CBS pela mesma regra que os outros itens da nota seguem.

**O que ele não faz:** não consulta a SEFAZ (cadastro, situação da chave, regras próprias de cada UF) e **não sugere CST, cClassTrib, CFOP nem alíquota**. Correções de cálculo mostram o valor que fecha a conta com os demais campos; se o valor do arquivo estiver certo, o erro está em algum campo usado no cálculo.

**Diferenças por UF:** o 929 (CST 51 sem `pRedBC`/`pDif`) é aviso no PR, informação nas outras UFs e não aparece no RS, que autoriza sem esses campos.

**Limitações conhecidas**
- TX2 com grupos repetidos dentro de grupos repetidos (lacres de vários volumes, adições de várias DI) não é montado corretamente; aparece como "Campo repetido".
- Códigos 1076, 1084, 1085 e 1091 (totais de IBS/CBS) vêm da tabela de rejeições da reforma e ainda não foram vistos em retorno real.
- Regras específicas de cada UF não são conferidas (fora o 929 acima), nem as que dependem de cadastro da SEFAZ (situação do emitente, IE do destinatário, chave já usada).
- A lista de CFOP de devolução cobre os mais usados da tabela oficial (indDevol=1); por isso 327/328 são avisos.
- TX2 de nota de serviço (modelos 98/00 no mesmo formato) não é validado.

## TX2

O TX2 (formato `campo_ID=valor`, com `INCLUIR`/`INCLUIRITEM`/`SALVARITEM`/`SALVAR`) é convertido em XML usando o próprio XSD como guia:

1. A letra do ID diz o grupo do leiaute (`N` = ICMS, `O` = IPI, `UB` = IBS/CBS...).
   O que o componente de emissão faz com o TX2 foi conferido contra notas autorizadas: espaços nas pontas são removidos, campo vazio só vira tag vazia quando o leiaute aceita vazio (`cBenef`), grupos repetidos sem índice (duplicatas, várias `refNFe`) viram um grupo por bloco, `CNPJ_G51_1` e `CPF_G52_1` são dois `autXML`, linhas depois do `SALVAR` (parâmetros da NFC-e) são ignoradas, o caractere `%` é removido dos valores, `tBand_YA06` não vai para o XML, `nItem_VC03` é o item da nota original (`DFeReferenciado`) e o `impostoDevol` aceita a numeração antiga (`pDevol_U51`, `vIPIDevol_U61`).
2. Quando a tag existe em vários grupos de escolha (`ICMS00` × `ICMS51`, `IPITrib` × `IPINT`, `PISAliq` × `PISNT`), o ramo é decidido pelo campo com lista de valores (CST/CSOSN).
3. Ambiguidades que sobram (o `vDif` do IBS UF, do IBS Município e da CBS) são resolvidas pela ordem dos IDs, ancorada nos campos sem ambiguidade.
4. O XML montado passa pelas mesmas validações, e cada erro volta para a **linha e o campo do TX2**. Se a tag obrigatória faltou porque o campo estava vazio no TX2, a mensagem diz isso.

Campos que não pertencem ao leiaute (usados pelo sistema para outros documentos) são listados e ignorados.

## Como usar

- **Arquivo único, offline:** `dist/index.html` funciona com dois cliques, sem servidor e sem internet. O wasm, os schemas e o dicionário vão embutidos (~1,8 MB).
- **Web:** publicado no GitHub Pages pelo workflow em `.github/workflows/pages.yml`.

Nada sai do navegador: o arquivo é lido localmente.

Na tela: abra, arraste ou cole (Ctrl+V) o arquivo. Cada problema tem link para a linha, botão para copiar o valor corrigido e, quando o alvo é claro, **Aplicar no arquivo** (a nota é validada de novo em seguida). **Copiar relatório** gera um texto pronto para colar no chamado ou mandar para o programador.

## Desenvolvimento

```bash
npm install
npm run dev        # servidor local
npm test           # testes (exemplos, cenários de revisão, mutações e casos de borda)
npm run test:stress   # varredura pesada: 400 notas geradas + mutações em 40 notas (~10 min)
npm run build      # gera dist/index.html (arquivo único)
npm run check -- exemplos/erro-calculos.tx2   # diagnóstico no terminal
npm run test:e2e   # testes de navegador (Playwright + BDD) em Chromium, Firefox e WebKit
```

Para atualizar o leiaute: troque os XSDs em `schemas/nfe/` e rode `npm run schemas`. O dicionário de campos (`src/generated/nfe-dict.json`) e os schemas enxutos são gerados a partir deles.

### Como o validador é testado

- **Notas geradas** (`test/gen/nota.ts`): um gerador monta notas válidas com contas consistentes (Simples e regime normal, CST 00/10/20/40/51/60, CSOSN, ST, IPI tributado, PIS/COFINS por alíquota, IBS/CBS com e sem redução, frete, seguro, desconto, parcelas, pagamentos com troco, interestadual, consumidor final, fusos de UF diferentes) e escreve cada uma em XML e em TX2 de forma independente.
- **Falso positivo:** nota válida não pode ter erro nem aviso, em XML formatado, XML numa linha só e TX2; e o XML montado do TX2 tem que ser idêntico ao XML gerado.
- **Regras do MOC** (`test/moc.test.ts`): cada regra parte de uma nota gerada válida, planta uma única inconsistência e confere o código, o campo apontado (XML e TX2) e a correção.
- **Mutação:** um erro conhecido é plantado por vez (conta de item, total, formato, chave, datas, tag faltando, grupo faltando). O teste exige que o validador ache o erro, aponte a linha do campo, sugira o valor original e que, aplicando a correção pelo mesmo código da tela, a nota fique limpa.
- **Casos de borda:** lote `enviNFe`, `nfeProc` com assinatura e protocolo, XML assinado, prefixo de namespace, CDATA, ANSI/UTF-8/BOM, arquivos cortados e entradas inválidas, nota com 300 itens.
- **Cenários de revisão** (`test/revisao.test.ts`): cada problema encontrado numa revisão independente vira um teste.
- **Arquivos reais** (fora do repositório): 247 NF-e/NFC-e autorizadas (56 inscrições estaduais diferentes de RS, SC e PR) (com devoluções, inclusive referenciadas no item pela reforma tributária, complementares, entradas, NF-e referenciada, produtor rural referenciado e IBS/CBS) sem nenhum erro apontado, e 164 TX2 cujo XML montado é idêntico, campo a campo, ao XML autorizado da mesma chave. O que foi aprendido com eles está em `test/reais.test.ts`, com dados fictícios.

### Testes de navegador (E2E)

Os testes acima validam o motor. Os testes E2E validam o que o usuário vê: abrem o build de produção (o mesmo arquivo publicado no GitHub Pages) em **Chromium, Firefox e WebKit** com [Playwright](https://playwright.dev), e os cenários são escritos em **Gherkin em português** com [playwright-bdd](https://github.com/vitalets/playwright-bdd):

```gherkin
Esquema do Cenário: Nota com erro mostra a rejeição que a SEFAZ daria
  Quando eu abro o arquivo "<arquivo>"
  Então o veredito é "Provável rejeição"
  E o resumo aponta a rejeição "<rejeicao>"
  E vejo o problema "<problema>"
```

- **Validação** (`e2e/features/validacao.feature`): notas sem erro em XML e TX2, rejeições 225, 502, 532, 547, 610 e 629, e o valor sugerido para cada erro de cálculo.
- **Uso** (`e2e/features/uso.feature`): colar o conteúdo, texto que não é nota, menu de exemplos e filtro de erros.
- **Privacidade** (`e2e/features/privacidade-acessibilidade.feature`): registra toda requisição de rede durante a validação e falha se algum dado sair do navegador (qualquer coisa além de `GET` na própria página e nas fontes do Google). É o teste da promessa "nada é enviado para servidor".
- **Acessibilidade:** [axe-core](https://github.com/dequelabs/axe-core) nas telas inicial e de resultado, falhando em qualquer violação grave do WCAG 2 A/AA. O primeiro run achou o rótulo "info" com contraste 4,48:1 (mínimo 4,5:1), já corrigido.
- **Data fixa:** os testes congelam o relógio do navegador em 27/10/2026, a data das notas de exemplo. Sem isso, a regra 228 (emissão com mais de 30 dias) rejeitaria as notas "sem erro" assim que o mês virasse, e os testes quebrariam sozinhos.

Rodam no GitHub Actions a cada push, um job por navegador, com o relatório HTML guardado como artefato.

```bash
npx playwright install   # uma vez, baixa os navegadores
npm run test:e2e         # gera o build e roda tudo
npm run test:e2e:ui      # modo interativo, passo a passo
npm run test:e2e:report  # abre o último relatório
```

### Estrutura

```
schemas/nfe/            XSDs oficiais (PL_010g v1.03)
scripts/build-schemas   XSD -> dicionário de campos + schemas sem anotações
src/core/xml            parser com número de linha e formatador
src/core/xsd            tradução dos erros do libxml2 + varredura completa
src/core/rules          contas e regras de coerência
src/core/tx2            leitura do TX2 e montagem do XML guiada pelo XSD
src/browser             xmllint (wasm) num Web Worker criado de um Blob
src/ui                  interface
exemplos/               notas fictícias usadas nos testes e no menu de exemplos
e2e/features            cenários BDD em português (Gherkin)
e2e/steps               passos dos cenários (Playwright)
```

## Próximos passos

- Visualização da nota (DANFE) como módulo, reaproveitando o mesmo leitor.
- CT-e e DACTE.
- NFS-e padrão nacional (já existe um visualizador separado).

## Créditos

- Schemas da NF-e: Portal Nacional da NF-e (obtidos via [nfephp-org/sped-nfe](https://github.com/nfephp-org/sped-nfe)).
- [xmllint-wasm](https://github.com/noppa/xmllint-wasm) (MIT), sobre o [libxml2](https://gitlab.gnome.org/GNOME/libxml2) (MIT).

Os exemplos usam dados fictícios. Não versione notas de clientes: a pasta `privado/` está no `.gitignore` para isso.
