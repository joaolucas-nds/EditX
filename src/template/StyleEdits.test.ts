import { describe, expect, it } from 'vitest';
import type { TextStyle } from '../types/frame.types';
import { catalogoSimplesExample } from './__examples__/catalogo-simples.example';
import {
  createStyle,
  deleteStyle,
  newStyleName,
  renameStyle,
  styleNameProblem,
} from './StyleEdits';
import { resolveStyle } from './StyleRegistry';
import type { EditxTemplate } from './TemplateSchema';
import { validateTemplate } from './TemplateValidator';

const TITULO = 'titulo-produto';
const PRECO = 'preco-destaque'; // herda de TITULO
const styles = catalogoSimplesExample.textStyles;

/** O exemplo com um neto: «gigante» herda de PRECO, que herda de TITULO. */
function withGrandchild(): EditxTemplate {
  const template = structuredClone(catalogoSimplesExample);
  template.textStyles.gigante = { basedOn: PRECO, fontSize: 60 };
  return template;
}
/** Muda uma cópia e confere que ela ainda é um `.editx` válido. */
function changed(template: EditxTemplate, recipe: (copy: EditxTemplate) => void): EditxTemplate {
  const copy = structuredClone(template);
  recipe(copy);
  expect(validateTemplate(copy)).toMatchObject({ ok: true });
  return copy;
}

describe('nomes', () => {
  it('AU1: vazio, repetido (sem diferenciar caixa e acento) e só números são recusados', () => {
    expect(styleNameProblem(styles, '  ')).toBe('empty');
    expect(styleNameProblem(styles, 'TÍTULO-produto')).toBe('taken');
    expect(styleNameProblem(styles, 'TÍTULO-produto', TITULO)).toBeNull(); // ele mesmo
    expect(styleNameProblem(styles, '10')).toBe('number');
    expect(styleNameProblem(styles, '__proto__')).toBe('taken');
    expect(styleNameProblem(styles, 'preço grande')).toBeNull();
  });

  it('AU2: o nome novo conta a partir de 2 e não empilha números', () => {
    const map = { preço: styles[TITULO], 'preço 2': styles[TITULO] };
    expect(newStyleName(styles, TITULO)).toBe(`${TITULO} 2`);
    expect(newStyleName(map, 'preço')).toBe('preço 3');
    expect(newStyleName(map, 'preço 2')).toBe('preço 3');
  });
});

describe('createStyle', () => {
  it('AU3: nasce no fim, sem nada de próprio, e só nos textos pedidos', () => {
    const template = changed(catalogoSimplesExample, (copy) => {
      copy.pages[1].frames.push({
        ...structuredClone(copy.pages[1].frames[1]),
        id: 'outro-preco',
      });
      createStyle(copy, 'grande', PRECO, ['outro-preco', 'frame-nome-produto']);
    });
    expect(Object.keys(template.textStyles).at(-1)).toBe('grande');
    expect(template.textStyles.grande).toEqual({ basedOn: PRECO });
    const using = template.pages[1].frames.map((f) => (f.type === 'text' ? f.textStyle : null));
    expect(using).toEqual([TITULO, PRECO, null, 'grande']);
  });
});

describe('renameStyle', () => {
  it('AU4: troca nos frames e nos filhos, e a ordem fica', () => {
    const template = changed(catalogoSimplesExample, (copy) => renameStyle(copy, TITULO, 'nome'));
    expect(Object.keys(template.textStyles)).toEqual(['nome', PRECO, 'titulo-capa']);
    expect(template.textStyles[PRECO].basedOn).toBe('nome');
    expect(template.pages[1].frames[0]).toMatchObject({ textStyle: 'nome' });
    expect(template.textStyles.nome).toEqual(styles[TITULO]);
  });
});

describe('deleteStyle', () => {
  it('AU5: os textos passam ao substituto; em uso e sem substituto, lança', () => {
    const template = changed(catalogoSimplesExample, (copy) =>
      deleteStyle(copy, PRECO, 'titulo-capa'),
    );
    expect(template.textStyles).not.toHaveProperty(PRECO);
    expect(template.pages[1].frames[1]).toMatchObject({ textStyle: 'titulo-capa' });
    expect(() => deleteStyle(structuredClone(catalogoSimplesExample), PRECO, null)).toThrow(PRECO);
  });

  it('AU6: quem herdava não muda de aparência, e passa a herdar do avô ou de ninguém', () => {
    const before = withGrandchild();
    const middle = changed(before, (copy) => deleteStyle(copy, PRECO, 'gigante'));
    expect(middle.textStyles.gigante).toMatchObject({ basedOn: TITULO, fontSize: 60 });
    const root = changed(before, (copy) => deleteStyle(copy, TITULO, PRECO));
    expect(root.textStyles[PRECO].basedOn).toBeNull();
    for (const after of [middle, root]) {
      expect(resolveStyle(after.textStyles, 'gigante')).toEqual(
        resolveStyle(before.textStyles, 'gigante'),
      );
    }
    // No do meio, só o que era dele desceu: o resto continua ligado ao avô.
    const own: TextStyle = middle.textStyles.gigante;
    expect(Object.keys(own).sort()).toEqual(['basedOn', 'color', 'fontSize', 'fontWeight']);
  });
});
