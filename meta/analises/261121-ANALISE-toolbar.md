# ANALISE — A Toolbar da UI mínima: onde fica, o que entra e com que ícones

> **Status:** Decidida — o dono aceitou as três recomendações em 2026-11-23 («Toolbar: vou com as três recomendações
> (barra fixa no topo, desfazer/refazer/página/alinhar/distribuir, lucide-react); escreva a WO») → DEC-025; aplicação:
> wo0025. O texto abaixo fica como estava quando foi decidido, com UMA correção medida depois: o `lucide-react` não
> está mais em 0.x — o `npm` serve a 1.77.0 (medido em 2026-11-23: ISC, sem dependências, `react` de 16.5.1 a 19 como
> par), e a wo0025 a fixa exata.
> **Data:** 2026-11-21 (data de criacao; nao muda depois)
> **Origem:** pedido do dono depois da wo0024: «Comece a análise da Toolbar da UI mínima». O backlog põe a UI mínima
> (Toolbar, PropertiesPanel, LayersList) como próximo item, a Toolbar primeiro (STATUS, «Próximo passo»).

## Problema

O editor só tem o canvas ocupando a janela. Alinhar e distribuir existem como ações, mas só pelo console (DEC-024);
desfazer e refazer só pelo teclado; trocar de página só pela URL (`?page=`). Quem não é desenvolvedor não alcança
nada disso. A Toolbar é a primeira peça de interface fora do canvas — e as escolhas dela (posição, conteúdo, ícones,
estilo) viram o padrão das que vêm depois (os dois painéis).

## Restricoes / o que foi medido

Lido em 2026-11-21, sobre `e74d3df` (wo0024 empurrada).

**Do repositório**
- `src/ui/` tem só `CanvasView.tsx`, `EditorActions.ts` e `EditorShortcuts.ts` (+ testes). `App.tsx` desenha só o
  `CanvasView`; `index.css` é um reset mínimo; `index.html` ainda diz `lang="en"` e título `editor-editorial`.
- Nenhuma biblioteca de componentes, de CSS ou de ícones no `package.json`. `public/icons.svg` é sobra do scaffold.
- O que a Toolbar pode chamar já existe e é testado: `undo`/`redo` (`documentStore`), `selectAll`, `align` (6 bordas),
  `distribute` (2 eixos) e `nudge` (`EditorActions`), `setPage` (`documentStore`). Não existe ação de criar frame, de
  zoom, nem de abrir/salvar `.editx` pela interface.
- **Pendência aberta (STATUS):** as ações leem a caixa do canvas um redesenho atrasada; duas ações de alinhar no MESMO
  clique erram a segunda. Um botão que chama uma ação só não dispara o problema — dois cliques seguidos são tarefas
  separadas, com redesenho no meio (medido na conferência da wo0023: com 100 ms entre as duas, o certo).
- Os testes rodam em Node, sem DOM: componente React não tem teste automático aqui; a regra de quando cada botão está
  habilitado pode ser pura e testada.
- O `CanvasView` já se reajusta ao tamanho do contêiner (dois `ResizeObserver`, FIX-002): uma barra que ocupe altura
  não pede mudança nele.

**Das ferramentas de referência (pesquisa, 2026-11-21)**
- **Canva:** barra fixa abaixo do cabeçalho, que muda com o elemento selecionado («quick actions toolbar»); alinhar
  fica no menu «Posição» dessa barra; com um elemento, alinha à página; com vários, à seleção — a mesma regra da
  DEC-024.
- **Figma UI3:** a barra de ferramentas foi para baixo, flutuando, e o alinhamento mora no painel de propriedades à
  direita; o fórum oficial tem muita reclamação das duas mudanças (barra flutuante se mistura ao conteúdo; alinhamento
  difícil de achar no painel).
- **Lucide (`lucide-react`):** licença ISC, sem dependências, mantido; o `npm` ainda o versiona em 0.x — a versão sai do
  `npm install` na hora, não daqui.

## Escolhas tecnicas (minhas — vão para as armadilhas da WO)

1. **Layout do `App` em grade CSS** com áreas nomeadas: a barra em cima, o canvas no meio, e as áreas dos dois painéis
   já previstas (vazias até as WOs deles), para a próxima peça não refazer o layout.
2. **CSS Modules do Vite** (`Toolbar.module.css`): sem dependência nova, com escopo por arquivo. Cores e tamanhos em
   variáveis CSS num só lugar, para os painéis herdarem.
3. **Quem está habilitado é uma função pura** (`toolbarState`: seleção, histórico, página → o que liga e desliga),
   testada em Node; o componente só desenha. Alinhar liga com 1+ frame; distribuir com 3+; desfazer e refazer pelo
   histórico.
4. **Cada botão chama UMA ação** — a pendência das caixas atrasadas não é tocada nesta WO e continua no backlog, com o
   gatilho «antes de um botão chamar duas ações juntas». Vai como armadilha.
5. **Textos em pt-BR**, com `title`/`aria-label` em cada botão e o atalho quando houver («Desfazer (Ctrl+Z)»); `lang` e
   `<title>` do `index.html` passam para `pt-BR` e «EditX». Textos num módulo só, para uma tradução futura.
6. **Trocar de página pela barra** (um `<select>` com as páginas do documento) substitui a URL como caminho normal; o
   `?page=` continua como página inicial de desenvolvimento.

## Opcoes consideradas (para as três perguntas do dono)

**1 — Onde fica**
- **A — Barra fixa no topo, contextual** (como o Canva): sempre os comandos do documento (desfazer, refazer, página); os
  de seleção (alinhar, distribuir) aparecem habilitados conforme a seleção. *A favor:* é o modelo da referência do
  produto e o mais previsível; não cobre o desenho. *Contra:* gasta uma faixa de altura.
- **B — Alinhar dentro do PropertiesPanel** (como o Figma UI3). *Descartada como recomendação:* o painel ainda não
  existe, e o Figma é criticado justamente por esconder o alinhamento ali.
- **C — Barra flutuante sobre a seleção** (Balsamiq, a «floating toolbar» do Canva para agrupar). *Descartada como
  recomendação:* precisa acompanhar a seleção no canvas (posição, zoom, borda da página) — mais uma frente ligada ao
  Fabric; e a crítica do Figma vale aqui: se mistura ao conteúdo.

**2 — O que entra nesta primeira Toolbar**
- **A — Desfazer, refazer, a página mostrada, alinhar (6) e distribuir (2).** Fora: criar frame, zoom, abrir/salvar,
  propriedades — cada um é outra frente do backlog. *A favor:* só liga o que já existe e é testado; dá botão ao que hoje
  só o console alcança.
- **B — Com «selecionar tudo» e um botão de zoom para caber.** *Descartada como recomendação:* Ctrl+A já existe; zoom
  não existe como ação (o canvas só enquadra) — seria uma frente nova.
- **C — Já com abrir/salvar `.editx`.** *Descartada:* depende do «Abrir projeto = pasta» (DEC-019), item próprio do
  backlog.

**3 — Ícones**
- **A — `lucide-react`** (ISC, sem dependências): ícones prontos de alinhar, distribuir, desfazer e refazer, no mesmo
  traço; o build só leva os importados. *Contra:* uma dependência nova, e a versão ainda é 0.x.
- **B — SVG próprios** no código. *A favor:* zero dependência. *Contra:* oito ícones de alinhar e distribuir desenhados
  à mão, e os dos painéis depois.
- **C — Só texto** («Alinhar à esquerda»…). *Contra:* oito botões de texto não cabem numa barra; viraria menu.

## Recomendacao

**Uma WO com 1A, 2A e 3A**: barra fixa no topo, contextual; desfazer, refazer, página, alinhar e distribuir;
ícones do `lucide-react`. Com as seis escolhas técnicas acima — o layout em grade já reserva o lugar dos painéis.

*O melhor argumento contra:* uma dependência de ícones por oito botões. A resposta é que os painéis vêm logo depois e
vão precisar de muito mais ícones; desenhar à mão agora é refazer depois — e a ISC sem dependências é o custo mais
baixo que uma biblioteca de ícones tem.

## Riscos

- **Barra e canvas brigando por altura** (o canvas enquadrar antes da barra existir). *Sinal:* a página aparece cortada
  embaixo no primeiro desenho. *Mitigação:* o `ResizeObserver` do `CanvasView` reenquadra; conferência de tela.
- **Botão habilitado que não faz nada** (ex.: alinhar com um frame travado selecionado). *Mitigação:* `toolbarState`
  usa as mesmas regras das ações (só frames selecionáveis); testes em Node.
- **Foco preso no `<select>` de página** engolindo as setas e o Ctrl+Z. *Sinal:* depois de trocar a página, as setas
  trocam de novo de página em vez de empurrar. *Mitigação:* `isTypingTarget` já ignora `<select>`; depois de trocar, o
  foco volta ao corpo — conferência de tela.
- **Pendência das caixas atrasadas** voltar pela porta dos fundos (um botão que chama duas ações). *Mitigação:*
  armadilha na WO e um teste que conta as chamadas por botão.

## Ponto de decisao

Três perguntas, as três com recomendação:

1. **Onde:** barra fixa no topo, contextual, como o Canva — *recomendado* —, ou alinhamento no PropertiesPanel, ou
   barra flutuante sobre a seleção?
2. **O que entra:** desfazer, refazer, página, alinhar e distribuir — *recomendado* —, ou mais (zoom, abrir/salvar)?
3. **Ícones:** `lucide-react` — *recomendado* —, SVG próprios, ou só texto?
