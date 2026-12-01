# WO 0030 — fecha a conferência de tela do PropertiesPanel, parte 2 (wo0029)

> **Tipo:** só DOC — registra nos `meta/` a conferência de tela da wo0029 feita pelo chat. Nenhum código; sem build (a rede é o `git diff`).
> **Config sugerida:** Sonnet · `/effort` baixo — só texto.
> **Pré-requisito:** escrita sobre `e4df622` (`feat(ui): secoes de texto, imagem e forma no painel de propriedades`), já em `origin/main`.
> **Arquivo que o chat gravou no disco e esta WO versiona** (`sha1sum` medido pelo chat ao gravar; diferente = PARE e reporte):
> - `c19669a22430fcbedb94f51a3ae441b43fb31eb3  logs/2026-12-01.md` (` M`: o chat acrescentou a seção «conferência de tela da wo0029»; você acrescenta a sua no fim — o hash vale só ANTES disso)
> **Âncora semântica:** se um trecho-âncora não bater EXATAMENTE, **PARE e reporte**. **Idempotência:** texto novo já presente = PULE e diga no relatório.
> **Âncoras lidas em** (pelo chat, 2026-12-01, no disco, sobre `e4df622`; recortadas por script e conferidas como ocorrência única).

---

## 1. Por que

A wo0029 foi conferida pelo chat no navegador embutido em 2026-12-01: as três seções gravam uma entrada de desfazer por campo, o campo que se foca e se deixa sem digitar não grava mais, o texto fixo e o seletor de cor se comportam como decidido, e o console ficou sem erro. Detalhe na seção do chat em `logs/2026-12-01.md`. Esta WO tira o «a fazer» do STATUS, aponta o LayersList como próximo e anota a conferência na DEC-026.

## Edição 0 — conferência antes de tudo (não edita nada)

1. `sha1sum logs/2026-12-01.md` = o do cabeçalho.
2. `git status -sb` sem `ahead`/`behind`; `git status --short -uall` = ` M logs/2026-12-01.md`, `?? meta/workorders/261201-wo0030-fecha-conferencia-painel-tipos.md` (2 entradas).

## Edição 1a — `meta/STATUS.md` · Funcionando (parte 2 conferida)

**Âncora:**

````
- **PropertiesPanel, parte 2 — texto, imagem e forma** *(wo0029, DEC-026; conferência de tela pelo chat a fazer)*
````

**Substituir por:**

````
- **PropertiesPanel, parte 2 — texto, imagem e forma** *(wo0029, DEC-026; conferido pelo chat no navegador embutido em 2026-12-01)*
````

## Edição 1b — `meta/STATUS.md` · Em Progresso

**Âncora:**

````
*Nada em progresso — o próximo item é a conferência de tela da wo0029 (painel parte 2) pelo chat; depois, o LayersList.*
````

**Substituir por:**

````
*Nada em progresso — o próximo item do backlog é o LayersList (análise com perguntas ao dono).*
````

## Edição 1c — `meta/STATUS.md` · Backlog (painel e LayersList)

**Âncora:**

````
- [x] PropertiesPanel — parte 1 (posição e tamanho: wo0027) e parte 2 (texto, imagem, forma, com `setFrameProps`: wo0029), DEC-026; o campo que gravava sem digitar corrigido na wo0029. Falta a conferência de tela da parte 2 pelo chat ← **próximo**
- [ ] LayersList — as camadas da página; travar, esconder e a ordem (`zIndex`) moram aqui, não no painel (DEC-026)
````

**Substituir por:**

````
- [x] PropertiesPanel — parte 1 (posição e tamanho: wo0027) e parte 2 (texto, imagem, forma, com `setFrameProps`: wo0029), DEC-026; o campo que gravava sem digitar corrigido na wo0029; as duas partes conferidas na tela pelo chat (wo0028, wo0030)
- [ ] LayersList — as camadas da página; travar, esconder e a ordem (`zIndex`) moram aqui, não no painel (DEC-026). Começa por uma análise com perguntas ao dono ← **próximo**
````

## Edição 1d — `meta/STATUS.md` · Última conversa, Onde parou e rodapé

**Âncora:**

````
**2026-12-01** — conferência de tela do PropertiesPanel, parte 1 (wo0027), pelo chat (registro: wo0028); depois, numa
segunda conversa, a wo0029 (parte 2 do painel). Detalhe em `logs/2026-12-01.md`. Antes, em 2026-11-30: a Toolbar
conferida (wo0026), a análise do painel decidida (DEC-026) e a wo0027 — `logs/2026-11-30.md`.
**Onde parou:** wo0029 aplicada (seções de texto, imagem e forma; `setFrameProps`; campo que só grava se o texto mudou).
Falta a conferência de tela pelo chat: escolher estilo, coluna, modo e letra mínima; texto fixo com Enter e Ctrl+Enter;
cor pelo seletor, pelo hexadecimal e pela amostra; uma entrada de desfazer por campo; focar e sair sem gravar. As formas
do exemplo estão travadas — para conferir a seção de forma, destrave pelo console
(`__editx.document.getState().setFrameProps('frame-fundo-capa', { lock: false })`).

---

*Próximo passo: conferência de tela da wo0029 pelo chat; depois, a análise do LayersList (perguntas ao dono).*
````

**Substituir por:**

````
**2026-12-01** — conferência de tela do PropertiesPanel, parte 1 (wo0027), pelo chat (registro: wo0028); numa segunda
conversa, a wo0029 (parte 2 do painel) e a conferência de tela dela (registro: wo0030). Detalhe em
`logs/2026-12-01.md`. Antes, em 2026-11-30: a Toolbar conferida (wo0026), a análise do painel decidida (DEC-026) e a
wo0027 — `logs/2026-11-30.md`.
**Onde parou:** PropertiesPanel completo e conferido no navegador embutido: estilo, coluna, modo e letra mínima; texto
fixo com Enter, Ctrl+Enter, Esc e clique no vazio; ajuste, alinhamento e raio da imagem; preenchimento, traço, raio,
hexadecimal, amostra e seletor de cor (grava só ao fechar) — uma entrada de desfazer por campo, e focar e sair não grava.
Sem defeito.

---

*Próximo passo: a análise do LayersList — o que lista, se reordena por arraste, se mostra as outras páginas, como
seleciona frame travado (perguntas ao dono).*
````

## Edição 2 — `meta/DECISIONS.md` · DEC-026, parte 2 conferida

**Âncora:**

````
- **Fora:** trocar o papel do frame (fixo ↔ coluna) — muda a forma do frame; o `fallback` da imagem e o tipo da forma.
````

**Substituir por:**

````
- **Fora:** trocar o papel do frame (fixo ↔ coluna) — muda a forma do frame; o `fallback` da imagem e o tipo da forma.
- **Conferido na tela em 2026-12-01 (wo0030):** as escolhas acima se comportaram como decididas — uma entrada de
  desfazer por campo, o seletor de cor grava só ao fechar, trocar o modo não mexe no `transform`, e focar e sair de um
  campo não grava. Sem defeito.
````

## Edição 3 — `logs/2026-12-01.md` · a sua seção

Acrescente NO FIM a sua, `## Code (execução) — wo0030`, no formato do `meta/LOG-TEMPLATE.md` (Feito, Entregas, Arquivos modificados, Onde parei), com o corpo escrito por você. Não mexa nas outras seções.

---

## Fora de escopo

- Qualquer código; o LayersList (precisa de análise e decisões do dono primeiro).

## Armadilhas desta WO

- **Python não serve:** use `node`. **Âncoras longas** (1c, 1d, 2): recorte-as do arquivo, não da tela.
- **Não rode build** — só doc; a rede é o `git diff`.

## Depois de aplicar — conferência antes do commit

- [ ] `git status --short -uall` = ` M logs/2026-12-01.md`, ` M meta/DECISIONS.md`, ` M meta/STATUS.md`, `?? meta/workorders/261201-wo0030-fecha-conferencia-painel-tipos.md` (4 entradas).
- [ ] `grep -c "conferência de tela pelo chat a fazer" meta/STATUS.md` = 0
- [ ] `grep -c "conferido pelo chat no navegador embutido em 2026-12-01)" meta/STATUS.md` = 2 (as partes 1 e 2)
- [ ] `grep -c "Começa por uma análise com perguntas ao dono ← \*\*próximo\*\*" meta/STATUS.md` = 1
- [ ] `grep -c "^- \*\*Conferido na tela em 2026-12-01 (wo0030)" meta/DECISIONS.md` = 1
- [ ] `grep -c "^## Code (execução) — wo0030" logs/2026-12-01.md` = 1
- [ ] `git diff --stat` só nos dois `meta/` e no log.

## Relatório de aplicação *(quem aplica preenche ao terminar)*

Grave em `../AAMMDD-HHMM-code-editx-apply-wo0030.txt` (`date +%y%m%d-%H%M`, na hora). Inclua as saídas cruas acima. **Se o push falhar**, diga o erro cru e deixe o commit local.

## Commit — blocos separados, mensagem SEM acento

Na linha `Co-Authored-By`, troque `MODELO` pelo modelo que está aplicando.

```
git add logs/2026-12-01.md meta/DECISIONS.md meta/STATUS.md meta/workorders/261201-wo0030-fecha-conferencia-painel-tipos.md
```

```
git commit -m "docs: registra a conferencia de tela das secoes do painel" -m "Texto, imagem e forma conferidos no navegador embutido pelo chat: uma entrada de desfazer por campo, seletor de cor grava ao fechar, focar e sair nao grava. Proximo: analise do LayersList (wo0030)." -m "Co-Authored-By: MODELO <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_011ThgaruBMEWY2xb2mQQB7t"
```

```
git push
```
