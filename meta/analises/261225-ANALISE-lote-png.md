# ANALISE — O lote: o que cada linha gera, onde os PNG vão parar, que linhas entram e o que fazer com as que têm problema

> **Status:** Decidida — o dono escolheu as quatro recomendações (1-A, 2-A, 3-A, 4-A) em 2026-12-25, pelas perguntas do
> chat → DEC-032.
> **Data:** 2026-12-25 (data de criacao; nao muda depois)
> **Origem:** pedido do dono depois do CSV completo (DEC-031): «comece a análise do lote (gerar os PNG)». Que o lote existe,
> roda em Web Worker (DEC-007) e nomeia os arquivos pelo `outputNaming` já está decidido. Esta análise é sobre o
> COMPORTAMENTO, que nenhuma DEC cobre.

## Problema

O editor mostra uma linha do CSV por vez e não gera nenhum arquivo. O lote é o motivo de o produto existir e o último
passo da F1: «importar um CSV pequeno, mapear colunas e gerar N arquivos PNG sem travar a UI».

## Restricoes / o que foi medido

Medido em 2026-12-25, sobre `64801ee`, num Chrome da nuvem com 2 núcleos: o exemplo (A4), 12 linhas por caso, foto JPEG de
1600×1200 (294 KB), desenho a partir do `renderRow` e das funções puras do projeto.

| Saída | Tamanho | Por arquivo | Peso | 500 linhas (estimado) |
|---|---|---|---|---|
| A4 a 300 dpi | 2480×3508 | 0,28 s | 4,2 MB | 2 min 20 s · 2,0 GB |
| A4 a 150 dpi | 1240×1754 | 0,09 s | 1,2 MB | 45 s · 0,6 GB |
| Story | 1080×1920 | 0,05 s | 0,5 MB | 27 s · 0,25 GB |

- **Quase todo o tempo é codificar o PNG** (260 de 282 ms no A4); desenhar custa 2 ms.
- **O Worker funciona com o código que existe:** `prepareTextDrawings`, `prepareImageDrawings` e `prepareShapeDrawings` rodam
  lá sem mudança, com `OffscreenCanvas` e `createImageBitmap`. No Worker, a maior parada da tela foi 12 ms; na thread da
  tela, 132 ms. O PNG gerado foi aberto e está certo.
- **O Fabric não entra no lote:** ele precisa da página. Quem pinta é um código próprio, curto, sobre os mesmos desenhos.
- **2 GB não cabem num ZIP montado na memória** com folga; gravando na pasta, cada arquivo sai da memória ao ser gravado.
- **O PNG sai sem a resolução gravada:** um programa de impressão o abriria no tamanho errado. Dá para gravar.
- **Do repositório:** a página de dados é marcada (`isDataPage`); o filtro `skipRowsWhere` existe no formato e nenhum código o
  aplica; `html2canvas` está instalado e nada o usa.

**De fora:** no Canva, cada linha dá uma página ou um design completo, com teto de 300 linhas. No InDesign, a queixa que se
repete nos fóruns é o Data Merge sair num arquivo só: quem precisa de um arquivo por linha, com nome próprio, usa script.

## Opcoes consideradas

**1. O que cada linha gera**
- **A. Um PNG por linha para cada página de dados; as páginas fixas saem uma vez só.** Catálogo com capa e 120 produtos:
  120 PNG e uma `Capa.png`. Num cartaz sem página marcada, vale a página que tem frame de dados.
- **B. O documento inteiro por linha:** 120 produtos e 120 capas iguais. Serve a peça de frente e verso, não a catálogo.
- **C. Só as páginas de dados:** a capa teria de sair por outro caminho.

**2. Onde os arquivos vão parar (Chrome/Edge)**
- **A. Numa pasta dentro do projeto,** `gerados/<data e hora>/`, uma por geração. Sem limite de tamanho, sem descompactar, e
  o que já ficou pronto continua lá se o lote for cancelado.
- **B. Num ZIP baixado:** um arquivo só para mandar adiante; o A4 a 300 dpi com centenas de linhas não cabe na memória.
- No Firefox/Safari, que não gravam em pasta (DEC-019), é ZIP em qualquer das duas, dividido em partes se for grande.

**3. O sentido do filtro `skipRowsWhere`** (o exemplo tem `ativo` igual a `sim`)
- **A. Gera SÓ as linhas que casam** — o que o JSDoc, o GLOSSARY e o IDEAS dizem. O nome no arquivo fica enganoso, e a tela
  diz «gerar só onde».
- **B. PULA as linhas que casam** — o que o nome diz. Os `.editx` que já saíram do exemplo passariam a gerar só os produtos
  inativos.
- Trocar o nome do campo: descartado, porque o validador estrito recusaria os `.editx` que já existem.

**4. Linha com problema** (foto que não está na pasta, preço que não se lê, frame que não se desenha)
- **A. Gera assim mesmo e lista no fim,** linha por linha, com o número do Excel. O PNG sai com a foto substituta ou o
  preço como está escrito.
- **B. Não gera a linha e lista no fim.** Nenhuma peça errada na pasta; mas `consulte` num preço ou um produto de
  propósito sem foto também ficariam de fora.

**Escolhas técnicas (do chat, não do dono — vão para a entrega):**
- Resolução: a do documento (`dpi`) quando a medida é em mm ou cm; documento em px sai 1:1 (story de 1080×1920 dá um PNG de
  1080×1920). Sem sangria: ela é da impressão, que vai em PDF na F4. A resolução vai gravada no PNG.
- Nome pelo `outputNaming`, com os valores já formatados, sem os caracteres que o Windows recusa, cortado se for longo
  demais; nome repetido ganha número, nome vazio vira o número da linha.
- Frame que não se desenha (o retângulo vermelho da tela) NUNCA sai no PNG: o frame fica de fora e a linha é listada.
- Um Worker, progresso com «12 de 120», cancelar a qualquer momento; o lote usa uma cópia do template e dos dados de quando
  começou, então dá para continuar editando.
- As fotos são achadas numa listagem só da pasta (a busca sem diferenciar maiúsculas lista a pasta a cada falta).
- Duas entregas: (1) o pintor e «Exportar esta página» — o PNG do que está na tela; (2) o lote. O item «PNG por frame» do
  ROADMAP vira «PNG por página»: ninguém pediu frame solto, e a página é o que se publica.

## Recomendacao

**1-A, 2-A, 3-A e 4-A.** Um arquivo por produto, com a capa uma vez; na pasta do projeto, porque o tamanho medido não deixa
o ZIP ser a regra; o filtro com o sentido que os três documentos dão; e gerar avisando, porque substituto de foto e preço
«consulte» são usos legítimos que só o dono sabe distinguir de erro.

**Melhor argumento contra:** 4-A deixa peça errada na pasta, misturada com as certas, e quem tem pressa publica sem ler a
lista. Mitiga: a lista fica à vista no painel e é gravada como `avisos.txt` junto dos PNG. E 2-A espalha pastas de gerações
antigas dentro do projeto, que o usuário tem de apagar.

## Riscos

- **A tela e o PNG saem de pintores diferentes** (Fabric e o do lote): podem divergir em silêncio. A entrega 1 compara os dois
  por pixel no exemplo e em cada tipo de frame; divergência é erro, não detalhe.
- **Tempo na máquina do usuário:** os números são de 2 núcleos na nuvem. Medir na máquina do dono com um lote de verdade.
- **Permissão da pasta perdida no meio do lote** ou disco cheio: para, diz quantos ficaram prontos e não apaga nada.
- **Safari antigo sem `OffscreenCanvas` no Worker** (DEC-007): não medido; avisa que não gera, em vez de travar.

## Ponto de decisao

Quatro respostas do dono: (1) o que cada linha gera; (2) pasta do projeto ou ZIP; (3) o filtro mantém ou pula as linhas que
casam; (4) linha com problema é gerada com aviso ou fica de fora.
