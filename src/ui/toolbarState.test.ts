import { describe, expect, it } from 'vitest';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import {
  ALIGN_COMMANDS,
  DISTRIBUTE_COMMANDS,
  INSERT_COMMANDS,
  isEnabled,
  runCommand,
  toolbarState,
} from './toolbarState';
import type { ToolbarCommand, ToolbarDeps, ToolbarInput } from './toolbarState';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const PRECO = 'frame-preco-produto';

const input = (selectedIds: string[], over: Partial<ToolbarInput> = {}): ToolbarInput => ({
  template: catalogoSimplesExample,
  pageId: 'page-produto',
  selectedIds,
  canSave: false,
  canExport: true,
  canUndo: false,
  canRedo: false,
  ...over,
});

const ALL: readonly ToolbarCommand[] = [
  { kind: 'save' },
  { kind: 'export' },
  { kind: 'undo' },
  { kind: 'redo' },
  ...INSERT_COMMANDS,
  ...ALIGN_COMMANDS,
  ...DISTRIBUTE_COMMANDS,
];

describe('toolbarState', () => {
  it('W1: sem seleção, alinhar e distribuir desligados; as páginas vêm na ordem do documento', () => {
    const state = toolbarState(input([]));
    expect(state.alignTarget).toBeNull();
    expect(state.canDistribute).toBe(false);
    expect(state.pages.map((page) => page.id)).toEqual(['page-capa', 'page-produto']);
    expect(state.pageId).toBe('page-produto');
  });

  it('W2: um frame alinha à página; dois, à seleção; três também distribuem', () => {
    expect(toolbarState(input([FOTO])).alignTarget).toBe('page');
    expect(toolbarState(input([FOTO, NOME])).alignTarget).toBe('selection');
    expect(toolbarState(input([FOTO, NOME])).canDistribute).toBe(false);
    expect(toolbarState(input([FOTO, NOME, PRECO])).canDistribute).toBe(true);
  });

  it('W3: frame travado (ou de outra página) não conta', () => {
    const capa = input(['frame-fundo-capa'], { pageId: 'page-capa' });
    expect(toolbarState(capa).alignTarget).toBeNull();
    expect(toolbarState(input(['frame-titulo-capa'])).alignTarget).toBeNull();
  });

  it('W4: desfazer e refazer seguem o histórico', () => {
    const state = toolbarState(input([], { canUndo: true, canRedo: false }));
    expect(isEnabled({ kind: 'undo' }, state)).toBe(true);
    expect(isEnabled({ kind: 'redo' }, state)).toBe(false);
  });

  it('W5: os botões de alinhar ligam com um frame; os de distribuir só com três', () => {
    const one = toolbarState(input([FOTO]));
    expect(ALIGN_COMMANDS.every((command) => isEnabled(command, one))).toBe(true);
    expect(DISTRIBUTE_COMMANDS.some((command) => isEnabled(command, one))).toBe(false);
    expect(ALIGN_COMMANDS.map((command) => command.kind === 'align' && command.edge)).toEqual([
      'left',
      'hcenter',
      'right',
      'top',
      'vcenter',
      'bottom',
    ]);
  });

  it('W6: cada comando faz exatamente UMA chamada, a certa', () => {
    for (const command of ALL) {
      const calls: string[] = [];
      const deps: ToolbarDeps = {
        save: () => calls.push('save'),
        exportPage: () => calls.push('export'),
        undo: () => calls.push('undo'),
        redo: () => calls.push('redo'),
        insert: (kind) => calls.push(`insert:${kind}`),
        chooseImage: () => calls.push('insertImage'),
        actions: {
          align: (edge) => calls.push(`align:${edge}`) > 0,
          distribute: (axis) => calls.push(`distribute:${axis}`) > 0,
        },
      };
      runCommand(command, deps);
      const expected =
        command.kind === 'align'
          ? `align:${command.edge}`
          : command.kind === 'distribute'
            ? `distribute:${command.axis}`
            : command.kind === 'insert'
              ? `insert:${command.frame}`
              : command.kind;
      expect(calls).toEqual([expected]);
    }
  });

  it('W7: salvar liga quando há o que salvar', () => {
    expect(isEnabled({ kind: 'save' }, toolbarState(input([])))).toBe(false);
    expect(isEnabled({ kind: 'save' }, toolbarState(input([], { canSave: true })))).toBe(true);
  });

  it('W8: exportar só desliga enquanto uma exportação está em curso', () => {
    expect(isEnabled({ kind: 'export' }, toolbarState(input([])))).toBe(true);
    expect(isEnabled({ kind: 'export' }, toolbarState(input([], { canExport: false })))).toBe(
      false,
    );
  });

  it('W9: inserir está sempre ligado; o texto desliga sem estilo no documento', () => {
    const enabled = (over: Partial<ToolbarInput>): boolean[] =>
      INSERT_COMMANDS.map((command) => isEnabled(command, toolbarState(input([], over))));
    expect(enabled({})).toEqual([true, true, true, true, true]);
    const template = { ...catalogoSimplesExample, textStyles: {} };
    expect(enabled({ template })).toEqual([false, true, true, true, true]);
  });
});
