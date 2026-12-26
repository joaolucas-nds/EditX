# IDEAS.md — Ideias, Sugestões e Visão de Futuro

> Captura TODAS as ideias — tanto as suas quanto as sugeridas pelo Claude.
> Funciona como "segundo cérebro" do projeto.
> Nunca perde: ideia implementada vai para «Concluídas»; ideia recusada vai para «Descartadas» com o motivo.

**Mudanças nesta revisão (2026-11-10):** nova seção «🛌 Adiadas» (template do KCM v1.135.0),
vazia por enquanto; feedback do merge v1.135.0 em «Feedback para o Kit»; corrigida a frase de
«Concluídas» que ainda dizia «pré-boilerplate». Nenhuma ideia mudou de status. A nota de
2026-07-11 saiu; a reestruturação que ela descrevia está em DEC-010.

---

## 💡 Ideias Ativas — Usuário

> Decididas (ver DECISIONS.md), aguardando implementação — nenhuma ainda é código.

### 2026-05 — Ferramenta de geração em massa de materiais editoriais via CSV
Editor visual estilo Canva/Figma especializado em geração em massa de catálogos,
cartazes, cartazes digitais de story, menu digital, menu imprimível, menu PDF com
índice, cardápios, menus C-fold e Z-fold — populados a partir de um CSV.
**Detalhes originais (preservados):** *"geração completa de catalogo de produtos,
cartazes de ofertas, cartazes digitais de story, menu digital, menu de story, menu
imprimivel, menu de estilo pdf com index, cardapios imprimiveis, menus c fold, z fold
entre outras produções editorias, de forma a ser mais 'pratica' em popular coisas em
massa (pegaria os dados de um csv)"*
**Impacto:** alto — é o produto inteiro. **Onde vive no schema:** raiz do `.editx`,
todos os tipos de documento.

### 2026-05 — Interface "Canva-like" com opções de coluna
Nomear e marcar o padrão/modelo de cada informação do CSV visualmente, em vez de editar
JSON à mão. **Onde vive:** mapeamento CSV → frames no canvas (`ColumnMapper.ts`, `CsvMapper.tsx`).

### 2026-05 — Templates salvos e reutilizáveis
Poder abrir um template já usado para atualizar uma peça já produzida (ex.: trocar só os
preços de um catálogo). **Onde vive:** arquivo `.editx` + gerenciador de templates.

### 2026-05 — Frames de imagem populáveis por nome de arquivo
Se o CSV contiver o nome exato do arquivo de imagem, o frame popula sozinho.
**Impacto:** alto — resolve um dos maiores pontos de atrito do fluxo. **Onde vive:**
`ImageResolver.ts`.

### 2026-05 — Frames de texto com comportamento configurável nas bordas
Referência ao Figma: crescer horizontal (com alinhamento esq/meio/dir), crescer vertical
(alinhamento cima/meio/baixo), ou não ultrapassar (com redução automática de fonte).
**Onde vive:** especificado como os 4 modos de overflow (`grow-vertical`,
`grow-horizontal`, `fixed-shrink`, `fixed-clip`) — ver CONTEXT.md, seção "Como o Motor de
Overflow Funciona".

### 2026-05 — Sistema de estilos de texto globais
Referência ao Affinity Publisher e ao Word: alterar um estilo atualiza todos os frames
vinculados automaticamente. **Impacto:** alto — essencial para manter identidade visual
consistente em lote. **Onde vive:** `StyleRegistry.ts` (funções puras sobre o mapa do documento,
DEC-015) + herança via `basedOn` (DEC-014); a propagação na tela vem com o `documentStore`.

### 2026-05 — Suporte a formas, objetos, bordas, ornamentos, paletas de marca
**Onde vive:** `FrameShape.ts` + `palette.brand` no `.editx`.

### 2026-05 — Rodar no navegador ou como app desktop
**Onde vive:** web primeiro (Fase 1); desktop via Tauri (Fase 5 do ROADMAP).

---

## 🤖 Ideias Ativas — Assistente

> Sugestões do Claude já aceitas, aguardando implementação.

### 2026-05-24 — Tauri em vez de Electron para desktop
Bundle 15× menor (~10MB vs ~150MB), sem Chromium embutido, mais seguro. → DEC-005.
**Prioridade:** média (Fase 5 do ROADMAP).

### 2026-05-24 — BatchGenerator.ts em Web Worker
Geração de 200+ itens no thread principal trava a UI; Worker mantém a interface
responsiva com progresso em tempo real. → DEC-007. **Prioridade:** alta.

### 2026-05-24 — TemplateSchema.ts implementado primeiro
Contrato entre todos os módulos; implementar o canvas antes dos tipos cria
inconsistências difíceis de corrigir. → DEC-009. **Prioridade:** alta — primeiro item do
backlog em STATUS.md.

### 2026-05-24 — Imagens por caminho relativo + opção "empacotar" em base64
Mantém o `.editx` leve e versionável; base64 só quando o usuário precisar compartilhar
sem a pasta de imagens. → DEC-002. **Prioridade:** média.

### 2026-05-24 — `outputNaming` no `csvMapping`
Nomeia os arquivos gerados com dados do CSV: `"{nome}-{preco}"` → `"coca-cola-5,99.pdf"`.
Elimina arquivos numerados sem sentido. **Prioridade:** média — já está no schema.

### 2026-05-24 — `skipRowsWhere` no `csvMapping`
Filtro de linhas do CSV direto no template (ex.: `ativo = "sim"`), evita limpar o CSV
antes de importar. **Prioridade:** baixa — já está no schema.

### 2026-05-24 — Campo `isDataPage: true` nas páginas
Em catálogos, a página de produto se repete por linha do CSV; a capa é estática. Sem essa
flag o sistema não sabe qual página repetir. **Prioridade:** alta — sem isso, catálogos
multipágina não funcionam.

### 2026-05-24 — `fallback` em frames de imagem
Em lotes de 500 produtos, é provável que alguns não tenham imagem. Sem fallback, o frame
quebra ou fica vazio. **Prioridade:** alta — já está no schema (`FrameImage.fallback`).

---

## 🛌 Adiadas

> Decisão consciente de não fazer agora. Cada item com **o gatilho que a traz de volta** («quando o
> terceiro caso aparecer», «se o build passar de X»): ideia adiada sem gatilho é ideia perdida.

- **Validação do `.editx` por biblioteca de schema (zod/valibot)** — adiada porque faria o schema da
  biblioteca virar a fonte dos tipos, invertendo a DEC-009 (ver DEC-013) — **volta quando** o
  `TemplateValidator.ts` divergir do tipo em produção pela segunda vez, ou passar de ~600 linhas.
- **`orientation` coerente com `width`/`height`** — hoje `width`/`height` mandam e `orientation` é só
  metadado (DEC-016); nada impede um `.editx` com `orientation: 'landscape'` e página em pé. Adiada porque
  ninguém troca a orientação ainda — **volta quando** a UI permitir trocar a orientação (aí trocar deve
  girar `width`/`height`, e o validador pode cobrar a coerência).
- **`align: 'justify'` de verdade** — na F1 o motor de layout trata `justify` como `left` (DEC-017). Adiada porque
  justificar exige distribuir espaço entre palavras no desenho e no PDF — **volta quando** um template real usar
  texto justificado em várias linhas (catálogo com descrição longa, cardápio).
- **Rotação de frame desenhada** — `transform.rotation` existe no formato, mas o ponto de giro (canto ou centro)
  não está definido; na F1 o frame sai sem girar e avisa no console (DEC-018). **Volta quando** o
  `SelectionManager.ts` permitir girar um frame — aí definir o ponto de giro no JSDoc de `Transform` e desenhar.
- **Editar texto digitando direto no canvas** — com o texto como contorno (DEC-018), a edição na tela pede uma caixa
  de edição por cima do frame. **Volta quando** a UI mínima (Toolbar/PropertiesPanel) existir e editar pelo painel
  se mostrar lento no uso real.
- **Polígono com pontos** — `shape: 'polygon'` existe no formato, mas sem os pontos (DEC-020); na F1 sai como
  retângulo vermelho de erro. **Volta quando** um template real precisar de selo ou estrela — aí acrescentar
  `points` (relativos ao frame, de 0 a 1) ao `ShapeFrame` e ao validador, com o exemplo usando o campo.
- **Texto que cresce vira fixo ao arrastar no eixo que cresce** (como o Figma) — adiada na DEC-023: hoje esse frame
  só mostra as alças do eixo livre. Trocar muda o `overflow.mode` no mesmo arraste e pede uma regra (fixo com
  redução ou com corte?). **Volta quando** alguém precisar fixar a altura de um texto que cresce pela tela.
- **Encaixe e guias ao mover** — adiada na DEC-023. **Volta depois** da multi-seleção com alinhamento: as guias
  reaproveitam as contas de alinhar.
- **Contorno ao passar o mouse sobre um frame** — sugestão do chat (2026-11-19). **Volta quando** a conferência ou o
  uso mostrarem que se clica no frame errado (frames sobrepostos, frame de texto sem fundo).
- **Atalhos de alinhar e distribuir** (os do Figma: Alt+A/D/W/S/H/V) — adiados na DEC-024: Alt+D vai à barra de
  endereço no Chrome/Edge, Alt+Shift troca o idioma do teclado no Windows, Ctrl+Alt é o AltGr no ABNT — nada disso
  medido. **Volta quando** a Toolbar existir e alguém pedir atalho, ou no app desktop (Tauri, Fase 2), onde os
  conflitos do navegador somem.
- **Redimensionar em grupo** — adiado na DEC-024: o grupo só move. **Volta quando** um template pedir aumentar vários
  frames juntos — aí decidir o que acontece com o texto que cresce e com a imagem `fit` dentro do grupo.
- **`SelectionManager.ts` acima das ~300 linhas** do CONTEXT (357 com a wo0023). Candidato a sair: o grupo
  (`withGroupReleased`, `styleGroup`, `movedBy`, `sameMembers`). **Volta quando** a seleção ganhar a próxima
  responsabilidade (encaixe e guias, ou girar).
- **Zoom na Toolbar** (caber na janela, 100%, +/−) — fora da DEC-025: o canvas só enquadra, zoom ainda não é ação.
  **Volta quando** o zoom virar ação do editor (com a roda do mouse e Ctrl+0/Ctrl+1) — aí ganha botão na barra.
- **Barra flutuante sobre a seleção** (Canva, Balsamiq) — descartada como primeira barra na DEC-025: precisa seguir a
  seleção no canvas (zoom, borda da página). **Volta quando** a barra fixa ficar longe demais do frame em uso (tela
  grande, página pequena).
- **Interface de estilos de texto** (criar e editar estilos; «preço grande» baseado em «preço») — fora da DEC-026; **voltou na
  DEC-034** (2026-12-26), em duas entregas. Vai para «Concluídas» com a segunda.
- **Trocar o pai de um estilo que já existe, reordenar estilos, e levar estilos de um projeto a outro** — sugestão do chat, fora
  da DEC-034. **Volta quando** alguém tiver mais de uma dezena de estilos, ou repetir os mesmos em dois projetos.
- **Desenhar sublinhado, riscado e texto justificado** — o formato aceita, o motor não desenha (DEC-034 os deixa fora da tela). O
  riscado serve ao preço antigo («de R$ 12,99»). **Volta quando** alguém pedir um cartaz de «de/por».
- **Edição em lote com «Misto»** (como o Figma) — fora da DEC-026: com vários frames o painel só conta. **Volta
  quando** o uso pedir mudar a mesma propriedade em vários frames de uma vez (mesma largura, mesma cor).
- **Contas nos campos de número** (`+ - * /`, como o Figma) — o `parseDecimal` recusa. **Volta quando** alguém pedir
  «somar 5 ao X» no campo.
- **Âncora do texto no painel** (`overflow.anchor`: de onde o texto que cresce cresce) — fora da wo0029: a DEC-026 lista
  só o modo de ajuste, e o exemplo não pede. **Volta quando** um texto que cresce precisar crescer para cima ou dos
  dois lados (ex.: título centrado na capa).
- **Trocar o papel do frame no painel** (texto fixo ↔ coluna do CSV) — fora da wo0029: muda a forma do frame (`content`
  some, `csvColumn` entra), e o `setFrameProps` não muda `role`. **Volta quando** alguém precisar transformar um texto
  fixo do template num campo do CSV sem recriar o frame.
- **Campo de nome no frame** (renomear por duplo clique, como Figma e Sketch) — fora da DEC-028: o LayersList mostra um
  nome derivado do tipo e do conteúdo, sem mudar o formato. **Volta quando** dois frames da mesma coluna ou do mesmo
  tipo ficarem difíceis de distinguir na lista, ou quando o usuário pedir para nomear um frame.
- **Destacar o frame no canvas ao passar o mouse na lista** (como o Canva) — fora da DEC-028: pede um desenho novo no
  canvas. **Volta quando** achar um frame pequeno ou coberto pela lista ficar difícil.
- **Criar projeto novo a partir de um modelo** (cartaz de oferta, catálogo com capa) — a pasta sem `.editx` oferece um
  projeto em branco (DEC-033, parte 3); os modelos prontos seguem aqui. **Volta com** a «Biblioteca de templates».
- **Salvar sozinho** (um instante depois de cada mudança, como Canva e Figma) — fora da DEC-030: o `.editx` no disco é o
  que o lote lê e o que vai para a gráfica, e passaria por todos os estados intermediários. **Volta quando** alguém
  perder trabalho por esquecer de salvar, mesmo com a marca «não salvo» e o aviso ao fechar a aba.
- **Abrir a planilha `.xlsx` direto,** sem salvar como CSV — fora da DEC-031: pede biblioteca nova e tratar abas, fórmulas e
  datas. **Volta quando** o passo de «salvar como CSV» for o que mais atrapalha quem usa.
- **Ir direto a uma linha do CSV** (digitar o número, buscar pelo nome, ou clicar no número que o aviso cita) — sugestão do
  chat, fora da DEC-031, que decidiu só anterior e próxima. **Volta quando** alguém tiver de achar um produto no meio de
  uma lista longa.
- **Avisar quais fotos do CSV faltam na pasta** — sugestão do chat: hoje a foto que falta cai no `fallback` sem aviso no
  painel. **Volta com** o `ImageResolver.ts` (F3), ou antes, se o lote sair com fotos trocadas pelo substituto. (O lote já
  lista as fotos que faltam: DEC-032.)
- **Desenhar o frame arrastando no canvas** (como o InDesign) — fora da DEC-033: pede um modo de ferramenta e disputa o
  arraste no vazio com a seleção. **Volta quando** posicionar e dimensionar depois do clique cansar.
- **Miniaturas na lista de imagens** — sugestão do chat (parte 2 da DEC-033): a lista mostra só o nome e a pasta; abrir
  centenas de fotos para desenhar miniaturas custaria tempo e memória. **Volta quando** o nome não bastar para escolher.
- **Sugerir a moeda ao importar** («a coluna Preço parece dinheiro; mostrar como R$?») — sugestão do chat: o dono preferiu
  escolher no painel a adivinhar (DEC-033, parte 3); perguntar não erra sozinho. **Volta quando** esquecer de escolher o
  formato virar erro repetido.
- **Escolher na tela a pasta das fotos do CSV** (`imageBasePath`) — sugestão do chat: o projeto novo a adivinha (DEC-033,
  parte 3). **Volta quando** o palpite errar num projeto de verdade, ou com o `ImageResolver.ts` (F3).
- **Trazer uma imagem de qualquer lugar do computador,** copiada para a pasta do projeto — fora da DEC-033: só no Chrome e no
  Edge. **Volta quando** pôr o logo na pasta à mão for o que atrapalha.
- **Criar, duplicar e apagar páginas** — fora da DEC-033: o projeto do zero tem uma página. **Volta quando** alguém quiser
  fazer do zero um catálogo com capa.
- **Copiar e colar frames, também entre páginas** — sugestão do chat, fora da DEC-033, que tem só o duplicar. **Volta com**
  as páginas novas.
- **Editar o filtro do lote na tela** (coluna, operador, valor, ou nenhum) — sugestão do chat: hoje o filtro só muda no
  JSON, e o painel só o mostra. **Volta com** a F3, ou antes, se alguém importar um CSV em que ele atrapalha.
- **O documento inteiro por linha** (frente e verso, com as páginas fixas repetidas) — fora da DEC-032: num catálogo daria uma
  capa por produto. **Volta quando** alguém fizer peça de frente e verso, como cartão de produto.
- **Escolher JPG ou uma resolução menor ao gerar** — sugestão do chat, fora da DEC-032: 500 páginas A4 a 300 dpi dão cerca de
  2 GB em PNG. **Volta quando** o tamanho ou o tempo do lote incomodar.
- **Exportar um frame solto** — era o item «PNG por frame» do ROADMAP; virou exportar a página (DEC-032). **Volta quando**
  alguém precisar de um pedaço da página como imagem.
- **Tirar o `html2canvas` das dependências** — sugestão do chat: está instalado e nada o usa; o lote desenha com o pintor
  próprio (DEC-032). **Volta com** a próxima mudança que já peça `npm install` ao dono.

---

## ✅ Concluídas

*Uma ideia só migra para cá quando o código correspondente estiver de fato funcionando, não quando apenas
especificado no schema ou decidido em DECISIONS.md.*

- **Formatadores nativos de coluna CSV** (2026-05-24: `currency:BRL`, `date:DD/MM/YYYY`, `uppercase`) — **feitos:** aplicados na
  parte 2 da DEC-031 e escolhidos na tela desde a parte 3 da DEC-033.
- **`CanvasEngine.ts` acima das ~300 linhas** (adiada na wo0020) — **feita na wo0022:** a conversão de desenho em
  objeto do Fabric foi para `canvas/FrameObjects.ts`; o engine foi de 388 para 294 linhas, sem mudança de
  comportamento.

---

## 🚫 Descartadas

- **Konva.js como motor de canvas** — descartado em favor do Fabric.js: API de texto e
  serialização menos madura para o tipo de editor necessário. Ver DEC-003.
- **Electron para desktop** — descartado em favor do Tauri: bundle de ~150MB, Chromium
  embutido, RAM elevada. Ver DEC-005.
- **Imagens sempre em base64 no `.editx`** — descartado: arquivo fica imenso e não é
  versionável com Git. Ver DEC-002.
- **Renderizar texto em HTML/CSS sobreposto ao canvas** — descartado: sincronização de
  posição frágil, inviável para exportação. Ver DEC-006.
- **jsPDF** — descartado em favor do pdf-lib: API mais moderna, suporte a PDF/X. Ver DEC-008.
- **Context API do React para estado global** — descartado: re-renders excessivos
  afetariam performance do canvas. Ver DEC-004.
- **Redux Toolkit** — descartado: boilerplate excessivo para um editor; Zustand resolve
  com menos código. Ver DEC-004.

---

## 🔭 Visão de Longo Prazo

> Ideias grandes demais para o ROADMAP atual, sem fase definida ainda.

- **Biblioteca de templates:** templates pré-prontos para os tipos mais comuns
  (supermercado, restaurante, boutique) — usuário abre, importa CSV, gera
- **Integração com Google Sheets:** importar dados diretamente de uma planilha sem
  exportar CSV
- **Reconhecimento de imagem por IA:** sugerir crop ideal da imagem dentro do frame
  (evitar rostos cortados, produto centralizado)
- **Exportação para redes sociais:** formatos otimizados para Instagram Feed, Stories,
  WhatsApp Business Catalog
- **Versão colaborativa:** múltiplos usuários editando o mesmo template (fase muito distante)
- **Plugin para Canva ou Figma:** exportar o sistema de frames para o workflow de quem já
  usa essas ferramentas
- **Modo "atualização de preços":** abrir catálogo existente, importar CSV com apenas os
  preços atualizados, regenerar só as páginas que mudaram

---

## 📌 Feedback para o Kit

> Desvios estruturais deste projeto em relação ao kit — material que volta para evoluir o KCM.

### 2026-07-11 — Integração do template-update (v2)
Ao aplicar o template-update, identificamos que o projeto vinha usando STATUS.md para
guardar plano de fases de médio/longo prazo (deveria estar em ROADMAP.md) e IDEAS.md sem
separação física entre ideias ativas e concluídas — ambos desvios das próprias regras de
higiene do kit, não causados pelo template em si, só expostos por ele ao comparar
estrutura. Também renomeamos `HISTORICO.md` para `HISTORY.md` para consistência de nomes
em inglês com os demais arquivos (CONTEXT/STATUS/DECISIONS/CHANGELOG/IDEAS/GLOSSARY/ROADMAP).
Ver DEC-010 para o registro completo da decisão.

### 2026-11-10 — Merge do template-update v1.135.0 (modo Code)
- **Nota da tabela de gatilhos contradiz o nicho:** o CEREBRO do kit diz que CHANGELOG/ROADMAP são
  «de outros nichos» e não se criam, mas o manifesto do nicho Desenvolvimento envia os dois. Mantida
  aqui a nota viva que os declara ativos (DEC-012).
- **`IDEAS` do template traz «📮 Feedback para o ASU» mesmo com ASU = `nao`** — seção de modo
  desligado viaja no template. Não adotada aqui.
- **`settings.json` do kit sem `Bash(date:*)`:** as três skills mandam rodar `date +%y%m%d-%H%M`
  para nomear o relatório; sem a permissão, cada relatório pede aprovação. Acrescentada aqui.
- **A contradição do v1.122.0 (CEREBRO «não remova sozinho» × manifesto «remova») está resolvida
  no v1.135.0** — os dois agora dizem «sobra sai, dita no relatório».
- **O kit cobra `GIT_OPTIONAL_LOCKS=0` no chat, mas o prompt de merge manda rodar `git status`
  ANTES de o CEREBRO novo ser lido** — quem está atrás de versão roda o comando sem a variável.
  Valeria pôr a variável no próprio prompt do merge.

### 2026-11-18 — Merge do template-update v1.151.0
- **Pacote gerado sem o SO marcado** — o CEREBRO e as Instruções do pacote vieram sem «Ambiente (sistema
  operacional)» nem a linha do Windows/CMD, embora o projeto declare Windows; voltaram por transplante (DEC-022).
  Valeria o gerador ler o SO do projeto vivo.
- **A nota «CHANGELOG/ROADMAP de outros nichos» continua na tabela de gatilhos** — mesmo achado do v1.135.0; a nota
  viva que os declara ativos foi transplantada de novo.
- **O marcador de fim do IDEAS supõe que o arquivo termina em «Feedback»** — aqui termina no modelo de nova ideia;
  o texto foi ajustado à ordem deste arquivo.

### 2026-12-22 — Merge do template-update v1.173.0
- **O kit afirma que a ponte recusa gravar em `.claude/`; aqui ela gravou duas vezes** (2026-12-02 e 2026-12-22, com o
  `sha1` relido). Pode ser diferença de versão do app ou de configuração; vale o kit perguntar em vez de afirmar.
- **Sem `_DELTA.md`, o pacote anterior em `notas-arquivadas/` serviu de delta** — comparar pacote com pacote mostrou
  as 6 diferenças em segundos, contra 23 comparações com o vivo. Vale o prompt sugerir isso quando o `_DELTA` falta.

### 2026-12-02 — Merge do template-update v1.172.0
- **Pacote gerado sem o SO marcado, de novo** — terceiro merge seguido em que «Ambiente (sistema operacional)» e a
  linha do Windows voltam por transplante (DEC-022, DEC-027). O gerador poderia ler o SO do projeto vivo.
- **A nota «CHANGELOG/ROADMAP de outros nichos» continua genérica na tabela de gatilhos** — transplantada pela terceira vez.
- **O pacote cortou das Instruções a linha «Este arquivo é a FONTE… cole lá»** — o dono manteve (DEC-027): é ela que
  lembra o passo de recolar no painel, que é exatamente o que o merge deixa pendente.
- **O `LOG-TEMPLATE` do pacote é mais magro que o vivo** (sem Problemas, Arquivos modificados, Atenção) e tira do molde
  «duas conversas no mesmo dia = o mesmo arquivo»; ficou o vivo.
- **O topo do STATUS tinha uma contagem copiada à mão** («9 de 15») que envelheceu calada — o caso da regra «não congele
  o que um artefato vivo responde». Virou «11 de 16 — conte no ROADMAP».

---

## 📌 Template para nova ideia

```markdown
### [Data]

**Origem:** [sua ideia / sugestão do Claude / pesquisa]
**Ideia:**
**Problema que resolve:**
**Impacto estimado:** alto | médio | baixo
**Complexidade:** alta | média | baixa
**Status:** nova
```

---

> **Fim do IDEAS.** Acréscimo entra sob o título da seção certa, nunca aqui embaixo: o fim do arquivo é o modelo de nova ideia, e o que cai nele se perde do lugar dele (texto do kit, ajustado à ordem deste arquivo).
