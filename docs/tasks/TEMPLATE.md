---
task_id: <TASK-NNN>
title: <short-title-in-English>
status: <backlog|ready|in_progress|blocked|done>
phase: <PHASE-NNN>
depends_on:
  - <TASK-NNN>
requirements:
  - <FR-...|NFR-...|BR-...|DEP-...|RISK-...|AC-MVP-...|JOURNEY-...>
implementation_status: <not_started|documentation_in_progress|in_progress|blocked|completed>
branch_suggestion: <type/TASK-NNN-short-title>
---

# <TASK-NNN> — <short-title-in-English>

> **Nota de uso:** copie este arquivo para `TASK-NNN-short-title.md`, substitua todos os marcadores `<...>` e mantenha as seções. Use o próximo ID livre, sem reutilizar números. Não mova a task para pastas de status. A prosa deve ficar em PT-BR; IDs, status, caminhos, comandos, branches, campos técnicos e identificadores dos checklists permanecem em inglês. Trabalho futuro começa com checkboxes desmarcados.

## Objetivo

<Descreva o resultado verificável da task e sua relação com o roadmap. Não apresente o resultado futuro como já implementado.>

## Contexto

<Resuma o problema, o estado atual e a relação com PRD, arquitetura, schema, jornada e release/MVP.>

## Dependências

- Exemplo de dependência de task: `<TASK-NNN>` em `TASK-NNN-short-title.md`: <artefato ou condição necessária; repita para cada dependência>.
- <Dependência externa ou decisão pendente, com ID quando existir; remova se não houver>.

Antes de iniciar, confirme a Definition of Ready no [ROADMAP](../ROADMAP.md) e a disponibilidade da workstream definida no [índice](README.md). Em tasks instanciadas, substitua os exemplos em código por links Markdown reais para cada dependência e ADR existente; não mantenha placeholders como links.

## Escopo

- <Entrega incluída e delimitada>.
- <Requisito funcional, dados, clientes, testes ou operação incluídos>.
- <Integrações e evidências que fazem parte desta task>.

## Não escopo

- <Comportamento ou artefato adiado, com task/versão responsável quando conhecido>.
- <Fornecedor ou decisão que não será presumido>.
- <Guardrails aplicáveis: sem ads, sem gateway/split, sem billing automático no primeiro MVP, sem chat complexo ou outras restrições pertinentes>.

## Requisitos e referências

O frontmatter `requirements` e a matriz do ROADMAP listam requisitos **primários e não exaustivos**. O corpo da task pode referenciar requisitos adicionais `FR-*`, `NFR-*`, `BR-*`, `DEP-*`, `RISK-*`, `AC-MVP-*` ou `JOURNEY-*` conforme o escopo, sem exigir listas idênticas nos três lugares; mantenha as ligações explícitas e verificáveis.

- [PRD.md](../../PRD.md), seção <número>: `<IDs>` — <comportamento exigido>.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seção <número> — <limite técnico>.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seção <número> — <entidades/invariantes>.
- Exemplo de referência de ADR: `ADR NNNN` em `../adr/NNNN-short-title.md` — <decisão aplicável>.
- Exemplo de referência de task: `<TASK-NNN>` em `TASK-NNN-short-title.md` — <resultado consumido desta dependência>.
- [ROADMAP](../ROADMAP.md), fase `<PHASE-NNN>` — <ordem e critério de saída>.

## Passos de implementação

1. - [ ] `STEP-01` — <Ação pequena, com resultado verificável>.
2. - [ ] `STEP-02` — <Ação pequena, com contratos/autorização quando aplicável>.
3. - [ ] `STEP-03` — <Ação pequena, com persistência/migration quando aplicável>.
4. - [ ] `STEP-04` — <Ação pequena, com interface ou integração quando aplicável>.
5. - [ ] `STEP-05` — <Ação pequena, com eventos/erros/idempotência quando aplicável>.
6. - [ ] `STEP-06` — <Testes de regras, segurança, concorrência e retenção aplicáveis>.
7. - [ ] `STEP-07` — <Validação integrada, documentação ativada e evidências de fechamento>.

<Adicione ou remova passos para terminar com 5 a 10 ações focadas. Não transforme este plano em especificação excessiva de código nem inclua grandes snippets.>

## Arquivos e módulos esperados

Os caminhos abaixo são planejados até que a task seja concluída:

- `<apps/...>` — <responsabilidade esperada>.
- `<packages/...>` — <contratos compartilhados, sem código server-only>.
- `<docs/...>` — <documentação ou runbook afetado>.
- <Remova categorias não aplicáveis; não crie arquivos apenas para satisfazer a lista.>

## Critérios de aceite

- [ ] `AC-01` — <Resultado observável ligado a requisito e teste>.
- [ ] `AC-02` — <Comportamento de autorização, estado ou invariante comprovado>.
- [ ] `AC-03` — <Idempotência, privacidade, acessibilidade ou concorrência validada conforme aplicável>.
- [ ] `AC-04` — <Quality gates e documentação relevante atualizados sem declarar planejamento como entrega>.
- [ ] `AC-05` — <Evidências e pendências registradas no progress log>.

## Comandos de validação planejados

Os comandos abaixo são `PLANNED` até que os manifests, targets e módulos correspondentes existam e sejam validados:

- `<make target>` — <resultado esperado>.
- `<pnpm command>` — <resultado esperado>.
- `<test or operational command>` — <resultado esperado>.

Para testes de fila distribuída, use Redis/BullMQ real em CI/staging. O adapter `inline` só pode ser citado como validação local de comportamento visível, nunca como prova de retry, backoff, concorrência ou recuperação reais.

## Riscos e decisões

- <Risco, impacto e mitigação objetiva>.
- <Decisão ainda aberta, condição para resolvê-la e necessidade de ADR quando durável>.
- <Divergência documental ou dependência externa que precise de mudança controlada>.

## Progress log

- `YYYY-MM-DD` — Task criada em `backlog`; nenhuma implementação iniciada.
- <Acrescente entradas datadas, sem apagar histórico relevante. Registre resultados, bloqueios, decisões, comandos e pendências reais.>

## Evidências de conclusão

<Preencher somente no fechamento: links para mudanças, migrations, testes, relatórios, artefatos e revisão de aceite. Descreva também validações não aplicáveis e seus motivos. Não marcar a task como `done` sem esta seção verificável.>
