/**
 * openProject.ts
 *
 * O que acontece ao abrir uma pasta de projeto (DEC-030), puro sobre a `ProjectFolder` — testável em Node: nenhum
 * `.editx` na raiz não abre, e a tela oferece criar um (`createProject`, DEC-033); vários pedem a escolha; um (ou o
 * escolhido) é lido e validado — inválido não abre e devolve os erros do validador.
 */

import { safeFileName } from '../export/OutputName';
import { newTemplate } from '../template/NewProject';
import type { ProjectFormat } from '../template/NewProject';
import { parseTemplate, serializeTemplate } from '../template/TemplateSerializer';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { ValidationError } from '../template/TemplateValidator';
import { isWritable } from './ProjectFolder';
import type { ProjectFolder } from './ProjectFolder';

/** O resultado de abrir uma pasta. */
export type OpenResult =
  /** `modifiedAt`: a data do arquivo lido, para salvar saber se ele mudou fora do editor. */
  | { kind: 'opened'; fileName: string; template: EditxTemplate; modifiedAt: number }
  /** Vários `.editx` na raiz: o usuário escolhe um. */
  | { kind: 'choose'; fileNames: string[] }
  /** Nenhum `.editx` na raiz (a tela oferece criar: `createProject`). */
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

/** O resultado de criar um projeto: o de abrir, ou o navegador não deixou gravar. */
export type CreateResult = OpenResult | { kind: 'denied' };

/**
 * Onde estão as fotos desta pasta: a subpasta com mais imagens, ou a raiz (`.`) se ela tem tantas quanto ou não há
 * nenhuma. O CSV costuma trazer só o nome do arquivo, e a tela não tem onde dizer em que pasta procurar.
 */
export function guessImageFolder(imagePaths: readonly string[]): string {
  const counts = new Map([['.', 0]]);
  for (const path of imagePaths) {
    const folder = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '.';
    counts.set(folder, (counts.get(folder) ?? 0) + 1);
  }
  // A ordenação é estável: no empate vale a que entrou primeiro, e a raiz entrou antes de todas.
  return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * Cria um projeto do zero na pasta (DEC-033): um `.editx` com o nome dela, no formato escolhido. Na pasta que grava, o
 * arquivo já nasce no disco — o editor abre um documento «salvo», e um projeto só na memória não teria o que salvar até a
 * primeira mudança. Nas outras (Firefox/Safari), abre sem gravar, e salvar baixa o arquivo.
 *
 * Nunca grava por cima: se apareceu um `.editx` desde que a pasta foi aberta, abre o que está lá.
 *
 * @param now - o instante da criação; para teste.
 * @throws Error (promessa rejeitada) se a leitura ou a gravação falha.
 */
export async function createProject(
  folder: ProjectFolder,
  format: ProjectFormat,
  now: Date = new Date(),
): Promise<CreateResult> {
  // A permissão antes de tudo: o navegador só mostra o pedido logo depois do clique.
  if (isWritable(folder) && !(await folder.requestWrite())) return { kind: 'denied' };
  if ((await folder.listEditx()).length > 0) return openFromFolder(folder);
  const name = safeFileName(folder.name) || 'projeto';
  const fileName = `${name}.editx`;
  const template = newTemplate(format, {
    name,
    id: crypto.randomUUID(),
    now,
    imageBasePath: guessImageFolder(await folder.listImages()),
  });
  const modifiedAt = isWritable(folder)
    ? await folder.write(fileName, serializeTemplate(template))
    : now.getTime();
  return { kind: 'opened', fileName, template, modifiedAt };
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
