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
