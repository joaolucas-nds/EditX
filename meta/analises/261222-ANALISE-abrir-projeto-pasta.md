# ANALISE — Abrir projeto = pasta: a tela de entrada, a pasta sem (ou com vários) `.editx`, e como salvar

> **Status:** Decidida — o dono escolheu as três recomendações (1-A, 2-A, 3-A) em 2026-12-22, pelas perguntas do chat:
> tela de entrada, pasta sem `.editx` avisa e não abre, salvar pelo botão e Ctrl+S → DEC-030.
> **Data:** 2026-12-22 (data de criacao; nao muda depois)
> **Origem:** pedido do dono depois da conferência do LayersList: «Comece abrir projeto = pasta (DEC-019)». A DEC-019 já
> decidiu o MECANISMO (pasta; `ProjectFiles`; Chrome/Edge grava, Firefox/Safari só lê). Esta análise é só sobre o
> COMPORTAMENTO que a DEC não cobre.

## Problema

Hoje o editor abre sempre o exemplo embutido (`App.tsx` cria os stores com `catalogoSimplesExample`), e as imagens vêm do
`UrlProjectFiles` do `npm run dev`. Não há como abrir um projeto de verdade nem salvar o que se edita: tudo o que a UI
mínima faz se perde ao recarregar a página. Sem isto, a F1 não entrega um editor que se use.

## Restricoes / o que foi medido

Lido em 2026-12-22, sobre `c4f29d5`.

**Do repositório**
- `ProjectFiles.read(caminho) → Blob | null` existe (DEC-019); só a implementação por URL. Faltam as duas de pasta.
- `serializeTemplate` / `parseTemplate` existem e são estritos (DEC-013): um `.editx` inválido devolve a lista de erros
  com caminho (`$.pages[1]…`), nunca abre pela metade.
- O histórico (`historyStore`) já sabe se houve mudança desde um ponto — dá para marcar «não salvo» sem campo novo.
- **Não existe ferramenta de criar frame** (nem texto, nem imagem, nem forma): um documento novo, vazio, não teria o que
  editar hoje.

**De fora (pesquisado em 2026-12-22)**
- `showDirectoryPicker`: Chrome e Edge sim; Firefox (posição negativa) e Safari (oposição, por segurança) não — o mesmo
  quadro de 2026-11-17. `<input webkitdirectory>` existe em todos.
- Chrome 122+: permissão persistente — o handle da pasta fica no IndexedDB e, na visita seguinte, `requestPermission()`
  mostra um pedido de três opções («permitir nesta visita», «sempre», «não»). O pedido exige um gesto do usuário: reabrir
  sozinho, sem clique, não existe.

## Opcoes consideradas

**1. O que aparece ao abrir o editor**
- **A. Uma tela de entrada:** «Reabrir <nome do último projeto>» (Chrome/Edge, um clique que já faz o pedido de
  permissão), «Abrir pasta…» e «Ver o exemplo». O exemplo deixa de ser o padrão e vira uma escolha.
- **B. Abre o exemplo, como hoje,** e «Abrir pasta» entra na Toolbar. Menos tela nova; mas o primeiro uso real começa
  dentro de um documento que não é do usuário, e reabrir o último exige ir à Toolbar.

**2. A pasta escolhida não tem `.editx`, ou tem vários**
- **A. Vários: lista para escolher; nenhum: avisa e não abre.** Criar projeto novo fica para quando houver ferramenta
  de criar frame (IDEAS) — um documento vazio hoje não teria o que editar.
- **B. Nenhum: cria um `.editx` novo copiando o exemplo** (com as páginas e os estilos) para o usuário adaptar. Começa
  algo útil já, mas as imagens do exemplo não estarão na pasta dele (áreas cinzas) e o nome «Catálogo Verão» vira dele.

**3. Como salvar (Chrome/Edge; no Firefox/Safari, salvar = baixar um `.editx`, pela DEC-019)**
- **A. Botão «Salvar» e Ctrl+S,** com a marca «não salvo» na Toolbar e o aviso do navegador ao fechar a aba com mudança.
  É o que InDesign, Affinity e os editores de arquivo local fazem: o arquivo no disco só muda quando o usuário manda.
- **B. Salvar sozinho** (um instante depois de cada mudança). Nunca se perde nada; mas o `.editx` no disco passa por
  todos os estados intermediários — e ele é o arquivo que o lote vai ler e que o usuário pode estar versionando ou
  copiando para a gráfica.

**Escolhas técnicas (do chat, não do dono — vão para a entrega):** `.editx` inválido não abre e mostra a lista de erros do
validador; o handle fica no IndexedDB só no Chrome/Edge; o caminho das imagens passa pelo `normalizeProjectPath` e a
caixa do nome do arquivo é procurada sem diferenciar maiúsculas (armadilha do CONTEXT); o exemplo continua acessível
por `?exemplo` para a conferência de tela.

## Recomendacao

**1-A, 2-A e 3-A.** Uma tela de entrada (porque reabrir pede um clique de qualquer jeito, e ele cabe aí); vários `.editx`
numa lista e nenhum avisando (criar projeto novo espera a ferramenta de criar frame); salvar pelo botão e Ctrl+S, com
«não salvo» à vista. Provavelmente duas entregas: abrir (a tela, as duas pastas, o erro de validação) e salvar.

**Melhor argumento contra:** 3-B é o que Canva e Figma fazem, e o usuário-alvo vem deles — esquecer de salvar é a perda
mais comum. O aviso ao fechar a aba e a marca «não salvo» mitigam, mas não zeram.

## Riscos

- **Permissão negada ou esquecida** (o usuário clica «não» no pedido): a tela de entrada volta ao «Abrir pasta…» — a
  entrega precisa testar o caminho da recusa, não só o do sucesso.
- **Pasta enorme no `webkitdirectory`** (Firefox/Safari carregam a lista inteira): não medido; medir com uma pasta de
  centenas de imagens antes de declarar pronto.
- **Gravar por cima de um `.editx` mudado fora do editor** (o usuário editou o arquivo em outro lugar): comparar a data
  do arquivo antes de salvar e avisar.

## Ponto de decisao

Três respostas do dono: (1) tela de entrada ou exemplo direto; (2) pasta sem `.editx`: avisa ou cria a partir do exemplo;
(3) salvar pelo botão ou sozinho. Com elas, isto vira DEC-030 e as entregas.
