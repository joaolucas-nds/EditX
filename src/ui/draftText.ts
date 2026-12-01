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
