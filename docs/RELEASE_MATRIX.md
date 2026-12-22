# Matriz de aceite do MVP

Consolidação de `RELEASE-01` ([TASK-014](tasks/TASK-014-production-readiness.md)): cada `AC-MVP` do [PRD](../PRD.md) com a evidência que existe hoje e o que falta. Atualizada em 2026-12-22.

- **Coberto por teste:** o comportamento tem teste automatizado. Não equivale a aceite de release: nenhum critério foi validado em staging nem em aparelho real.
- **Parcial:** há teste de parte do critério; a coluna final diz o que falta.
- **Pendente:** não há evidência que sustente o critério.

Os nomes na coluna de evidência são arquivos de teste (`apps/api/test`, `apps/api/test-queue`, `apps/api/src` ou o app indicado).

Resumo: 23 cobertos por teste, 14 parciais e 3 pendentes. Nenhum incidente registrado. O go/no-go (`RELEASE-10`) não foi feito.

| Critério | Estado | Evidência | O que falta |
|---|---|---|---|
| `AC-MVP-001` | Coberto por teste | discovery, admin-directory, locations | — |
| `AC-MVP-002` | Coberto por teste | booking, slots, lifecycle, bullmq | — |
| `AC-MVP-003` | Coberto por teste | service-requests, request-attachments, request-lifecycle | — |
| `AC-MVP-004` | Parcial | orders, order-pricing, web/cart | Entrega (`delivery`) depende de decisão de produto (GOLIVE-15) |
| `AC-MVP-005` | Parcial | claims, claim-channels, verification-providers | Canais reais de WhatsApp e e-mail (TASK-034) |
| `AC-MVP-006` | Coberto por teste | claims | Envio por canal real (TASK-034) |
| `AC-MVP-007` | Parcial | claims, retention | Exercício de atendimento ao titular e prazo de 2 dias úteis (RELEASE-08) |
| `AC-MVP-008` | Coberto por teste | booking, service-requests, orders | — |
| `AC-MVP-009` | Coberto por teste | app-events, web/whatsapp-form, mobile/post-accept-contact | — |
| `AC-MVP-010` | Parcial | notifications, bullmq, retry-policy, admin-alerts | Push em aparelho real (TASK-034) |
| `AC-MVP-011` | Parcial | tracking, web/tracking, mobile/tracking | Localização em aparelho real (GOLIVE-07) |
| `AC-MVP-012` | Coberto por teste | tracking, bullmq (retenção) | — |
| `AC-MVP-013` | Coberto por teste | reviews | — |
| `AC-MVP-014` | Coberto por teste | points | — |
| `AC-MVP-015` | Coberto por teste | plans, entitlement, billing | — |
| `AC-MVP-016` | Coberto por teste | business-management, business-policies, users, admin | — |
| `AC-MVP-017` | Coberto por teste | admin, credits, points, reviews, promotions, admin-directory | — |
| `AC-MVP-018` | Parcial | check:secrets, media (EXIF/GPS), origin-check, all-exceptions.filter | Revisão formal de segurança (RELEASE-06) |
| `AC-MVP-019` | Pendente | form-kit e telas (semântica) | Avaliação WCAG 2.2 AA com leitor de tela (RELEASE-07, GOLIVE-08) |
| `AC-MVP-020` | Pendente | — | Teste de carga e ensaio de restauração de backup (RELEASE-07, RELEASE-09) |
| `AC-MVP-021` | Parcial | app-events, audit-log, platform | Métricas, alertas e runbooks (RELEASE-08) |
| `AC-MVP-022` | Parcial | structure e build-output de web, admin, site e app | O texto do PRD cita ausência de cobrança automática de assinatura, mas o ADR 0018 aprovou a mensalidade via AbacatePay: reconciliar o PRD |
| `AC-MVP-023` | Pendente | — | Exercícios com suporte e moderação (RELEASE-08) |
| `AC-MVP-024` | Parcial | site/structure, site/build-output, site/site-config | Avaliação visual e de acessibilidade (RELEASE-07) |
| `AC-MVP-025` | Parcial | booking, zoned-time, mobile/agenda, mobile/blocks | Teclado e leitor de tela em uso real (GOLIVE-08) |
| `AC-MVP-026` | Parcial | notifications, bullmq, quiet-hours | Push em aparelho real (TASK-034) |
| `AC-MVP-027` | Parcial | testes de telas de web e app sobre os mesmos contratos | Jornadas ponta a ponta em aparelho (TASK-034) |
| `AC-MVP-028` | Coberto por teste | open-requests, service-requests | — |
| `AC-MVP-029` | Coberto por teste | wave-fairness, open-requests, bullmq | — |
| `AC-MVP-030` | Coberto por teste | open-requests, service-requests, request-attachments | — |
| `AC-MVP-031` | Coberto por teste | no-catalog | — |
| `AC-MVP-032` | Coberto por teste | products, services, booking | — |
| `AC-MVP-033` | Coberto por teste | web/cart, orders, mobile/orders | — |
| `AC-MVP-034` | Parcial | media, media-storage, spaces-object-storage, catalog-photos, entitlement | Space, CDN e purge reais (GOLIVE-05) |
| `AC-MVP-035` | Coberto por teste | discovery, catalog-photos, entitlement, claims | — |
| `AC-MVP-036` | Coberto por teste | ranking, discovery, credits-ranking, community-featured | — |
| `AC-MVP-037` | Coberto por teste | booking, bullmq | — |
| `AC-MVP-038` | Parcial | locations, business-location, location, nearest-neighborhood | GPS em aparelho real (TASK-034) |
| `AC-MVP-039` | Coberto por teste | credits, web/credit-status, mobile/credit-status | — |
| `AC-MVP-040` | Coberto por teste | promotions, mobile/manage-promotions | — |
