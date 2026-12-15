---
task_id: TASK-001
title: Documentation foundation
status: done
phase: PHASE-001
depends_on: []
requirements:
  - DEP-DOCS-001
implementation_status: completed
branch_suggestion: docs/TASK-001-documentation-foundation
---

# TASK-001 — Documentation foundation

## Objetivo

Consolidar a documentação fundacional e o sistema de evolução do Bora Marca, preservando uma única terminologia, sequência de fases e rastreabilidade entre requisitos, arquitetura, dados e tasks.

## Contexto

O projeto está em planejamento e não possui aplicação implementada. O PRD, a arquitetura, o schema, os quatro ADRs, `README.md` e `AGENTS.md` já existem e são fontes desta decomposição. Esta task acompanha a consolidação documental e a verificação final, sem transformar documentação em evidência de software funcional.

A entrega atual limita-se a roadmap, changelog e arquivos de tasks, além da verificação da existência e dos links dos documentos raiz.

## Dependências

Não há task predecessora. A leitura e o alinhamento usam os documentos centrais existentes e os ADRs `0001` a `0004`.

## Escopo

- Revisar PRD, arquitetura, modelo de dados e ADRs existentes.
- Criar roadmap, changelog, índice, template e as tasks `TASK-001` a `TASK-014`.
- Registrar fases, dependências, guardrails, critérios de aceite, validações planejadas e progresso.
- Verificar a existência de `README.md` e `AGENTS.md` na raiz e seus links para a documentação fundacional.
- Executar verificação final de consistência antes de liberar `TASK-002`.

## Não escopo

- Introduzir novos requisitos ou ADRs fora do escopo aprovado; as alterações nos documentos centrais limitaram-se à reconciliação das inconsistências encontradas na auditoria.
- Recriar `README.md` ou `AGENTS.md`; ambos já existem e são apenas verificados nesta task.
- Criar código de aplicação, manifests, configs, migrations, Dockerfiles, Compose, Makefile ou CI.
- Declarar implementado qualquer requisito `MVP`, comando Make/package ou integração.
- Implementar publicidade, gateway/split, cobrança automática de assinatura, chat interno complexo ou qualquer outro item proibido pelo PRD.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 18.1 e 20: `DEP-DOCS-001`, governança e rastreabilidade.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 1, 3–16: estado `documentation-only`, arquitetura-alvo e comandos `PLANNED`.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 1–13: entidades planejadas, invariantes e aceite documental.
- [ADR 0001](../adr/0001-monorepo-structure.md): monorepo e clientes separados.
- [ADR 0002](../adr/0002-local-infrastructure.md): infraestrutura local e production-like.
- [ADR 0003](../adr/0003-form-validation.md): Bit Form, Zod e erros `422`.
- [ADR 0004](../adr/0004-authentication.md): Better Auth e autorização.
- [Índice de ADRs](../adr/README.md): manutenção e significado de `Accepted`.
- [ROADMAP](../ROADMAP.md), `PHASE-001`: sequência e critério de saída.
- [TASK-002](TASK-002-monorepo-foundation.md): sucessora que só será liberada após a verificação final.

## Passos de documentação

1. - [x] `DOC-01` — Confirmar a presença e revisar o conteúdo de `PRD.md`, `ARCHITECTURE.md` e `DATABASE_SCHEMA.md`, alinhando glossário, escopo `MVP`/`R1+`, fases e estados planejados.
2. - [x] `DOC-02` — Confirmar a presença e revisar `docs/adr/README.md` e os ADRs `0001`, `0002`, `0003` e `0004`, distinguindo decisão `Accepted` de implementação concluída.
3. - [x] `DOC-03` — Criar `docs/ROADMAP.md` e `docs/CHANGELOG.md` com data `2026-12-11`, estado atual, governança, políticas centrais e ausência explícita de runtime implementado.
4. - [x] `DOC-04` — Criar `docs/tasks/README.md`, `docs/tasks/TEMPLATE.md` e os arquivos `TASK-001` a `TASK-014`, mantendo links, passos, dependências e status iniciais.
5. - [x] `DOC-05` — Verificar que `README.md` e `AGENTS.md` existem na raiz e que seus links relativos para os documentos fundacionais, roadmap, índice de tasks, ADRs e changelog estão corretos.
6. - [x] `DOC-06` — Executar a verificação final integral de consistência: frontmatter, status, dependências, links, rastreabilidade, escopo `MVP`/`R1+`, guardrails e distinção entre comandos planejados e disponíveis.
7. - [x] `DOC-07` — Registrar as evidências, marcar esta task como `done` e alterar `TASK-002` para `ready` no frontmatter, no índice e no roadmap após a verificação final.

## Arquivos e módulos esperados

Arquivos desta entrega documental:

- `docs/ROADMAP.md` — fases, dependências e governança.
- `docs/CHANGELOG.md` — mudanças significativas e estado de implementação.
- `docs/tasks/README.md` — índice e processo operacional.
- `docs/tasks/TEMPLATE.md` — estrutura para futuras tasks.
- `docs/tasks/TASK-001-documentation-foundation.md` a `docs/tasks/TASK-014-production-readiness.md` — decomposição planejada.

Documentos raiz existentes e verificados:

- [README.md](../../README.md) — orientação raiz do repositório e links para a documentação fundacional.
- [AGENTS.md](../../AGENTS.md) — instruções raiz para agentes e links para as fontes obrigatórias.

## Critérios de aceite

- [x] `AC-01` — Os documentos centrais e ADRs existentes estão referenciados sem alteração indevida e com terminologia consistente.
- [x] `AC-02` — As 14 tasks aparecem uma única vez no roadmap e no índice, na ordem acordada e com dependências coerentes.
- [x] `AC-03` — `TASK-001` permaneceu `in_progress` durante toda a revisão e foi concluída somente após as evidências; `TASK-002` foi liberada como `ready`, enquanto `TASK-003` a `TASK-014` permanecem `backlog` e nenhuma implementação foi declarada.
- [x] `AC-04` — Cada task futura contém de 5 a 10 passos desmarcados, escopo/não escopo, referências, aceite, validação, riscos, log e evidências.
- [x] `AC-05` — `README.md` e `AGENTS.md` existem na raiz, e seus links relativos para os documentos fundacionais, roadmap, índice de tasks, ADRs e changelog foram verificados.
- [x] `AC-06` — A revisão final não encontra links incorretos, comandos apresentados como disponíveis ou violação dos guardrails de produto.

## Comandos de validação planejados

Esta task não introduz targets Make nem comandos de pacote. A verificação final prevê:

- `git diff --check` — detectar problemas de whitespace nos arquivos alterados.
- `git status --short` — confirmar que somente os caminhos documentais autorizados foram modificados por esta workstream.
- Revisão manual dos links relativos e dos frontmatters — confirmar destinos, IDs, dependências e status.
- Leitura cruzada do índice, `TASK-001` e amostras de tasks posteriores — spot-check que não substitui `DOC-06`.

Nenhum desses comandos cria ou ativa funcionalidade de aplicação.

## Riscos e decisões

- **Método direto canônico:** todas as migrations e contracts de engajamento devem compartilhar `direct_payment_method` com exatamente `pix`, `cash`, `provider_card_machine` e `other_direct`, sem dados de gateway; as tasks futuras devem verificar essa mesma regra nos testes de contrato/migration.
- **Paralelismo prematuro:** liberar `TASK-002` antes da revisão final pode propagar inconsistências. A transição depende de `DOC-05` e `DOC-06`.
- **Planejamento confundido com entrega:** todos os textos futuros devem manter linguagem de intenção e `implementation_status: not_started` até evidência real.

## Progress log

- `2026-12-11` — Task iniciada em `in_progress` com `implementation_status: documentation_in_progress`.
- `2026-12-11` — `PRD.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, índice de ADRs e ADRs `0001`–`0004` criados e revisados.
- `2026-12-11` — Roadmap, changelog, template, índice e as 14 tasks foram redigidos.
- `2026-12-11` — `README.md` e `AGENTS.md` foram criados e verificados com links corretos; `DOC-05` e `AC-05` foram concluídos.
- `2026-12-11` — As auditorias reconciliaram o enum `direct_payment_method`, o escopo `MVP` das filas reais, as dimensões de claim, a revogação de tracking, os nomes de campos e o modelo de benefícios de parceiros. A criação de campanhas/resgates foi atribuída a `TASK-013`, eliminando dependência invertida com planos.
- `2026-12-11` — A verificação automática encontrou 28 arquivos Markdown, zero destinos relativos ausentes e zero linhas com trailing whitespace. A auditoria documental final retornou `GO`, sem bloqueios restantes.
- `2026-12-11` — `DOC-06` e `DOC-07` concluídos; task marcada como `done` e `TASK-002` liberada como `ready`, sem iniciar implementação.

## Evidências de conclusão

- Documentos centrais entregues: `PRD.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `README.md` e `AGENTS.md`.
- Evolução e governança entregues: `docs/ROADMAP.md`, `docs/CHANGELOG.md`, quatro ADRs e o índice/template de ADRs.
- Área operacional entregue: índice, template e 14 arquivos de tasks com dependências, passos, aceite e validações planejadas.
- Verificação de links relativos: 28 arquivos analisados, nenhum destino ausente.
- Verificação editorial: nenhuma linha com trailing whitespace; `git diff --check` sem erros.
- Auditorias semânticas sucessivas revisadas até não restarem bloqueios; confirmação final `GO` registrada após alinhar o ownership das fases 11 e 13.
- `TASK-002` está `ready` e `TASK-003` a `TASK-014` continuam `backlog`. O produto permanece `not_implemented`; nenhum comando Make/package foi ativado.
