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
