# WO 0026 — Fecha a conferência de tela da Toolbar (wo0025, DEC-025)

> **Tipo:** DOC — registra nos `meta/` a conferência de tela da wo0025 feita pelo chat. Nenhum código.
> **Config sugerida:** Sonnet · `/effort` baixo — quatro trocas de texto e um arquivo para versionar.
> **Pré-requisito:** escrita sobre `5fb715c` (`feat(ui): barra no topo com desfazer, refazer, pagina, alinhar e distribuir`), já em `origin/main`; árvore limpa exceto o arquivo do chat e esta WO. 221 testes verdes (relatório da wo0025).
> **Depende de:** wo0025 (aplicada: `5fb715c`).
> **Arquivo que o chat gravou no disco e esta WO versiona** (`sha1sum` medido pelo chat ao gravar; diferente = PARE e reporte):
> - `0bbf48f6f774dfa9c2a503fecc20b10316b90fe6  logs/2026-11-30.md` (novo, `??`; você acrescenta a sua seção no fim — o hash vale só ANTES disso)
> **Âncora semântica:** se um trecho-âncora não bater EXATAMENTE, **PARE e reporte** — nunca chute um lugar próximo.
> **Idempotência:** antes de cada edição, procure o texto NOVO INTEIRO no arquivo. Já está lá **e a âncora não** (salvo a forma «trocar», em que a âncora está dentro do texto novo) = já aplicada: **PULE** e diga no relatório.
> **Âncoras lidas em** (pelo chat, 2026-11-30, no disco, neste turno, sobre `5fb715c`; recortadas por script e conferidas como ocorrência única): `meta/STATUS.md` — o trecho «*(wo0025, DEC-025; conferência de tela pelo chat a fazer)*» e o bloco de «**2026-11-23** — a análise da Toolbar …» até o rodapé; `meta/DECISIONS.md` — as duas linhas finais dos riscos da DEC-025.
> **Simulado pelo chat:** as edições aplicadas numa cópia dos dois arquivos a partir do texto DESTA WO, duas passadas (a segunda pulando todas).
>
> **Canal dos meta neste ciclo = CODE** para `STATUS.md`, `DECISIONS.md` e a sua seção no log. O `logs/2026-11-30.md` (seção do chat, com a conferência medida) é do chat e já está gravado — **só versione** (e acrescente a sua seção).

---

## 1. Por que

O chat conferiu a Toolbar na tela em 2026-11-30, com o `npm run dev` do dono: a página aparece inteira abaixo da barra, nenhum botão fica ligado sem efeito (alinhar, distribuir, desfazer e refazer mudaram o documento numa entrada cada), e trocar de página pelo seletor solta o foco. Os três riscos da DEC-025 não apareceram. Esta WO só registra isso — o detalhe medido está na seção do chat no log.

---

## Edição 0 — conferência antes de tudo (não edita nada)

1. `sha1sum logs/2026-11-30.md` (cabeçalho). Diferente = **PARE e reporte**.
2. `git status -sb` sem `ahead`/`behind`; `git status --short -uall` = `?? logs/2026-11-30.md`, `?? meta/workorders/261130-wo0026-fecha-conferencia-toolbar.md` (2 entradas).
3. Sem baseline de build: a WO não toca código.

## Edição 1a — `meta/STATUS.md` · Funcionando (Toolbar conferida)

Forma «trocar»: só o trecho entre parênteses da linha da Toolbar.

**Âncora:**

````
*(wo0025, DEC-025; conferência de tela pelo chat a fazer)*
````

**Substituir por:**

````
*(wo0025, DEC-025; conferido pelo chat no navegador embutido em 2026-11-30)*
````

## Edição 1b — `meta/STATUS.md` · Última conversa, Onde parou e rodapé

**Âncora:**

````
**2026-11-23** — a análise da Toolbar decidida pelo dono (DEC-025) e a wo0025. Detalhe em `logs/2026-11-23.md`.
Antes, em 2026-11-21: multi-seleção (wo0023, DEC-024) e a conferência de tela dela (wo0024) — `logs/2026-11-21.md`.
**Onde parou:** wo0025 aplicada (Toolbar no topo, `App` em grade). Falta a conferência de tela pelo chat: página
cortada embaixo no primeiro desenho, botão ligado sem efeito e foco preso no seletor de página (os riscos da análise).

---

*Próximo passo: conferência de tela da wo0025 pelo chat; depois, a análise do PropertiesPanel (ou do LayersList —
qual primeiro é do dono).*
````

**Substituir por:**

````
**2026-11-30** — conferência de tela da Toolbar (wo0025) pelo chat; registro: wo0026. Detalhe em
`logs/2026-11-30.md`. Antes, em 2026-11-23: a análise da Toolbar decidida (DEC-025) e a wo0025 —
`logs/2026-11-23.md`.
**Onde parou:** Toolbar conferida no navegador embutido: página inteira abaixo da barra, alinhar, distribuir,
desfazer e refazer pelos botões numa entrada cada, seletor de página que solta o foco. Os três riscos da DEC-025
não apareceram.

---

*Próximo passo: a análise do PropertiesPanel ou do LayersList — qual primeiro é do dono.*
````

## Edição 2 — `meta/DECISIONS.md` · DEC-025 (riscos conferidos)

**Âncora:**

````
  foco preso no seletor de página — conferência de tela pelo chat depois da wo0025. A pendência das caixas atrasadas
  segue aberta: botão que chame duas ações espera a correção.
````

**Substituir por:**

````
  foco preso no seletor de página — **conferidos na tela em 2026-11-30 (wo0026): nenhum apareceu.** A pendência das
  caixas atrasadas segue aberta: botão que chame duas ações espera a correção.
````

## Edição 3 — `logs/2026-11-30.md` · a sua seção

O arquivo é novo, do chat, com a seção dele. Acrescente NO FIM a sua, `## Code (execução) — wo0026`, no formato do `meta/LOG-TEMPLATE.md` (Feito, Entregas, Arquivos modificados, Onde parei), com o corpo escrito por você. Não mexa na seção do chat.

---

## Fora de escopo

- Qualquer código; a pendência das caixas atrasadas; PropertiesPanel e LayersList.

## Armadilhas desta WO

- **Python não serve:** `python3` do Git Bash desta máquina trava. Use `node`.
- **Edição 1b tem âncora longa** — recorte-a do arquivo, não da tela.
- **Não suba o `npm run dev`** — nada aqui pede tela.

---

## Depois de aplicar — conferência antes do commit

- [ ] `git status --short -uall` mostra **exatamente**: ` M meta/DECISIONS.md`, ` M meta/STATUS.md`, `?? logs/2026-11-30.md`, `?? meta/workorders/261130-wo0026-fecha-conferencia-toolbar.md` (4 entradas). Um a mais ou a menos = **VERMELHO**.
- [ ] Conferências (`grep -c` conta LINHAS):
      - `grep -c "conferido pelo chat no navegador embutido em 2026-11-30" meta/STATUS.md` = 1
      - `grep -c "conferência de tela pelo chat a fazer" meta/STATUS.md` = 0
      - `grep -c "^\*\*2026-11-30\*\* — conferência de tela da Toolbar" meta/STATUS.md` = 1
      - `grep -c "conferidos na tela em 2026-11-30 (wo0026)" meta/DECISIONS.md` = 1
      - `grep -c "^## Code (execução) — wo0026" logs/2026-11-30.md` = 1
      *(escritos pelo chat e simulados na VM Linux, não no seu shell — vermelho aqui é suspeita do instrumento: confira abrindo o arquivo.)*
- [ ] Nada aberto fora do repo.

## Relatório de aplicação *(quem aplica preenche ao terminar)*

Grave em `../AAMMDD-HHMM-code-editx-apply-wo0026.txt` (`date +%y%m%d-%H%M`, na hora), pela ferramenta de escrita de arquivo. Inclua as saídas cruas acima. **Se o push falhar**, diga o erro cru e deixe o commit local.

## Commit — blocos separados, mensagem SEM acento

```
git add logs/2026-11-30.md meta/DECISIONS.md meta/STATUS.md meta/workorders/261130-wo0026-fecha-conferencia-toolbar.md
```

```
git commit -m "docs: registra a conferencia de tela da Toolbar" -m "Pagina inteira abaixo da barra, botoes numa entrada de desfazer cada, seletor de pagina que solta o foco; os tres riscos da DEC-025 nao apareceram (wo0026)." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_011Thgau7MeSCcJyCaD9vXsd"
```

```
git push
```
