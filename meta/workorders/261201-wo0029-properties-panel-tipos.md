# WO 0029 — PropertiesPanel, parte 2: as seções de texto, imagem e forma (DEC-026)

> **Tipo:** mista — CÓDIGO (ação `setFrameProps`, seções do painel, campos de texto, lista e cor, testes) + DOC (registro nos `meta/` e no log).
> **Config sugerida:** Opus · `/effort` alto — mexe no store, no validador e em vários componentes.
> **Pré-requisito:** escrita sobre `3dfe138` (`docs: registra a conferencia de tela do painel de propriedades`), já em `origin/main`; árvore limpa exceto os arquivos do chat (lista abaixo) e esta WO. 230 testes verdes (relatório da wo0027).
> **Base:** DEC-026 (decidida pelo dono em 2026-11-30; esta é a segunda das duas WOs). As escolhas técnicas que a DEC deixou ao chat estão nas armadilhas e entram na DEC pela Edição 22.
> **Depende de:** wo0027 (`bacc2e3`: painel, `NumberField`, `propertiesState`, `decimalText`).
> **Tamanho:** grande (~2.300 linhas, quase tudo código a copiar). Não foi dividida por tipo porque a ação, o rascunho e os campos são comuns aos três tipos — dividir faria a primeira metade criar peças que só a segunda usa.
> **Arquivos que o chat gravou no disco e esta WO versiona** (`sha1sum` medido pelo chat ao gravar; diferente = PARE e reporte):
> - `e308fe781f0992dcd194f5cf805c3b5036ebaf15  meta/CONTEXT.md` (` M`)
> - `9bc4c0a98bbef2fed594f9320831919ae5803516  logs/2026-12-01.md` (` M`: o chat acrescentou a seção «conversa 2»; você acrescenta a sua no fim — o hash vale só ANTES disso)
> **Arquivos substituídos inteiros** (Edições 13–20) — `sha1sum` de ANTES, medido pelo chat no disco sobre `3dfe138`, e o de DEPOIS (o do texto novo):
> - `src/template/FrameValidator.ts` — antes `89cf54cb482883bd1fa7497f23d9d93fdf04460c` · depois `9f133e800b3dd11b9c2804a9fac8f440452d92a1`
> - `src/store/documentStore.ts` — antes `0301fe13fb432d32f2b6e0e5d854689d426dce97` · depois `a458e1a6d6aca739bd9487b646bd4baf614e8d31`
> - `src/ui/propertiesState.ts` — antes `d522e50d62ecd935bd38d06b5bf78e026f9e1360` · depois `0afc1b6e360d404a8a8ed609a664692ac1081452`
> - `src/ui/propertiesState.test.ts` — antes `8e044a995481020ea974e54e3ddbbd11874b643f` · depois `4ee4c26271d6a48cc6cdfe022433b2f01dd9a4ee`
> - `src/ui/NumberField.tsx` — antes `5f3f642c1d59539f35726f32f76595177cab29c9` · depois `865005df8716d34c99e69a1651b63c7f56870f52`
> - `src/ui/PropertiesPanel.tsx` — antes `1c3638bda9dd4dd4a39a586a4fcbb529bbf2e0e6` · depois `ae4b56248ec77277517c784d3af7ddc24dfb3816`
> - `src/ui/PropertiesPanel.module.css` — antes `9aca3bc4cc32477ca2f980708f46154dc89d7204` · depois `21eb7ff824bb870046087c7ac4e673017d9a4e72`
> - `src/ui/uiText.ts` — antes `6786bad0a4500920870c15c0268b5218b49c27f6` · depois `fc2b774475ad7df2c3f49e13ceb3a5b00b6c8e2a`
> **Âncora semântica:** se um trecho-âncora não bater EXATAMENTE, **PARE e reporte** — nunca chute um lugar próximo.
> **Idempotência:** antes de cada edição, procure o texto NOVO INTEIRO no arquivo. Já está lá = já aplicada (a âncora pode continuar lá quando o texto novo a repete): **PULE** e diga no relatório. Arquivo novo que já existe: **PARE** (salvo se o `sha1sum` for o do texto novo — aí PULE). Arquivo substituído cujo `sha1sum` não é o de antes nem o de depois: **PARE**.
> **Âncoras lidas em** (pelo chat, 2026-12-01, no disco, neste turno, sobre `3dfe138`; recortadas por script como linha inteira e conferidas como ocorrência única): `meta/STATUS.md` — a linha «- **PropertiesPanel, parte 1 …», a linha «*Nada em progresso — …*», as duas linhas do backlog do painel e do campo, e o bloco de «**2026-12-01** — conferência de tela …» até o rodapé; `meta/DECISIONS.md` — o fim da DEC-026 até o título do template de ADR; `meta/ROADMAP.md` — a linha da UI mínima; `meta/CHANGELOG.md` — a linha «- PropertiesPanel, parte 1 …» e a linha do FIX-002 em «Corrigido»; `meta/IDEAS.md` — o item «Contas nos campos de número» (2 linhas).
> **Medido pelo chat** (2026-12-01, numa cópia Linux do repositório com `npm ci`): `npx vitest run` → `Tests  249 passed (249)`; `npx eslint .` → 0; `npx prettier --check "src/**/*.{ts,tsx}"` → limpo; `npm run build` → verde (só o aviso de sempre do tamanho do chunk). As duas provas de vida abaixo derrubaram exatamente o previsto. As edições aplicadas a partir do texto DESTA WO, duas passadas (a segunda pulando todas).
>
> **Canal dos meta neste ciclo = CODE** para `STATUS.md`, `DECISIONS.md`, `ROADMAP.md`, `CHANGELOG.md`, `IDEAS.md` e a sua seção no log (Edições 21–26). `meta/CONTEXT.md` e a seção do chat no `logs/2026-12-01.md` são do chat e já estão gravados — **só versione** (e acrescente a sua seção).

---

## 1. Por que

A parte 1 (wo0027) pôs no painel a posição e o tamanho. Esta WO põe, abaixo delas, a seção do tipo do frame — o que a DEC-026 listou e ainda não se edita sem mexer no `.editx` à mão:

- **Texto:** o estilo (lista dos `textStyles`; família, peso, tamanho e cor do estilo resolvido, só para ler), o texto fixo (frame `static`) ou a coluna do CSV (frame `data`), o modo de ajuste e, no «fixo, diminui a letra», a letra mínima.
- **Imagem:** o arquivo (`static`) ou a coluna (`data`), o ajuste, o alinhamento e o raio dos cantos.
- **Forma:** o preenchimento (nenhum ou cor), a cor, a espessura e o estilo do traço, e o raio (só no retângulo).
- **Cores:** o seletor do navegador, o hexadecimal em texto e as cores da marca (`palette.brand`) como amostras.

Tudo grava pela ação nova `setFrameProps` do `documentStore` — uma entrada de desfazer por campo —, que valida o frame inteiro pelo validador do `.editx` antes de gravar e ignora valor igual ao atual. Corrige junto a pendência da conferência da wo0027: o campo que se foca e se deixa sem digitar não grava mais.

Se escolher um estilo, uma coluna ou uma cor criar mais de uma entrada de desfazer; se focar e sair de um campo criar uma; ou se um valor que o validador recusa chegar ao documento, a aplicação saiu errada.

---

## Edição 0 — conferência antes de tudo (não edita nada)

1. `sha1sum` nos dois arquivos do chat e nos oito substituídos inteiros (cabeçalho, coluna «antes»). Hash diferente = **PARE e reporte**.
2. Baseline: `npm run lint`, `npm run build`, `npm test` — cru. Esperado: 0 erros, build verde, `Tests  230 passed (230)`.
3. `git status -sb` sem `ahead`/`behind`; `git status --short -uall` = ` M logs/2026-12-01.md`, ` M meta/CONTEXT.md`, `?? meta/workorders/261201-wo0029-properties-panel-tipos.md` (3 entradas).
4. Prefixos de teste livres: `grep -rhoE "it\('[A-Z]+[0-9]+" src | sed -E "s/it\('([A-Z]+)[0-9]+/\1/" | sort -u` NÃO pode listar `J`, `V`, `X` nem `Y` (a Edição 4 acrescenta Q7, e Q já existe — esperado).

## Edição 1 — `src/ui/draftText.ts` · criar (quando um campo grava — puro)

**Criar arquivo novo** — `sha1sum` do resultado: `8915b6cc5483469aa2feb6fe3afc573e8c1b34ba`, 43 linhas (se já existir com outro hash: **PARE e reporte**):

````
/**
 * draftText.ts
 *
 * O rascunho de um campo do PropertiesPanel, PURO (DEC-026), testável em Node: o texto de quando
 * o campo ganhou o foco, o que está digitado agora e a função de gravar amarrada ao frame de
 * então. Os campos guardam um destes numa ref (`useDraft.ts`); a regra de QUANDO gravar mora
 * aqui, para o teste alcançá-la sem React.
 */

/** Um campo em edição. */
export interface Draft {
  /** O texto que o campo mostrava quando ganhou o foco. */
  readonly initial: string;
  /** O texto digitado agora. */
  text: string;
  /** Grava o texto — a função de QUANDO o campo ganhou o foco (presa ao frame de então). */
  readonly commit: (text: string) => void;
}

/**
 * Abre um rascunho: o campo ganhou o foco mostrando `initial`.
 *
 * @param initial o texto mostrado no foco (o valor do documento, formatado).
 * @param commit quem grava, amarrado ao frame de agora.
 */
export function startDraft(initial: string, commit: (text: string) => void): Draft {
  return { initial, text: initial, commit };
}

/**
 * Fecha um rascunho: grava se `save` e o texto MUDOU desde o foco. Focar e sair sem digitar não
 * grava — antes gravava, e um valor de 3+ casas virava 2 com uma entrada de desfazer (medido na
 * conferência da wo0027).
 *
 * @param draft o rascunho, ou `null` (campo sem edição aberta: nada a fazer).
 * @param save `false` para Esc (cancela).
 * @returns se chamou o `commit`.
 */
export function finishDraft(draft: Draft | null, save: boolean): boolean {
  if (draft === null || !save || draft.text === draft.initial) return false;
  draft.commit(draft.text);
  return true;
}
````

## Edição 2 — `src/ui/draftText.test.ts` · criar (testes J1–J3)

**Criar arquivo novo** — `sha1sum` do resultado: `8f50d78bc79e6eed26a0b412dda32c650ecf9bd8`, 35 linhas (se já existir com outro hash: **PARE e reporte**):

````
import { describe, expect, it } from 'vitest';
import { finishDraft, startDraft } from './draftText';

/** Um rascunho com um `commit` que anota o que recebeu. */
function draft(initial: string) {
  const saved: string[] = [];
  return { saved, draft: startDraft(initial, (text) => saved.push(text)) };
}

describe('finishDraft', () => {
  it('J1: focar e sair sem digitar não grava (o valor de 3+ casas fica como está)', () => {
    const { saved, draft: d } = draft('10,12');
    expect(finishDraft(d, true)).toBe(false);
    expect(saved).toEqual([]);
  });

  it('J2: texto mudado grava uma vez, com o texto de agora', () => {
    const { saved, draft: d } = draft('10');
    d.text = '12,5';
    expect(finishDraft(d, true)).toBe(true);
    expect(saved).toEqual(['12,5']);
  });

  it('J3: Esc (save = false) não grava; digitar e voltar ao texto do foco também não', () => {
    const { saved, draft: d } = draft('10');
    d.text = '99';
    expect(finishDraft(d, false)).toBe(false);
    const { saved: saved2, draft: d2 } = draft('10');
    d2.text = '1';
    d2.text = '10';
    expect(finishDraft(d2, true)).toBe(false);
    expect(finishDraft(null, true)).toBe(false);
    expect([...saved, ...saved2]).toEqual([]);
  });
});
````

## Edição 3 — `src/ui/colorText.ts` · criar (cor digitada → #RRGGBB — puro)

**Criar arquivo novo** — `sha1sum` do resultado: `4001f941943a543b6ae6cade1c8df511c133ea93`, 24 linhas (se já existir com outro hash: **PARE e reporte**):

````
/**
 * colorText.ts
 *
 * Cor digitada ↔ cor do `.editx` (DEC-026). PURO, testável em Node. O validador exige `#RRGGBB`
 * (DEC-013); o seletor do navegador devolve em minúsculas e quem digita esquece o `#`. Aqui tudo
 * vira `#RRGGBB` em maiúsculas — a forma do exemplo —, para a mesma cor nunca contar como
 * mudança só pela caixa das letras.
 */

/** Seis ou três dígitos hexadecimais, com ou sem `#`. */
const HEX = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

/**
 * Lê uma cor digitada.
 *
 * @param text `#1d3557`, `1D3557`, `#abc` ou `abc` (espaços nas pontas são ignorados).
 * @returns a cor como `#RRGGBB` em maiúsculas, ou `null` se não é uma cor.
 */
export function parseHexColor(text: string): string | null {
  const match = HEX.exec(text.trim());
  if (match === null) return null;
  const digits = match[1].length === 3 ? [...match[1]].map((d) => d + d).join('') : match[1];
  return `#${digits.toUpperCase()}`;
}
````

## Edição 4 — `src/ui/colorText.test.ts` · criar (testes V1–V2)

**Criar arquivo novo** — `sha1sum` do resultado: `c78b090fd971dfc81eb2e75c9d2e701c89715043`, 17 linhas (se já existir com outro hash: **PARE e reporte**):

````
import { describe, expect, it } from 'vitest';
import { parseHexColor } from './colorText';

describe('parseHexColor', () => {
  it('V1: aceita com e sem #, 3 ou 6 dígitos, e devolve #RRGGBB em maiúsculas', () => {
    expect(parseHexColor('#1d3557')).toBe('#1D3557');
    expect(parseHexColor('1D3557')).toBe('#1D3557');
    expect(parseHexColor(' #abc ')).toBe('#AABBCC');
    expect(parseHexColor('fff')).toBe('#FFFFFF');
  });

  it('V2: o que não é cor é recusado (null)', () => {
    for (const text of ['', '#', '#12345', '#1234567', 'red', '#ggg', 'rgb(0,0,0)']) {
      expect(parseHexColor(text)).toBeNull();
    }
  });
});
````

## Edição 5 — `src/ui/useDraft.ts` · criar (o rascunho como gancho do React)

**Criar arquivo novo** — `sha1sum` do resultado: `8284317ddeb85d92011a6e510c8182141412b79d`, 58 linhas (se já existir com outro hash: **PARE e reporte**):

````
/**
 * useDraft.ts
 *
 * O rascunho dos campos do PropertiesPanel como gancho do React (DEC-026). A regra de quando
 * gravar é a do `draftText.ts` (pura, testada); aqui só o que precisa de React: o texto mostrado
 * enquanto se digita e a gravação na DESMONTAGEM — clicar no vazio do canvas esvazia o painel
 * antes do `blur` (a seleção muda no `mousedown`), e o digitado se perderia.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { finishDraft, startDraft } from './draftText';
import type { Draft } from './draftText';

/** O rascunho de um campo. */
export interface DraftField {
  /** O texto a mostrar enquanto o campo edita; `null` = mostre o valor do documento. */
  text: string | null;
  /** O campo ganhou o foco: guarda o texto de agora e quem grava (presa ao frame de agora). */
  begin(initial: string, commit: (text: string) => void): void;
  /** O usuário digitou (ou escolheu no seletor de cor). */
  change(text: string): void;
  /** Fecha: grava se `save` e o texto mudou desde o foco; volta a mostrar o documento. */
  end(save: boolean): void;
}

/** Um rascunho por campo. As três funções são estáveis (servem de dependência de efeito). */
export function useDraft(): DraftField {
  const [text, setText] = useState<string | null>(null);
  // Ref, não estado: o `blur` e a desmontagem precisam do rascunho de AGORA, sem esperar render.
  const draftRef = useRef<Draft | null>(null);

  useEffect(
    () => () => {
      // Desmontado com rascunho: grava (se mudou). Sem rascunho, não faz nada.
      finishDraft(draftRef.current, true);
      draftRef.current = null;
    },
    [],
  );

  const begin = useCallback((initial: string, commit: (text: string) => void) => {
    draftRef.current = startDraft(initial, commit);
    setText(initial);
  }, []);
  const change = useCallback((next: string) => {
    if (draftRef.current !== null) draftRef.current.text = next;
    setText(next);
  }, []);
  const end = useCallback((save: boolean) => {
    const draft = draftRef.current;
    // Solta antes de gravar: o `blur` que vem depois do Esc (ou da desmontagem) não grava de novo.
    draftRef.current = null;
    finishDraft(draft, save);
    setText(null);
  }, []);

  return { text, begin, change, end };
}
````

## Edição 6 — `src/ui/frameProps.ts` · criar (as seções por tipo — puro)

**Criar arquivo novo** — `sha1sum` do resultado: `87729845eb6531a85b1c508d9b2cd6a6d6efa2ca`, 282 linhas (se já existir com outro hash: **PARE e reporte**):

````
/**
 * frameProps.ts
 *
 * A parte PURA das seções de texto, imagem e forma do PropertiesPanel (DEC-026, segunda parte),
 * testável em Node: o que cada seção mostra e como o valor escolhido ou digitado vira mudança no
 * frame (`setFrameProps`). Sem React — o `PropertySections.tsx` só desenha.
 */

import { findFrame } from '../canvas/SelectionGeometry';
import type { EditorStores, FrameProps } from '../store/documentStore';
import { validateFrame } from '../template/FrameValidator';
import { resolveStyle } from '../template/StyleRegistry';
import type { EditxTemplate } from '../template/TemplateSchema';
import type {
  Frame,
  ImageFit,
  ImageFrame,
  ImageHorizontalAlign,
  OverflowMode,
  ShapeFill,
  ShapeStroke,
  StrokeStyle,
  TextFrame,
} from '../types/frame.types';
import { parseHexColor } from './colorText';
import { parseDecimal } from './decimalText';

/**
 * `minFontSize` gravado ao escolher «fixo, diminui a letra» num frame que não tem um: o validador
 * o exige nesse modo. Em pt.
 */
export const DEFAULT_MIN_FONT_SIZE = 6;

/** As opções de cada lista, na ordem do painel (os nomes em pt-BR estão no `uiText.ts`). */
export const OVERFLOW_MODES: readonly OverflowMode[] = [
  'grow-vertical',
  'grow-horizontal',
  'fixed-shrink',
  'fixed-clip',
];
export const IMAGE_FITS: readonly ImageFit[] = ['contain', 'cover', 'fill', 'none'];
export const IMAGE_ALIGNS: readonly ImageHorizontalAlign[] = ['left', 'center', 'right'];
export const FILL_TYPES: readonly ShapeFill['type'][] = ['none', 'solid'];
export const STROKE_STYLES: readonly StrokeStyle[] = ['solid', 'dashed', 'dotted'];

/** Os valores do estilo resolvido, mostrados só para ler: o estilo se escolhe, não se edita. */
export interface StyleSummary {
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  color: string;
}

/**
 * Uma coluna na lista. `mapped: false` = a coluna do frame não está no `csvMapping` com o tipo do
 * frame: aparece mesmo assim, para a lista não mostrar outra no lugar dela.
 */
export interface ColumnOption {
  csvName: string;
  label: string;
  mapped: boolean;
}

/** De onde vem o conteúdo: fixo (o texto ou o caminho) ou uma coluna do CSV. */
export type SourceState =
  { role: 'static'; value: string } | { role: 'data'; column: string; columns: ColumnOption[] };

/** O que a seção do tipo do frame mostra. */
export type FrameSection =
  | {
      type: 'text';
      textStyle: string;
      /** Os estilos do documento, na ordem do `textStyles`. */
      styleNames: string[];
      /** `null` se o estilo não resolve (nome inexistente, ciclo). */
      style: StyleSummary | null;
      source: SourceState;
      mode: OverflowMode;
      /** Só no `fixed-shrink` (nos outros modos o motor não o usa). */
      minFontSize: number | null;
    }
  | {
      type: 'image';
      fit: ImageFit;
      align: ImageHorizontalAlign;
      borderRadius: number;
      source: SourceState;
    }
  | {
      type: 'shape';
      fill: ShapeFill;
      stroke: ShapeStroke;
      borderRadius: number;
      /** O raio só tem efeito no retângulo (JSDoc de `ShapeFrame.borderRadius`). */
      radiusEnabled: boolean;
    };

/** Cada campo das seções — o que `propChange` sabe gravar. */
export type PropKey =
  | 'textStyle'
  | 'content'
  | 'csvColumn'
  | 'overflowMode'
  | 'minFontSize'
  | 'fit'
  | 'align'
  | 'borderRadius'
  | 'src'
  | 'fillType'
  | 'fillColor'
  | 'strokeColor'
  | 'strokeWidth'
  | 'strokeStyle';

/** As colunas do tipo do frame (texto ou imagem); a atual entra no topo se não estiver entre elas. */
function columnsFor(template: EditxTemplate, frame: TextFrame | ImageFrame, current: string) {
  const columns: ColumnOption[] = template.csvMapping.columns
    .filter((column) => column.type === frame.type)
    .map((column) => ({ csvName: column.csvName, label: column.label, mapped: true }));
  if (!columns.some((column) => column.csvName === current)) {
    columns.unshift({ csvName: current, label: current, mapped: false });
  }
  return columns;
}

function sourceOf(template: EditxTemplate, frame: TextFrame | ImageFrame): SourceState {
  if (frame.role === 'data') {
    return {
      role: 'data',
      column: frame.csvColumn,
      columns: columnsFor(template, frame, frame.csvColumn),
    };
  }
  return { role: 'static', value: frame.type === 'text' ? frame.content : frame.src };
}

function styleSummary(template: EditxTemplate, name: string): StyleSummary | null {
  try {
    const { fontFamily, fontWeight, fontSize, color } = resolveStyle(template.textStyles, name);
    return { fontFamily, fontWeight, fontSize, color };
  } catch {
    return null;
  }
}

/** A seção do tipo de `frame`. */
export function frameSection(template: EditxTemplate, frame: Frame): FrameSection {
  switch (frame.type) {
    case 'text':
      return {
        type: 'text',
        textStyle: frame.textStyle,
        styleNames: Object.keys(template.textStyles),
        style: styleSummary(template, frame.textStyle),
        source: sourceOf(template, frame),
        mode: frame.overflow.mode,
        minFontSize:
          frame.overflow.mode === 'fixed-shrink' ? (frame.overflow.minFontSize ?? null) : null,
      };
    case 'image':
      return {
        type: 'image',
        fit: frame.fit,
        align: frame.align,
        borderRadius: frame.borderRadius,
        source: sourceOf(template, frame),
      };
    case 'shape':
      return {
        type: 'shape',
        fill: frame.fill,
        stroke: frame.stroke,
        borderRadius: frame.borderRadius,
        radiusEnabled: frame.shape === 'rect',
      };
  }
}

/** Número digitado, arredondado a 0,01 (a precisão do `.editx`), ou `null`. */
function decimal(text: string): number | null {
  const parsed = parseDecimal(text);
  return parsed === null ? null : Math.round(parsed * 100) / 100 + 0;
}

/** Medida em mm que não pode ser negativa (raio, espessura do traço). */
function nonNegative(text: string): number | null {
  const value = decimal(text);
  return value === null || value < 0 ? null : value;
}

/**
 * A mudança no frame para o valor `text` do campo `key` — texto digitado, opção escolhida ou cor
 * —, ou `null` se recusado: campo que não é deste frame, número ou cor que não se lê, medida
 * negativa. Opção fora da lista não é recusada aqui: o validador do `.editx` recusa no
 * `commitProp` (uma regra só).
 */
export function propChange(frame: Frame, key: PropKey, text: string): FrameProps | null {
  if (frame.type === 'text') {
    if (key === 'textStyle') return { textStyle: text };
    if (key === 'content') return frame.role === 'static' ? { content: text } : null;
    if (key === 'csvColumn') return frame.role === 'data' ? { csvColumn: text } : null;
    if (key === 'overflowMode') {
      // O `transform` não muda: a caixa guardada vira a do modo novo (armadilha da wo0029).
      const overflow = { ...frame.overflow, mode: text as OverflowMode };
      if (overflow.mode === 'fixed-shrink' && overflow.minFontSize === undefined) {
        overflow.minFontSize = DEFAULT_MIN_FONT_SIZE;
      }
      return { overflow };
    }
    if (key === 'minFontSize') {
      const value = decimal(text);
      return value === null || value <= 0
        ? null
        : { overflow: { ...frame.overflow, minFontSize: value } };
    }
    return null;
  }
  if (frame.type === 'image') {
    if (key === 'fit') return { fit: text as ImageFit };
    if (key === 'align') return { align: text as ImageHorizontalAlign };
    if (key === 'src') return frame.role === 'static' ? { src: text.trim() } : null;
    if (key === 'csvColumn') return frame.role === 'data' ? { csvColumn: text } : null;
    if (key === 'borderRadius') {
      const value = nonNegative(text);
      return value === null ? null : { borderRadius: value };
    }
    return null;
  }
  if (key === 'borderRadius') {
    const value = nonNegative(text);
    return value === null ? null : { borderRadius: value };
  }
  if (key === 'fillType') {
    if (text === 'none') return { fill: { type: 'none' } };
    // Ligar o preenchimento: com a cor do traço, para a forma não sumir nem ganhar cor solta.
    if (text === 'solid') {
      return {
        fill:
          frame.fill.type === 'solid' ? frame.fill : { type: 'solid', color: frame.stroke.color },
      };
    }
    return null;
  }
  if (key === 'strokeStyle') return { stroke: { ...frame.stroke, style: text as StrokeStyle } };
  if (key === 'strokeWidth') {
    const value = nonNegative(text);
    return value === null ? null : { stroke: { ...frame.stroke, width: value } };
  }
  if (key === 'fillColor' || key === 'strokeColor') {
    const color = parseHexColor(text);
    if (color === null) return null;
    return key === 'fillColor'
      ? { fill: { type: 'solid', color } }
      : { stroke: { ...frame.stroke, color } };
  }
  return null;
}

/**
 * Grava o valor `text` do campo `key` no frame `frameId` — o frame de QUANDO o campo ganhou o
 * foco (como o `commitGeometry`). Uma entrada de desfazer; recusado, inválido para o `.editx` ou
 * igual ao atual não muda nada.
 *
 * @returns se o documento mudou.
 */
export function commitProp(
  stores: EditorStores,
  frameId: string,
  key: PropKey,
  text: string,
): boolean {
  const { template } = stores.document.getState();
  const frame = findFrame(template, frameId);
  if (frame === undefined) return false;
  const change = propChange(frame, key, text);
  if (change === null) return false;
  // A mesma regra do store, antes: valor inválido é recusado em silêncio, não lança na tela.
  if (validateFrame({ ...frame, ...change }, Object.keys(template.textStyles)).length > 0) {
    return false;
  }
  return stores.document.getState().setFrameProps(frameId, change, { label: `${key} ${frameId}` });
}
````

## Edição 7 — `src/ui/frameProps.test.ts` · criar (testes X1–X9)

**Criar arquivo novo** — `sha1sum` do resultado: `7bdadd4d2a52daba4c7084222c2293555cef7b70`, 163 linhas (se já existir com outro hash: **PARE e reporte**):

````
import { describe, expect, it } from 'vitest';
import { findFrame } from '../canvas/SelectionGeometry';
import { createEditorStores } from '../store/documentStore';
import type { EditorStores } from '../store/documentStore';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { Frame } from '../types/frame.types';
import { commitProp, DEFAULT_MIN_FONT_SIZE, frameSection, propChange } from './frameProps';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const PRECO = 'frame-preco-produto';
const TITULO = 'frame-titulo-capa';
const FUNDO = 'frame-fundo-capa';

const frame = (id: string, template: EditxTemplate = catalogoSimplesExample): Frame =>
  findFrame(template, id) as Frame;
const section = (id: string, template: EditxTemplate = catalogoSimplesExample) =>
  frameSection(template, frame(id, template));
const open = () => createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
const now = (stores: EditorStores, id: string) => frame(id, stores.document.getState().template);

describe('frameSection', () => {
  it('X1: texto — estilo resolvido só para ler, coluna do tipo texto, modo e letra mínima', () => {
    expect(section(PRECO)).toEqual({
      type: 'text',
      textStyle: 'preco-destaque',
      styleNames: ['titulo-produto', 'preco-destaque', 'titulo-capa'],
      // Herdado de titulo-produto: a família; do próprio estilo: peso, tamanho e cor.
      style: { fontFamily: 'Montserrat', fontWeight: 800, fontSize: 22, color: '#E63946' },
      source: {
        role: 'data',
        column: 'preco',
        columns: [
          { csvName: 'nome', label: 'Nome do produto', mapped: true },
          { csvName: 'preco', label: 'Preço', mapped: true },
        ],
      },
      mode: 'fixed-shrink',
      minFontSize: 12,
    });
    const titulo = section(TITULO);
    expect(titulo.type === 'text' && titulo.source).toEqual({
      role: 'static',
      value: 'Ofertas de Verão',
    });
    // Fora do fixed-shrink a letra mínima não aparece.
    expect(titulo.type === 'text' && titulo.minFontSize).toBeNull();
  });

  it('X2: imagem só lista colunas de imagem; coluna fora do mapeamento aparece no topo', () => {
    const foto = section(FOTO);
    expect(foto).toMatchObject({ type: 'image', fit: 'contain', align: 'center', borderRadius: 4 });
    expect(foto.type === 'image' && foto.source).toEqual({
      role: 'data',
      column: 'arquivo_imagem',
      columns: [{ csvName: 'arquivo_imagem', label: 'Foto do produto', mapped: true }],
    });
    const solta = structuredClone(catalogoSimplesExample);
    const nome = solta.pages[1].frames[0];
    if (nome.type === 'text' && nome.role === 'data') nome.csvColumn = 'sumiu';
    const lista = section(NOME, solta);
    expect(
      lista.type === 'text' && lista.source.role === 'data' && lista.source.columns[0],
    ).toEqual({ csvName: 'sumiu', label: 'sumiu', mapped: false });
  });

  it('X3: forma — preenchimento, traço, e o raio só ligado no retângulo', () => {
    expect(section(FUNDO)).toEqual({
      type: 'shape',
      fill: { type: 'solid', color: '#1D3557' },
      stroke: { color: '#1D3557', width: 0, style: 'solid' },
      borderRadius: 0,
      radiusEnabled: true,
    });
    const elipse = structuredClone(catalogoSimplesExample);
    const fundo = elipse.pages[0].frames[1];
    if (fundo.type === 'shape') fundo.shape = 'ellipse';
    expect(section(FUNDO, elipse)).toMatchObject({ radiusEnabled: false });
  });
});

describe('propChange', () => {
  it('X4: modo de ajuste — o transform não muda; fixed-shrink sem letra mínima ganha 6 pt', () => {
    expect(propChange(frame(NOME), 'overflowMode', 'fixed-shrink')).toEqual({
      overflow: { mode: 'fixed-shrink', anchor: 'top-left', minFontSize: DEFAULT_MIN_FONT_SIZE },
    });
    // Sair do fixed-shrink guarda a letra mínima (o validador aceita; voltar a encontra).
    expect(propChange(frame(PRECO), 'overflowMode', 'fixed-clip')).toEqual({
      overflow: { mode: 'fixed-clip', anchor: 'top-left', minFontSize: 12 },
    });
    expect(propChange(frame(PRECO), 'minFontSize', '9,5')).toEqual({
      overflow: { mode: 'fixed-shrink', anchor: 'top-left', minFontSize: 9.5 },
    });
    expect(propChange(frame(PRECO), 'minFontSize', '0')).toBeNull();
    expect(propChange(frame(PRECO), 'minFontSize', 'abc')).toBeNull();
  });

  it('X5: campo de outro papel ou de outro tipo é recusado', () => {
    expect(propChange(frame(NOME), 'content', 'x')).toBeNull(); // nome vem do CSV
    expect(propChange(frame(TITULO), 'csvColumn', 'nome')).toBeNull(); // título é fixo
    expect(propChange(frame(FOTO), 'src', 'a.png')).toBeNull(); // foto vem do CSV
    expect(propChange(frame(FOTO), 'textStyle', 'titulo-capa')).toBeNull();
    expect(propChange(frame(FUNDO), 'fit', 'cover')).toBeNull();
  });

  it('X6: medidas e cores — vírgula, 0,01, nada negativo, cor normalizada', () => {
    expect(propChange(frame(FOTO), 'borderRadius', '2,345')).toEqual({ borderRadius: 2.35 });
    expect(propChange(frame(FOTO), 'borderRadius', '-1')).toBeNull();
    const fundo = frame(FUNDO);
    expect(propChange(fundo, 'strokeWidth', '0,5')).toEqual({
      stroke: { color: '#1D3557', width: 0.5, style: 'solid' },
    });
    expect(propChange(fundo, 'strokeColor', 'e63946')).toEqual({
      stroke: { color: '#E63946', width: 0, style: 'solid' },
    });
    expect(propChange(fundo, 'fillColor', '#abc')).toEqual({
      fill: { type: 'solid', color: '#AABBCC' },
    });
    expect(propChange(fundo, 'fillColor', 'azul')).toBeNull();
    expect(propChange(fundo, 'fillType', 'none')).toEqual({ fill: { type: 'none' } });
  });

  it('X7: ligar o preenchimento usa a cor do traço; já ligado, fica como está', () => {
    const vazio = structuredClone(catalogoSimplesExample);
    const fundo = vazio.pages[0].frames[1];
    if (fundo.type === 'shape') {
      fundo.fill = { type: 'none' };
      fundo.stroke.color = '#E63946';
    }
    expect(propChange(frame(FUNDO, vazio), 'fillType', 'solid')).toEqual({
      fill: { type: 'solid', color: '#E63946' },
    });
    expect(propChange(frame(FUNDO), 'fillType', 'solid')).toEqual({
      fill: { type: 'solid', color: '#1D3557' },
    });
  });
});

describe('commitProp', () => {
  it('X8: grava UMA entrada; igual, recusado ou inválido para o .editx não grava', () => {
    const stores = open();
    expect(commitProp(stores, NOME, 'textStyle', 'preco-destaque')).toBe(true);
    expect(now(stores, NOME)).toMatchObject({ textStyle: 'preco-destaque' });
    expect(commitProp(stores, NOME, 'textStyle', 'preco-destaque')).toBe(false); // igual
    expect(commitProp(stores, NOME, 'textStyle', 'nao-existe')).toBe(false); // validador
    expect(commitProp(stores, FOTO, 'fit', 'esticar')).toBe(false); // fora da lista
    expect(commitProp(stores, FOTO, 'borderRadius', 'x')).toBe(false); // recusado
    expect(commitProp(stores, 'nao-existe', 'fit', 'cover')).toBe(false);
    expect(stores.history.getState().past).toHaveLength(1);
    stores.document.getState().undo();
    expect(now(stores, NOME)).toMatchObject({ textStyle: 'titulo-produto' });
  });

  it('X9: grava no frame de quando o campo ganhou o foco, mesmo com outra seleção agora', () => {
    const stores = open();
    stores.selection.getState().select([FOTO]);
    stores.selection.getState().select([PRECO]);
    expect(commitProp(stores, FOTO, 'borderRadius', '8')).toBe(true);
    expect(now(stores, FOTO)).toMatchObject({ borderRadius: 8 });
    expect(now(stores, PRECO)).toEqual(frame(PRECO));
  });
});
````

## Edição 8 — `src/store/setFrameProps.test.ts` · criar (testes Y1–Y4)

**Criar arquivo novo** — `sha1sum` do resultado: `04a3366b495dabf2b6b93b26d41c2b36b480ad1e`, 78 linhas (se já existir com outro hash: **PARE e reporte**):

````
import { describe, expect, it } from 'vitest';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { validateTemplate } from '../template/TemplateValidator';
import type { Frame } from '../types/frame.types';
import { createEditorStores } from './documentStore';
import type { EditorStores, FrameProps } from './documentStore';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const FUNDO = 'frame-fundo-capa';

/** O frame `id` no estado atual do documento. */
function frameOf(stores: EditorStores, id: string): Frame {
  for (const page of stores.document.getState().template.pages) {
    const frame = page.frames.find((candidate) => candidate.id === id);
    if (frame !== undefined) return frame;
  }
  throw new Error(`o frame ${id} sumiu`);
}

const open = () => createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });

describe('setFrameProps', () => {
  it('Y1: muda o campo, grava UMA entrada com o rótulo dado, e desfaz/refaz', () => {
    const stores = open();
    const doc = () => stores.document.getState();
    expect(doc().setFrameProps(NOME, { textStyle: 'preco-destaque' }, { label: 'estilo' })).toBe(
      true,
    );
    expect(frameOf(stores, NOME)).toMatchObject({ textStyle: 'preco-destaque' });
    expect(stores.history.getState().past.map((entry) => entry.label)).toEqual(['estilo']);
    doc().undo();
    expect(frameOf(stores, NOME)).toMatchObject({ textStyle: 'titulo-produto' });
    doc().redo();
    expect(frameOf(stores, NOME)).toMatchObject({ textStyle: 'preco-destaque' });
    expect(validateTemplate(doc().template).ok).toBe(true);
  });

  it('Y2: o mesmo conteúdo (objeto novo igual) não muda nada nem entra no histórico', () => {
    const stores = open();
    const fill = { type: 'solid', color: '#1D3557' } as const;
    expect(stores.document.getState().setFrameProps(FOTO, { fit: 'contain' })).toBe(false);
    expect(stores.document.getState().setFrameProps(FUNDO, { fill: { ...fill } })).toBe(false);
    expect(
      stores.document
        .getState()
        .setFrameProps(NOME, { overflow: { anchor: 'top-left', mode: 'grow-vertical' } }),
    ).toBe(false);
    expect(stores.history.getState().past).toHaveLength(0);
  });

  it('Y3: frame inválido, campo proibido ou frame inexistente lançam — e nada muda', () => {
    const stores = open();
    const set = (id: string, props: FrameProps) => () =>
      stores.document.getState().setFrameProps(id, props);
    expect(set(NOME, { textStyle: 'nao-existe' })).toThrow('nao-existe');
    expect(set(FUNDO, { fill: { type: 'solid', color: 'vermelho' } })).toThrow('#RRGGBB');
    expect(set(NOME, { overflow: { mode: 'fixed-shrink', anchor: 'top-left' } })).toThrow(
      'minFontSize',
    );
    expect(set(FOTO, { borderRadius: -1 })).toThrow('zero ou maior');
    expect(set(FOTO, { id: 'outro' } as unknown as FrameProps)).toThrow('"id"');
    expect(set(FOTO, { role: 'static' } as unknown as FrameProps)).toThrow('"role"');
    expect(set('nao-existe', { fit: 'cover' })).toThrow('nao-existe');
    expect(stores.history.getState().past).toHaveLength(0);
    expect(frameOf(stores, NOME)).toEqual(
      catalogoSimplesExample.pages[1].frames.find((frame) => frame.id === NOME),
    );
  });

  it('Y4: valor undefined apaga o campo opcional; desfazer o devolve', () => {
    const stores = open();
    expect(stores.document.getState().setFrameProps(FOTO, { fallback: undefined })).toBe(true);
    expect('fallback' in frameOf(stores, FOTO)).toBe(false);
    stores.document.getState().undo();
    expect(frameOf(stores, FOTO)).toMatchObject({ fallback: './imagens/_placeholder.png' });
  });
});
````

## Edição 9 — `src/ui/TextField.tsx` · criar (campo de texto)

**Criar arquivo novo** — `sha1sum` do resultado: `d2f8002ef819f2de16c3ac4a7db74de0621de64e`, 65 linhas (se já existir com outro hash: **PARE e reporte**):

````
import type { JSX, KeyboardEvent } from 'react';
import styles from './PropertiesPanel.module.css';
import { useDraft } from './useDraft';

export interface TextFieldProps {
  /** Nome do campo, em cima dele («Texto fixo»). */
  label: string;
  /** Dica no `title` (ex.: como confirmar). */
  title?: string;
  /** O valor do documento; sem foco, é o que o campo mostra. */
  value: string;
  /** `false`: o nome fica só no `aria-label` (o hexadecimal ao lado do seletor de cor). */
  showLabel?: boolean;
  /** Várias linhas (`<textarea>`): Enter quebra a linha e Ctrl+Enter confirma. */
  multiline?: boolean;
  /** Grava o texto — a função de QUANDO o campo ganhou o foco (como no `NumberField`). */
  onCommit(text: string): void;
}

/**
 * Campo de texto do painel (DEC-026): o texto fixo de um frame, o caminho de uma imagem, a cor em
 * hexadecimal. Mesmas regras do `NumberField` — rascunho com foco, grava ao sair (e ao ser
 * desmontado), Esc cancela, só grava se o texto mudou. Numa linha, Enter confirma; em várias,
 * Enter é quebra de linha e Ctrl+Enter confirma.
 */
export function TextField({
  label,
  title,
  value,
  showLabel = true,
  multiline = false,
  onCommit,
}: TextFieldProps): JSX.Element {
  const draft = useDraft();

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      // O `blur` confirma e devolve o teclado ao editor.
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      draft.end(false);
      event.currentTarget.blur();
    }
  };
  const common = {
    'aria-label': label,
    value: draft.text ?? value,
    onFocus: () => draft.begin(value, onCommit),
    onChange: (event: { target: { value: string } }) => draft.change(event.target.value),
    onBlur: () => draft.end(true),
    onKeyDown,
  };

  return (
    <label className={styles.stack} title={title}>
      {showLabel && <span className={styles.fieldLabel}>{label}</span>}
      {multiline ? (
        <textarea className={styles.textarea} rows={3} {...common} />
      ) : (
        <input className={styles.textInput} type="text" {...common} />
      )}
    </label>
  );
}
````

## Edição 10 — `src/ui/ChoiceField.tsx` · criar (lista)

**Criar arquivo novo** — `sha1sum` do resultado: `02fc1e636198e319430997be20096790b9db953c`, 52 linhas (se já existir com outro hash: **PARE e reporte**):

````
import type { JSX } from 'react';
import styles from './PropertiesPanel.module.css';

/** Uma opção da lista. */
export interface Choice {
  value: string;
  label: string;
}

export interface ChoiceFieldProps {
  /** Nome do campo, em cima da lista («Estilo»). */
  label: string;
  value: string;
  choices: readonly Choice[];
  disabled?: boolean;
  /** Grava a opção escolhida — na hora (DEC-026: listas gravam ao escolher). */
  onChoose(value: string): void;
}

/**
 * Lista do painel (DEC-026). Grava ao escolher e solta o foco: com a lista focada, as setas
 * trocariam a opção em vez de empurrar a seleção (a mesma regra do seletor de página, DEC-025).
 */
export function ChoiceField({
  label,
  value,
  choices,
  disabled = false,
  onChoose,
}: ChoiceFieldProps): JSX.Element {
  return (
    <label className={styles.stack}>
      <span className={styles.fieldLabel}>{label}</span>
      <select
        className={styles.select}
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChoose(event.target.value);
          event.currentTarget.blur();
        }}
      >
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    </label>
  );
}
````

## Edição 11 — `src/ui/ColorField.tsx` · criar (campo de cor)

**Criar arquivo novo** — `sha1sum` do resultado: `66ee4cd11cfdcc371a5475b768522bcf1c06de5d`, 83 linhas (se já existir com outro hash: **PARE e reporte**):

````
import { useEffect, useRef } from 'react';
import type { JSX } from 'react';
import styles from './PropertiesPanel.module.css';
import { TextField } from './TextField';
import { UI_TEXT } from './uiText';
import { useDraft } from './useDraft';

export interface ColorFieldProps {
  /** Nome do campo («Cor do traço»). */
  label: string;
  /** A cor do documento, `#RRGGBB`. */
  value: string;
  /** As cores da marca (`palette.brand`), oferecidas como amostras. */
  swatches: readonly { name: string; hex: string }[];
  /**
   * Grava a cor — o texto como veio (seletor, digitado ou amostra); quem grava normaliza
   * (`parseHexColor`). A função de QUANDO o campo ganhou o foco, como nos outros campos.
   */
  onCommit(text: string): void;
}

/**
 * Campo de cor do painel (DEC-026): o seletor do navegador, o hexadecimal em texto e as amostras
 * da marca. O seletor grava ao FECHAR (o evento `change` nativo — o `onChange` do React dispara a
 * cada passo do arraste e encheria o histórico), e também se o painel for desmontado com ele
 * aberto; o texto grava ao confirmar; a amostra, no clique.
 */
export function ColorField({ label, value, swatches, onCommit }: ColorFieldProps): JSX.Element {
  const picker = useDraft();
  const pickerRef = useRef<HTMLInputElement>(null);
  const { end } = picker;

  useEffect(() => {
    const input = pickerRef.current;
    if (input === null) return;
    const onClose = (): void => {
      end(true);
      // O seletor focado seguraria o teclado do editor (`isTypingTarget`).
      input.blur();
    };
    input.addEventListener('change', onClose);
    return () => input.removeEventListener('change', onClose);
  }, [end]);

  return (
    <div className={styles.stack}>
      <span className={styles.fieldLabel}>{label}</span>
      <div className={styles.colorRow}>
        <input
          ref={pickerRef}
          className={styles.picker}
          type="color"
          aria-label={`${label} (${UI_TEXT.properties.picker})`}
          value={(picker.text ?? value).toLowerCase()}
          onFocus={() => picker.begin(value.toLowerCase(), onCommit)}
          onChange={(event) => picker.change(event.target.value)}
          onBlur={() => picker.end(true)}
        />
        <TextField
          label={`${label} (${UI_TEXT.properties.hex})`}
          showLabel={false}
          value={value}
          onCommit={onCommit}
        />
      </div>
      {swatches.length > 0 && (
        <div className={styles.swatches}>
          {swatches.map((swatch) => (
            <button
              key={swatch.name}
              type="button"
              className={styles.swatch}
              style={{ background: swatch.hex }}
              title={`${swatch.name} ${swatch.hex}`}
              aria-label={`${swatch.name} ${swatch.hex}`}
              onClick={() => onCommit(swatch.hex)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
````

## Edição 12 — `src/ui/PropertySections.tsx` · criar (as seções no painel)

**Criar arquivo novo** — `sha1sum` do resultado: `ae3f3d1e10c1204292f7703a820a893ebea600f5`, 206 linhas (se já existir com outro hash: **PARE e reporte**):

````
import type { JSX } from 'react';
import type { EditorStores } from '../store/documentStore';
import { ChoiceField } from './ChoiceField';
import { ColorField } from './ColorField';
import {
  commitProp,
  FILL_TYPES,
  IMAGE_ALIGNS,
  IMAGE_FITS,
  OVERFLOW_MODES,
  STROKE_STYLES,
} from './frameProps';
import type { FrameSection, PropKey, SourceState } from './frameProps';
import { NumberField } from './NumberField';
import styles from './PropertiesPanel.module.css';
import { TextField } from './TextField';
import { UI_TEXT } from './uiText';

const TEXT = UI_TEXT.properties;

export interface FrameSectionViewProps {
  stores: EditorStores;
  frameId: string;
  section: FrameSection;
  /** As cores da marca, para as amostras dos campos de cor. */
  brand: readonly { name: string; hex: string }[];
}

/** As opções de uma lista, com os nomes em pt-BR. */
const choices = <T extends string>(values: readonly T[], names: Record<T, string>) =>
  values.map((value) => ({ value, label: names[value] }));

/**
 * A seção do tipo do frame no PropertiesPanel (DEC-026, wo0029): texto, imagem ou forma. Só
 * desenha — o que mostrar e como gravar é do `frameProps.ts`. Cada campo tem como `key` o NOME
 * dele: trocar de frame do mesmo tipo mantém o mesmo campo (e o rascunho preso ao frame antigo).
 */
export function FrameSectionView({
  stores,
  frameId,
  section,
  brand,
}: FrameSectionViewProps): JSX.Element {
  /** Quem grava o campo `key` — presa ao frame de AGORA; o campo a guarda no foco. */
  const commit = (key: PropKey) => (text: string) => {
    commitProp(stores, frameId, key, text);
  };

  /** Texto fixo, arquivo ou coluna — o que o papel do frame pede. */
  const source = (state: SourceState, staticKey: 'content' | 'src') =>
    state.role === 'data' ? (
      <ChoiceField
        key="csvColumn"
        label={TEXT.column}
        value={state.column}
        choices={state.columns.map((column) => ({
          value: column.csvName,
          label: column.mapped ? column.label : `${column.label} (${TEXT.unmapped})`,
        }))}
        onChoose={commit('csvColumn')}
      />
    ) : (
      <TextField
        key={staticKey}
        label={staticKey === 'content' ? TEXT.content : TEXT.src}
        title={staticKey === 'content' ? TEXT.contentHint : TEXT.srcHint}
        multiline={staticKey === 'content'}
        value={state.value}
        onCommit={commit(staticKey)}
      />
    );

  return (
    <section className={styles.section} aria-label={TEXT.sections[section.type]}>
      <h3 className={styles.sectionTitle}>{TEXT.sections[section.type]}</h3>
      <div className={styles.fields}>
        {section.type === 'text' && (
          <>
            <ChoiceField
              key="textStyle"
              label={TEXT.style}
              value={section.textStyle}
              choices={section.styleNames.map((name) => ({ value: name, label: name }))}
              onChoose={commit('textStyle')}
            />
            {section.style === null ? (
              <p className={styles.note}>{TEXT.styleError}</p>
            ) : (
              <p className={styles.styleInfo}>
                <span
                  className={styles.chip}
                  style={{ background: section.style.color }}
                  aria-hidden="true"
                />
                {section.style.fontFamily} · {section.style.fontWeight} · {section.style.fontSize}{' '}
                pt · {section.style.color}
              </p>
            )}
            {source(section.source, 'content')}
            <ChoiceField
              key="overflowMode"
              label={TEXT.overflow}
              value={section.mode}
              choices={choices(OVERFLOW_MODES, TEXT.overflowModes)}
              onChoose={commit('overflowMode')}
            />
            {section.minFontSize !== null && (
              <NumberField
                key="minFontSize"
                label={TEXT.minFontSize.short}
                title={TEXT.minFontSize.long}
                unit="pt"
                value={section.minFontSize}
                onCommit={commit('minFontSize')}
              />
            )}
          </>
        )}
        {section.type === 'image' && (
          <>
            {source(section.source, 'src')}
            <ChoiceField
              key="fit"
              label={TEXT.fit}
              value={section.fit}
              choices={choices(IMAGE_FITS, TEXT.fits)}
              onChoose={commit('fit')}
            />
            <ChoiceField
              key="align"
              label={TEXT.align}
              value={section.align}
              choices={choices(IMAGE_ALIGNS, TEXT.aligns)}
              onChoose={commit('align')}
            />
            <NumberField
              key="borderRadius"
              label={TEXT.borderRadius.short}
              title={TEXT.borderRadius.long}
              unit="mm"
              value={section.borderRadius}
              onCommit={commit('borderRadius')}
            />
          </>
        )}
        {section.type === 'shape' && (
          <>
            <ChoiceField
              key="fillType"
              label={TEXT.fill}
              value={section.fill.type}
              choices={choices(FILL_TYPES, TEXT.fillTypes)}
              onChoose={commit('fillType')}
            />
            {section.fill.type === 'solid' && (
              <ColorField
                key="fillColor"
                label={TEXT.fillColor}
                value={section.fill.color}
                swatches={brand}
                onCommit={commit('fillColor')}
              />
            )}
            <ColorField
              key="strokeColor"
              label={TEXT.strokeColor}
              value={section.stroke.color}
              swatches={brand}
              onCommit={commit('strokeColor')}
            />
            <div className={styles.grid}>
              <NumberField
                key="strokeWidth"
                label={TEXT.strokeWidth.short}
                title={TEXT.strokeWidth.long}
                unit="mm"
                value={section.stroke.width}
                onCommit={commit('strokeWidth')}
              />
              <NumberField
                key="borderRadius"
                label={TEXT.borderRadius.short}
                title={
                  section.radiusEnabled
                    ? TEXT.borderRadius.long
                    : `${TEXT.borderRadius.long} (${TEXT.rectOnly})`
                }
                unit="mm"
                value={section.borderRadius}
                disabled={!section.radiusEnabled}
                onCommit={commit('borderRadius')}
              />
            </div>
            <ChoiceField
              key="strokeStyle"
              label={TEXT.strokeStyle}
              value={section.stroke.style}
              choices={choices(STROKE_STYLES, TEXT.strokeStyles)}
              onChoose={commit('strokeStyle')}
            />
          </>
        )}
      </div>
    </section>
  );
}
````

## Edição 13 — `src/template/FrameValidator.ts` · substituir inteiro (`validateFrame`: um frame só, com as regras do `.editx`)

**Substituir o arquivo INTEIRO** por (antes `89cf54cb482883bd1fa7497f23d9d93fdf04460c`; depois `9f133e800b3dd11b9c2804a9fac8f440452d92a1`, 170 linhas):

````
/**
 * FrameValidator.ts
 *
 * Regras dos FRAMES (texto, imagem, forma) do `TemplateValidator.ts`, escritas
 * sobre o motor de `ValidationRules.ts`. Extraído por tamanho (~300 linhas por
 * arquivo, CONTEXT.md). Ver DEC-013.
 */

import type {
  ImageFit,
  ImageHorizontalAlign,
  OverflowMode,
  ShapeKind,
  StrokeStyle,
  TextAnchor,
} from '../types/frame.types';
import {
  anyNumber,
  boolean,
  checkObject,
  child,
  fail,
  hexColor,
  integer,
  nonNegative,
  object,
  oneOf,
  optional,
  positive,
  relativePath,
  string,
  styleRef,
  union,
  uniqueId,
  validated,
} from './ValidationRules';
import type { ValidationError } from './TemplateValidator';
import type { Check, Ctx, Spec } from './ValidationRules';

// ------------------------------------------------------------------- frames

const transformSpec: Spec = {
  x: anyNumber,
  y: anyNumber,
  // Largura/altura 0 é legítima: uma linha pode ter altura 0.
  width: nonNegative,
  height: nonNegative,
  rotation: anyNumber,
};

const baseFrame: Spec = {
  id: uniqueId((c) => c.frameIds),
  type: validated,
  transform: object(transformSpec),
  zIndex: integer,
  lock: boolean,
  visible: boolean,
};

const overflowSpec: Spec = {
  mode: oneOf<OverflowMode>(['grow-vertical', 'grow-horizontal', 'fixed-shrink', 'fixed-clip']),
  anchor: oneOf<TextAnchor>([
    'top-left',
    'top-center',
    'top-right',
    'middle-left',
    'middle-center',
    'middle-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
  ]),
  minFontSize: optional(positive),
};

/** `fixed-shrink` sem `minFontSize` não tem onde parar de encolher — o JSDoc de `OverflowConfig` delega esta regra aqui (R9). */
const overflow: Check = (v, p, c) => {
  const o = checkObject(v, p, c, overflowSpec);
  if (o && o.mode === 'fixed-shrink' && o.minFontSize === undefined) {
    const mp = child(p, 'minFontSize');
    fail(c, mp, 'missing-field', `${mp}: obrigatório quando o modo é fixed-shrink.`);
  }
};

/** `customSvg` só existe — e é obrigatório — com `shape: 'custom-svg'` (R10). Conteúdo do SVG: fora de escopo. */
const SHAPE_KINDS: readonly ShapeKind[] = ['rect', 'ellipse', 'line', 'polygon', 'custom-svg'];

const shapeSpec: Spec = {
  ...baseFrame,
  shape: oneOf(SHAPE_KINDS),
  fill: union('type', {
    none: { type: validated },
    solid: { type: validated, color: hexColor },
  }),
  stroke: object({
    color: hexColor,
    width: nonNegative,
    style: oneOf<StrokeStyle>(['solid', 'dashed', 'dotted']),
  }),
  borderRadius: nonNegative,
  customSvg: optional(string),
};

const shape: Check = (v, p, c) => {
  const o = checkObject(v, p, c, shapeSpec);
  if (!o || !(SHAPE_KINDS as readonly unknown[]).includes(o.shape)) return;
  const sp = child(p, 'customSvg');
  const svg = o.customSvg;
  if (o.shape === 'custom-svg') {
    if (svg === undefined)
      fail(c, sp, 'missing-field', `${sp}: obrigatório quando a forma é custom-svg.`);
    else if (typeof svg === 'string' && svg.trim() === '')
      fail(c, sp, 'invalid-value', `${sp}: não pode ser vazio.`);
  } else if (typeof svg === 'string') {
    fail(c, sp, 'invalid-value', `${sp}: só vale quando a forma é custom-svg.`);
  }
};

const textBase: Spec = {
  ...baseFrame,
  role: validated,
  textStyle: styleRef,
  overflow,
};

const imageBase: Spec = {
  ...baseFrame,
  role: validated,
  fit: oneOf<ImageFit>(['contain', 'cover', 'fill', 'none']),
  align: oneOf<ImageHorizontalAlign>(['left', 'center', 'right']),
  borderRadius: nonNegative,
  fallback: optional(relativePath),
};

/** Frame inteiro: `type` escolhe o ramo e `role` (texto/imagem) escolhe entre `csvColumn` e `content`/`src`. */
export const frame = union('type', {
  text: union('role', {
    data: { ...textBase, csvColumn: string },
    static: { ...textBase, content: string },
  }),
  image: union('role', {
    data: { ...imageBase, csvColumn: string },
    static: { ...imageBase, src: relativePath },
  }),
  shape,
});

/**
 * Valida UM frame fora de um documento — o que o `setFrameProps` faz antes de gravar (DEC-026),
 * com as mesmas regras do `.editx`. O id não é conferido contra os outros frames (só a forma).
 *
 * @param value o frame candidato.
 * @param styleNames os nomes de `textStyles` do documento: o estilo do frame tem de existir.
 * @param path prefixo dos caminhos nas mensagens.
 * @returns os erros achados; vazio = válido.
 */
export function validateFrame(
  value: unknown,
  styleNames: Iterable<string>,
  path = '$.frame',
): ValidationError[] {
  const ctx: Ctx = {
    errors: [],
    pageIds: new Set(),
    frameIds: new Set(),
    styleNames: new Set(styleNames),
  };
  frame(value, path, ctx);
  return ctx.errors;
}
````

## Edição 14 — `src/store/documentStore.ts` · substituir inteiro (a ação `setFrameProps`)

**Substituir o arquivo INTEIRO** por (antes `0301fe13fb432d32f2b6e0e5d854689d426dce97`; depois `a458e1a6d6aca739bd9487b646bd4baf614e8d31`, 264 linhas):

````
/**
 * documentStore.ts
 *
 * O documento aberto no editor e as ações que o mudam (DEC-004, DEC-021). Toda mudança do
 * template passa por `edit`, que roda a receita com `produceWithPatches` do Immer e grava
 * os patches no `historyStore` — é o que faz desfazer e refazer valerem para qualquer ação,
 * presente ou futura. Página ativa e seleção NÃO entram no histórico. Os stores são de
 * `zustand/vanilla`: funcionam fora do React (e nos testes, em Node); o React lê com
 * `useStore` do `zustand`.
 */

import { applyPatches, enablePatches, produceWithPatches } from 'immer';
import type { Draft } from 'immer';
import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
import { validateFrame } from '../template/FrameValidator';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { Frame, Transform } from '../types/frame.types';
import { createHistoryStore } from './historyStore';
import type { HistoryState } from './historyStore';
import { createSelectionStore } from './selectionStore';
import type { SelectionState } from './selectionStore';

enablePatches();

/** `Omit` que respeita uniões: tira as chaves de CADA tipo de frame, sem fundi-los. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/**
 * O que `setFrameProps` aceita (DEC-026): campos de algum tipo de frame, menos `id`, `type`,
 * `role` (trocar de papel muda a forma do frame) e `transform` (`setFrameTransform`). Campo
 * com valor `undefined` é APAGADO do frame (ex.: `fallback`).
 */
export type FrameProps = Partial<DistributiveOmit<Frame, 'id' | 'type' | 'role' | 'transform'>>;

/** Campos que `setFrameProps` recusa — ver `FrameProps`. */
const FIXED_FRAME_KEYS = ['id', 'type', 'role', 'transform'] as const;

export interface DocumentState {
  /** O template aberto — uma cópia do que foi carregado, nunca o objeto de quem chamou. */
  template: EditxTemplate;
  /** Página mostrada no canvas. */
  pageId: string;
  /**
   * Troca a página mostrada. Não entra no histórico; limpa a seleção.
   * @throws Error se a página não existe.
   */
  setPage(pageId: string): void;
  /**
   * Troca o `transform` de um frame — o que a seleção chama ao soltar um arraste. Valores
   * iguais aos atuais não mudam nada e não entram no histórico.
   * @throws Error se o frame não existe.
   */
  setFrameTransform(frameId: string, transform: Transform): void;
  /**
   * Troca o `transform` de vários frames numa entrada de desfazer só (DEC-024: mover em grupo,
   * alinhar, distribuir, empurrar). Rótulo padrão: o de `setFrameTransform` para um frame;
   * «mover N frames» (ou «redimensionar») para vários. `mergeKey`: ver `HistoryEntry`.
   * @throws Error se algum frame não existe — e aí nada muda.
   */
  setFrameTransforms(
    changes: Readonly<Record<string, Transform>>,
    options?: { label?: string; mergeKey?: string },
  ): void;
  /**
   * Muda campos de um frame (DEC-026): estilo, texto fixo, coluna, ajuste, cor, traço... Campo
   * com o MESMO conteúdo do atual não conta; nada mudando, nada entra no histórico. O frame
   * resultante passa pelo validador do `.editx` (`validateFrame`) antes de gravar. Rótulo
   * padrão: «editar <frame>».
   * @returns se o documento mudou.
   * @throws Error se o frame não existe, se `props` traz `id`, `type`, `role` ou
   *   `transform`, ou se o frame ficaria inválido — e aí nada muda.
   */
  setFrameProps(frameId: string, props: FrameProps, options?: { label?: string }): boolean;
  /** Desfaz a última mudança do template. @returns `false` se não havia o que desfazer. */
  undo(): boolean;
  /** Refaz a última mudança desfeita. @returns `false` se não havia o que refazer. */
  redo(): boolean;
}

/** Os três stores de um editor aberto, ligados entre si. */
export interface EditorStores {
  document: StoreApi<DocumentState>;
  history: StoreApi<HistoryState>;
  selection: StoreApi<SelectionState>;
}

export interface EditorStoresOptions {
  /** Página inicial; padrão: a primeira do template. */
  pageId?: string;
  /** Quantas mudanças o histórico guarda; padrão: 100. */
  historyLimit?: number;
  /** Relógio das entradas do histórico (a janela de fusão); padrão: `Date.now`. Para teste. */
  now?: () => number;
}

/** Ids de frame são únicos no documento inteiro (o validador cobra), então basta procurar em todas as páginas. */
function hasFrame(template: EditxTemplate, frameId: string): boolean {
  return template.pages.some((page) => page.frames.some((frame) => frame.id === frameId));
}

/** O frame `frameId`, procurado em todas as páginas. */
function frameById(template: EditxTemplate, frameId: string): Frame | undefined {
  for (const page of template.pages) {
    const frame = page.frames.find((candidate) => candidate.id === frameId);
    if (frame !== undefined) return frame;
  }
  return undefined;
}

/**
 * Mesmo conteúdo, para valores de JSON (o `.editx`): objetos comparados campo a campo, chave com
 * `undefined` igual a chave ausente. Objeto novo com os mesmos valores não é mudança — para o
 * Immer seria, e viraria uma entrada de desfazer vazia.
 */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = (o: Record<string, unknown>) => Object.keys(o).filter((k) => o[k] !== undefined);
  const leftKeys = keys(left);
  return (
    leftKeys.length === keys(right).length && leftKeys.every((k) => sameValue(left[k], right[k]))
  );
}

/**
 * Cria os stores de um editor com `template` aberto. Guarda uma CÓPIA do template: o Immer
 * congela o estado depois da primeira mudança, e o objeto de quem chamou não deve mudar
 * nem congelar.
 *
 * @throws Error se `options.pageId` não existe no template, ou se ele não tem páginas.
 */
export function createEditorStores(
  template: EditxTemplate,
  options: EditorStoresOptions = {},
): EditorStores {
  const initial = structuredClone(template);
  const pageId = options.pageId ?? initial.pages[0]?.id;
  if (pageId === undefined || !initial.pages.some((page) => page.id === pageId)) {
    throw new Error(`A página "${String(pageId)}" não existe no template.`);
  }
  const history = createHistoryStore(options.historyLimit ?? 100);
  const now = options.now ?? Date.now;
  const selection = createSelectionStore();

  const document = createStore<DocumentState>()((set, get) => {
    /** Ponto ÚNICO de mudança do template: aplica a receita e grava os patches, se algo mudou. */
    const edit = (
      label: string,
      recipe: (draft: Draft<EditxTemplate>) => void,
      mergeKey?: string,
    ): void => {
      const [next, patches, inversePatches] = produceWithPatches(get().template, recipe);
      if (patches.length === 0) return;
      set({ template: next });
      history.getState().record({ label, patches, inversePatches, mergeKey, at: now() });
    };

    return {
      template: initial,
      pageId,
      setPage: (next) => {
        if (!get().template.pages.some((page) => page.id === next)) {
          throw new Error(`A página "${next}" não existe no template.`);
        }
        set({ pageId: next });
        selection.getState().clear();
      },
      setFrameTransform: (frameId, transform) => {
        get().setFrameTransforms({ [frameId]: transform });
      },
      setFrameTransforms: (changes, options = {}) => {
        const ids = Object.keys(changes);
        for (const frameId of ids) {
          if (!hasFrame(get().template, frameId)) {
            throw new Error(`O frame "${frameId}" não existe no template.`);
          }
        }
        // Rótulo do histórico: o tamanho mudou = redimensionar; só a posição = mover (DEC-023).
        const frames = get().template.pages.flatMap((page) => page.frames);
        const resized = ids.some((frameId) => {
          const before = frames.find((frame) => frame.id === frameId)?.transform;
          const after = changes[frameId];
          return (
            before !== undefined && (before.width !== after.width || before.height !== after.height)
          );
        });
        const verb = resized ? 'redimensionar' : 'mover';
        const label =
          options.label ??
          (ids.length === 1 ? `${verb} ${ids[0]}` : `${verb} ${ids.length} frames`);
        edit(
          label,
          (draft) => {
            for (const page of draft.pages) {
              for (const frame of page.frames) {
                const transform = changes[frame.id];
                // Campo por campo: valor igual não é mudança para o Immer; objeto novo seria.
                if (transform !== undefined) Object.assign(frame.transform, transform);
              }
            }
          },
          options.mergeKey,
        );
      },
      setFrameProps: (frameId, props, options = {}) => {
        const { template } = get();
        const frame = frameById(template, frameId);
        if (frame === undefined) throw new Error(`O frame "${frameId}" não existe no template.`);
        for (const key of FIXED_FRAME_KEYS) {
          if (Object.hasOwn(props, key)) {
            throw new Error(`setFrameProps não muda "${key}" (frame "${frameId}").`);
          }
        }
        const current = frame as unknown as Record<string, unknown>;
        const changes = Object.entries(props).filter(
          ([key, value]) => !sameValue(current[key], value),
        );
        if (changes.length === 0) return false;
        const candidate: Record<string, unknown> = { ...current };
        for (const [key, value] of changes) {
          if (value === undefined) delete candidate[key];
          else candidate[key] = value;
        }
        const errors = validateFrame(candidate, Object.keys(template.textStyles));
        if (errors.length > 0) {
          throw new Error(
            `O frame "${frameId}" ficaria inválido: ${errors.map((e) => e.message).join(' ')}`,
          );
        }
        edit(options.label ?? `editar ${frameId}`, (draft) => {
          for (const page of draft.pages) {
            const target = page.frames.find((candidate) => candidate.id === frameId);
            if (target === undefined) continue;
            // Só os campos que mudaram: os outros nem são tocados (nenhum patch à toa).
            const fields = target as unknown as Record<string, unknown>;
            for (const [key, value] of changes) {
              if (value === undefined) delete fields[key];
              else fields[key] = value;
            }
          }
        });
        return true;
      },
      undo: () => {
        const entry = history.getState().takeUndo();
        if (entry === undefined) return false;
        set({ template: applyPatches(get().template, entry.inversePatches) });
        return true;
      },
      redo: () => {
        const entry = history.getState().takeRedo();
        if (entry === undefined) return false;
        set({ template: applyPatches(get().template, entry.patches) });
        return true;
      },
    };
  });

  return { document, history, selection };
}
````

## Edição 15 — `src/ui/propertiesState.ts` · substituir inteiro (a seção e as cores da marca no estado do painel)

**Substituir o arquivo INTEIRO** por (antes `d522e50d62ecd935bd38d06b5bf78e026f9e1360`; depois `0afc1b6e360d404a8a8ed609a664692ac1081452`, 132 linhas):

````
/**
 * propertiesState.ts
 *
 * A parte PURA do PropertiesPanel (DEC-026), testável em Node: o que o painel mostra para a
 * seleção atual e como um valor digitado vira mudança no documento. Sem React — o
 * `PropertiesPanel.tsx` só desenha. Aqui, posição e tamanho e o estado geral; as seções de
 * texto, imagem e forma moram em `frameProps.ts` (wo0029).
 */

import { fromPx, toPx } from '../canvas/PageGeometry';
import {
  findFrame,
  MIN_FRAME_MM,
  resizeAxes,
  sameTransform,
  selectableFrames,
} from '../canvas/SelectionGeometry';
import type { EditorStores } from '../store/documentStore';
import type { DocumentUnit, EditxTemplate } from '../template/TemplateSchema';
import type { Frame, Transform } from '../types/frame.types';
import { parseDecimal } from './decimalText';
import { frameSection } from './frameProps';
import type { FrameSection } from './frameProps';

/** Os campos de posição e tamanho, na ordem do painel. */
export type GeometryKey = 'x' | 'y' | 'width' | 'height';
export const GEOMETRY_KEYS: readonly GeometryKey[] = ['x', 'y', 'width', 'height'];

export interface GeometryField {
  key: GeometryKey;
  /** O valor do `transform`, na unidade do documento. */
  value: number;
  /** Desligado no eixo que o texto faz crescer (a mesma regra das alças, DEC-023). */
  enabled: boolean;
}

/** O que o painel mostra. */
export type PropertiesState =
  | { kind: 'none' }
  /** Vários frames: só a contagem — sem edição em lote (DEC-026). */
  | { kind: 'many'; count: number }
  | {
      kind: 'one';
      frameId: string;
      frameType: Frame['type'];
      unit: DocumentUnit;
      geometry: GeometryField[];
      /** A seção do tipo do frame (texto, imagem ou forma). */
      section: FrameSection;
      /** As cores da marca (`palette.brand`), como amostras nos campos de cor. */
      brand: { name: string; hex: string }[];
    };

/**
 * O estado do painel. Conta só os frames selecionáveis da página (visíveis e destravados) — as
 * mesmas regras da Toolbar e das ações.
 */
export function propertiesState(
  template: EditxTemplate,
  pageId: string,
  selectedIds: readonly string[],
): PropertiesState {
  const selectable = new Set(selectableFrames(template, pageId).map((frame) => frame.frameId));
  const ids = selectedIds.filter((id) => selectable.has(id));
  if (ids.length === 0) return { kind: 'none' };
  if (ids.length > 1) return { kind: 'many', count: ids.length };
  const frame = findFrame(template, ids[0]);
  if (frame === undefined) return { kind: 'none' };
  return {
    kind: 'one',
    frameId: frame.id,
    frameType: frame.type,
    unit: template.document.unit,
    geometry: GEOMETRY_KEYS.map((key) => ({
      key,
      value: frame.transform[key],
      enabled: geometryEnabled(frame, key),
    })),
    section: frameSection(template, frame),
    brand: template.palette.brand.map(({ name, hex }) => ({ name, hex })),
  };
}

/** O campo `key` deste frame aceita edição? */
function geometryEnabled(frame: Frame, key: GeometryKey): boolean {
  const axes = resizeAxes(frame);
  if (key === 'width') return axes !== 'height';
  if (key === 'height') return axes !== 'width';
  return true;
}

/**
 * O `transform` novo com o texto digitado no campo `key`, ou `null` se recusado: texto que não é
 * número, ou campo desligado. Arredonda a 0,01 da unidade (como o `fromPx`); largura e altura não
 * ficam abaixo de `MIN_FRAME_MM` — a mesma regra do arraste.
 */
export function geometryChange(
  frame: Frame,
  unit: DocumentUnit,
  key: GeometryKey,
  text: string,
): Transform | null {
  const parsed = parseDecimal(text);
  if (parsed === null || !geometryEnabled(frame, key)) return null;
  let value = Math.round(parsed * 100) / 100 + 0;
  if (key === 'width' || key === 'height') {
    value = Math.max(value, fromPx(toPx(MIN_FRAME_MM, 'mm'), unit));
  }
  return { ...frame.transform, [key]: value };
}

/**
 * Grava o texto do campo `key` no frame `frameId` — o frame de QUANDO o campo ganhou o foco, não
 * o selecionado agora (clicar noutro frame confirma no antigo). Uma entrada de desfazer; valor
 * recusado ou igual não muda nada.
 *
 * @returns se o documento mudou.
 */
export function commitGeometry(
  stores: EditorStores,
  frameId: string,
  key: GeometryKey,
  text: string,
): boolean {
  const { template } = stores.document.getState();
  const frame = findFrame(template, frameId);
  if (frame === undefined) return false;
  const next = geometryChange(frame, template.document.unit, key, text);
  if (next === null || sameTransform(next, frame.transform)) return false;
  stores.document.getState().setFrameTransform(frameId, next);
  return true;
}
````

## Edição 16 — `src/ui/propertiesState.test.ts` · substituir inteiro (teste Q7 no fim)

**Substituir o arquivo INTEIRO** por (antes `8e044a995481020ea974e54e3ddbbd11874b643f`; depois `4ee4c26271d6a48cc6cdfe022433b2f01dd9a4ee`, 102 linhas):

````
import { describe, expect, it } from 'vitest';
import { findFrame } from '../canvas/SelectionGeometry';
import { createEditorStores } from '../store/documentStore';
import type { EditorStores } from '../store/documentStore';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { Frame } from '../types/frame.types';
import { commitGeometry, geometryChange, propertiesState } from './propertiesState';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const PRECO = 'frame-preco-produto';

const state = (selectedIds: string[], pageId = 'page-produto') =>
  propertiesState(catalogoSimplesExample, pageId, selectedIds);
const frame = (id: string): Frame => findFrame(catalogoSimplesExample, id) as Frame;
const transformOf = (stores: EditorStores, id: string) =>
  findFrame(stores.document.getState().template, id)?.transform;

describe('propertiesState', () => {
  it('Q1: nada selecionado, vários, ou um com posição e tamanho na unidade do documento', () => {
    expect(state([])).toEqual({ kind: 'none' });
    expect(state([FOTO, NOME])).toEqual({ kind: 'many', count: 2 });
    const one = state([FOTO]);
    expect(one.kind === 'one' && one.unit).toBe('mm');
    expect(one.kind === 'one' && one.frameType).toBe('image');
    expect(one.kind === 'one' && one.geometry.map((field) => [field.key, field.value])).toEqual([
      ['x', 10],
      ['y', 60],
      ['width', 190],
      ['height', 120],
    ]);
  });

  it('Q2: no texto que cresce na vertical, a altura fica desligada; o resto liga', () => {
    const nome = state([NOME]);
    expect(nome.kind === 'one' && nome.geometry.map((field) => field.enabled)).toEqual([
      true,
      true,
      true,
      false,
    ]);
    const preco = state([PRECO]);
    expect(preco.kind === 'one' && preco.geometry.every((field) => field.enabled)).toBe(true);
  });

  it('Q3: frame travado (ou de outra página) não conta', () => {
    expect(state(['frame-fundo-capa'], 'page-capa')).toEqual({ kind: 'none' });
    expect(state(['frame-titulo-capa'])).toEqual({ kind: 'none' });
    expect(state([FOTO, 'frame-titulo-capa'])).toMatchObject({ kind: 'one', frameId: FOTO });
  });
});

describe('geometryChange', () => {
  it('Q4: lê vírgula, arredonda a 0,01, segura o mínimo de 1 mm e recusa o inválido', () => {
    const foto = frame(FOTO);
    expect(geometryChange(foto, 'mm', 'x', '12,5')?.x).toBe(12.5);
    expect(geometryChange(foto, 'mm', 'y', '7.126')?.y).toBe(7.13);
    expect(geometryChange(foto, 'mm', 'x', '-4')?.x).toBe(-4);
    expect(geometryChange(foto, 'mm', 'width', '0,2')?.width).toBe(1);
    expect(geometryChange(foto, 'mm', 'x', 'abc')).toBeNull();
    expect(geometryChange(foto, 'mm', 'x', '')).toBeNull();
    // O resto do transform fica como estava.
    expect(geometryChange(foto, 'mm', 'x', '12,5')).toEqual({ ...foto.transform, x: 12.5 });
    // Campo desligado (altura do texto que cresce) não grava.
    expect(geometryChange(frame(NOME), 'mm', 'height', '50')).toBeNull();
  });
});

describe('commitGeometry', () => {
  it('Q5: confirmar grava UMA entrada de desfazer; valor igual ou recusado não grava', () => {
    const stores = createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
    expect(commitGeometry(stores, FOTO, 'x', '25')).toBe(true);
    expect(transformOf(stores, FOTO)?.x).toBe(25);
    expect(stores.history.getState().past).toHaveLength(1);
    expect(commitGeometry(stores, FOTO, 'x', '25,00')).toBe(false);
    expect(commitGeometry(stores, FOTO, 'x', 'x')).toBe(false);
    expect(stores.history.getState().past).toHaveLength(1);
    stores.document.getState().undo();
    expect(transformOf(stores, FOTO)?.x).toBe(10);
  });

  it('Q6: grava no frame de quando o campo ganhou o foco, mesmo com outra seleção agora', () => {
    const stores = createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
    stores.selection.getState().select([FOTO]);
    // O campo ganhou o foco com a FOTO; antes do blur, o clique selecionou o PREÇO.
    stores.selection.getState().select([PRECO]);
    expect(commitGeometry(stores, FOTO, 'y', '70')).toBe(true);
    expect(transformOf(stores, FOTO)?.y).toBe(70);
    expect(transformOf(stores, PRECO)?.y).toBe(40);
  });
});

describe('propertiesState — seções (wo0029)', () => {
  it('Q7: um frame traz a seção do tipo dele e as cores da marca', () => {
    const one = state([FOTO]);
    expect(one.kind === 'one' && one.section.type).toBe('image');
    expect(one.kind === 'one' && one.brand).toEqual([
      { name: 'primária', hex: '#E63946' },
      { name: 'secundária', hex: '#1D3557' },
    ]);
  });
});
````

## Edição 17 — `src/ui/NumberField.tsx` · substituir inteiro (pelo `useDraft`: só grava se o texto mudou)

**Substituir o arquivo INTEIRO** por (antes `5f3f642c1d59539f35726f32f76595177cab29c9`; depois `865005df8716d34c99e69a1651b63c7f56870f52`, 68 linhas):

````
import type { JSX } from 'react';
import { formatDecimal } from './decimalText';
import styles from './PropertiesPanel.module.css';
import { useDraft } from './useDraft';

export interface NumberFieldProps {
  /** Rótulo curto, ao lado do campo («X»). */
  label: string;
  /** Nome inteiro, no `title` e no `aria-label` («Posição horizontal»). */
  title: string;
  /** Unidade mostrada depois do valor («mm»). */
  unit: string;
  /** O valor do documento; sem foco, é o que o campo mostra. */
  value: number;
  disabled?: boolean;
  /**
   * Grava o texto digitado. O campo guarda a função de QUANDO ganhou o foco: quem a cria a
   * amarra ao frame de então (DEC-026, escolha técnica 5).
   */
  onCommit(text: string): void;
}

/**
 * Campo de número do painel (DEC-026). Enquanto tem o foco, mostra um rascunho local — o
 * documento mudando por fora não apaga o que se digita. Enter, Tab e sair do campo confirmam;
 * Esc volta ao valor. Confirma também se for desmontado com rascunho (`useDraft`). Só grava se o
 * texto MUDOU desde o foco: focar e sair não arredonda o valor (wo0029).
 */
export function NumberField({
  label,
  title,
  unit,
  value,
  disabled = false,
  onCommit,
}: NumberFieldProps): JSX.Element {
  const draft = useDraft();

  return (
    <label className={styles.field} title={title}>
      <span className={styles.fieldLabel}>{label}</span>
      <input
        className={styles.input}
        type="text"
        inputMode="decimal"
        aria-label={title}
        disabled={disabled}
        value={draft.text ?? formatDecimal(value)}
        onFocus={(event) => {
          draft.begin(formatDecimal(value), onCommit);
          event.currentTarget.select();
        }}
        onChange={(event) => draft.change(event.target.value)}
        onBlur={() => draft.end(true)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            // O `blur` confirma; o foco volta ao corpo e as setas voltam ao editor.
            event.currentTarget.blur();
          } else if (event.key === 'Escape') {
            draft.end(false);
            event.currentTarget.blur();
          }
        }}
      />
      <span className={styles.unit}>{unit}</span>
    </label>
  );
}
````

## Edição 18 — `src/ui/PropertiesPanel.tsx` · substituir inteiro (a seção do tipo abaixo da posição)

**Substituir o arquivo INTEIRO** por (antes `1c3638bda9dd4dd4a39a586a4fcbb529bbf2e0e6`; depois `ae4b56248ec77277517c784d3af7ddc24dfb3816`, 75 linhas):

````
import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { EditorStores } from '../store/documentStore';
import { NumberField } from './NumberField';
import styles from './PropertiesPanel.module.css';
import { commitGeometry, propertiesState } from './propertiesState';
import { FrameSectionView } from './PropertySections';
import { UI_TEXT } from './uiText';

export interface PropertiesPanelProps {
  stores: EditorStores;
}

const TEXT = UI_TEXT.properties;

/**
 * O painel da direita (DEC-026): as propriedades do frame selecionado. Lê os stores e desenha; o
 * que mostrar e como gravar é do `propertiesState.ts` e do `frameProps.ts`: posição e tamanho,
 * e a seção do tipo do frame (texto, imagem, forma — wo0029).
 */
export function PropertiesPanel({ stores }: PropertiesPanelProps): JSX.Element {
  const template = useStore(stores.document, (s) => s.template);
  const pageId = useStore(stores.document, (s) => s.pageId);
  const selectedIds = useStore(stores.selection, (s) => s.selectedIds);
  const state = propertiesState(template, pageId, selectedIds);

  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>{TEXT.panel}</h2>
      {state.kind === 'none' && <p className={styles.note}>{TEXT.none}</p>}
      {state.kind === 'many' && (
        <>
          <p className={styles.note}>{TEXT.many(state.count)}</p>
          <p className={styles.note}>{TEXT.manyHint}</p>
        </>
      )}
      {state.kind === 'one' && (
        <>
          <p className={styles.frame}>
            {TEXT.types[state.frameType]} · <code>{state.frameId}</code>
          </p>
          <section className={styles.section} aria-label={TEXT.geometry}>
            <h3 className={styles.sectionTitle}>{TEXT.geometry}</h3>
            <div className={styles.grid}>
              {/* Chave = o campo, não o frame: trocar de frame mantém o MESMO <input> (e o foco). */}
              {state.geometry.map((field) => {
                const names = TEXT.fields[field.key];
                const frameId = state.frameId;
                return (
                  <NumberField
                    key={field.key}
                    label={names.short}
                    title={field.enabled ? names.long : `${names.long} (${TEXT.grows})`}
                    unit={state.unit}
                    value={field.value}
                    disabled={!field.enabled}
                    onCommit={(text) => {
                      commitGeometry(stores, frameId, field.key, text);
                    }}
                  />
                );
              })}
            </div>
          </section>
          <FrameSectionView
            stores={stores}
            frameId={state.frameId}
            section={state.section}
            brand={state.brand}
          />
        </>
      )}
    </div>
  );
}
````

## Edição 19 — `src/ui/PropertiesPanel.module.css` · substituir inteiro (estilo das seções e dos campos novos)

**Substituir o arquivo INTEIRO** por (antes `9aca3bc4cc32477ca2f980708f46154dc89d7204`; depois `21eb7ff824bb870046087c7ac4e673017d9a4e72`, 183 linhas):

````
/* PropertiesPanel.module.css — o painel da direita (DEC-026). Cores e tamanhos pelas variáveis do index.css. */

.panel {
  padding: 12px;
  color: var(--ui-text);
  font-size: 13px;
}

.title {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
}

.note {
  margin: 0 0 6px;
  color: var(--ui-muted);
}

.frame {
  margin: 0 0 12px;
  overflow-wrap: anywhere;
}

.frame code {
  font-size: 12px;
  color: var(--ui-muted);
}

.section {
  margin: 0 0 12px;
}

.sectionTitle {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ui-muted);
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.field {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding: 0 6px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-surface);
}

.field:focus-within {
  outline: 2px solid var(--ui-accent);
  outline-offset: -1px;
}

.fieldLabel,
.unit {
  color: var(--ui-muted);
  font-size: 12px;
}

.input {
  flex: 1;
  min-width: 0;
  height: 26px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  outline: none;
}

.input:disabled {
  color: var(--ui-disabled);
}

/* Seções por tipo (wo0029): campos empilhados, rótulo em cima. */

.fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.select,
.textInput,
.textarea {
  min-width: 0;
  padding: 4px 6px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-surface);
  color: inherit;
  font: inherit;
}

.select,
.textInput {
  height: 28px;
}

.textarea {
  resize: vertical;
}

.select:focus,
.textInput:focus,
.textarea:focus {
  outline: 2px solid var(--ui-accent);
  outline-offset: -1px;
}

.styleInfo {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: var(--ui-muted);
  font-size: 12px;
}

.chip {
  flex: none;
  width: 12px;
  height: 12px;
  border: 1px solid var(--ui-border);
  border-radius: 3px;
}

.colorRow {
  display: flex;
  align-items: center;
  gap: 6px;
}

.colorRow > .stack {
  flex: 1;
}

.picker {
  flex: none;
  width: 32px;
  height: 28px;
  padding: 2px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-surface);
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.swatch {
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid var(--ui-border);
  border-radius: 4px;
  cursor: pointer;
}

.swatch:hover {
  outline: 2px solid var(--ui-accent);
  outline-offset: 1px;
}
````

## Edição 20 — `src/ui/uiText.ts` · substituir inteiro (os textos das seções)

**Substituir o arquivo INTEIRO** por (antes `6786bad0a4500920870c15c0268b5218b49c27f6`; depois `fc2b774475ad7df2c3f49e13ceb3a5b00b6c8e2a`, 109 linhas):

````
/**
 * uiText.ts
 *
 * Os textos da interface, em pt-BR, num lugar só (DEC-025): uma tradução futura troca este
 * módulo, não os componentes. Atalho de teclado vai entre parênteses no próprio texto do botão.
 */

import type { AlignEdge, DistributeAxis } from '../canvas/SelectionLayout';
import type {
  Frame,
  ImageFit,
  ImageHorizontalAlign,
  OverflowMode,
  ShapeFill,
  StrokeStyle,
} from '../types/frame.types';
import type { GeometryKey } from './propertiesState';

export const UI_TEXT = {
  toolbar: 'Barra de ferramentas',
  undo: 'Desfazer (Ctrl+Z)',
  redo: 'Refazer (Ctrl+Shift+Z)',
  page: 'Página',
  align: {
    left: 'Alinhar à esquerda',
    hcenter: 'Centralizar na horizontal',
    right: 'Alinhar à direita',
    top: 'Alinhar ao topo',
    vcenter: 'Centralizar na vertical',
    bottom: 'Alinhar à base',
  } satisfies Record<AlignEdge, string>,
  /** Complemento do texto de alinhar: a referência muda com o número de frames (DEC-024). */
  alignTarget: { page: 'da página', selection: 'da seleção' },
  distribute: {
    horizontal: 'Distribuir na horizontal (3 ou mais)',
    vertical: 'Distribuir na vertical (3 ou mais)',
  } satisfies Record<DistributeAxis, string>,
  properties: {
    panel: 'Propriedades',
    none: 'Selecione um frame para ver as propriedades.',
    /** Com vários frames o painel não edita (DEC-026). */
    many: (count: number): string => `${count} frames selecionados`,
    manyHint: 'Alinhar e distribuir estão na barra de cima.',
    types: { text: 'Texto', image: 'Imagem', shape: 'Forma' } satisfies Record<
      Frame['type'],
      string
    >,
    geometry: 'Posição e tamanho',
    /** Rótulo curto (no campo) e nome inteiro (`title`/`aria-label`). */
    fields: {
      x: { short: 'X', long: 'Posição horizontal' },
      y: { short: 'Y', long: 'Posição vertical' },
      width: { short: 'L', long: 'Largura' },
      height: { short: 'A', long: 'Altura' },
    } satisfies Record<GeometryKey, { short: string; long: string }>,
    /** Por que o campo está desligado no texto que cresce. */
    grows: 'cresce com o texto',
    /** Seções por tipo (wo0029). */
    sections: { text: 'Texto', image: 'Imagem', shape: 'Forma' } satisfies Record<
      Frame['type'],
      string
    >,
    style: 'Estilo',
    /** O estilo do frame não resolve: nome que não existe ou herança quebrada. */
    styleError: 'Estilo com erro — escolha outro.',
    content: 'Texto fixo',
    contentHint: 'Enter quebra a linha; Ctrl+Enter ou sair do campo grava; Esc cancela.',
    column: 'Coluna do CSV',
    /** Sufixo da coluna do frame que não está no mapeamento com o tipo dele. */
    unmapped: 'fora do mapeamento',
    overflow: 'Ajuste do texto',
    overflowModes: {
      'grow-vertical': 'Cresce para baixo',
      'grow-horizontal': 'Cresce para o lado',
      'fixed-shrink': 'Fixo, diminui a letra',
      'fixed-clip': 'Fixo, corta o texto',
    } satisfies Record<OverflowMode, string>,
    minFontSize: { short: 'Mín.', long: 'Letra mínima' },
    fit: 'Ajuste da imagem',
    fits: {
      contain: 'Caber inteira',
      cover: 'Preencher (corta)',
      fill: 'Esticar',
      none: 'Tamanho original',
    } satisfies Record<ImageFit, string>,
    align: 'Alinhamento',
    aligns: { left: 'Esquerda', center: 'Centro', right: 'Direita' } satisfies Record<
      ImageHorizontalAlign,
      string
    >,
    src: 'Arquivo',
    srcHint: 'Caminho relativo ao arquivo .editx (ex.: imagens/foto.png).',
    borderRadius: { short: 'R', long: 'Raio dos cantos' },
    /** Por que o raio está desligado na forma que não é retângulo. */
    rectOnly: 'só no retângulo',
    fill: 'Preenchimento',
    fillTypes: { none: 'Nenhum', solid: 'Cor' } satisfies Record<ShapeFill['type'], string>,
    fillColor: 'Cor do preenchimento',
    strokeColor: 'Cor do traço',
    strokeWidth: { short: 'E', long: 'Espessura do traço' },
    strokeStyle: 'Estilo do traço',
    strokeStyles: { solid: 'Contínuo', dashed: 'Tracejado', dotted: 'Pontilhado' } satisfies Record<
      StrokeStyle,
      string
    >,
    picker: 'seletor',
    hex: 'hexadecimal',
  },
} as const;
````

## Edição 21a — `meta/STATUS.md` · Funcionando (painel parte 2)

A âncora é o começo da linha da parte 1 (única); o texto novo põe a linha da parte 2 antes dela e a repete.

**Âncora:**

````
- **PropertiesPanel, parte 1 — posição e tamanho** *(wo0027, DEC-026; conferido pelo chat no navegador embutido em 2026-12-01)* —
````

**Substituir por:**

````
- **PropertiesPanel, parte 2 — texto, imagem e forma** *(wo0029, DEC-026; conferência de tela pelo chat a fazer)* — abaixo da posição e do tamanho, a seção do tipo do frame. Texto: o estilo (lista dos `textStyles`; família, peso, tamanho e cor do estilo resolvido, só para ler), o texto fixo (várias linhas: Enter quebra a linha, Ctrl+Enter ou sair grava) ou a coluna do CSV (só as de texto; a atual sempre na lista), o modo de ajuste e a letra mínima no «fixo, diminui a letra». Imagem: o arquivo ou a coluna (só as de imagem), ajuste, alinhamento e raio. Forma: preenchimento (nenhum ou cor), cor, espessura e estilo do traço, raio (só no retângulo). Cores pelo seletor do navegador (grava ao fechar), em hexadecimal ou nas amostras da marca. Tudo pela ação `setFrameProps` (valida o frame pelo validador do `.editx`, compara por conteúdo), uma entrada de desfazer por campo; o que mostrar e como gravar em `ui/frameProps.ts`, puro. Campo que se foca e se deixa sem digitar não grava mais (`ui/draftText.ts`). Testado em Node (J1–J3, V1–V2, X1–X9, Y1–Y4, Q7)
- **PropertiesPanel, parte 1 — posição e tamanho** *(wo0027, DEC-026; conferido pelo chat no navegador embutido em 2026-12-01)* —
````

## Edição 21b — `meta/STATUS.md` · Em Progresso

**Âncora:**

````
*Nada em progresso — o próximo item do backlog é a parte 2 do PropertiesPanel (texto, imagem, forma).*
````

**Substituir por:**

````
*Nada em progresso — o próximo item é a conferência de tela da wo0029 (painel parte 2) pelo chat; depois, o LayersList.*
````

## Edição 21c — `meta/STATUS.md` · Backlog (painel e o campo que gravava sem digitar)

A pendência do campo sai do STATUS (resolvida; vai ao CHANGELOG, Edição 24b).

**Âncora:**

````
- [ ] PropertiesPanel — parte 1 feita (estrutura, posição e tamanho: wo0027, DEC-026); parte 2: texto, imagem e forma, com a ação `setFrameProps` ← **próximo**
- [ ] Campo do painel que se foca e se deixa SEM digitar grava assim mesmo: um valor de 3+ casas vira 2 e ganha entrada de desfazer (medido na conferência da wo0027; o editor nunca grava 3+ casas, só um `.editx` de fora teria). Corrigir no `NumberField`: confirmar só se o texto mudou desde o foco — junto da parte 2 do painel, com teste
````

**Substituir por:**

````
- [x] PropertiesPanel — parte 1 (posição e tamanho: wo0027) e parte 2 (texto, imagem, forma, com `setFrameProps`: wo0029), DEC-026; o campo que gravava sem digitar corrigido na wo0029. Falta a conferência de tela da parte 2 pelo chat ← **próximo**
````

## Edição 21d — `meta/STATUS.md` · Última conversa, Onde parou e rodapé

**Âncora:**

````
**2026-12-01** — conferência de tela do PropertiesPanel, parte 1 (wo0027), pelo chat; registro: wo0028. A conversa foi
encerrada com um brief de transferência. Detalhe em `logs/2026-12-01.md`. Antes, em 2026-11-30: a Toolbar conferida
(wo0026), a análise do painel decidida (DEC-026) e a wo0027 — `logs/2026-11-30.md`.
**Onde parou:** painel parte 1 conferido no navegador embutido: vírgula, Enter, Esc, Tab, mínimo de 1 mm, Ctrl+Z, e
os cliques noutro frame e no vazio com um campo aberto gravam no frame certo. Achado pequeno no backlog (campo que se
deixa sem digitar).

---

*Próximo passo: a WO da parte 2 do painel (texto, imagem, forma, com `setFrameProps`), corrigindo junto o campo que
grava sem digitar.*
````

**Substituir por:**

````
**2026-12-01** — conferência de tela do PropertiesPanel, parte 1 (wo0027), pelo chat (registro: wo0028); depois, numa
segunda conversa, a wo0029 (parte 2 do painel). Detalhe em `logs/2026-12-01.md`. Antes, em 2026-11-30: a Toolbar
conferida (wo0026), a análise do painel decidida (DEC-026) e a wo0027 — `logs/2026-11-30.md`.
**Onde parou:** wo0029 aplicada (seções de texto, imagem e forma; `setFrameProps`; campo que só grava se o texto mudou).
Falta a conferência de tela pelo chat: escolher estilo, coluna, modo e letra mínima; texto fixo com Enter e Ctrl+Enter;
cor pelo seletor, pelo hexadecimal e pela amostra; uma entrada de desfazer por campo; focar e sair sem gravar. As formas
do exemplo estão travadas — para conferir a seção de forma, destrave pelo console
(`__editx.document.getState().setFrameProps('frame-fundo-capa', { lock: false })`).

---

*Próximo passo: conferência de tela da wo0029 pelo chat; depois, a análise do LayersList (perguntas ao dono).*
````

## Edição 22 — `meta/DECISIONS.md` · DEC-026, as escolhas técnicas da parte 2

**Âncora:**

````
  uma entrada (pendência no STATUS, para a parte 2).

---

## Template para novo ADR (copie e preencha)
````

**Substituir por:**

````
  uma entrada (pendência no STATUS, para a parte 2).

### Parte 2 (wo0029) — escolhas técnicas do chat
- **Uma WO, não duas por tipo:** a ação, o rascunho e os campos são comuns aos três tipos.
- **`setFrameProps(frameId, props, { label })`:** valida o frame inteiro pelo validador do `.editx` (`validateFrame`, em
  `FrameValidator.ts`) e LANÇA se ficaria inválido; compara por conteúdo (objeto novo igual não é mudança); não muda `id`,
  `type`, `role` nem `transform`; `undefined` apaga campo opcional. A tela grava por `commitProp`, que valida antes e
  recusa em silêncio.
- **Campo só grava se o texto mudou desde o foco** (`ui/draftText.ts`) — fecha o achado da conferência da parte 1.
- **Texto fixo:** Enter quebra a linha; Ctrl+Enter ou sair grava; Esc cancela.
- **Modo de ajuste:** o `transform` não muda (a caixa guardada vira a do modo novo); `fixed-shrink` sem `minFontSize`
  ganha 6 pt; a letra mínima só aparece nesse modo; a âncora não está no painel (IDEAS).
- **Colunas:** só as do tipo do frame (texto ou imagem); a coluna atual fora do mapeamento aparece no topo, marcada.
- **Cores:** o seletor grava no `change` nativo (ao fechar), não a cada passo; hexadecimal aceita com ou sem `#`, 3 ou 6
  dígitos, e grava `#RRGGBB` em maiúsculas; ligar o preenchimento usa a cor do traço.
- **Fora:** trocar o papel do frame (fixo ↔ coluna) — muda a forma do frame; o `fallback` da imagem e o tipo da forma.

---

## Template para novo ADR (copie e preencha)
````

## Edição 23 — `meta/ROADMAP.md` · F1 (painel feito)

**Âncora:**

````
- [ ] UI mínima: Toolbar (feita: wo0025, DEC-025) + PropertiesPanel (parte 1 feita: wo0027, DEC-026) + LayersList
````

**Substituir por:**

````
- [ ] UI mínima: Toolbar (feita: wo0025, DEC-025) + PropertiesPanel (feito: wo0027 + wo0029, DEC-026) + LayersList
````

## Edição 24a — `meta/CHANGELOG.md` · Adicionado (painel parte 2)

A âncora é a linha inteira (longa); o texto novo a repete.

**Âncora:**

````
- PropertiesPanel, parte 1 — coluna da direita com X, Y, largura e altura do frame selecionado, digitáveis com vírgula (`ui/decimalText.ts`), gravando ao confirmar numa entrada de desfazer (Esc cancela; `ui/NumberField.tsx`); com vários frames, só a contagem; regra do painel pura e testada (`ui/propertiesState.ts`). Ver DEC-026
````

**Substituir por:**

````
- PropertiesPanel, parte 1 — coluna da direita com X, Y, largura e altura do frame selecionado, digitáveis com vírgula (`ui/decimalText.ts`), gravando ao confirmar numa entrada de desfazer (Esc cancela; `ui/NumberField.tsx`); com vários frames, só a contagem; regra do painel pura e testada (`ui/propertiesState.ts`). Ver DEC-026
- PropertiesPanel, parte 2 — a seção do tipo do frame: estilo (só escolhido), texto fixo ou coluna, modo de ajuste e letra mínima; arquivo ou coluna, ajuste, alinhamento e raio da imagem; preenchimento, traço e raio da forma; cores pelo seletor, em hexadecimal ou nas amostras da marca (`ui/frameProps.ts`, `ui/PropertySections.tsx`, campos `TextField`, `ChoiceField`, `ColorField`). Ação `setFrameProps` no `documentStore`, que valida o frame (`validateFrame`) e compara por conteúdo. Ver DEC-026
````

## Edição 24b — `meta/CHANGELOG.md` · Corrigido (campo que gravava sem digitar)

**Âncora:**

````
- Canvas borrado com o zoom do navegador diferente de 100%: o buffer do `<canvas>` ficava de tamanho diferente da tela (retina do Fabric truncando e ignorando DPR < 1); agora o buffer recebe os px do dispositivo medidos pelo navegador. Ver FIX-002
````

**Substituir por:**

````
- Canvas borrado com o zoom do navegador diferente de 100%: o buffer do `<canvas>` ficava de tamanho diferente da tela (retina do Fabric truncando e ignorando DPR < 1); agora o buffer recebe os px do dispositivo medidos pelo navegador. Ver FIX-002
- Campo do painel que se focava e se deixava sem digitar gravava assim mesmo (um valor de 3+ casas virava 2, com uma entrada de desfazer): agora só grava se o texto mudou desde o foco (`ui/draftText.ts`, wo0029)
````

## Edição 25 — `meta/IDEAS.md` · Adiadas (âncora e papel no painel)

**Âncora:**

````
- **Contas nos campos de número** (`+ - * /`, como o Figma) — o `parseDecimal` recusa. **Volta quando** alguém pedir
  «somar 5 ao X» no campo.
````

**Substituir por:**

````
- **Contas nos campos de número** (`+ - * /`, como o Figma) — o `parseDecimal` recusa. **Volta quando** alguém pedir
  «somar 5 ao X» no campo.
- **Âncora do texto no painel** (`overflow.anchor`: de onde o texto que cresce cresce) — fora da wo0029: a DEC-026 lista
  só o modo de ajuste, e o exemplo não pede. **Volta quando** um texto que cresce precisar crescer para cima ou dos
  dois lados (ex.: título centrado na capa).
- **Trocar o papel do frame no painel** (texto fixo ↔ coluna do CSV) — fora da wo0029: muda a forma do frame (`content`
  some, `csvColumn` entra), e o `setFrameProps` não muda `role`. **Volta quando** alguém precisar transformar um texto
  fixo do template num campo do CSV sem recriar o frame.
````

## Edição 26 — `logs/2026-12-01.md` · a sua seção

O arquivo já tem a seção do chat da manhã, a sua da wo0028 e a do chat «conversa 2». Acrescente NO FIM a sua, `## Code (execução) — wo0029`, no formato do `meta/LOG-TEMPLATE.md` (Feito, Entregas, Arquivos modificados, Onde parei), com o corpo escrito por você. Não mexa nas outras seções.

---

## Fora de escopo

- Trocar o papel do frame (fixo ↔ coluna) e a âncora do texto no painel (IDEAS, Edição 25); travar, esconder e `zIndex` (LayersList); girar; editar estilos; edição em lote (IDEAS).
- O `fallback` da imagem, o tipo da forma (`shape`) e o `customSvg` — não estão na lista da DEC-026.
- Mudar o canvas, as ações do editor, os atalhos ou a Toolbar.

## Armadilhas desta WO

- **Python não serve:** `python3` do Git Bash desta máquina trava. Use `node`.
- **Nenhuma dependência nova.** Se algo pedir `npm install`, **PARE** — dependência nova é o dono quem instala.
- **`setFrameProps` LANÇA com valor inválido** (de propósito: chamada errada de programa aparece). A tela não chama o store direto: chama `commitProp` (`frameProps.ts`), que roda o MESMO `validateFrame` antes e recusa em silêncio. Não troque um pelo outro.
- **A comparação por conteúdo (`sameValue`) é o que impede entrada de desfazer vazia** — o painel manda objetos novos (`overflow`, `fill`, `stroke`) mesmo quando nada mudou. Não troque por `===` (prova de vida 2).
- **O `useDraft` grava na desmontagem (o `useEffect` com `[]`)** — não «simplifique» tirando: clicar no vazio do canvas desmonta o painel antes do `blur`. Também não ponha o `frameId` na `key` dos campos: a chave é o NOME do campo.
- **Seletor de cor:** o `onChange` do React dispara a cada passo do arraste; quem grava é o `change` NATIVO, ligado por `addEventListener` no `ColorField`. Não mova a gravação para o `onChange`.
- **Escolhas técnicas do chat (já no código; registradas na DEC-026 pela Edição 22):** Enter quebra a linha do texto fixo, Ctrl+Enter grava; trocar o modo de ajuste não muda o `transform`, e `fixed-shrink` sem letra mínima ganha 6 pt; colunas filtradas pelo tipo do frame, a atual sempre na lista; ligar o preenchimento usa a cor do traço; raio e espessura sempre em mm.
- **Prefixos de teste:** J (`draftText`), V (`colorText`), X (`frameProps`), Y (`setFrameProps`); Q7 no `propertiesState.test.ts`.
- **Os testes novos não importam React nem o DOM** (nem o `useDraft`): só funções puras e os stores.
- **Cores só pelas variáveis `--ui-*`** nos `.module.css` — a cor das amostras e do estilo vem do documento, inline.
- **Edições 21a, 21c, 21d, 22, 24a e 24b têm âncoras longas** — recorte-as do arquivo, não da tela.
- **Não suba o `npm run dev` para «conferir»** — o dono deixa o dele rodando e o chat confere a tela.

---

## Depois de aplicar — conferência antes do commit

- [ ] `git status --short -uall` mostra **exatamente** (28 entradas): ` M logs/2026-12-01.md`, ` M meta/CHANGELOG.md`, ` M meta/CONTEXT.md`, ` M meta/DECISIONS.md`, ` M meta/IDEAS.md`, ` M meta/ROADMAP.md`, ` M meta/STATUS.md`, ` M src/store/documentStore.ts`, ` M src/template/FrameValidator.ts`, ` M src/ui/NumberField.tsx`, ` M src/ui/PropertiesPanel.module.css`, ` M src/ui/PropertiesPanel.tsx`, ` M src/ui/propertiesState.test.ts`, ` M src/ui/propertiesState.ts`, ` M src/ui/uiText.ts`, `?? meta/workorders/261201-wo0029-properties-panel-tipos.md`, `?? src/store/setFrameProps.test.ts`, `?? src/ui/ChoiceField.tsx`, `?? src/ui/ColorField.tsx`, `?? src/ui/PropertySections.tsx`, `?? src/ui/TextField.tsx`, `?? src/ui/colorText.test.ts`, `?? src/ui/colorText.ts`, `?? src/ui/draftText.test.ts`, `?? src/ui/draftText.ts`, `?? src/ui/frameProps.test.ts`, `?? src/ui/frameProps.ts`, `?? src/ui/useDraft.ts`. Um a mais ou a menos = **VERMELHO**.
- [ ] `sha1sum` dos 20 arquivos de código = a coluna «depois» do cabeçalho e o hash de cada «Criar» (diferença = cópia errada: **VERMELHO**).
- [ ] `npm run lint` — 0 erros e 0 avisos. `npm run build` — passa. Cru.
- [ ] `npm test` — `Tests  249 passed (249)` (230 + J1–J3 + V1–V2 + X1–X9 + Y1–Y4 + Q7). Linha de resumo crua. Menos = **VERMELHO**.
- [ ] **Prova de vida 1 (só grava se mudou):** em `src/ui/draftText.ts`, troque temporariamente `if (draft === null || !save || draft.text === draft.initial) return false;` por `if (draft === null || !save) return false;` e rode `npm test` — esperado **falhar só J1 e J3** (2 testes). Restaure; verde; `sha1sum` de volta ao do «Criar». Cole as linhas cruas.
      - **Quem roda:** quem aplica. **Chega no ramo?** `draftText.test.ts` → `finishDraft`. **NÃO responde:** se o campo na tela usa o `finishDraft` — isso é a conferência de tela do chat.
- [ ] **Prova de vida 2 (comparação por conteúdo):** em `src/store/documentStore.ts`, troque temporariamente `([key, value]) => !sameValue(current[key], value),` por `([key, value]) => current[key] !== value,` e rode `npm test` — esperado **falhar só Y2** (1 teste). Restaure; verde; `sha1sum` de volta ao «depois». Cole as linhas cruas.
      - **Quem roda:** quem aplica. **Chega no ramo?** `setFrameProps.test.ts` → `setFrameProps` → o filtro. **NÃO responde:** se a tela manda objetos novos iguais (manda; é por isso que a regra existe).
- [ ] Conferências (`grep -c` conta LINHAS):
      - `grep -lE "from '(react|fabric|zustand)'" src/ui/draftText.ts src/ui/draftText.test.ts src/ui/colorText.ts src/ui/colorText.test.ts src/ui/frameProps.ts src/ui/frameProps.test.ts src/store/setFrameProps.test.ts | wc -l` = 0
      - `grep -c "addEventListener('change'" src/ui/ColorField.tsx` = 1
      - `grep -c "finishDraft(draftRef.current, true);" src/ui/useDraft.ts` = 1 (a gravação na desmontagem)
      - `grep -cE "#[0-9a-fA-F]{3,6}" src/ui/PropertiesPanel.module.css` = 0
      - `grep -n "parseFloat" src/ui/*.ts src/ui/*.tsx` = UMA linha, `src/ui/decimalText.ts:5:`, no comentário (nenhuma chamada)
      - `grep -c "^- \*\*PropertiesPanel, parte 2" meta/STATUS.md` = 1
      - `grep -c "^- \[ \] Campo do painel que se foca" meta/STATUS.md` = 0
      - `grep -c "^### Parte 2 (wo0029)" meta/DECISIONS.md` = 1
      - `grep -c "PropertiesPanel (feito: wo0027 + wo0029" meta/ROADMAP.md` = 1
      - `grep -c "^- PropertiesPanel, parte 2" meta/CHANGELOG.md` = 1
      - `grep -c "^- \*\*Âncora do texto no painel\*\*" meta/IDEAS.md` = 1
      - `grep -c "^## Code (execução) — wo0029" logs/2026-12-01.md` = 1
      *(escritos pelo chat e simulados na VM Linux, não no seu shell — vermelho aqui é suspeita do instrumento: confira abrindo o arquivo.)*
- [ ] **Teste de tela:** NÃO é seu. O chat confere no navegador embutido com o `npm run dev` do dono.
- [ ] Nada aberto fora do repo.

## Relatório de aplicação *(quem aplica preenche ao terminar)*

Grave em `../AAMMDD-HHMM-code-editx-apply-wo0029.txt` (`date +%y%m%d-%H%M`, na hora), pela ferramenta de escrita de arquivo. Inclua as saídas cruas acima, `wc -l` dos arquivos novos e dos substituídos, e qualquer decisão sua. **Se o push falhar**, diga o erro cru e deixe o commit local.

## Commit — blocos separados, mensagem SEM acento

Na linha `Co-Authored-By`, troque `MODELO` pelo modelo que está aplicando (ex.: `Claude Opus 5.5`) — a assinatura é de quem aplica.

```
git add logs/2026-12-01.md meta/CHANGELOG.md meta/CONTEXT.md meta/DECISIONS.md meta/IDEAS.md meta/ROADMAP.md meta/STATUS.md meta/workorders/261201-wo0029-properties-panel-tipos.md src/store/documentStore.ts src/store/setFrameProps.test.ts src/template/FrameValidator.ts src/ui/ChoiceField.tsx src/ui/ColorField.tsx src/ui/NumberField.tsx src/ui/PropertiesPanel.module.css src/ui/PropertiesPanel.tsx src/ui/PropertySections.tsx src/ui/TextField.tsx src/ui/colorText.test.ts src/ui/colorText.ts src/ui/draftText.test.ts src/ui/draftText.ts src/ui/frameProps.test.ts src/ui/frameProps.ts src/ui/propertiesState.test.ts src/ui/propertiesState.ts src/ui/uiText.ts src/ui/useDraft.ts
```

```
git commit -m "feat(ui): secoes de texto, imagem e forma no painel de propriedades" -m "Estilo, texto fixo ou coluna, ajuste e letra minima; arquivo ou coluna, ajuste, alinhamento e raio da imagem; preenchimento, traco e raio da forma; cores pelo seletor, em hexadecimal ou nas amostras da marca. Acao setFrameProps no documentStore (valida o frame, compara por conteudo, uma entrada de desfazer). Campo que se foca e se deixa sem digitar nao grava mais. DEC-026, parte 2 (wo0029)." -m "Co-Authored-By: MODELO <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_011ThgaruBMEWY2xb2mQQB7t"
```

```
git push
```
