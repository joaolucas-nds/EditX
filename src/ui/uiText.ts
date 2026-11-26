/**
 * uiText.ts
 *
 * Os textos da interface, em pt-BR, num lugar só (DEC-025): uma tradução futura troca este
 * módulo, não os componentes. Atalho de teclado vai entre parênteses no próprio texto do botão.
 */

import type { AlignEdge, DistributeAxis } from '../canvas/SelectionLayout';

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
} as const;
