# ANALISE — Criar frames: como se põe um texto, uma imagem ou uma forma na página, e de onde se começa

> **Status:** Decidida — o dono escolheu as quatro recomendações (1-A, 2-A, 3-A, 4-A) em 2026-12-25, pelas perguntas do
> chat → DEC-033.
> **Data:** 2026-12-25 (data de criacao; nao muda depois)
> **Origem:** pedido do dono depois do lote completo (DEC-032): «comece a análise de criar frames no editor». Os 16 itens da
> F1 estão prontos, mas o critério dela diz «um usuário consegue **criar um template simples**, importar um CSV pequeno,
> mapear colunas e gerar N arquivos PNG», e o editor só edita frame que já existe.

## Problema

Quem abre o EditX sem um `.editx` pronto não faz nada: a pasta sem `.editx` avisa e não abre (DEC-030), e nem o exemplo
ganha um frame a mais ou perde um. O que existe hoje — painel, camadas, CSV, lote — só serve a quem escreveu o JSON à mão.

## Restricoes / o que foi medido

Lido e medido em 2026-12-25, sobre `b5cd09d`.

- **O formato já aceita tudo:** página sem frame, documento sem coluna, sem cor de marca e sem estilo é um `.editx` válido.
- **Texto exige um estilo que exista** (`textStyle: o estilo não existe` recusa o frame), e a tela não cria estilos (é da
  F2). Logo: um projeto que começa vazio tem de NASCER com estilos, senão não aceita texto.
- **Só há uma família de fonte,** Montserrat, em quatro pesos.
- **Imagem fixa sem arquivo é válida, mas aparece como erro** (retângulo vermelho); imagem de coluna sem substituta aparece
  como área reservada. Escolher o arquivo hoje é digitar o caminho no painel.
- **Criar e apagar cabem numa ação que já existe:** o `updateTemplate` apaga um frame numa entrada de desfazer, e desfazer o
  devolve. A seleção continua apontando para o apagado: a ação tem de limpá-la.
- **O canvas já usa o arraste no vazio** para selecionar por retângulo (DEC-024): desenhar um frame arrastando pede um modo
  de ferramenta, que não existe.
- **Id de frame não se repete no documento inteiro** (o validador recusa).

**De fora:** no Canva, clicar em «Texto» põe a caixa no centro da página, pronta para editar, e também dá para arrastá-la do
painel. No InDesign, o quadro se desenha arrastando, e os campos do CSV ficam numa lista de onde se inserem na página.

## Opcoes consideradas

**1. Como o frame entra na página**
- **A. Um clique o põe no centro,** com tamanho pronto e já selecionado; daí se arrasta e se redimensiona com o que existe.
  Texto novo já abre o campo do conteúdo no painel.
- **B. Escolhe a ferramenta e desenha arrastando** no canvas. Sai no lugar e no tamanho certos de uma vez; pede um modo de
  ferramenta, cursor, sair com Esc, e divide o arraste no vazio com a seleção.
- **C. As duas.** B por cima de A, quando A incomodar.

**2. Como entram os dados do CSV**
- **A. Cada coluna do CSV, na seção «Dados», tem um botão de inserir:** «preço» vira um texto já ligado à coluna, «foto» uma
  imagem. É a lista de campos do InDesign, e o frame nasce mostrando a linha da tela.
- **B. Insere-se um texto comum e troca-se para «coluna do CSV» no painel.** Um caminho só para inserir; dois passos por
  campo, e a troca de papel do frame ainda não existe.

**3. Como se escolhe o arquivo de uma imagem fixa** (logo, fundo)
- **A. De uma lista das imagens que estão na pasta do projeto.** Vale nos dois tipos de navegador; o logo tem de estar na
  pasta, como as fotos (DEC-019).
- **B. De qualquer lugar do computador, e o editor o copia para a pasta.** Mais cômodo para quem tem o logo em Downloads; só
  no Chrome/Edge, porque o Firefox e o Safari não gravam na pasta.
- **C. Digitar o caminho,** como hoje.

**4. Começar um projeto do zero**
- **A. Junto, como a última entrega desta frente:** a pasta sem `.editx` oferece «Criar projeto aqui»; escolhe-se o formato
  (A4 em pé ou deitado, story 1080×1920, post 1080×1080) e ele nasce com uma página em branco e quatro estilos (título,
  subtítulo, texto, preço), do tamanho do formato. É o que fecha o critério da F1.
- **B. Depois.** O critério segue aberto: criar frames só melhora template que já existe.
- **C. A partir de uma cópia do exemplo:** rápido, mas nasce com a capa e os textos do exemplo para apagar.

**Escolhas técnicas (do chat, não do dono — vão para a entrega):**
- Botões «Texto», «Imagem» e «Forma» (retângulo, elipse, linha) na Toolbar. O frame novo fica na frente dos outros; se já
  houver um no mesmo lugar, sai deslocado.
- Apagar: Delete ou Backspace e um botão no painel; vale para vários de uma vez, uma entrada de desfazer. Frame travado não
  se seleciona, então não se apaga sem destravar.
- Duplicar: Ctrl+D, na mesma entrega, porque é o jeito rápido de repetir um frame já ajustado. Copiar e colar entre páginas
  fica no IDEAS.
- Texto novo usa o primeiro estilo do documento e cresce para baixo; coluna com formato de moeda nasce no modo que diminui a
  letra, como no exemplo.
- Numa página fixa (a capa de um catálogo), inserir coluna fica desligado, com o motivo: no lote ela sairia em branco.
- Fora: criar e apagar páginas, criar estilos, girar. O projeto novo tem uma página; o catálogo com capa segue vindo do
  exemplo.

## Recomendacao

**1-A, 2-A, 3-A e 4-A,** em três entregas: (1) inserir texto e forma, apagar e duplicar; (2) inserir pelas colunas do CSV e a
imagem fixa pela lista; (3) criar o projeto do zero. O público vem do Canva, e lá o clique basta; inserir pela coluna é o que
diferencia esta ferramenta, e custa pouco agora que o painel «Dados» existe.

**Melhor argumento contra:** 1-A dá um passo a mais por frame (posicionar e dimensionar), o que cansa numa página com muitos
elementos; e 4-A traz decisões de formato e de estilo que talvez mudem quando a F2 trouxer a tela de estilos. O primeiro se
mitiga com duplicar; o segundo, porque os estilos de nascença ficam no `.editx` de cada um e não prendem o futuro.

## Riscos

- **Quatro estilos podem não bastar,** e a tela não cria outro: quem precisar de uma letra diferente trava até a F2. Vigiar no
  primeiro template de verdade do dono.
- **Apagar sem querer com o Backspace:** só com o foco fora de campo; e desfazer devolve.
- **Lista de imagens numa pasta grande:** não medido com centenas de fotos; a lista precisa de busca se passar de umas
  dezenas.

## Ponto de decisao

Quatro respostas do dono: (1) o frame entra com um clique ou desenhado; (2) as colunas do CSV se inserem pela seção «Dados» ou
pelo painel; (3) a imagem fixa vem da pasta do projeto ou de qualquer lugar; (4) criar projeto do zero entra nesta frente ou
fica para depois.
