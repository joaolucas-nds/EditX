/**
 * openProject.ts
 *
 * O que acontece ao abrir uma pasta de projeto (DEC-030), puro sobre a `ProjectFolder` — testável em Node: nenhum
 * `.editx` na raiz avisa e não abre; vários pedem a escolha; um (ou o escolhido) é lido e validado — inválido não abre
 * e devolve os erros do validador.
 */

import { parseTemplate } from '../template/TemplateSerializer';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { ValidationError } from '../template/TemplateValidator';
import type { ProjectFolder } from './ProjectFolder';

/** O resultado de abrir uma pasta. */
export type OpenResult =
  /** `modifiedAt`: a data do arquivo lido, para salvar saber se ele mudou fora do editor. */
  | { kind: 'opened'; fileName: string; template: EditxTemplate; modifiedAt: number }
  /** Vários `.editx` na raiz: o usuário escolhe um. */
  | { kind: 'choose'; fileNames: string[] }
  /** Nenhum `.editx` na raiz (criar projeto novo: IDEAS). */
  | { kind: 'none' }
  /** O `.editx` não abre: JSON quebrado ou fora do formato — os erros do validador, com caminho. */
  | { kind: 'invalid'; fileName: string; errors: ValidationError[] };

/**
 * Abre a pasta: com `fileName`, aquele `.editx`; sem, o único da raiz (ou pede a escolha, ou avisa que não há).
 *
 * @throws Error (promessa rejeitada) em falha de leitura que não é «não existe».
 */
export async function openFromFolder(
  folder: ProjectFolder,
  fileName?: string,
): Promise<OpenResult> {
  let name = fileName;
  if (name === undefined) {
    const names = await folder.listEditx();
    if (names.length === 0) return { kind: 'none' };
    if (names.length > 1) return { kind: 'choose', fileNames: names };
    name = names[0];
  }
  const file = await folder.read(name);
  if (file === null) {
    return {
      kind: 'invalid',
      fileName: name,
      errors: [
        {
          path: '$',
          code: 'invalid-json',
          message: `O arquivo ${name} não foi encontrado na pasta.`,
        },
      ],
    };
  }
  const result = parseTemplate(await file.text());
  return result.ok
    ? {
        kind: 'opened',
        fileName: name,
        template: result.template,
        modifiedAt: file.lastModified,
      }
    : { kind: 'invalid', fileName: name, errors: result.errors };
}

/**
 * A página que abre: a pedida (o `?page=<id>` da URL, atalho de desenvolvimento) se existe no template; senão, a
 * primeira.
 */
export function initialPageId(template: EditxTemplate, requested: string | null): string {
  const pages = template.pages;
  return requested !== null && pages.some((page) => page.id === requested)
    ? requested
    : pages[0].id;
}
