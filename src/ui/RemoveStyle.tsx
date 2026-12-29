import { Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { ChoiceField } from './ChoiceField';
import styles from './PropertiesPanel.module.css';
import type { StyleState } from './styleProps';
import { UI_TEXT } from './uiText';

const TEXT = UI_TEXT.styles;

/** O fim do painel: apagar, e em uso, a pergunta de qual entra no lugar (DEC-034). */
export function RemoveStyle({
  state: { name, usage, others, parent },
  onRemove,
}: {
  state: StyleState;
  onRemove(replacement: string | null): void;
}): JSX.Element {
  const [asking, setAsking] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  // Desfazer pode tirar o escolhido do documento: aí volta a sugestão, que é o pai ou o primeiro da lista.
  const replacement =
    chosen !== null && others.includes(chosen) ? chosen : (parent ?? others[0] ?? null);

  // A pergunta abre no fim do painel, muitas vezes abaixo do que está à vista.
  const question = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (asking) question.current?.scrollIntoView({ block: 'nearest' });
  }, [asking]);

  if (!asking || usage.texts === 0) {
    return (
      <button
        type="button"
        className={styles.action}
        disabled={others.length === 0}
        title={others.length === 0 ? TEXT.lastStyle : undefined}
        onClick={() => (usage.texts === 0 ? onRemove(null) : setAsking(true))}
      >
        <Trash2 size={14} aria-hidden="true" />
        {TEXT.remove}
      </button>
    );
  }
  return (
    <div ref={question} className={styles.tight}>
      <p>{TEXT.replace(name, usage.texts)}</p>
      <ChoiceField
        label={TEXT.replacement}
        value={replacement ?? ''}
        choices={others.map((other) => ({ value: other, label: other }))}
        onChoose={setChosen}
      />
      <div className={styles.confirm}>
        <button type="button" className={styles.action} onClick={() => onRemove(replacement)}>
          {TEXT.confirmRemove}
        </button>
        <button type="button" className={styles.action} onClick={() => setAsking(false)}>
          {TEXT.cancel}
        </button>
      </div>
    </div>
  );
}
