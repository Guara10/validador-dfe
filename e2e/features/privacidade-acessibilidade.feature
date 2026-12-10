# language: pt
Funcionalidade: Privacidade e acessibilidade
  A nota tem CNPJ, nomes e valores de clientes: o validador promete que
  "nada é enviado para servidor". Este teste confere essa promessa.

  Contexto:
    Dado que abri o validador

  Cenário: O conteúdo da nota não sai do navegador
    Quando eu abro o arquivo "erro-chave-e-totais.xml"
    E eu clico em "Colar outro"
    E eu colo o conteúdo do arquivo "nfe-valida.tx2" e mando validar
    Então nenhum dado da nota saiu do navegador

  Cenário: Tela inicial acessível
    Quando eu clico em "Colar outro"
    Então a página não tem problemas graves de acessibilidade

  Cenário: Tela de resultado acessível
    Quando eu abro o arquivo "erro-calculos.tx2"
    Então a página não tem problemas graves de acessibilidade
