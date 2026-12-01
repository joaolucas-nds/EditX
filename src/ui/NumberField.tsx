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
