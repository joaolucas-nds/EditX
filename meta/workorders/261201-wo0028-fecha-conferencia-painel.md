# WO 0028 — Fecha a conferência de tela do PropertiesPanel, parte 1 (wo0027, DEC-026)

> **Tipo:** DOC — registra nos `meta/` a conferência de tela da wo0027 feita pelo chat, e o defeito pequeno que ela confirmou. Nenhum código.
> **Config sugerida:** Sonnet · `/effort` baixo — cinco trocas de texto e um arquivo para versionar.
> **Pré-requisito:** escrita sobre `bacc2e3` (`feat(ui): painel de propriedades com posicao e tamanho do frame`), já em `origin/main`; árvore limpa exceto o arquivo do chat e esta WO. 230 testes verdes (relatório da wo0027).
> **Depende de:** wo0027 (aplicada: `bacc2e3`).
> **Arquivo que o chat gravou no disco e esta WO versiona** (`sha1sum` medido pelo chat ao gravar; diferente = PARE e reporte):
> - `7f3cf335a2fb66177c89af949204ec46b4f0cab5  logs/2026-12-01.md` (novo, `??`; você acrescenta a sua seção no fim — o hash vale só ANTES disso)
> **Âncora semântica:** se um trecho-âncora não bater EXATAMENTE, **PARE e reporte** — nunca chute um lugar próximo.
> **Idempotência:** antes de cada edição, procure o texto NOVO INTEIRO no arquivo. Já está lá **e a âncora não** (salvo a forma «trocar», em que a âncora está dentro do texto novo) = já aplicada: **PULE** e diga no relatório.
> **Âncoras lidas em** (pelo chat, 2026-12-01, no disco, neste turno, sobre `bacc2e3`; recortadas por script e conferidas como ocorrência única): `meta/STATUS.md` — o trecho «*(wo0027, DEC-026; conferência de tela pelo chat a fazer)*», a linha do backlog do LayersList e o bloco de «**2026-11-30** — conferência de tela da Toolbar (wo0026), a análise …» até o rodapé; `meta/DECISIONS.md` — as três últimas linhas dos riscos da DEC-026.
> **Simulado pelo chat:** as edições aplicadas numa cópia dos dois arquivos a partir do texto DESTA WO, duas passadas (a segunda pulando todas).
>
> **Canal dos meta neste ciclo = CODE** para `STATUS.md`, `DECISIONS.md` e a sua seção no log. O `logs/2026-12-01.md` (seção do chat, com a conferência medida) é do chat e já está gravado — **só versione** (e acrescente a sua seção).

---

## 1. Por que

O chat conferiu o painel na tela em 2026-12-01: vírgula, Enter, Esc, Tab, texto inválido, mínimo de 1 mm, Ctrl+Z dentro e fora do campo, e os dois cliques arriscados (noutro frame e no vazio, com um campo aberto) — tudo como a DEC-026 manda. Dos dois pontos que o Code levantou lendo o código, o (a) não se confirmou e o (b) sim: focar um campo e sair sem digitar arredonda um valor de 3+ casas e cria uma entrada de desfazer. É pequeno (o editor nunca grava mais de 2 casas) e vai ao backlog, para a parte 2 do painel corrigir. O detalhe medido está na seção do chat no log.

---

## Edição 0 — conferência antes de tudo (não edita nada)

1. `sha1sum logs/2026-12-01.md` (cabeçalho). Diferente = **PARE e reporte**.
2. `git status -sb` sem `ahead`/`behind`; `git status --short -uall` = `?? logs/2026-12-01.md`, `?? meta/workorders/261201-wo0028-fecha-conferencia-painel.md` (2 entradas).
3. Sem baseline de build: a WO não toca código.

## Edição 1a — `meta/STATUS.md` · Funcionando (painel conferido)

Forma «trocar»: só o trecho entre parênteses da linha do painel.

**Âncora:**

````
*(wo0027, DEC-026; conferência de tela pelo chat a fazer)*
````

**Substituir por:**

````
*(wo0027, DEC-026; conferido pelo chat no navegador embutido em 2026-12-01)*
````

## Edição 1b — `meta/STATUS.md` · Backlog (defeito pequeno do campo)

O texto novo repete a âncora no fim.

**Âncora:**

````
- [ ] LayersList — as camadas da página; travar, esconder e a ordem (`zIndex`) moram aqui, não no painel (DEC-026)
````

**Substituir por:**

````
- [ ] Campo do painel que se foca e se deixa SEM digitar grava assim mesmo: um valor de 3+ casas vira 2 e ganha entrada de desfazer (medido na conferência da wo0027; o editor nunca grava 3+ casas, só um `.editx` de fora teria). Corrigir no `NumberField`: confirmar só se o texto mudou desde o foco — junto da parte 2 do painel, com teste
- [ ] LayersList — as camadas da página; travar, esconder e a ordem (`zIndex`) moram aqui, não no painel (DEC-026)
````

## Edição 1c — `meta/STATUS.md` · Última conversa, Onde parou e rodapé

**Âncora:**

````
**2026-11-30** — conferência de tela da Toolbar (wo0026), a análise do PropertiesPanel decidida pelo dono (DEC-026)
e a wo0027 (parte 1 do painel). Detalhe em `logs/2026-11-30.md`.
**Onde parou:** wo0027 aplicada (painel à direita com posição e tamanho). Falta a conferência de tela pelo chat:
digitar com vírgula, Enter e Esc, clicar noutro frame e no vazio com um campo aberto, Ctrl+Z dentro e fora do campo.

---

*Próximo passo: conferência de tela da wo0027 pelo chat; depois, a WO da parte 2 do painel (texto, imagem, forma).*
````

**Substituir por:**

````
**2026-12-01** — conferência de tela do PropertiesPanel, parte 1 (wo0027), pelo chat; registro: wo0028. A conversa foi
encerrada com um brief de transferência. Detalhe em `logs/2026-12-01.md`. Antes, em 2026-11-30: a Toolbar conferida
(wo0026), a análise do painel decidida (DEC-026) e a wo0027 — `logs/2026-11-30.md`.
**Onde parou:** painel parte 1 conferido no navegador embutido: vírgula, Enter, Esc, Tab, mínimo de 1 mm, Ctrl+Z, e
os cliques noutro frame e no vazio com um campo aberto gravam no frame certo. Achado pequeno no backlog (campo que se
deixa sem digitar).

---

*Próximo passo: a WO da parte 2 do painel (texto, imagem, forma, com `setFrameProps`), corrigindo junto o campo que
grava sem digitar.*
````

## Edição 2 — `meta/DECISIONS.md` · DEC-026 (riscos conferidos)

**Âncora:**

````
- **Riscos:** gravar no frame errado ao clicar noutro com um campo aberto; perder o digitado ao clicar no vazio;
  número em pt-BR gravado errado; Ctrl+Z dentro do campo desfazendo o digitado, e não o documento — conferência de
  tela pelo chat depois da wo0027.
````

**Substituir por:**

````
- **Riscos:** gravar no frame errado ao clicar noutro com um campo aberto; perder o digitado ao clicar no vazio;
  número em pt-BR gravado errado; Ctrl+Z dentro do campo desfazendo o digitado, e não o documento — **conferidos na
  tela em 2026-12-01 (wo0028): os quatro se comportaram como decidido** (o Ctrl+Z no campo desfaz o digitado, como
  previsto). Medido na mesma conferência: focar um campo e sair sem digitar arredonda um valor de 3+ casas e grava
  uma entrada (pendência no STATUS, para a parte 2).
````

## Edição 3 — `logs/2026-12-01.md` · a sua seção

O arquivo é novo, do chat, com a seção dele. Acrescente NO FIM a sua, `## Code (execução) — wo0028`, no formato do `meta/LOG-TEMPLATE.md` (Feito, Entregas, Arquivos modificados, Onde parei), com o corpo escrito por você. Não mexa na seção do chat.

---

## Fora de escopo

- Qualquer código — inclusive a correção do campo que grava sem digitar (vai com a parte 2 do painel).
- O `../261201-HANDOFF-BRIEF.md` na pasta-pai: é do chat, fora do repositório, **nunca versionado** — não o adicione.

## Armadilhas desta WO

- **Python não serve:** `python3` do Git Bash desta máquina trava. Use `node`.
- **Edições 1b e 1c têm âncoras longas** — recorte-as do arquivo, não da tela.
- **Não suba o `npm run dev`** — nada aqui pede tela.

---

## Depois de aplicar — conferência antes do commit

- [ ] `git status --short -uall` mostra **exatamente**: ` M meta/DECISIONS.md`, ` M meta/STATUS.md`, `?? logs/2026-12-01.md`, `?? meta/workorders/261201-wo0028-fecha-conferencia-painel.md` (4 entradas). Um a mais ou a menos = **VERMELHO**.
- [ ] Conferências (`grep -c` conta LINHAS):
      - `grep -c "conferido pelo chat no navegador embutido em 2026-12-01" meta/STATUS.md` = 1
      - `grep -c "conferência de tela pelo chat a fazer" meta/STATUS.md` = 0
      - `grep -c "^- \[ \] Campo do painel que se foca" meta/STATUS.md` = 1
      - `grep -c "^\*\*2026-12-01\*\* — conferência de tela do PropertiesPanel" meta/STATUS.md` = 1
      - `grep -c "conferidos na$" meta/DECISIONS.md` ≥ 1 e `grep -c "tela em 2026-12-01 (wo0028)" meta/DECISIONS.md` = 1
      - `grep -c "^## Code (execução) — wo0028" logs/2026-12-01.md` = 1
      *(escritos pelo chat e simulados na VM Linux, não no seu shell — vermelho aqui é suspeita do instrumento: confira abrindo o arquivo.)*
- [ ] Nada aberto fora do repo.

## Relatório de aplicação *(quem aplica preenche ao terminar)*

Grave em `../AAMMDD-HHMM-code-editx-apply-wo0028.txt` (`date +%y%m%d-%H%M`, na hora), pela ferramenta de escrita de arquivo. Inclua as saídas cruas acima. **Se o push falhar**, diga o erro cru e deixe o commit local.

## Commit — blocos separados, mensagem SEM acento

Na linha `Co-Authored-By`, troque `MODELO` pelo modelo que está aplicando (ex.: `Claude Sonnet 5.5`).

```
git add logs/2026-12-01.md meta/DECISIONS.md meta/STATUS.md meta/workorders/261201-wo0028-fecha-conferencia-painel.md
```

```
git commit -m "docs: registra a conferencia de tela do painel de propriedades" -m "Virgula, Enter, Esc, Tab, minimo de 1 mm, Ctrl+Z e os cliques com um campo aberto como a DEC-026 manda; achado pequeno no backlog: campo que se deixa sem digitar arredonda e grava (wo0028)." -m "Co-Authored-By: MODELO <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_011Thgau7MeSCcJyCaD9vXsd"
```

```
git push
```
