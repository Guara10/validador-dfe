# language: pt
Funcionalidade: Validação de NF-e e NFC-e
  Como analista de suporte
  Quero abrir o XML ou o TX2 de uma nota
  Para saber, antes de transmitir, se ela vai ser rejeitada e como corrigir

  Contexto:
    Dado que abri o validador

  Cenário: Nota XML sem erros
    Quando eu abro o arquivo "nfe-valida.xml"
    Então o veredito é "Nenhum problema encontrado"
    E o resumo não aponta nenhuma rejeição
    E o filtro de erros mostra 0

  Cenário: Nota TX2 sem erros
    Quando eu abro o arquivo "nfe-valida.tx2"
    Então o veredito é "Nenhum problema encontrado"
    E o filtro de erros mostra 0

  Esquema do Cenário: Nota com erro mostra a rejeição que a SEFAZ daria
    Quando eu abro o arquivo "<arquivo>"
    Então o veredito é "Provável rejeição"
    E o resumo aponta a rejeição "<rejeicao>"
    E vejo o problema "<problema>"

    Exemplos:
      | arquivo                          | rejeicao | problema                                       |
      | erro-chave-e-totais.xml          | 502      | Chave de acesso não bate com os dados da nota  |
      | erro-chave-e-totais.xml          | 629      | vProd diferente de qCom × vUnCom (item 2)      |
      | erro-calculos.tx2                | 532      | vICMS diferente de vBC × pICMS (item 2)        |
      | erro-calculos.tx2                | 610      | Total da nota (vNF) não fecha com os totais    |
      | erro-225-caractere-invalido.tx2  | 225      | xNome fora do formato                          |
      | erro-schema-variados.xml         | 225      | Falta a tag <natOp> em <ide>                   |
      | erro-devolucao-referencia.tx2    | 547      | Chave referenciada com dígito verificador inválido |

  Esquema do Cenário: Erro de cálculo vem com o valor que fecha a conta
    Quando eu abro o arquivo "<arquivo>"
    Então o problema "<problema>" sugere a correção "<valor>"

    Exemplos:
      | arquivo                  | problema                                     | valor   |
      | erro-calculos.tx2        | vICMS diferente de vBC × pICMS (item 2)      | 138.00  |
      | erro-calculos.tx2        | Total da nota (vNF) não fecha com os totais  | 2650.00 |
      | erro-chave-e-totais.xml  | vProd diferente de qCom × vUnCom (item 2)    | 1150.00 |
      | erro-chave-e-totais.xml  | cDV diferente do dígito da chave             | 6       |
