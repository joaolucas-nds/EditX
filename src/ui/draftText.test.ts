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
