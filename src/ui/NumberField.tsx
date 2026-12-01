import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { formatDecimal } from './decimalText';
import styles from './PropertiesPanel.module.css';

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
 * Esc volta ao valor. Confirma também se for desmontado com rascunho (clicar no vazio do canvas
 * esvazia o painel ANTES do `blur`: a seleção muda no `mousedown`, e o foco só sai depois).
 */
export function NumberField({
  label,
  title,
  unit,
  value,
  disabled = false,
  onCommit,
}: NumberFieldProps): JSX.Element {
  const [draft, setDraft] = useState<string | null>(null);
  // Refs, não estado: o `blur` e a desmontagem precisam do valor de AGORA, sem esperar render.
  const draftRef = useRef<string | null>(null);
  const commitRef = useRef<((text: string) => void) | null>(null);

  /** Fecha a edição: grava o rascunho (se `save`) e volta a mostrar o documento. */
  const finish = (save: boolean): void => {
    const commit = commitRef.current;
    const text = draftRef.current;
    commitRef.current = null;
    draftRef.current = null;
    if (save && commit !== null && text !== null) commit(text);
  };

  useEffect(
    () => () => {
      // Desmontado com rascunho: grava. Sem rascunho, `finish` não faz nada.
      finish(true);
    },
    // Só na desmontagem: `finish` lê refs, então não depende de nada que mude.
    [],
  );

  return (
    <label className={styles.field} title={title}>
      <span className={styles.fieldLabel}>{label}</span>
      <input
        className={styles.input}
        type="text"
        inputMode="decimal"
        aria-label={title}
        disabled={disabled}
        value={draft ?? formatDecimal(value)}
        onFocus={(event) => {
          commitRef.current = onCommit;
          draftRef.current = formatDecimal(value);
          setDraft(draftRef.current);
          event.currentTarget.select();
        }}
        onChange={(event) => {
          draftRef.current = event.target.value;
          setDraft(event.target.value);
        }}
        onBlur={() => {
          finish(true);
          setDraft(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            // O `blur` confirma; o foco volta ao corpo e as setas voltam ao editor.
            event.currentTarget.blur();
          } else if (event.key === 'Escape') {
            finish(false);
            event.currentTarget.blur();
          }
        }}
      />
      <span className={styles.unit}>{unit}</span>
    </label>
  );
}
