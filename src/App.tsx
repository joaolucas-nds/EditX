import { useState } from 'react';
import { initialPageId } from './project/openProject';
import { isWritable } from './project/ProjectFolder';
import { UrlProjectFiles } from './project/ProjectFiles';
import type { ProjectData } from './project/ProjectFiles';
import type { SaveTarget } from './store/saveStore';
import { catalogoSimplesExample } from './template/__examples__/catalogo-simples.example';
import type { EditxTemplate } from './template/TemplateSchema';
import { Editor } from './ui/Editor';
import { StartScreen } from './ui/StartScreen';
import type { OpenedProject } from './ui/StartScreen';

/** Um projeto aberto no editor. `key` muda a cada abertura: o Editor remonta com stores novos. */
interface Project {
  key: number;
  template: EditxTemplate;
  files: ProjectData;
  target: SaveTarget;
  pageId: string;
}

const params = new URLSearchParams(window.location.search);

/** A página pedida na URL (`?page=<id>`, atalho de desenvolvimento) — vale se existir no projeto. */
const requestedPage = params.get('page');

let nextKey = 0;

/** O exemplo, servido pelo Vite a partir de `public/exemplo/` (DEC-019, DEC-021). */
function exampleProject(): Project {
  return {
    key: nextKey++,
    template: catalogoSimplesExample,
    files: new UrlProjectFiles(
      '/exemplo/',
      undefined,
      ['produtos.csv'],
      ['imagens/_placeholder.png'],
    ),
    target: { fileName: 'catalogo-simples.editx', folder: null, modifiedAt: null },
    pageId: initialPageId(catalogoSimplesExample, requestedPage ?? 'page-produto'),
  };
}

/**
 * O aplicativo: a tela de entrada (abrir uma pasta de projeto ou ver o exemplo — DEC-030) e, com o projeto aberto, o
 * editor. `?exemplo` na URL abre direto o exemplo (atalho de desenvolvimento e da conferência na tela).
 */
export default function App() {
  const [project, setProject] = useState<Project | null>(() =>
    params.has('exemplo') ? exampleProject() : null,
  );

  const openProject = ({ folder, fileName, template, modifiedAt }: OpenedProject): void =>
    setProject({
      key: nextKey++,
      template,
      files: folder,
      target: { fileName, folder: isWritable(folder) ? folder : null, modifiedAt },
      pageId: initialPageId(template, requestedPage),
    });

  if (project === null) {
    return <StartScreen onOpen={openProject} onExample={() => setProject(exampleProject())} />;
  }
  return (
    <Editor
      key={project.key}
      template={project.template}
      files={project.files}
      target={project.target}
      pageId={project.pageId}
    />
  );
}
