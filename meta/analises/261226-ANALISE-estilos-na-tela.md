# ANALISE — Estilos de texto na tela: onde se muda a letra, e o que acontece com os textos que já a usam

> **Status:** Decidida — o dono escolheu as quatro recomendações (1-A, 2-A, 3-A, 4-A) em 2026-12-26, pelas perguntas do
> chat → DEC-034.
> **Data:** 2026-12-26 (data de criacao; nao muda depois)
> **Origem:** pedido do dono depois da v0.1.0: «comece a análise da F2, pelos estilos de texto na tela». Primeira frente da
> F2 (Tipografia e Estilos Avançados); fontes novas e a paleta da marca vêm depois, em análises próprias.

## Problema

O projeto do zero nasce com quatro estilos (título, subtítulo, texto, preço), e a tela só ESCOLHE entre eles. Quem quer o
título azul, o preço maior ou um segundo tamanho de texto não consegue: teria de editar o JSON. É o primeiro muro de quem
começa sem template pronto.

## Restricoes / o que foi medido

Lido e medido em 2026-12-26, sobre `a70bceb` (v0.1.0).

- **O estilo é compartilhado, e isso é requisito do dono** (IDEAS, 2026-05: «alterar um estilo atualiza todos os frames
  vinculados», como no Affinity e no Word). A herança já existe no formato (DEC-014) e resolve certo (DEC-015).
- **Já decidido, não se reabre:** editar o estilo no meio dos campos do frame, e o ajuste local por frame, foram descartados na
  DEC-026: o primeiro parece mudar só aquele texto e muda o catálogo inteiro; o segundo pede campo novo no formato.
- **Editar já funciona por baixo:** mudar cor e peso de um estilo pelo `updateTemplate` deu UMA entrada de desfazer, o estilo
  filho seguiu o que herda, e custou 0,12 ms. O formato `.editx` não muda: nenhum arquivo salvo precisa de migração.
- **Aumentar o preço pode não fazer nada.** O preço nasce numa caixa fixa que diminui a letra. Nos quatro formatos do projeto
  novo, com «R$ 9,99»: no papel, 60, 72, 96 e 144 pt saem todos a 59; na tela, de 80 pt para cima sai 78,5. A caixa manda, e
  nada avisa.
- **Duas propriedades do formato não se desenham:** sublinhado e riscado (`decoration`: nenhum módulo de texto o lê) e
  justificado (sai à esquerda, DEC-017). Oferecê-las na tela seria botão que não faz nada.
- **Só há uma família de fonte,** com quatro pesos (400, 600, 700, 800).
- **Apagar um estilo em uso é recusado** pelo validador («o estilo não existe em textStyles»): a tela precisa dizer o que fazer.
- **O nome do estilo é a chave dele:** renomear tem de trocar o nome em todos os frames e nos estilos filhos, e manter a ordem
  (o primeiro da lista é o do texto novo). Essa função não existe. E a coluna de moeda procura o estilo chamado «preço»
  (DEC-033): renomeado, o próximo preço nasce com o primeiro estilo.

**De fora:**
- **Affinity:** um painel lista os estilos; editar abre uma janela com «Based on», e o que fica em «[No change]» vem do pai.
  Há também atualizar o estilo a partir do texto selecionado. <https://www.affinity.studio/help/text-text-styles-create/>
- **Sketch:** mexe-se no texto, aparece um asterisco no nome do estilo, e escolhe-se entre atualizar o estilo (todos mudam),
  criar outro ou soltar o texto dele. <https://sketch.com/docs/designing/styling/text-styles>
- **Canva:** os estilos (título, subtítulo, corpo) moram no kit de marca, e aplicar troca a fonte dos textos do design; a
  ajuda não diz se mudar o kit depois atualiza o que já foi feito.
  <https://www.canva.com/help/apply-brand-kit-text-styles/>

## Opcoes consideradas

**1. Onde se edita o estilo**
- **A. No painel da direita, em modo «estilo».** Com um texto selecionado, «Editar estilo…» troca o painel para o estilo; sem
  nada selecionado, o painel lista os estilos, onde hoje só há um aviso. O cabeçalho diz «título — usado em 5 textos, em 2
  páginas», e a página muda ao confirmar cada campo. Não é o que a DEC-026 descartou: os campos do frame somem enquanto se
  edita o estilo.
- **B. Numa janela por cima,** como o Affinity. Mais espaço, mas cobre a página: não se vê o efeito.
- **C. Como o Sketch:** mexe-se no texto e depois se escolhe «atualizar o estilo» ou «criar outro». Cômodo, mas exige guardar
  uma diferença por frame, que o formato não tem.

**2. O estilo cresce e o texto não cabe na caixa fixa**
- **A. Avisar no painel do estilo:** «em 3 textos a letra não cabe e sai menor (59 pt)», com a lista; clicar leva ao texto. As
  caixas ficam como o usuário as desenhou.
- **B. Aumentar as caixas junto.** O tamanho pedido aparece na hora, mas mexe na posição do que já estava pronto, em páginas que
  o usuário não está vendo, e pode cobrir a foto.
- **C. Nada, como hoje.** Descartada: o usuário digita 72, nada acontece, e parece defeito.

**3. Apagar um estilo que está em uso**
- **A. Perguntar qual entra no lugar:** «5 textos usam subtítulo. Trocar por qual?», tudo numa entrada de desfazer.
- **B. Não deixar,** dizendo quantos o usam. Mais simples, e obriga a caçar os textos um por um.

**4. O estilo novo**
- **A. Nasce do que está na tela e continua ligado a ele** («preço grande», baseado em «preço»): guarda só o que muda, e
  trocar a cor do «preço» troca a dos dois. O campo que veio do pai aparece apagado; um botão o devolve ao pai.
- **B. Nasce como cópia solta.** Mais fácil de entender; trocar a cor da marca passa a ser estilo por estilo.

**Escolhas técnicas (do chat, vão para a entrega):**
- Campos: peso, tamanho, cor, entrelinha, espaço entre letras, alinhamento nas duas direções e maiúsculas. A família aparece só
  para ler até haver outra. Sublinhado, riscado e justificado ficam fora até o motor os desenhar.
- O aviso da opção 2-A olha a linha do CSV que está na tela, com o tamanho que o motor de fato usou; o lote inteiro, não.
- Renomear preserva a ordem e troca todas as referências numa entrada. Renomear «preço» é permitido, e o painel diz que as
  colunas de moeda deixam de usá-lo.
- O último estilo não se apaga: sem nenhum, não se insere texto.
- Fora: mudar o pai de um estilo que já existe, reordenar estilos, e levar estilos de um projeto para outro (IDEAS).

## Recomendacao

**1-A, 2-A, 3-A e 4-A,** em duas entregas: (1) editar os estilos que existem, com o aviso do que não cabe; (2) criar, renomear e
apagar. A primeira sozinha já derruba o muro; a segunda completa.

**Melhor argumento contra:** 1-A esconde os campos do frame enquanto se edita o estilo, e alguém pode mudar o título de uma
página sem perceber que mudou o das outras. O número de usos no cabeçalho mitiga, e desfazer devolve. E 4-A traz para a tela um
conceito (herança) que quem vem do Canva não conhece; 4-B o evitaria, ao custo de contrariar o pedido original do dono.

## Riscos

- **Mudar sem querer uma página que não se vê.** Sinal: o dono desfaz logo depois de editar um estilo. Se acontecer, o cabeçalho
  passa a listar as páginas.
- **Peso que a família não tem:** hoje o motor usa o mais próximo e só avisa no console. A lista oferece só os pesos que
  existem; vigiar quando entrarem fontes novas.
- **Entrelinha mostrada como multiplicador não é a do Word:** o motor multiplica a altura da fonte, não o corpo. Conferir se o
  número confunde.

## Ponto de decisao

Quatro respostas do dono: (1) onde se edita o estilo; (2) o que fazer quando a letra não cabe na caixa fixa; (3) o que acontece
ao apagar um estilo em uso; (4) o estilo novo fica ligado ao de origem ou é uma cópia solta.
