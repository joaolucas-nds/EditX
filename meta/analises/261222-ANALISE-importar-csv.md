# ANALISE — Importar o CSV: de onde vem o arquivo, como as colunas se ligam ao template e o que aparece na tela

> **Status:** Decidida — o dono escolheu as três recomendações (1-A, 2-A, 3-A) em 2026-12-22, pelas perguntas do chat →
> DEC-031.
> **Data:** 2026-12-22 (data de criacao; nao muda depois)
> **Origem:** pedido do dono depois da parte 2 de abrir projeto (DEC-030): «comece a análise do CSV (importar e ligar às
> colunas do template)». O formato já existe (`csvMapping` no `.editx`: colunas com nome, tipo e formatador; frames de
> dados com `csvColumn`). Esta análise é sobre o COMPORTAMENTO, que nenhuma DEC cobre.

## Problema

Os frames de dados mostram `{nome}` e `{preco}`: não há como ver um produto de verdade no template, nem como o lote
(próximo item da F1) saber de onde ler. As colunas do template só existem se alguém as escreveu no JSON à mão — o IDEAS
pede o contrário («nomear e marcar visualmente, em vez de editar JSON»).

## Restricoes / o que foi medido

Lido e medido em 2026-12-22, sobre `34472f4` (PapaParse 5.5.4, Node 22, na cópia Linux).

**Do repositório**
- O `.editx` guarda delimitador, codificação e colunas, mas NÃO guarda qual é o arquivo CSV. Lembrá-lo pede um campo novo
  no formato (opcional: os `.editx` de hoje continuam abrindo; um EditX mais antigo recusaria o novo, porque o validador é
  estrito — DEC-013).
- `frameText` e `prepareImageDrawings` são os dois únicos pontos que decidem o que um frame de dados mostra; mostrar uma
  linha do CSV cabe neles.
- A pasta aberta já lê qualquer arquivo por caminho (`ProjectFolder.read`), no Chrome/Edge e no Firefox/Safari.
- O exemplo declara `delimiter: ','`, filtra pela coluna `ativo`, que não está nas colunas dele, e não tem CSV.
- Não há tipos do PapaParse instalados (`@types/papaparse`).

**Do CSV que o usuário tem**
- O Excel usa o separador de lista do Windows, não a vírgula, inclusive em «CSV UTF-8 (delimitado por vírgulas)»; onde a
  vírgula é decimal, sai `;` (fóruns e suporte da Microsoft). O `,` gravado no template não serve de regra.
- Detecção do separador pelo PapaParse: sem ignorar linhas vazias, errou 7 de 8 casos simples (`nome;preco` virou UMA
  coluna); ignorando-as, errou 2 — nome com vírgulas sem aspas, e a linha `sep=;` do Excel. Contar os separadores só no
  cabeçalho acertou os 8 (a linha `sep=;` ainda precisa ser pulada).
- Codificação: um CSV «comum» do Excel (Windows-1252) lido como UTF-8 vira «P�o». Decodificar em modo estrito acusa o
  erro, e aí o Windows-1252 lê certo; o contrário não acusa nada. Então: UTF-8 estrito primeiro, Windows-1252 depois.
- Número: `Number('5,99')` é `NaN` e `parseFloat('1.234,56')` é 1,234 — preço errado sem aviso. O `Intl` formata
  `R$ 1.234,50` com espaço que não quebra (U+00A0), e a Montserrat tem o desenho dele.
- Cabeçalho repetido: o PapaParse renomeia para `nome_1` e só avisa no console.
- Tempo: 500 linhas em 2 ms, 5.000 em 23 ms, 50.000 em 0,3 s. Importar não precisa de Web Worker (o lote precisa).

**De fora:** no InDesign (Data Merge), o cabeçalho vira a lista de campos, há visualização do registro com «próximo» e
«anterior», e a queixa recorrente é não saber se os dados mostrados são os atuais depois de mudar a planilha.

## Opcoes consideradas

**1. De onde vem o CSV**
- **A. Da pasta do projeto:** «Dados» lista os `.csv` da raiz (um só: entra direto); o nome fica no `.editx`, e reabrir o
  projeto já traz os dados. «Atualizar dados» relê depois de salvar no Excel. Pede o campo novo e que o usuário ponha o
  CSV na pasta.
- **B. De qualquer lugar, escolhido a cada vez:** sem mudar o formato; mas reabrir o projeto pede o arquivo de novo, e
  «atualizar» é escolher de novo.
- **C. Abrir o `.xlsx` direto:** tiraria o passo de salvar como CSV e, com ele, separador e codificação; exige biblioteca
  nova e tratar abas, fórmulas e datas. Descartada para a F1; fica no IDEAS.

**2. Como as colunas se ligam**
- **A. Sozinhas pelo nome, e o usuário resolve as que sobram:** compara sem diferenciar maiúsculas, acentos e espaços das
  pontas («Preço » = `preco`). Coluna do template que não está no CSV aparece com uma lista para escolher; coluna nova do
  CSV entra na lista do painel (tipo imagem se os valores parecem arquivos de imagem; senão, texto). Tudo numa entrada de
  desfazer.
- **B. Sempre confirmar numa tela de mapeamento,** coluna por coluna, a cada importação. Nada passa sem ser visto, mas a
  atualização semanal de preços, o uso mais comum, paga a tela toda vez.
- **C. Só o nome exato, erro no resto:** o mais simples; um «Preço» no lugar de «preco» trava quem não edita JSON.

**3. O que aparece na tela depois de importar**
- **A. O canvas mostra uma linha de verdade,** com «Linha 3 de 120», anterior e próxima: nome, preço formatado e foto.
  Desligável, para voltar a ver `{nome}`. O mesmo código que preenche a página serve ao lote.
- **B. Só a contagem** («120 linhas, 3 colunas ligadas»); ver as linhas fica para o `BatchPreview` da F3. Entrega menor,
  mas o primeiro texto longo que não cabe só aparece no PNG pronto.

**Escolhas técnicas (do chat, não do dono — vão para a entrega):**
- Separador contado no cabeçalho, fora de aspas; o do template só desempata. `sep=` pulado. Codificação como medido.
- Primeira linha é sempre o cabeçalho nesta versão; nome vazio ou repetido é recusado com aviso, não renomeado.
- Preço pt-BR: vírgula é decimal; ponto seguido de exatamente três dígitos é milhar (`1.234` = 1234), senão é decimal
  (`5.99`); `R$` é aceito. O que não for número aparece como está escrito, e a contagem desses casos aparece na importação.
- Foto que não existe cai no `fallback`, como hoje; o nome é procurado sem diferenciar maiúsculas (armadilha do CONTEXT).
- Os dados não entram no `.editx` nem no desfazer; só a ligação das colunas e o nome do arquivo entram.
- Tipos mínimos do PapaParse declarados no projeto, como os da pasta: sem `npm install` para o dono.

## Recomendacao

**1-A, 2-A e 3-A**, em duas entregas: (1) ler o CSV e ligar as colunas, com o aviso do que não casou; (2) mostrar a linha
no canvas. O projeto já é a pasta (DEC-019), e as fotos já têm de estar nela; o CSV ao lado faz o projeto inteiro
reabrir com um clique. Ver a linha de verdade é o que mostra, antes do lote, o nome que não cabe e a foto que falta.

**Melhor argumento contra:** 1-A muda o formato e obriga a pôr o CSV na pasta — quem exporta do sistema da loja tem o
arquivo em Downloads. E 3-A adianta trabalho da F3. O primeiro se mitiga dizendo na tela qual é a pasta; o segundo quase
não custa, porque preencher a página com uma linha é passo obrigatório do lote de qualquer jeito.

## Riscos

- **Ligação errada em silêncio** (duas colunas parecidas): só liga sozinho quando há UM candidato; com dois, pergunta.
- **`1.234` querendo dizer 1,234:** raro em preço; o número formatado aparece no canvas (3-A), e é ali que se vê.
- **CSV aberto no Excel** pode estar bloqueado para leitura no Windows: não medido; conferir no Chrome do dono.
- **`skipRowsWhere` diz uma coisa e se chama outra:** o nome é «pule as linhas onde», e o JSDoc, o GLOSSARY e o IDEAS
  dizem «gere só onde `ativo = sim`». Estas duas entregas não aplicam o filtro; o lote precisa resolver isso antes.

## Ponto de decisao

Três respostas do dono: (1) o CSV mora na pasta do projeto ou é escolhido a cada vez; (2) as colunas se ligam sozinhas
ou passam sempre por uma tela; (3) o canvas mostra uma linha de verdade já agora ou só na F3.
