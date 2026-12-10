# language: pt
Funcionalidade: Formas de usar o validador

  Contexto:
    Dado que abri o validador

  Cenário: Colar o conteúdo em vez de abrir o arquivo
    Quando eu clico em "Colar outro"
    Então vejo a área para colar o conteúdo
    Quando eu colo o conteúdo do arquivo "erro-calculos.tx2" e mando validar
    Então o veredito é "Provável rejeição"
    E o resumo aponta a rejeição "532"

  Cenário: Texto que não é nota fiscal
    Quando eu clico em "Colar outro"
    E eu colo o texto "isso não é uma nota fiscal" e mando validar
    Então o veredito é "Arquivo ilegível"
    E vejo o problema "XML malformado"

  Cenário: Abrir um exemplo pelo menu
    Quando eu escolho o exemplo "XML · chave e totais"
    Então vejo o aviso de exemplo com dados fictícios
    E o resumo aponta a rejeição "502"

  Cenário: Esconder os erros pelo filtro
    Quando eu abro o arquivo "erro-schema-variados.xml"
    E eu escondo os "Erros"
    Então nenhum problema do tipo erro aparece na lista
