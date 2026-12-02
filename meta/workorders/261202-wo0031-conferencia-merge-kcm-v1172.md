# WO 0031 — conferência do merge do KCM v1.172.0 (método C)

> **Por que WO:** lote grande (o merge de um update do kit, 17 arquivos) e caminho onde a ponte pode não gravar (`.claude/` — desta vez gravou).
> **Forma:** conferencia · **Tipo:** só doc (nenhum código; sem build nem teste)
> **Ancoras lidas em:** HEAD `f27d0d2` («docs: registra a conferencia de tela das secoes do painel»), com `GIT_OPTIONAL_LOCKS=0 git log -3 --oneline` em 2026-12-02; `git status --short` de partida: as 17 entradas do inventário (16 ` M` e `?? logs/2026-12-02.md`), mais esta WO.
> **Verificado pelo chat:** sem build nem teste (só documentos e `.claude/`): a rede é a troca exata (cada uma conferida como ocorrência única antes de gravar), os seis carimbos «Gerado pelo Kit» = v1.172.0, nenhum CR, `.claude/settings.json` válido como JSON (`JSON.parse`), e o diff lido.
> **Aprovacao do dono:** «Método C: sim. Bloco de git: o do pacote. Linha "Este arquivo é a FONTE": mantém. Pode fundir» — 2026-12-02, no chat; registrada na DEC-027.

É a **primeira WO de conferência** deste projeto, aplicada já com a skill `apply-wo` nova (instalada por este mesmo lote, antes de qualquer outra coisa). Não edite nada: o chat gravou tudo.

## Inventario

| Arquivo | O que muda | + / − | EOL | sha1sum |
|---|---|---|---|---|
| `.claude/settings.json` | `Bash(git pull:*)` no `allow` (passo 1 desta WO) | 1 / 1 | lf | `9a11a37dee46158d24bd6b63532a697f401aa5ae` |
| `.claude/skills/apply-wo/SKILL.md` | a do pacote, inteira (WO de conferência; recusa e parada gravam relatório com a primeira linha do que entrou) | 5 / 4 | lf | `3481c03eddba41b2a530aa2755577b7f99c9d102` |
| `.claude/skills/sondar/SKILL.md` | a do pacote, inteira (só o carimbo muda) | 1 / 1 | lf | `5b7b0031b42ebfd3551cc8f89a447256c24b677f` |
| `.claude/skills/wrap/SKILL.md` | a do pacote, inteira (STATUS rolante; no método C não escreve doc) | 6 / 5 | lf | `11ef87785a5d95c06b6caa10c4b69446a5a4504f` |
| `CLAUDE.md` | o do pacote + comandos, slug `editx` e a linha do método C deste projeto | 8 / 2 | lf | `65d0f457623c8f96744609164adf56a53ffa9fc5` |
| `INSTRUCOES-DO-PROJETO.md` | fundido: base do pacote + nome EditX, a linha «FONTE» e a do Windows (5.761 caracteres) | 3 / 3 | lf | `91f21d69601e1ca79949b49a5c7df4e74600d467` |
| `meta/CEREBRO.md` | fundido: base do pacote (método C) + técnicas, «Ambiente», nota do CMD, nota de CHANGELOG/ROADMAP | 53 / 65 | lf | `1278e0dc49d451225745b2d1456a7dc6eff1efe1` |
| `meta/CHANGELOG.md` | linha do merge em «Modificado» | 1 / 0 | lf | `8e40a4abcb34ed2f07c58200fa0da1124795066e` |
| `meta/CONTEXT.md` | «Build e validação» na troca de método (a rede roda numa cópia com `npm ci`) | 6 / 5 | lf | `aaabf2a50af6a0df94a1f1ee1cb6eef32f0981a6` |
| `meta/DECISIONS.md` | DEC-027 nova, antes do template de ADR | 45 / 0 | lf | `8d2fa34913bf1c4481ed8e6b763f0a07a82e2105` |
| `meta/GLOSSARY.md` | «WO» com as duas formas; «Método C» novo | 9 / 6 | lf | `89a3f1aa3e46e76e8f2adc2b24a45a7913815fc1` |
| `meta/GUIA-DO-KIT.md` | o do pacote, inteiro (do kit) | 63 / 3 | lf | `b2e1bb5fcf4fbdbeae3edb0acc945dc82e3c2a17` |
| `meta/IDEAS.md` | feedback ao kit do merge v1.172.0 | 11 / 0 | lf | `e489cfe0b2550dcc4bf5e0b0591601209f5079b1` |
| `meta/README.md` | lista do kit no v1.172.0; linha do GUIA | 2 / 2 | lf | `832adccf0497dcfbd9d77d26b7d4092e8b673057` |
| `meta/STATUS.md` | cabeçalho rolante, 11 de 16, «Esperando o dono», alarme do método C, última conversa | 22 / 18 | lf | `f9b82b616c108b3f8900aed72aca86cbea3c9c6c` |
| `meta/workorders/_TEMPLATE.md` | o do pacote, inteiro (forma «conferência») | 33 / 2 | lf | `1f7413799200293d8d2c535d4b0a090f03923576` |
| `logs/2026-12-02.md` | novo: a seção do chat do merge | 47 linhas (novo) | lf | `343e5d1bd86157f861caf876e1c42e4ac78ac857` |

## Passos

1. `git pull --ff-only`; HEAD = `f27d0d2`. Diferente: PARE.
2. `git status --short -uall` = exatamente o inventario (mais esta WO: 18 entradas). Faltou ou sobrou: PARE.
3. `sha1sum` e `git diff --numstat` = o inventario; arquivo novo por `wc -l`; o fim de linha por `git ls-files --eol`, nunca por `grep` de CR. Diferente: PARE.
4. Leia o diff inteiro, sem cortar linha. Sem build nem testes (só doc); confira também `grep -rh --exclude="*-wo[0-9]*" "Gerado pelo Kit" meta/ .claude/` = 6 linhas, todas com `v1.172.0`.
5. `git add` so dos caminhos do inventario e desta WO; `git diff --cached --stat` conferido caminho a caminho contra o inventario ANTES do commit (no Windows, o `add` com a caixa errada nao acusa); commit; push; relatorio.
6. Para devolver o fim de linha, nunca o checkout do git (o classificador de permissao costuma nega-lo): converta por script e confira o `sha1sum` contra `git show :<arquivo>`.

## Commit — mensagem SEM acento

Na linha `Co-Authored-By`, troque `MODELO` pelo modelo que está aplicando.

```
git add .claude/settings.json .claude/skills/apply-wo/SKILL.md .claude/skills/sondar/SKILL.md .claude/skills/wrap/SKILL.md CLAUDE.md INSTRUCOES-DO-PROJETO.md meta/CEREBRO.md meta/CHANGELOG.md meta/CONTEXT.md meta/DECISIONS.md meta/GLOSSARY.md meta/GUIA-DO-KIT.md meta/IDEAS.md meta/README.md meta/STATUS.md meta/workorders/_TEMPLATE.md logs/2026-12-02.md meta/workorders/261202-wo0031-conferencia-merge-kcm-v1172.md
git commit -m "docs: funde o template-update do KCM v1.172.0 e adota o metodo C" -m "CEREBRO e Instrucoes fundidos com o pacote por base (transplante das tecnicas, do ambiente Windows e da linha FONTE); GUIA, skills e molde de WO do pacote; CLAUDE.md e settings.json; DEC-027. O chat passa a gravar codigo e documentos; a WO so confere e publica (wo0031)." -m "Co-Authored-By: MODELO <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_011ThgaruBMEWY2xb2mQQB7t"
git push
```
