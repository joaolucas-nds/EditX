/**
 * StartScreen.tsx
 *
 * A tela de entrada (DEC-030): «Reabrir <última pasta>» (Chrome/Edge — o clique dispara o pedido de permissão do
 * navegador), «Abrir pasta…» e «Ver o exemplo». Ao abrir: vários `.editx` na raiz pedem a escolha; nenhum oferece criar
 * um projeto, com o formato (DEC-033); um inválido mostra os erros do validador e não abre.
 */

import { useEffect, useState } from 'react';
import {
  canPickDirectory,
  pickFolder,
  recentFolderName,
  reopenRecent,
} from '../project/browserFolders';
import { createProject, openFromFolder } from '../project/openProject';
import type { CreateResult } from '../project/openProject';
import type { ProjectFolder } from '../project/ProjectFolder';
import { PROJECT_FORMATS } from '../template/NewProject';
import type { ProjectFormat } from '../template/NewProject';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { ValidationError } from '../template/TemplateValidator';
import styles from './StartScreen.module.css';
import { UI_TEXT } from './uiText';

/** O projeto que a tela abriu. */
export interface OpenedProject {
  folder: ProjectFolder;
  fileName: string;
  template: EditxTemplate;
  /** A data do `.editx` lido (ver `SaveTarget`). */
  modifiedAt: number;
}

interface StartScreenProps {
  onOpen(project: OpenedProject): void;
  onExample(): void;
}

/** O que a tela mostra abaixo dos botões. */
type Notice =
  | { kind: 'idle' }
  | { kind: 'busy'; text: string }
  | { kind: 'choose'; folder: ProjectFolder; fileNames: string[] }
  | { kind: 'create'; folder: ProjectFolder }
  | { kind: 'message'; text: string }
  | { kind: 'invalid'; fileName: string; errors: ValidationError[] };

const text = UI_TEXT.start;

/** A tela de entrada (ver o cabeçalho do arquivo). */
export function StartScreen({ onOpen, onExample }: StartScreenProps) {
  const [recent, setRecent] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>({ kind: 'idle' });

  useEffect(() => {
    let alive = true;
    void recentFolderName().then((name) => {
      if (alive) setRecent(name);
    });
    return () => {
      alive = false;
    };
  }, []);

  /** Leva o resultado de abrir ou criar para a tela. */
  const show = (folder: ProjectFolder, result: CreateResult): void => {
    switch (result.kind) {
      case 'opened':
        onOpen({
          folder,
          fileName: result.fileName,
          template: result.template,
          modifiedAt: result.modifiedAt,
        });
        return;
      case 'choose':
        setNotice({ kind: 'choose', folder, fileNames: result.fileNames });
        return;
      case 'none':
        setNotice({ kind: 'create', folder });
        return;
      case 'denied':
        setNotice({ kind: 'message', text: text.createDenied });
        return;
      case 'invalid':
        setNotice({ kind: 'invalid', fileName: result.fileName, errors: result.errors });
    }
  };

  /** Cria o projeto do zero na pasta aberta (DEC-033). */
  const create = async (folder: ProjectFolder, format: ProjectFormat): Promise<void> => {
    setNotice({ kind: 'busy', text: text.creating });
    try {
      show(folder, await createProject(folder, format));
    } catch (error) {
      console.error(error);
      setNotice({ kind: 'message', text: text.createFailed });
    }
  };

  /** Abre a pasta (e o `.editx` escolhido, se já há escolha) e traduz o resultado para a tela. */
  const open = async (
    getFolder: () => Promise<ProjectFolder | null>,
    fileName?: string,
  ): Promise<void> => {
    setNotice({ kind: 'busy', text: text.opening });
    try {
      const folder = await getFolder();
      if (folder === null) {
        // Cancelou o seletor (nada a dizer) ou negou a permissão da recente.
        setNotice(
          getFolder === reopenRecent ? { kind: 'message', text: text.denied } : { kind: 'idle' },
        );
        return;
      }
      setRecent(canPickDirectory() ? folder.name : null);
      show(folder, await openFromFolder(folder, fileName));
    } catch (error) {
      console.error(error);
      setNotice({ kind: 'message', text: text.failed });
    }
  };

  const busy = notice.kind === 'busy';
  return (
    <main className={styles.start}>
      <h1 className={styles.title}>{text.title}</h1>
      <div className={styles.actions}>
        {recent !== null && (
          <button
            type="button"
            className={styles.primary}
            disabled={busy}
            onClick={() => void open(reopenRecent)}
          >
            {text.reopen(recent)}
          </button>
        )}
        <button
          type="button"
          className={recent === null ? styles.primary : styles.button}
          disabled={busy}
          onClick={() => void open(pickFolder)}
        >
          {text.open}
        </button>
        <button type="button" className={styles.button} disabled={busy} onClick={onExample}>
          {text.example}
        </button>
      </div>
      {!canPickDirectory() && <p className={styles.hint}>{text.readOnly}</p>}

      <div className={styles.notice} role="status">
        {notice.kind === 'busy' && <p>{notice.text}</p>}
        {notice.kind === 'message' && <p>{notice.text}</p>}
        {notice.kind === 'create' && (
          <>
            <p>{text.none(notice.folder.name)}</p>
            <ul className={styles.formats}>
              {PROJECT_FORMATS.map(({ id, width, height }) => (
                <li key={id}>
                  <button
                    type="button"
                    className={`${styles.button} ${styles.format}`}
                    onClick={() => void create(notice.folder, id)}
                  >
                    {/* A folha na proporção do formato, com o maior lado igual em todas. */}
                    <span className={styles.sheet} aria-hidden="true">
                      <span
                        style={{
                          width: `${(100 * width) / Math.max(width, height)}%`,
                          height: `${(100 * height) / Math.max(width, height)}%`,
                        }}
                      />
                    </span>
                    <span>{text.formats[id].name}</span>
                    <span className={styles.size}>{text.formats[id].size}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className={styles.filesHint}>{text.filesHint}</p>
          </>
        )}
        {notice.kind === 'choose' && (
          <>
            <p>{text.choose(notice.folder.name)}</p>
            <ul className={styles.list}>
              {notice.fileNames.map((name) => (
                <li key={name}>
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => void open(async () => notice.folder, name)}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {notice.kind === 'invalid' && (
          <>
            <p>{text.invalid(notice.fileName)}</p>
            <ul className={styles.errors}>
              {notice.errors.map((error, index) => (
                <li key={index}>
                  {/* As mensagens do validador já começam pelo caminho; a de JSON quebrado, não. */}
                  {!error.message.startsWith(error.path) && <code>{error.path}</code>}{' '}
                  {error.message}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}
