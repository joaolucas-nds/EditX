import type { JSX } from 'react';
import type { EditxTemplate } from '../template/TemplateSchema';
import { formatDecimal } from './decimalText';
import styles from './PropertiesPanel.module.css';
import { styleList } from './styleProps';
import { UI_TEXT } from './uiText';

const TEXT = UI_TEXT.styles;

/**
 * Os estilos do documento, no lugar do aviso de «nada selecionado» (DEC-034). Clicar abre um no painel.
 */
export function StyleListView({
  template,
  onEdit,
}: {
  template: EditxTemplate;
  onEdit(name: string): void;
}): JSX.Element {
  return (
    <section className={styles.section} aria-label={TEXT.list}>
      <h3 className={styles.sectionTitle}>{TEXT.list}</h3>
      <ul className={styles.styleList}>
        {styleList(template).map(({ name, fontSize, color, texts }) => (
          <li key={name}>
            <button type="button" className={styles.styleItem} onClick={() => onEdit(name)}>
              <span className={styles.chip} style={{ background: color }} aria-hidden="true" />
              <span className={styles.styleName}>{name}</span>
              <span className={styles.unit}>
                {formatDecimal(fontSize)} pt · {TEXT.texts(texts)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
