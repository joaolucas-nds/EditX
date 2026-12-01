/**
 * uiText.ts
 *
 * Os textos da interface, em pt-BR, num lugar só (DEC-025): uma tradução futura troca este
 * módulo, não os componentes. Atalho de teclado vai entre parênteses no próprio texto do botão.
 */

import type { AlignEdge, DistributeAxis } from '../canvas/SelectionLayout';
import type { Frame } from '../types/frame.types';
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
  },
} as const;
