/**
 * uiText.ts
 *
 * Os textos da interface, em pt-BR, num lugar só (DEC-025): uma tradução futura troca este
 * módulo, não os componentes. Atalho de teclado vai entre parênteses no próprio texto do botão.
 */

import type { AlignEdge, DistributeAxis } from '../canvas/SelectionLayout';
import type {
  Frame,
  ImageFit,
  ImageHorizontalAlign,
  OverflowMode,
  ShapeFill,
  ShapeKind,
  StrokeStyle,
} from '../types/frame.types';
import type { BatchWarning } from '../export/BatchGenerator';
import type { PageProblem } from '../export/PageExporter';
import type { ImportProblem } from '../store/csvStore';
import type { ColumnBlock, NewFrameKind } from '../template/FrameFactory';
import type { ProjectFormat } from '../template/NewProject';
import type { StyleNameProblem } from '../template/StyleEdits';
import type { FilterOperator, SkipRowsWhereFilter } from '../template/TemplateSchema';
import type { GeometryKey } from './propertiesState';

/** O motivo de o CSV não ter sido lido, para o usuário (DEC-031). */
function importProblem(problem: ImportProblem): string {
  switch (problem.kind) {
    case 'none':
      return 'Nenhum .csv na pasta do projeto. Ponha o arquivo ao lado do .editx.';
    case 'folder':
      return 'Não foi possível ler a pasta do projeto. Abra-a de novo.';
    case 'not-found':
      return `${problem.fileName} não está na pasta do projeto.`;
    case 'unreadable':
      return `Não foi possível ler ${problem.fileName}. Feche-o no Excel e tente de novo; no Firefox e no Safari, abra a pasta de novo.`;
    case 'empty':
      return `${problem.fileName} está vazio.`;
    case 'unnamed-column':
      return `${problem.fileName}: a ${problem.column}ª coluna tem valores, mas está sem nome na primeira linha.`;
    case 'duplicate-column':
      return `${problem.fileName}: há mais de uma coluna chamada «${problem.name}».`;
    case 'quotes':
      return `${problem.fileName}: aspas sem par perto da linha ${problem.row}.`;
  }
}

/** Quantos números de linha aparecem no aviso antes de «e mais». */
const LISTED_LINES = 5;

/** «linhas 5, 8 e mais 3 no Excel». */
function excelLines(lines: readonly number[]): string {
  const listed = lines.slice(0, LISTED_LINES).join(', ');
  const rest = lines.length > LISTED_LINES ? ` e mais ${lines.length - LISTED_LINES}` : '';
  return `${lines.length === 1 ? 'linha' : 'linhas'} ${listed}${rest} no Excel`;
}

/** Os operadores do filtro, no meio da frase «Gera só onde…». */
const OPERATORS: Record<FilterOperator, string> = {
  equals: 'é',
  'not-equals': 'não é',
  contains: 'contém',
  'greater-than': 'é maior que',
  'less-than': 'é menor que',
};

export const UI_TEXT = {
  toolbar: 'Barra de ferramentas',
  undo: 'Desfazer (Ctrl+Z)',
  redo: 'Refazer (Ctrl+Shift+Z)',
  page: 'Página',
  /** Inserir um frame no centro da página (DEC-033). */
  insert: {
    text: 'Inserir texto',
    image: 'Inserir imagem da pasta do projeto…',
    rect: 'Inserir retângulo',
    ellipse: 'Inserir elipse',
    line: 'Inserir linha',
    noStyle: 'Inserir texto (o documento não tem estilo de texto)',
  } satisfies Record<NewFrameKind | 'image' | 'noStyle', string>,
  /** A lista de imagens da pasta do projeto (DEC-033). */
  images: {
    title: 'Imagens da pasta do projeto',
    search: 'Buscar pelo nome',
    loading: 'Procurando…',
    none: 'Nenhuma imagem na pasta do projeto. Ponha o arquivo nela (ou numa subpasta) e abra esta lista de novo.',
    noMatch: 'Nenhuma imagem com esse nome.',
    more: (count: number) => `E mais ${count}. Busque pelo nome para achar.`,
    failed: 'Não foi possível ler a pasta do projeto. Abra-a de novo.',
    unreadable: (path: string) => `Não foi possível abrir ${path}. Escolha outra.`,
    cancel: 'Cancelar',
  },
  align: {
    left: 'Alinhar à esquerda',
    hcenter: 'Centralizar na horizontal',
    right: 'Alinhar à direita',
    top: 'Alinhar ao topo',
    vcenter: 'Centralizar na vertical',
    bottom: 'Alinhar à base',
  } satisfies Record<AlignEdge, string>,
  /** Complemento do texto de alinhar: a referência muda com o número de frames (DEC-024). */
  alignTarget: { page: 'da página', selection: 'da seleção' },
  distribute: {
    horizontal: 'Distribuir na horizontal (3 ou mais)',
    vertical: 'Distribuir na vertical (3 ou mais)',
  } satisfies Record<DistributeAxis, string>,
  /** Salvar o `.editx` (DEC-030). */
  save: {
    button: 'Salvar (Ctrl+S)',
    /** Sem pasta que grave: Firefox, Safari e o exemplo. */
    download: 'Baixar o arquivo .editx (Ctrl+S)',
    unsaved: 'Não salvo',
    changed: (file: string) =>
      `O arquivo ${file} mudou fora do editor. Gravar por cima apaga o que mudou lá.`,
    denied: (file: string) =>
      `O navegador não deixou gravar ${file}. Salve de novo e permita a edição da pasta.`,
    failed: (file: string) => `Não foi possível gravar ${file}. Suas mudanças seguem no editor.`,
    overwrite: 'Gravar por cima',
    cancel: 'Cancelar',
    close: 'Fechar',
  },
  /** Exportar a página mostrada (DEC-032). */
  export: {
    button: 'Exportar esta página (PNG)',
    working: 'Exportando…',
    done: (file: string) => `${file} foi gerado, mas não como o template pede:`,
    problems: {
      'left-out': (frame: string) => `${frame}: não se desenha e ficou de fora.`,
      fallback: (frame: string) => `${frame}: o arquivo não abriu; saiu a imagem substituta.`,
    } satisfies Record<PageProblem['kind'], (frame: string) => string>,
    failed:
      'Não foi possível exportar a página. Ela pode ser grande demais para o navegador, ou ele não tem o que a exportação usa.',
    close: 'Fechar',
  },
  /** Gerar os PNG de todas as linhas (DEC-032). */
  batch: {
    start: (count: number) => (count === 0 ? 'Gerar os PNG' : `Gerar ${count} PNG`),
    /** O nome do campo no arquivo diz «skip»; o sentido é o contrário (DEC-032). */
    filter: ({ column, operator, value }: SkipRowsWhereFilter, rows: number, total: number) =>
      `Gera só onde ${column} ${OPERATORS[operator]} «${value}»: ${rows} de ${total} linhas.`,
    filterMissing: (column: string) =>
      `O filtro do template usa a coluna ${column}, que o CSV não tem: todas as linhas entram.`,
    nothing: 'Nenhuma linha a gerar.',
    progress: (done: number, total: number) => `Gerando os PNG: ${done} de ${total}`,
    cancelling: 'Cancelando…',
    cancel: 'Cancelar',
    done: (count: number, where: string) => `${count} PNG em ${where}.`,
    cancelled: (kept: number, where: string) =>
      kept === 0 ? 'Geração cancelada.' : `Geração cancelada. ${kept} PNG prontos em ${where}.`,
    failed: (kept: number, where: string) =>
      `A geração parou: o navegador não conseguiu desenhar ou gravar um arquivo. ${
        kept === 0 ? 'Nenhum PNG ficou pronto.' : `${kept} PNG prontos em ${where}.`
      }`,
    denied: 'O navegador não deixou gravar na pasta do projeto. Gere de novo e permita a edição.',
    /** A lista também está em `avisos.txt`, junto dos PNG. */
    warnings: 'Confira antes de usar (a lista está em avisos.txt):',
    unlinked: (frame: string) => `${frame}: não há valor do CSV para ele nesta página.`,
    unreadable: (column: string) => `${column}: o valor saiu como está escrito, sem formato.`,
    /** Em que linhas: as do Excel, ou quantos arquivos se é página fixa. */
    where: (files: BatchWarning['files']) => {
      const lines = files.flatMap(({ line }) => (line === null ? [] : [line]));
      return `(${lines.length === 0 ? files[0].fileName : excelLines(lines)})`;
    },
    close: 'Fechar',
  },
  /** Os dados do CSV (DEC-031). */
  data: {
    panel: 'Dados',
    none: 'Importe um .csv da pasta do projeto.',
    notLoaded: 'Dados não lidos.',
    summary: (rows: number, columns: number) =>
      `${rows} ${rows === 1 ? 'linha' : 'linhas'} · ${columns} ${columns === 1 ? 'coluna' : 'colunas'}`,
    reading: 'Lendo…',
    browse: 'Importar CSV…',
    refresh: 'Atualizar dados',
    change: 'Trocar arquivo…',
    choose: 'Qual arquivo importar?',
    cancel: 'Cancelar',
    problem: importProblem,
    kept: 'Os dados anteriores continuam.',
    /** Linhas com valor além da última coluna. */
    overflowing: (lines: readonly number[]) =>
      `Valores a mais (${excelLines(lines)}): um valor pode ter o separador dentro dele, sem aspas.`,
    /** Valores que não se leem no formato da coluna (DEC-031). */
    unreadable: (label: string, lines: readonly number[]) =>
      `${label}: ${lines.length === 1 ? 'um valor sai' : `${lines.length} valores saem`} como ${lines.length === 1 ? 'está escrito' : 'estão escritos'}, sem formato (${excelLines(lines)}).`,
    preview: 'Mostrar os dados na página',
    row: (row: number, count: number) => `Linha ${row} de ${count}`,
    /** O número da linha no Excel, que conta o cabeçalho e as linhas vazias. */
    excelRow: (line: number) => `linha ${line} no Excel`,
    previous: 'Linha anterior',
    next: 'Próxima linha',
    /** As colunas que se inserem na página (DEC-033). */
    insert: 'Inserir na página',
    insertColumn: (label: string) => `Inserir ${label}`,
    blocked: {
      'fixed-page':
        'Esta página sai uma vez só, não uma por linha. Vá a uma página de dados para inserir colunas.',
      'no-style': 'O documento não tem estilo de texto: só as colunas de imagem se inserem.',
    } satisfies Record<ColumnBlock, string>,
    missing: (count: number) =>
      count === 1
        ? 'Esta coluna do template não está no CSV. Qual a substitui?'
        : 'Estas colunas do template não estão no CSV. Quais as substituem?',
    pick: 'Escolha a coluna…',
  },
  /** A tela de entrada: abrir uma pasta de projeto (DEC-030). */
  start: {
    title: 'EditX',
    reopen: (name: string) => `Reabrir ${name}`,
    open: 'Abrir pasta…',
    example: 'Ver o exemplo',
    /** Firefox e Safari: a pasta abre só para ler (DEC-019). */
    readOnly:
      'Neste navegador a pasta abre só para leitura; salvar vai baixar o arquivo. Pasta vazia não abre: ponha o CSV nela antes.',
    opening: 'Abrindo…',
    choose: (folder: string) => `A pasta ${folder} tem mais de um projeto. Qual abrir?`,
    /** A pasta sem `.editx` oferece criar um (DEC-033). */
    none: (folder: string) =>
      `A pasta ${folder} não tem projeto. Para criar um aqui, escolha o formato:`,
    formats: {
      'a4-portrait': { name: 'A4 em pé', size: '210 × 297 mm' },
      'a4-landscape': { name: 'A4 deitado', size: '297 × 210 mm' },
      story: { name: 'Story', size: '1080 × 1920 px' },
      post: { name: 'Post quadrado', size: '1080 × 1080 px' },
    } satisfies Record<ProjectFormat, { name: string; size: string }>,
    filesHint: 'O CSV e as fotos também ficam nesta pasta.',
    creating: 'Criando…',
    createDenied: 'O navegador não deixou gravar na pasta. Abra-a de novo e permita a edição.',
    createFailed: 'Não foi possível criar o projeto na pasta.',
    invalid: (file: string) => `O arquivo ${file} não abre:`,
    denied: 'O navegador não deu acesso à pasta. Abra-a de novo.',
    failed: 'Não foi possível ler a pasta.',
  },
  layers: {
    panel: 'Camadas',
    /** A página não tem frame. */
    empty: 'Nenhum frame nesta página.',
    /** O que cada forma vira no nome derivado (DEC-028). */
    shapes: {
      rect: 'retângulo',
      ellipse: 'elipse',
      line: 'linha',
      polygon: 'polígono',
      'custom-svg': 'SVG',
    } satisfies Record<ShapeKind, string>,
    /** Texto fixo vazio e imagem sem caminho, no nome derivado. */
    emptyText: '(vazio)',
    noFile: '(sem arquivo)',
    hide: 'Esconder',
    show: 'Mostrar',
    lock: 'Travar',
    unlock: 'Destravar',
    /** Dica ao clicar num frame que não se seleciona (DEC-028). */
    locked: 'Travado — destrave para editar.',
    hidden: 'Escondido — mostre para editar.',
    drag: 'Arraste para mudar a ordem (o de cima fica na frente).',
  },
  /** Os estilos de texto do documento (DEC-034). */
  styles: {
    list: 'Estilos de texto',
    texts: (count: number) => (count === 1 ? '1 texto' : `${count} textos`),
    back: 'Voltar',
    title: (name: string) => `Estilo · ${name}`,
    usage: (texts: number, pages: number) =>
      texts === 0
        ? 'Nenhum texto usa este estilo.'
        : `Usado em ${texts === 1 ? '1 texto' : `${texts} textos`}, em ${pages === 1 ? '1 página' : `${pages} páginas`}.${texts > 1 ? ' Mudar aqui muda todos.' : ''}`,
    dependents: (names: readonly string[]) => `Herdam dele e mudam junto: ${names.join(', ')}.`,
    /** Num estilo com pai: de onde vem o valor, e o botão que o devolve. */
    inherited: (parent: string) => `de ${parent}`,
    inherit: (parent: string) => `Voltar ao de ${parent}`,
    /** Textos em caixa de tamanho fixo que não cabem com o tamanho do estilo. */
    tight: (count: number) =>
      count === 1
        ? 'Um texto não cabe na caixa dele. Aumente a caixa ou diminua a letra:'
        : `${count} textos não cabem na caixa deles. Aumente as caixas ou diminua a letra:`,
    fit: (used: string, asked: string, clipped: boolean) =>
      `${used === asked ? '' : `sai a ${used} pt, não ${asked}`}${clipped ? `${used === asked ? '' : ', e '}sai cortado` : ''}`,
    name: 'Nome',
    nameProblems: {
      empty: 'O estilo precisa de um nome.',
      taken: 'Já existe um estilo com esse nome.',
      number: 'O nome não pode ser só números.',
    } satisfies Record<StyleNameProblem, string>,
    /** O estilo «preço» se acha pelo nome (DEC-033). */
    price: 'As colunas de moeda nascem com este estilo enquanto ele se chamar assim.',
    create: (texts: number) =>
      texts === 0
        ? 'Novo estilo a partir deste'
        : texts === 1
          ? 'Novo estilo para o texto selecionado'
          : `Novo estilo para os ${texts} textos selecionados`,
    remove: 'Apagar estilo',
    lastStyle: 'É o único estilo do documento: sem nenhum, não se insere texto.',
    replace: (name: string, texts: number) =>
      `${texts === 1 ? '1 texto usa' : `${texts} textos usam`} ${name}. Trocar por qual?`,
    replacement: 'Estilo substituto',
    confirmRemove: 'Trocar e apagar',
    cancel: 'Cancelar',
    family: 'Fonte',
    fontSize: 'Tamanho',
    fontWeight: 'Peso',
    weights: {
      400: 'Normal (400)',
      600: 'Seminegrito (600)',
      700: 'Negrito (700)',
      800: 'Extranegrito (800)',
    } as Record<string, string>,
    color: 'Cor do texto',
    align: 'Alinhamento',
    aligns: {
      left: 'Esquerda',
      center: 'Centro',
      right: 'Direita',
      justify: 'Justificado (ainda sai à esquerda)',
    },
    verticalAlign: 'Alinhamento vertical (na caixa fixa)',
    verticalAligns: { top: 'Em cima', middle: 'No meio', bottom: 'Embaixo' },
    transform: 'Maiúsculas',
    cases: {
      none: 'Como foi escrito',
      uppercase: 'TUDO EM MAIÚSCULAS',
      lowercase: 'tudo em minúsculas',
      capitalize: 'Iniciais Em Maiúscula',
    },
    lineHeight: { short: 'Entrelinha', long: 'Entrelinha (vezes a altura da letra)' },
    letterSpacing: { short: 'Entre letras', long: 'Espaço entre letras (% do tamanho)' },
  },
  properties: {
    panel: 'Propriedades',
    none: 'Selecione um frame para ver as propriedades.',
    /** Com vários frames o painel não edita (DEC-026). */
    many: (count: number): string => `${count} frames selecionados`,
    manyHint: 'Alinhar e distribuir estão na barra de cima.',
    /** Os botões do que está selecionado (DEC-033). */
    duplicate: 'Duplicar',
    duplicateHint: 'Duplicar (Ctrl+D)',
    remove: 'Apagar',
    removeHint: 'Apagar (Delete)',
    types: { text: 'Texto', image: 'Imagem', shape: 'Forma' } satisfies Record<
      Frame['type'],
      string
    >,
    geometry: 'Posição e tamanho',
    /** Rótulo curto (no campo) e nome inteiro (`title`/`aria-label`). */
    fields: {
      x: { short: 'X', long: 'Posição horizontal' },
      y: { short: 'Y', long: 'Posição vertical' },
      width: { short: 'L', long: 'Largura' },
      height: { short: 'A', long: 'Altura' },
    } satisfies Record<GeometryKey, { short: string; long: string }>,
    /** Por que o campo está desligado no texto que cresce. */
    grows: 'cresce com o texto',
    /** Seções por tipo (wo0029). */
    sections: { text: 'Texto', image: 'Imagem', shape: 'Forma' } satisfies Record<
      Frame['type'],
      string
    >,
    style: 'Estilo',
    /** Abre o estilo, que é compartilhado (DEC-034). */
    editStyle: 'Editar estilo…',
    /** O estilo do frame não resolve: nome que não existe ou herança quebrada. */
    styleError: 'Estilo com erro — escolha outro.',
    content: 'Texto fixo',
    contentHint: 'Enter quebra a linha; Ctrl+Enter ou sair do campo grava; Esc cancela.',
    column: 'Coluna do CSV',
    /** Sufixo da coluna do frame que não está no mapeamento com o tipo dele. */
    unmapped: 'fora do mapeamento',
    /** «Da coluna»: vale para todos os frames ligados a ela (DEC-033). */
    format: 'Formato da coluna',
    formats: {
      none: 'Como está no CSV',
      'currency:BRL': 'Moeda (R$ 9,99)',
      'date:DD/MM/YYYY': 'Data (31/12/2026)',
      uppercase: 'MAIÚSCULAS',
      lowercase: 'minúsculas',
    },
    overflow: 'Ajuste do texto',
    overflowModes: {
      'grow-vertical': 'Cresce para baixo',
      'grow-horizontal': 'Cresce para o lado',
      'fixed-shrink': 'Fixo, diminui a letra',
      'fixed-clip': 'Fixo, corta o texto',
    } satisfies Record<OverflowMode, string>,
    minFontSize: { short: 'Mín.', long: 'Letra mínima' },
    fit: 'Ajuste da imagem',
    fits: {
      contain: 'Caber inteira',
      cover: 'Preencher (corta)',
      fill: 'Esticar',
      none: 'Tamanho original',
    } satisfies Record<ImageFit, string>,
    align: 'Alinhamento',
    aligns: { left: 'Esquerda', center: 'Centro', right: 'Direita' } satisfies Record<
      ImageHorizontalAlign,
      string
    >,
    src: 'Arquivo',
    choose: 'Escolher da pasta…',
    srcHint: 'Caminho relativo ao arquivo .editx (ex.: imagens/foto.png).',
    borderRadius: { short: 'R', long: 'Raio dos cantos' },
    /** Por que o raio está desligado na forma que não é retângulo. */
    rectOnly: 'só no retângulo',
    fill: 'Preenchimento',
    fillTypes: { none: 'Nenhum', solid: 'Cor' } satisfies Record<ShapeFill['type'], string>,
    fillColor: 'Cor do preenchimento',
    strokeColor: 'Cor do traço',
    strokeWidth: { short: 'E', long: 'Espessura do traço' },
    strokeStyle: 'Estilo do traço',
    strokeStyles: { solid: 'Contínuo', dashed: 'Tracejado', dotted: 'Pontilhado' } satisfies Record<
      StrokeStyle,
      string
    >,
    picker: 'seletor',
    hex: 'hexadecimal',
  },
} as const;
