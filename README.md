# EditX

Editor editorial para produção em massa: um template `.editx` (páginas, frames de texto, imagem e forma, estilos
herdados) é preenchido com dados para gerar catálogos e peças em lote.

**Estado:** v0.1.0 (MVP do editor), uso privado. Já funciona, de ponta a ponta: criar um projeto numa pasta
(A4, story ou post), inserir textos, formas, imagens e colunas de um CSV, ver cada linha na página e gerar um PNG por
produto. No Chrome e no Edge tudo é gravado na pasta; no Firefox e no Safari, baixado.

## Stack
Vite + React + TypeScript, Fabric.js (canvas), Zustand + Immer (estado), opentype.js (métrica de fonte), Vitest.

## Rodar
```
npm install
npm run dev
```
Abre em `http://localhost:5173/`. Testes: `npm test` · lint: `npm run lint` · build: `npm run build`.
Ambiente e problemas conhecidos: `meta/SETUP.md`.

## Documentação
O contexto do projeto mora em `meta/`: `CONTEXT.md` (visão, stack, armadilhas), `STATUS.md` (o agora),
`DECISIONS.md` (o porquê), `CHANGELOG.md` (versões). O trabalho é feito por ordens de serviço em `meta/workorders/`.
