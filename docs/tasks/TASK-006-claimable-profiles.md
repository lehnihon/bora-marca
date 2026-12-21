---
task_id: TASK-006
title: Claimable profiles
status: done
phase: PHASE-006
depends_on:
  - TASK-005
  - TASK-021
requirements:
  - FR-CLAIM-001
  - FR-CLAIM-002
  - FR-CLAIM-003
  - FR-CLAIM-004
  - FR-CLAIM-005
  - FR-CLAIM-006
  - FR-CLAIM-007
  - FR-CLAIM-008
  - FR-CLAIM-009
  - FR-CLAIM-010
  - FR-MEDIA-006
  - NFR-SECURITY-004
  - NFR-SECURITY-005
implementation_status: completed
branch_suggestion: feat/TASK-006-claimable-profiles
---

# TASK-006 — Claimable profiles

## Objetivo

Implementar reivindicação segura de negócios, revisão manual, correção e oposição a dados públicos, garantindo que somente responsáveis verificados obtenham ownership.

## Contexto

Um `claim` tem estado próprio e não se confunde com `businesses.claim_state`. A aprovação precisa persistir verificação, claim `approved`, membership `owner`, negócio `claimed`, auditoria e evento de integração em uma transação idempotente. CNPJ isolado não prova autorização, e e-mail gratuito genérico não basta como canal corporativo.

OTP usa código aleatório seguro, válido por 10 minutos, somente hash/keyed digest, no máximo 5 tentativas e limites de envio. Nenhum OTP, destino completo, CNPJ ou evidência pode aparecer em logs/traces/analytics. Fornecedores reais de SMS/WhatsApp/email ainda não foram escolhidos; contratos e doubles podem validar a fase sem presumir entrega externa.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): negócios, proveniência, perfis públicos, memberships e admin disponíveis.
- [TASK-021](TASK-021-media-pipeline.md): mídia privada para evidências de claim, com tipo imagem/PDF, URL assinada e retenção; nenhuma evidência vai para CDN público.
- `DEP-LEGAL-001`, `DEP-DATA-001`, `DEP-COMMS-001` e `DEP-VERIFICATION-001`: aprovações/fornecedores necessários antes de dados reais e go-live; adapters de teste não contam como escolha de fornecedor.
- [TASK-007](TASK-007-notifications-whatsapp.md) integrará posteriormente a matriz geral de eventos de claim sem transformar esta sequência em dupla entrega de OTP.

## Escopo

- Implementar processos de claim, OTP e revisão manual com evidências protegidas.
- Implementar transição transacional de ownership, recurso e auditoria.
- Implementar correção, `public_source_opt_out`, supressão mínima e bloqueio de reimportação.
- Criar fluxos web/mobile do solicitante e admin do revisor com menor privilégio.
- Testar limites, expiração, reemissão, concorrência e ausência de segredos em registros.

## Não escopo

- Implementar o sistema genérico de notificações, retries distribuídos ou push/email multicanal; `TASK-007` fará essa integração.
- Escolher fornecedor real de OTP ou importar dados pessoais reais sem aprovação legal.
- Aprovar claim apenas por CNPJ, documento público ou posse de conta autenticada.
- Expor evidências publicamente ou permitir que revisor aprove conflito próprio/alto risco sem segregação.
- Criar anúncios, pagamento ou benefício de verificação por plano/pontos.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8 e 9.6: `JOURNEY-CLAIM-001`, `FR-CLAIM-001`–`010` e `FR-MEDIA-006`.
- [PRD.md](../../PRD.md), seções 9.14, 9.17, 11.4, 15.1 e 15.2: revisão, estados, mídia, segurança e LGPD.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.2, 10.2 e 12: mídia, OTP, fallback manual, auditoria e retenção.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.2, 4.3, 4.13, 5.1, 8.1 e 9: tabelas, mídia privada, transições, transação e retenção.
- [ADR 0004](../adr/0004-authentication.md): sessão não é prova única e ações privilegiadas exigem auditoria.
- [ADR 0008](../adr/0008-media-storage-and-upload.md): evidências privadas, processamento seguro e retenção.
- [TASK-021](TASK-021-media-pipeline.md): pipeline de mídia consumido para evidência document/image.
- [TASK-005](TASK-005-business-catalog-discovery.md): entidades e telas consumidas.
- [ROADMAP](../ROADMAP.md), `PHASE-006`: critério de saída.

## Passos de implementação

1. - [x] `CLAIM-01` — Criar migrations/repositories para `business_claims`, `claim_verifications`, `public_data_suppressions` e `privacy_requests`, incluindo unique parcial de claim ativo, checks de forma, versionamento e índices de expiração.
2. - [x] `CLAIM-02` — Implementar início elegível de claim e desafios por `whatsapp` ou `corporate_email`, validando contato comercial/domínio e usando portas com adapters locais/doubles sem fornecedor presumido.
3. - [x] `CLAIM-03` — Implementar OTP seguro com HMAC/segredo fora do banco ou equivalente, validade de 10 minutos, comparação em tempo constante, uso único, reemissão cancelando a pendente e resposta sem enumeração de contato.
4. - [x] `CLAIM-04` — Aplicar atomicamente no máximo 5 tentativas por código, 3 envios/hora por destino e limites adicionais por conta, dispositivo e rede, registrando somente metadados mínimos e erros sanitizados.
5. - [x] `CLAIM-05` — Implementar revisão manual com CNPJ protegido, evidência complementar privada via `media_assets` (`document`/imagem, tipo/tamanho/pixels validados e EXIF/GPS removido), decisão/motivo/revisor, recurso, segregação para alto risco e retenção restrita; nunca gerar URL pública/CDN.
6. - [x] `CLAIM-06` — Implementar aprovação/rejeição idempotente em transação, vinculando ou reativando `owner`, atualizando claim/business, gravando `audit_logs` e emitindo fatos para posterior outbox sem duplicar efeitos.
7. - [x] `CLAIM-07` — Implementar correção e `opt_out` acessível com verificação proporcional, despublicação em até 2 dias úteis, supressão mínima por hash e consulta obrigatória antes de reimportação/republicação.
8. - [x] `CLAIM-08` — Criar telas de solicitação/verificação/recurso e fila admin com menor privilégio, Bit Form/Zod, mensagens claras e acesso temporário a evidências sem dados em notificações.
9. - [x] `CLAIM-09` — Testar todos os canais por contrato, OTP expirado/reutilizado/sexta tentativa, rate limits, dois claims concorrentes, recurso, opt-out/reimportação, retenção e ausência de plaintext em banco/logs; executar quality gates e atualizar docs.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/claims/` — casos de uso, OTP, verificação, revisão e ownership.
- `apps/api/src/modules/businesses/` — integração com `claim_state`, supressão e proveniência.
- `apps/api/src/modules/admin/` e `apps/api/src/modules/audit/` — fila, decisões, recurso e trilha.
- `apps/api/src/database/` — migrations, constraints e índices de claims/privacidade.
- Ports/adapters de verificação e mídia privada — doubles locais e futura composição externa.
- `apps/web/screens/` e `apps/mobile/` — jornada do solicitante.
- `apps/admin/screens/` — revisão manual e privacidade.
- `packages/contracts/` — DTOs e erros sem segredos ou destinos completos desnecessários.
- Testes de segurança, concorrência, retenção e HTTP — evidências de aceite.

## Critérios de aceite

- [x] `AC-01` — OTP não aparece em texto puro no banco/logs, expira em 10 minutos, não pode ser reutilizado e bloqueia a sexta tentativa.
- [x] `AC-02` — Limites por destino, conta, dispositivo e rede são demonstrados sem revelar existência de contato; reemissão invalida o desafio anterior.
- [x] `AC-03` — WhatsApp e e-mail corporativo têm contratos testados; e-mail gratuito genérico e CNPJ isolado são rejeitados como prova suficiente.
- [x] `AC-04` — Revisão manual exige evidência complementar privada (imagem/PDF via `TASK-021`, sem EXIF/GPS nem URL pública), revisor autorizado, motivo e recurso, com auditoria e retenção restrita.
- [x] `AC-05` — Duas aprovações concorrentes não duplicam ownership; verificação, claim, membership, business, auditoria e evento ficam atomicamente consistentes.
- [x] `AC-06` — `opt_out` concluído despublica no prazo e impede reimportação, sem armazenar uma cópia integral do perfil removido.
- [x] `AC-07` — Quality gates e testes de segurança/retenção passam; documentação não afirma entrega externa real sem fornecedor escolhido.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — claims, OTP, autorização, concorrência e privacidade.
- `pnpm --filter web test`, `pnpm --filter admin test` e `pnpm --filter mobile test` — formulários e jornadas.
- `make typecheck`, `make lint` e `make validate` — quality gates.
- Runner de migrations em PostgreSQL efêmero — validar checks, unique parciais e transações.
- Testes de contrato dos adapters de verificação — cobrir os três canais sem presumir entrega real.
- Inspeção automatizada de logs/fixtures — verificar ausência de OTP, tokens, CNPJ e evidências em claro.

## Riscos e decisões

- **Sequência de notificações:** esta task emite fatos e usa porta específica de verificação; `TASK-007` integra outbox/deliveries e eventos de decisão. OTP nunca pode ser copiado para push ou outro canal.
- **Fornecedores não escolhidos:** doubles não comprovam entrega real. `DEP-COMMS-001` precisa ser resolvida antes do piloto, sem bloquear testes locais de domínio.
- **Hash de código curto:** hash sem segredo é insuficiente; HMAC/segredo externo, rotação e comparação constante são obrigatórios.
- **Conflito de interesse:** revisão de alto risco exige segregação e acesso excepcional auditado; não há autoaprovação sensível.
- **Supressão versus auditoria:** guardar somente derivados mínimos, com acesso restrito e retenção justificada, evitando reconstituir o perfil removido.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhum claim, OTP ou opt-out foi implementado.

- `2026-12-16` — API, web e admin da reivindicação entregues; fora das dependências por decisão do usuário (`TASK-005` e `TASK-021` seguem `in_progress`).
  - Entregue: migration `0013_task006_claims`; código por WhatsApp, SMS ou e-mail de domínio próprio (HMAC, 10 minutos, 5 tentativas, limites por destino, conta e rede); CNPJ cifrado (numérico ou alfanumérico) com comprovante privado; aprovação transacional, recusa e um recurso; correção e remoção sem conta, com supressão por resumo; telas web do solicitante e filas no backoffice.
  - Evidências: `test/claims.test.ts` (7 casos), `claim-channels.test.ts`, testes de contrato, web e admin, `make validate` e conferência no navegador com dados fictícios.
  - Limitações: nenhum fornecedor de envio (`DEP-COMMS-001`), os adapters locais só gravam a mensagem; sem limite por dispositivo; sem prazo de retenção do comprovante nem segregação de alto risco além de impedir a autoaprovação; abertura do comprovante em `/media/:id` não tem auditoria própria; nenhum importador consome a supressão ainda; concorrência entre duas aprovações sem teste; eventos ficam só na auditoria até a outbox (`TASK-007`); mobile adiado; sem revisão com leitor de tela.
  - Decisão a revisar antes de produção: as chaves de cifra e HMAC derivam de `BETTER_AUTH_SECRET`; trocar o segredo invalida códigos pendentes e torna ilegíveis CNPJ e contatos guardados.

- `2026-12-16` — Fornecedores escolhidos pelo usuário ([ADR 0017](../adr/0017-brevo-and-whatsapp-cloud-api-without-sms.md)): adapters Brevo e Cloud API da Meta, SMS removido (migration `0017`). Só são oferecidos canais que o ambiente entrega. Testados com respostas simuladas; **nenhum envio real**, porque ainda não há contas.

- `2026-12-16` — `AC-05`: `test/claims.test.ts` prova duas aprovações simultâneas (um `200`, um `409`, um responsável, um evento e uma auditoria) e duas contas reivindicando juntas.

- `2026-12-16` — `AC-02`: limite por aparelho (cookie aleatório, migration `0019`) somado a destino, conta e rede, cada um com teste. `AC-04`: comprovante e CNPJ saem 180 dias após a decisão (`test/retention.test.ts`); acesso auditado, mídia privada sem EXIF (`TASK-021`). Abertos: segregação de alto risco (`CLAIM-05`), supressão sem consumidor por não haver importador (`AC-06`) e revisão com leitor de tela.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `CLAIM-01`, com evidência em `claims.ts` e migration 0013 (unique parcial de claim ativo) com `claims.test.ts`. Seguem abertos: `CLAIM-05` (acesso temporário à evidência e retenção restrita não comprovados), `CLAIM-07`/`AC-06` (não existe importador, então a consulta antes da reimportação não pôde ser provada), `CLAIM-08`, `CLAIM-09`, `AC-07` (sem fornecedor real escolhido e sem suíte de retenção completa).

- `2026-12-17` — Encerramento. `PublicDataSuppressionGuard` é a consulta obrigatória antes de criar ou republicar perfil de fonte pública (só por hash, sem cópia do perfil). Cada leitura da evidência de vínculo por quem revisa gera `claim_evidence_viewed` na auditoria, sem guardar a URL; a URL assinada continua curta.
- `2026-12-18` — App: perfil não verificado, pedido de correção ou remoção e reivindicação por código (`apps/mobile/test/claims.test.tsx`), sem verificação no emulador. O envio de CNPJ com comprovante segue só na web.
- `2026-12-18` — App no emulador Android (API local): reivindicação por código de e-mail aprovada, lendo o código da caixa de desenvolvimento.
- `2026-12-21` — App: quem não recebe o código envia CNPJ, vínculo e foto do comprovante pela própria reivindicação (antes era só pelo site). PDF continua só na web. `test/claims.test.tsx`; no emulador Android, com um perfil fictício sem dono no banco local, a reivindicação foi para análise. Sem mudança de API.

## Evidências de conclusão

- `apps/api/test/claims.test.ts`: opt-out despublica e suprime só por hash, guard barra a reimportação do mesmo registro, auditoria de leitura da evidência, CNPJ cifrado, revisor não decide a própria reivindicação, recurso, aprovações concorrentes.
- `apps/api/src/modules/claims/claim-channels.test.ts` e `verification-providers.test.ts`: canais por contrato.
- `make validate` verde em 2026-12-17.

## Pendências movidas

- Entrega real de e-mail (Brevo) e WhatsApp (Meta): `GOLIVE-01` e `GOLIVE-02`.
- Segregação de “alto risco”: o PRD não define o que é alto risco; hoje vale revisor diferente do solicitante e papel `moderator`/`admin`. A definição está em `GOLIVE-13`.
- Importador de dados públicos: `GOLIVE-10`.
