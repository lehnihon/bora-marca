---
roadmap_version: 0.1.0
document_status: documentation_complete
implementation_status: not_implemented
current_phase: PHASE-004
current_phase_name: client_foundations
current_task: TASK-004
current_status: in_progress
last_updated: 2026-12-16
status_vocabulary:
  - backlog
  - ready
  - in_progress
  - blocked
  - done
---

# Bora Marca — Roadmap de evolução

## 1. Estado atual e leitura deste documento

A fundação documental, de experiência, o pedido aberto, a política de catálogo/carrinho, o planejamento de mídia/perfil/booking/geodados, a definição de créditos unificados/promoções e a substituição da identidade pela Opção 04 foram concluídos em [TASK-025](tasks/TASK-025-media-profile-booking-geography-planning.md), [TASK-026](tasks/TASK-026-customer-pro-and-quote-credits-planning.md), [TASK-028](tasks/TASK-028-unified-credits-and-promotions-planning.md) e [TASK-030](tasks/TASK-030-brand-identity-option-04.md). [TASK-002](tasks/TASK-002-monorepo-foundation.md) foi concluída com Compose, targets locais e CI verificados; [TASK-003](tasks/TASK-003-database-api-auth-foundation.md) foi concluída com `apps/api`, PostgreSQL/Drizzle, Better Auth e autorização-base verificados em CI; `TASK-004` está `in_progress`, com `packages/brand`, `apps/site`, o shell de `apps/web` (contas e kit de formulários) `apps/admin` (backoffice restrito e papéis administrativos) e a fundação de `apps/mobile` (Expo, SecureStore, ainda sem smoke test em aparelho) entregues; `TASK-021` e `TASK-022` estão `in_progress`, com os núcleos de mídia e de localização. Não existe domínio comercial, integração externa, fila real, cobrança ou funcionalidade disponível a usuários.

Este roadmap descreve uma sequência futura de trabalho. Entregáveis, comandos, caminhos e critérios de saída são planejados; somente a documentação expressamente identificada como existente pode ser tratada como entregue. Todos os targets `make` e comandos de pacote citados permanecem `PLANNED` até que a task responsável os implemente e comprove seu funcionamento.

Fontes normativas:

- [PRD.md](../PRD.md): visão, requisitos, regras, estados e aceite do `MVP`;
- [ARCHITECTURE.md](../ARCHITECTURE.md): arquitetura-alvo, ambientes e quality gates;
- [DATABASE_SCHEMA.md](../DATABASE_SCHEMA.md): entidades, invariantes e retenção planejados;
- [ADRs](adr/README.md): decisões arquiteturais aceitas, ainda não necessariamente implementadas;
- [índice de tasks](tasks/README.md): estado operacional e evidências de cada entrega.

### 1.1 Vocabulário de status

| Status | Significado |
|---|---|
| `backlog` | Ainda não liberada; dependências ou preparação permanecem pendentes. |
| `ready` | Todas as dependências estão `done` e a Definition of Ready foi verificada; o trabalho pode começar. |
| `in_progress` | Há trabalho ativo na workstream, com responsável e registro de progresso. |
| `blocked` | O trabalho está impedido por causa explícita, responsável e próxima ação registrados na task. |
| `done` | A Definition of Done foi atendida e há evidências verificáveis; não significa apenas planejamento concluído quando a task exige implementação. |

## 2. Guardrails de produto e engenharia

Os itens abaixo são **restrições**, não funcionalidades a construir:

1. **Nenhuma publicidade em qualquer lugar:** sem anúncios, campanhas publicitárias, inventário, leilão, espaço patrocinado, segmentação publicitária ou benefício `ad_free`, em qualquer plano ou cidade. Cupons, benefícios de parceiros e campanhas promocionais de terceiros não existem no MVP.
2. **Nenhuma intermediação de pagamentos no `MVP`:** sem gateway, split, custódia, repasse, wallet, cobrança transacional ou armazenamento de instrumentos financeiros. O pagamento local é direto e apenas declarado.
3. **Nenhuma cobrança automática de assinatura no primeiro `MVP`:** concessões são manuais ou promocionais, com vigência e auditoria; não há renovação financeira automática nem dados de pagamento da assinatura.
   - **Créditos de ação unificados:** saldo único por usuário com teto 5 e sem expiração individual. `free` recebe 1 crédito inicial permanente, sem cota mensal, e +1 permanente por nível 2–4, sem substituição; qualquer plano pago ativo (`customer_pro` ou `professional_plus`) concede uma única recarga de +3 por mês-calendário UTC, sem somar planos, limitada ao teto. Cada cotação ou promoção publicada consome 1 crédito; cupons/benefícios de parceiros/early access não existem e créditos não alteram ranking.
4. **Nenhuma conversa interna complexa no `MVP`:** sem chat livre, indicador de digitação ou leitura. Históricos de estado, propostas versionadas e atalho `wa.me` não são conversa interna.
5. **Nenhum rastreamento contínuo:** somente coleta periódica do fornecedor, por sessão elegível e consentida, com polling autenticado, encerramento e retenção curta.
6. **Nenhuma expansão prematura:** Socorro-SP é o piloto; o isolamento por `city_id` existe desde o modelo, mas ativação de novas cidades é `R1+`.
7. **Nenhuma falsa confirmação externa:** abrir `wa.me`, informar pagamento ou registrar localização não comprova mensagem, recebimento financeiro ou execução.

Esses limites derivam principalmente das seções 4, 10, 12 e 13 do [PRD](../PRD.md) e das seções 2 e 5.1 da [arquitetura](../ARCHITECTURE.md).

## 3. Sequência do roadmap

A ordem normativa de priorização é:

1. documentação;
2. monorepo, Make e CI;
3. banco, API e autenticação;
4. site, web, admin, mobile, identidade visual e Bit Form;
5. negócios, catálogo e descoberta;
6. perfis reivindicáveis;
7. notificações e WhatsApp;
8. agendamentos;
9. orçamentos diretos sob demanda;
10. pedidos abertos por categoria e múltiplos orçamentos;
11. pedidos de produtos;
12. avaliações e gamificação;
13. rastreamento com consulta periódica;
14. planos e entitlements;
15. ondas de prioridade temporal do `professional_plus`;
16. mídia/Spaces, geodados e booking instantâneo como capacidades transversais;
17. página pública, visibilidade e ranking orgânico com peso de plano;
18. prontidão para produção.

### 3.1 Tabela de fases e tasks

| Fase e task | Status | Objetivo | Dependências | Escopo principal | Entregáveis planejados | Relação com release | Critério de saída |
|---|---|---|---|---|---|---|---|
| `PHASE-001` · [TASK-001](tasks/TASK-001-documentation-foundation.md) | `done` | Estabelecer a base rastreável de produto, arquitetura, dados e execução. | Nenhuma. | PRD, arquitetura, schema, ADRs, roadmap, changelog, tasks e documentos raiz. | Documentos fundacionais, sistema de tasks e regras de governança. | `Enabler` do `MVP`; não gera release utilizável. | Documentos fundacionais revisados, pendências explícitas e verificação final de consistência concluída; só então `TASK-002` vira `ready`. |
| `PHASE-001B` · [TASK-015](tasks/TASK-015-experience-and-brand-foundation.md) | `done` | Ampliar experiência, marca e regras operacionais antes dos clientes. | `TASK-001`. | `apps/site`, logo, design system, paridade web/mobile, agenda profissional e lembretes. | `BRAND.md`, `DESIGN_SYSTEM.md`, SVGs, ADR 0005 e documentos/tasks reconciliados. | `Enabler` documental; não gera release utilizável. | Assets válidos e requisitos de experiência, agenda e lembretes consistentes em todos os documentos. |
| `PHASE-001C` · [TASK-016](tasks/TASK-016-stacked-logo-redesign.md) | `done` | Substituir a assinatura inicial por uma marca tipográfica vertical. | `TASK-015`. | `Bora` sobre `Marca!`, iniciais maiúsculas, exclamação própria e variantes SVG. | Novos masters vetoriais, revisão renderizada e guias atualizados. | `Enabler` documental; não gera release utilizável. | Composição original inspecionada e referências sem instruções contraditórias. |
| `PHASE-001D` · [TASK-019](tasks/TASK-019-open-quote-request-planning.md) | `done` | Documentar pedido aberto por categoria e ondas de prioridade. | `TASK-015`, `TASK-016`. | Matching, convites, privacidade progressiva, 48h, ondas pagas/gratuitas e contato pós-aceite. | PRD, schema, arquitetura, ADR 0006, design system e tasks 017/018 sincronizados. | `Enabler` documental; não gera release utilizável. | Requisitos, modelo, tarefas e critérios de release sem ambiguidade sobre privacidade ou prioridade. |
| `PHASE-001E` · [TASK-020](tasks/TASK-020-optional-catalog-and-whatsapp-commerce-planning.md) | `done` | Documentar catálogo opcional, preço flexível e carrinho WhatsApp. | `TASK-019`. | Perfil sem catálogo, categorias de orçamento, preços de referência, handoff WhatsApp e pedido interno condicional. | PRD, schema, arquitetura, ADR 0007, design system e tasks 005/008/010/017/014 sincronizados. | `Enabler` documental; não gera release utilizável. | Perfil sem catálogo, preço opcional e carrinho não parecem pedido/pagamento confirmado. |
| `PHASE-001F` · [TASK-025](tasks/TASK-025-media-profile-booking-geography-planning.md) | `done` | Documentar mídia, perfil Pro, booking instantâneo e geolocalização. | `TASK-020`. | Spaces/WebP, visibilidade e ranking, limites de agenda e Haversine/centroides. | ADRs 0008–0011, PRD/schema/arquitetura/design e tasks 021–024/014 sincronizados. | `Enabler` documental; não gera release utilizável. | Regras de mídia, privacidade, ranking, booking e geodados sem contradição. |
| `PHASE-001G` · [TASK-026](tasks/TASK-026-customer-pro-and-quote-credits-planning.md) | `done` | Documentar `customer_pro`, créditos de cotação e remoção de cupons/benefícios/early access (créditos superados por TASK-028). | `TASK-025`. | Plano cliente, créditos de cotação, selo e remoção de cupons/benefícios/early access. | ADR 0012 (depois `Superseded`), PRD/schema/arquitetura/design e tasks 011/013/014/009/017/027 sincronizados. | `Enabler` documental; não gera release utilizável. | Planejamento inicial registrado; saldo unificado e promoções evoluídos em `PHASE-001H`. |
| `PHASE-001H` · [TASK-028](tasks/TASK-028-unified-credits-and-promotions-planning.md) | `done` | Documentar saldo único de créditos e promoções profissionais na home pública. | `TASK-026`. | Saldo único teto 5, +3/mês pago, consumo por cotação/promoção, `promotion_posts`/home pública, moderação posterior e remoção de publicidade paga. | ADR 0013, PRD/schema/arquitetura/design, README/AGENTS, tasks 011/013/014/026/027/029 e changelog sincronizados. | `Enabler` documental; não gera release utilizável. | Créditos unificados, promoções, home pública e remoção de cupons/early access sem contradição. |
| `PHASE-001I` · [TASK-030](tasks/TASK-030-brand-identity-option-04.md) | `done` | Substituir a identidade vigente pela Opção 04 com símbolo e tagline. | `TASK-015`, `TASK-016`. | Símbolo circular azul/verde, check, aperto de mãos, `Bora Marca?`, tagline, masters SVG e novos tokens. | `logo.svg`, `logo-mark.svg`, `logo-monochrome.svg`, guias, design system, task e changelog reconciliados. | `Enabler` documental; não gera release utilizável. | SVGs válidos e acessíveis, renderização revisada, contraste documentado e referências de marca sem contradição. |
| `PHASE-002` · [TASK-002](tasks/TASK-002-monorepo-foundation.md) | `done` | Criar a base reproduzível do monorepo e da automação. | `TASK-001`. | pnpm, Turborepo, TypeScript `strict`, ESM, toolchain fixada, Make, Compose local, CI base e exemplos de ambiente. | Workspaces, lockfile, `Makefile`, `compose.yaml`, CI e documentação de comandos efetivamente ativados. | `Enabler`; sem funcionalidade pública. | Instalação reproduzível, quality gates base e guards locais verde; PostgreSQL é o único Docker local e os comandos documentados correspondem ao que existe. |
| `PHASE-003` · [TASK-003](tasks/TASK-003-database-api-auth-foundation.md) | `done` | Entregar a fundação de dados, API, identidade e autorização. | `TASK-002`. | NestJS 12, Drizzle, PostgreSQL, Better Auth, Zod, Swagger, migrations, seeds e RBAC com ownership. | `apps/api`, contratos-base, schema gerado de auth, migrations, seeds sintéticos e testes de autenticação/autorização. | `Enabler` do `MVP`. | Fluxos `/api/auth/*` e `/api/v1` validados, schema ownership preservado, migrations testadas em PostgreSQL real e acesso cruzado negado. |
| `PHASE-003B` · [TASK-031](tasks/TASK-031-api-layering-and-domain-errors.md) | `done` | Corrigir camadas e erros da fundação da API antes dos próximos domínios. | `TASK-003`. | `DomainError` sem HTTP, services com regras, repositories só de persistência, helpers reutilizáveis e lint de camadas. | Refactor de `apps/api`, ADR 0014, arquitetura, AGENTS e convenções de cliente na `TASK-004`. | `Enabler` técnico; sem mudança funcional. | Testes de integração mantêm status/códigos, lint impede regressão e documentação reconciliada. |
| `PHASE-003C` · [TASK-032](tasks/TASK-032-api-response-envelope.md) | `done` | Padronizar respostas de sucesso e paginação da API antes dos clientes. | `TASK-031`. | Envelope `{ data, meta }`, `meta.page` por cursor, interceptor global e Swagger. | Contratos de envelope, interceptor, ADR 0015 e documentação. | `Enabler` técnico; sem mudança funcional. | Toda resposta de `/api/v1` envelopada, erro e `/api/auth/*` inalterados, testes verdes. |
| `PHASE-013B` · [TASK-033](tasks/TASK-033-plan-billing-abacatepay.md) | `done` | Cobrar a mensalidade dos planos pela AbacatePay. | `TASK-013`. | Checkout hospedado, webhook, preço editável pelo admin. | Testes de webhook, idempotência e preço. |
| `PHASE-014B` · [TASK-034](tasks/TASK-034-go-live-real-accounts-and-e2e.md) | `backlog` | Provar o produto com contas e infraestrutura reais. | `TASK-006`, `TASK-007`, `TASK-013`, `TASK-021`, `TASK-023`, `TASK-024`, `TASK-033`. | Brevo, Meta, Redis/worker, Spaces/CDN, AbacatePay, aparelhos. | Evidências reais por canal. |
| `PHASE-014C` · [TASK-035](tasks/TASK-035-mobile-interface-redesign.md) | `done` | Redesenhar a interface do app. | `TASK-004`. | Base visual, calendário nativo, abas e todas as telas. | Testes do app e capturas no emulador. | `Enabler`; sem função nova. | Jornadas refeitas no emulador e `make validate`. |
| `PHASE-001J` · [TASK-036](tasks/TASK-036-brand-identity-chosen-day.md) | `done` | Substituir a identidade pela opção “Dia escolhido” e aplicá-la às superfícies. | `TASK-004`, `TASK-030`. | Masters, tokens, favicons e ícones do app. | Lint, typecheck, testes, build e revisão visual. |
| `PHASE-001K` · [TASK-037](tasks/TASK-037-site-homepage-redesign.md) | `done` | Redesenhar a homepage do site e corrigir o conteúdo das três funções. | `TASK-004`, `TASK-036`. | Homepage escolhida pelo usuário. | Testes, build e revisão visual. |
| `PHASE-001L` · [TASK-038](tasks/TASK-038-mobile-first-app-layout.md) | `in_progress` | Layout mobile-first com abas e busca organizada no web e no mobile. | `TASK-004`, `TASK-037`. | Layout escolhido aplicado. | Testes, build e revisão visual. |
| `PHASE-001L` · [TASK-039](tasks/TASK-039-unified-catalog-items.md) | `done` | Catálogo com um único item (marcar, orçar ou pedir). | `TASK-005`, `TASK-010`. | Plano aprovado. | Migration, testes e revisão visual. |
| `PHASE-001M` · [TASK-040](tasks/TASK-040-stepped-booking-calendar.md) | `done` | Agendamento em etapas com calendário de dias disponíveis. | `TASK-008`, `TASK-023`. | Plano aprovado. | API, testes e revisão visual. |
| `PHASE-001N` · [TASK-041](tasks/TASK-041-alerts-inbox.md) | `done` | Área de alertas com não lidos no app e na web. | `TASK-007`. | Plano aprovado. | API, testes e revisão visual. |
| `PHASE-001O` · [TASK-042](tasks/TASK-042-expo-push.md) | `blocked` | Push no celular pela Expo. | `TASK-007`. | Plano aprovado. | Sender, app, testes e aparelho. |
| `PHASE-001P` · [TASK-043](tasks/TASK-043-notification-fixes.md) | `done` | Correção dos lembretes. | `TASK-041`. | Plano aprovado. | API e revisão visual. |
| `PHASE-001Q` · [TASK-044](tasks/TASK-044-separate-accounts.md) | `done` | Contas de cliente e de profissional. | `TASK-005`. | Plano aprovado. | API, telas e revisão visual. |
| `PHASE-001R` · [TASK-045](tasks/TASK-045-timed-notices.md) | `done` | Avisos por tempo. | `TASK-043`. | Plano aprovado. | API e revisão visual. |
| `PHASE-001S` · [TASK-046](tasks/TASK-046-toast-skeleton-double-submit.md) | `done` | Toast, skeleton e clique duplo. | `TASK-004`. | Pedido do usuário. | Web, app, admin e testes. |
| `PHASE-001T` · [TASK-047](tasks/TASK-047-professional-rows-and-distance.md) | `done` | Linhas de profissional, distância e ajustes de uso. | `TASK-046`. | Plano aprovado. | API, web, app e testes. |
| `PHASE-001U` · [TASK-048](tasks/TASK-048-simple-hours-and-booking-gaps.md) | `done` | Etapas numeradas, horários simples e brechas da marcação. | `TASK-047`. | Plano aprovado. | API, web, app e testes. |
| `PHASE-001V` · [TASK-049](tasks/TASK-049-one-flow-profile-and-details.md) | `done` | Um fluxo para qualquer item, perfil e detalhes redesenhados. | `TASK-048`. | Plano aprovado. | API, web, app e testes. |
| `PHASE-001W` · [TASK-050](tasks/TASK-050-level-medals-and-plan-screen.md) | `done` | Medalhas dos 5 níveis, destaques na listagem e planos por tipo de conta. | `TASK-049`. | Plano aprovado. | API, web, app e testes. |
| `PHASE-001X` · [TASK-051](tasks/TASK-051-home-promotions-and-location-access.md) | `done` | Home do cliente com promoções em destaque, ícones de nível e localização no acesso. | `TASK-050`. | Plano aprovado. | API, web, app e testes. |
| `PHASE-001Y` · [TASK-052](tasks/TASK-052-professional-screens-reorganization.md) | `done` | Telas do profissional: negócio padrão, menu, configurações e agenda. | `TASK-051`. | Plano aprovado. | Web, app, seed e testes. |
| `PHASE-001Z` · [TASK-053](tasks/TASK-053-business-map-pin.md) | `in_progress` | Endereço do negócio marcado com pin no mapa. | `TASK-052`. | Plano aprovado. | Contrato, API, app, web e testes. |
| `PHASE-001Z` · [TASK-054](tasks/TASK-054-simpler-appointment-flow.md) | `done` | Agenda e detalhe do horário mais simples. | `TASK-053`. | Plano aprovado. | API, app, web e testes. |
| `PHASE-001Z` · [TASK-055](tasks/TASK-055-plan-tiers-business-limit.md) | `done` | Limitar negócios por plano, criar o Profissional Plus 3 e dar créditos mensais ao cliente. | `TASK-054`. | Plano aprovado. | API, app, web e testes. |
| `PHASE-001Z` · [TASK-056](tasks/TASK-056-plan-badge-and-showcase-profile.md) | `done` | Mostrar o plano no próprio perfil e ter um perfil pago de exemplo no seed. | `TASK-055`. | Plano aprovado. | API, app, web e testes. |
| `PHASE-001Z` · [TASK-057](tasks/TASK-057-professional-proposals-sheet.md) | `done` | Responder propostas em um painel e mover as categorias para a configuração do negócio. | `TASK-056`. | Plano aprovado. | API, app, web e testes. |
| `PHASE-001Z` · [TASK-058](tasks/TASK-058-sign-in-redesign-and-google.md) | `in_progress` | Redesenhar entrar e criar conta e oferecer entrada pelo Google. | `TASK-057`. | Plano aprovado. | API, app, web e testes. |
| `PHASE-001Z` · [TASK-059](tasks/TASK-059-buttons-links-and-motion.md) | `done` | Padronizar botões e links, com animação e padrão destrutivo. | `TASK-058`. | Plano aprovado. | API, app, web e testes. |
| `PHASE-004` · [TASK-004](tasks/TASK-004-client-foundations.md) | `done` | Criar quatro superfícies, marca e o padrão de formulários. | `TASK-003`, `TASK-015`, `TASK-016`, `TASK-030`. | Next.js 16 site/web/admin independentes, Expo, `packages/brand`, clientes Better Auth, Tailwind v4, shadcn/Base UI e Bit Form com Zod/`422`. | `apps/site`, `apps/web`, `apps/admin`, `apps/mobile`, `packages/brand`, homepage static-first/SEO, shells, autenticação e testes de formulário/visual. | `Enabler`; telas fundacionais e site público, sem catálogo completo. | Builds/testes passam; sessões/deep links são seguros; site atende `AC-MVP-024`, paridade fundacional é verificada, `app/` contém só rotas, erros `422` chegam aos campos e QA visual/WCAG é registrado. |
| `PHASE-004B` · [TASK-021](tasks/TASK-021-media-pipeline.md) | `done` | Implementar pipeline central de mídia e Spaces. | `TASK-002`, `TASK-003`, `TASK-025`. | Upload direto, WebP/Sharp, variantes, retenção, autorização, CDN/revogação e expo-image. | Módulo `media`, adapter Spaces/local, worker, migrations e testes de segurança/mídia. | `Enabler` do `MVP`. | Nenhum binário não processado fica público; EXIF removido; retenção/revogação comprovadas. |
| `PHASE-004C` · [TASK-022](tasks/TASK-022-location-capture-and-proximity.md) | `done` | Implementar captura de localização e distância aproximada. | `TASK-002`, `TASK-003`, `TASK-025`. | Bairros/centroides, CEP/GPS/pin, precisão, Haversine, privacidade e score neutro. | `neighborhoods`, `GeocodingPort`, cadastro e testes geográficos. | `Enabler` do `MVP`. | Distância local sem API paga, coordenadas protegidas e cobertura validada. |
| `PHASE-005` · [TASK-005](tasks/TASK-005-business-catalog-discovery.md) | `done` | Disponibilizar oferta local e descoberta isolada por cidade. | `TASK-003`, `TASK-004`, `TASK-020`, `TASK-021`, `TASK-022`. | Negócios, locations, memberships, capabilities, categorias de orçamento, catálogo opcional, preços de referência, mídia, disponibilidade e busca. | Módulos `businesses`/`catalog`, telas públicas/gestão, migrations, seeds e testes de descoberta. | Funcionalidade `MVP`; base dos três fluxos e de perfis sem catálogo. | Socorro-SP e cidade sintética isolam; perfil sem itens recebe orçamento/WhatsApp; publicação, preços e ranking obedecem às regras. |
| `PHASE-006` · [TASK-006](tasks/TASK-006-claimable-profiles.md) | `done` | Permitir reivindicação segura, correção e oposição de perfis. | `TASK-005`, `TASK-021`. | OTP, verificação por contato comercial, revisão manual, ownership transacional, `opt_out`, supressão e auditoria. | Módulo `claims`, fluxos web/admin, tabelas de verificação/privacidade e testes de abuso e concorrência. | Funcionalidade `MVP`; ativa oferta administrada. | OTP expira e não vaza, limites são aplicados, aprovação é idempotente e `opt_out` despublica e impede reimportação conforme regras. |
| `PHASE-007` · [TASK-007](tasks/TASK-007-notifications-whatsapp.md) | `done` | Criar comunicação transacional confiável e coordenação externa sem falsa confirmação. | `TASK-005`, `TASK-006`. | Outbox, deliveries, preferências, offsets/quiet hours e agendamento genérico, push/email, `inline` local, BullMQ/Redis real fora do local e `wa.me`. | Módulo `notifications`, worker, adapters, templates, primitives de lembretes, inspeção e testes de idempotência/retry/isolamento/cancelamento. | Funcionalidade `MVP`; habilita eventos seguintes e o comportamento específico de lembretes de `TASK-008`. | Deduplicação/degradação e cancelamento sem `sent` são comprovados; retries, isolamento e inspeção usam Redis/BullMQ real; `wa.me` não altera estado nem indica envio/leitura. |
| `PHASE-008` · [TASK-008](tasks/TASK-008-scheduled-bookings.md) | `done` | Implementar reservas, agenda profissional e lembretes. | `TASK-005`, `TASK-007`, `TASK-020`, `TASK-025`. | Disponibilidade, conflito, fluxo manual opcional, reagendamento/reatribuição, snapshots de preço referência, estados, agenda, filtros/bloqueios e lembretes; booking instantâneo/limites ficam em `TASK-023`. | Módulo `scheduling`, agenda web/mobile, ciclo de lembretes e testes temporais/visuais. | Fluxo `MVP`; cobre `AC-MVP-025`, `AC-MVP-026` e preço de `AC-MVP-032`. | Sem double booking; preço `on_request` não bloqueia reserva; agenda respeita permissões/timezone; lembretes são deduplicados/revalidados. |
| `PHASE-008B` · [TASK-023](tasks/TASK-023-instant-booking-and-limits.md) | `done` | Implementar reserva instantânea e limites antiabuso. | `TASK-004`, `TASK-008`, `TASK-025`. | `confirmed` imediato sem aprovação, limite 1 por profissional/3 global com `ends_at > now`, cancelar/rebook, rate limit e share WhatsApp. | Módulo scheduling, UI, jobs/limites, auditoria e testes de concorrência. | Fluxo `MVP`; cobre `AC-MVP-037`. | Reserve atômica confirmada, limite temporal correto, passado sem baixa não bloqueia e share não muda estado. |
| `PHASE-009` · [TASK-009](tasks/TASK-009-on-demand-quotes.md) | `done` | Implementar solicitação direta a um fornecedor e proposta versionada. | `TASK-005`, `TASK-007`, `TASK-020`, `TASK-021`, `TASK-022`, `TASK-026`, `TASK-028`. | Briefing textual, anexos privados, quotes imutáveis, aceite único, validade, estados e pagamento direto declarativo; submissão consome 1 crédito de ação via TASK-027. | Módulos `service-requests`/`quotes`, telas, storage de anexos e testes de aceite concorrente. | Fluxo `MVP`; origem elegível para reputação e tracking. | Apenas uma versão válida é aceita, snapshots permanecem imutáveis e limites de mídia/autorização são respeitados. |
| `PHASE-009B` · [TASK-017](tasks/TASK-017-open-category-quote-requests.md) | `done` | Implementar pedido aberto por categoria e múltiplos orçamentos. | `TASK-005`, `TASK-007`, `TASK-009`, `TASK-019`, `TASK-020`, `TASK-021`, `TASK-022`, `TASK-026`, `TASK-028`. | Matching de todos os elegíveis, convites, inbox, privacidade progressiva, 48h e aceite único; pedido aberto consome 1 crédito de ação via TASK-027. | Módulos de requests/quotes/notificações, migrations, telas web/mobile/admin e testes de fan-out/privacidade. | Fluxo `MVP`; entrega a base de `AC-MVP-028`/`029`, mas só fecha a experiência completa com `TASK-018` e não deve ser liberado sem ela. | Elegibilidade e convites são idempotentes; dados privados só são liberados após aceite; múltiplos orçamentos convergem para um único aceite. |
| `PHASE-010` · [TASK-010](tasks/TASK-010-product-orders.md) | `done` | Implementar carrinho WhatsApp-first e pedidos internos condicionais. | `TASK-005`, `TASK-007`, `TASK-020`. | Fornecedor único, handoff, prévia/cópia, opções, preços calculáveis, antecedência, capacidade, fulfillment, estados e pagamento direto. | Módulo `orders`, builder WhatsApp, telas, snapshots e testes de cálculo/estado. | Fluxo `MVP`; sem processamento financeiro. | Handoff não cria order/review/pontos; pedido interno só surge com total calculável e segue estados/snapshots. |
| `PHASE-011` · [TASK-011](tasks/TASK-011-reviews-gamification.md) | `done` | Construir reputação elegível e recorrência sem fraude. | `TASK-008`, `TASK-009`, `TASK-010`, `TASK-026`, `TASK-028`. | Reviews pós-conclusão, revisões, moderação, agregados, ledger de pontos, níveis com `credit_bonus` (+1 crédito permanente de ação por nível), badges, grants temporários de fornecedor e evento de level-up; sem cupons/campanhas de parceiros. | Módulos `reviews`/`gamification`, admin, jobs idempotentes e testes de elegibilidade/estorno/grants. | Funcionalidade `MVP`; apoia confiança e retenção. | Só origem real `completed` é elegível, reprocessamento não duplica crédito, reversão cria lançamento compensatório auditável e capacidades temporárias preservam vigência e idempotência. |
| `PHASE-012` · [TASK-012](tasks/TASK-012-real-time-tracking.md) | `done` | Implementar acompanhamento temporário e consentido de deslocamento. | `TASK-008`, `TASK-009`, `TASK-010`. | Consentimento/revogação por sessão, `on_the_way`, ingestão periódica, polling com `last_point_at`, autorização, expiração e retenção para as três origens. | Módulo `tracking`, coleta mobile, consulta web/mobile, jobs e testes de privacidade/retenção. | Funcionalidade `MVP`; “real-time” significa atualização periódica, não WebSocket. | Nenhum ponto existe antes do consentimento; revogação em `inactive`/`active` gera `cancelled` e interrompe imediatamente a ingestão; acesso remanescente dura no máximo 15 minutos e retenção é cumprida. |
| `PHASE-013` · [TASK-013](tasks/TASK-013-subscriptions-entitlements.md) | `done` | Aplicar planos gratuitos/manuais e benefícios sem billing automático. | `TASK-011`, `TASK-025`, `TASK-026`, `TASK-028`. | `free`, `professional_plus`, `customer_pro`, concessões auditadas, limites, expiração, assinatura/período, `monthly_credit_quota = 3` nos planos pagos, recarga única +3/mês UTC, selo no perfil, página pública/`search_ranking_weight`, `quote_lead_early_access_minutes`; sem cupons/campanhas de parceiros/early access. | Módulo `subscriptions`, admin de concessões/validade, enforcement nos módulos e testes de vigência/recarga/selo. | Funcionalidade `MVP`; sustentabilidade sem cobrança automática. | O essencial permanece gratuito, direitos expiram sem apagar histórico, créditos não expiram individualmente e nenhum fluxo cria cobrança, anúncio, cupom, early access, posicionamento pago ou verificação comprada. |
| `PHASE-013B` · [TASK-018](tasks/TASK-018-priority-quote-waves.md) | `done` | Aplicar prioridade temporal de 6h ao pedido aberto. | `TASK-013`, `TASK-017`, `TASK-019`. | `professional_plus` na primeira onda, demais em `t0+6h`, fallback imediato sem prioritário e transparência sem ranking. | Classificação de convites, jobs atrasados, testes de concorrência e UI de transparência. | Fluxo `MVP`; cobre `AC-MVP-030` junto de `TASK-017`. | Plano ativo na criação recebe imediatamente; gratuitos recebem após 6h se o pedido seguir aberto; sem prioritário, todos recebem imediatamente. |
| `PHASE-013C` · [TASK-024](tasks/TASK-024-professional-public-profile-and-visibility.md) | `done` | Implementar página pública Pro, visibilidade e ranking. | `TASK-005`, `TASK-006`, `TASK-013`, `TASK-021`, `TASK-022`, `TASK-023`, `TASK-025`. | Página/link Pro, unclaimed mínimo, acesso por login, peso +25%, SEO, mídia pública/revogação e booking logado. | Módulo profiles/search, páginas, UI, integração Spaces/booking e testes de visibilidade/ranking. | Fluxo `MVP`; cobre `AC-MVP-035`/`036`. | Visitante só vê Pro/unclaimed; logado vê todos; peso só após filtros; expiração revoga página/mídia. |
| `PHASE-013D` · [TASK-027](tasks/TASK-027-quote-credit-quota-and-counter.md) | `done` | Implementar saldo único de créditos de ação e contador. | `TASK-009`, `TASK-011`, `TASK-013`, `TASK-017`, `TASK-026`, `TASK-028`. | Lotes `free_initial`/`level_up`/`paid_monthly`, recarga +3/mês UTC com teto 5, consumo atômico por cotação/promoção, contador/barra único `X/5`, saldo existente e ajuste auditado. | Módulo `credits`, integração requests/planos/níveis/promoções, UI web/mobile e testes de concorrência/idempotência. | Fluxo `MVP`; cobre `AC-MVP-039`. | Sem saldo acima de 5, recarga duplicada ou crédito sem ação; free inicial/níveis e plano pago +3/mês funcionam sem efeito em ranking. |
| `PHASE-013E` · [TASK-029](tasks/TASK-029-professional-promotions-and-public-home.md) | `done` | Implementar promoções profissionais e home pública. | `TASK-005`, `TASK-006`, `TASK-011`, `TASK-013`, `TASK-021`, `TASK-024`, `TASK-027`, `TASK-028`. | `promotion_posts`/`promotion_reports`, serviço/produto/custom, publicação sem aprovação/push, duração 7/30, 5 ativas/perfil, home pública igualitária paga/gratuita sem boost, card de perfil gratuito com login e moderação posterior. | Módulo `promotions`, UI de publicação/gestão, home pública, admin/moderação e testes de visibilidade/limite/acessibilidade. | Fluxo `MVP`; cobre `AC-MVP-040`. | Promoção publica consumindo 1 crédito, respeita limite/duração, home sem publicidade paga/boost, perfil gratuito protegido por login e moderação auditada. |
| `PHASE-014` · [TASK-014](tasks/TASK-014-production-readiness.md) | `backlog` | Validar a release integrada e a operação do piloto. | `TASK-001` a `TASK-013`, `TASK-015` a `TASK-030`. | Stack production-like com site, pedidos abertos/ondas, catálogo/carrinho, mídia Spaces, perfil público/ranking, booking instantâneo, geodados, saldo único de créditos/Cliente Pro, promoções/home pública, `make prod`, filas reais, segurança/LGPD, acessibilidade, revisão visual e backups. | Dockerfiles, `compose.prod.yaml`, runbooks, evidências de restore/fan-out/QA visual e go/no-go. | `Release gate` do `MVP` em Socorro-SP; não inclui deploy remoto. | Todos os `AC-MVP-001`–`040` aplicáveis têm evidência, incidentes críticos estão resolvidos e a aceitação é formal; provedor remoto indeciso. |

### 3.2 Dependências e paralelismo

- O encadeamento `TASK-001 -> TASK-002 -> TASK-003 -> TASK-004` é obrigatório; `TASK-015`, `TASK-016` e `TASK-030` são dependências documentais adicionais de `TASK-004`, sem bloquear o início de `TASK-002` ou `TASK-003`.
- `TASK-005` consolida backend e clientes antes de qualquer contratação.
- `TASK-007` inclui `TASK-006` como dependência, além da sugestão mínima `TASK-005`, porque sua matriz deve integrar `claim.approved`, `claim.rejected` e o tratamento exclusivo de `claim.verification_requested` sem duplicar OTP. Isso impede trabalho paralelo concorrente entre claims e a integração de suas notificações.
- `TASK-008`, `TASK-009` e `TASK-010` podem trabalhar em paralelo **somente** depois de `TASK-005` e `TASK-007` estarem `done`, em workstreams separadas e com contratos/migrations compartilhados congelados. `TASK-007` fornece primitives genéricos de notificação/agendamento; somente `TASK-008` implementa destinatários e ciclo de vida de lembretes de appointment, evitando dupla propriedade. Mudanças comuns são coordenadas e integradas em sequência.
- `TASK-012` inclui `TASK-008` como dependência, além de `TASK-009` e `TASK-010`, porque `tracking_sessions` admite exatamente uma origem entre appointment, service request e order, e o PRD prevê `on_the_way` nos três contextos. Excluir appointment deixaria a entrega incompleta.
- `TASK-021` (mídia/Spaces), `TASK-022` (localização/distância) e `TASK-023` (booking instantâneo/limites) dependem de `TASK-003`/`TASK-004` e da documentação de `TASK-025`; `TASK-024` consome `TASK-013`, `TASK-021`, `TASK-022` e `TASK-023` para página pública/ranking. Nenhuma delas substitui a agenda base de `TASK-008` nem o catálogo de `TASK-005`.
- Mídia e localização são capacidades transversais a `TASK-005`, `TASK-006`, `TASK-009` e `TASK-017`; essas tasks devem ser liberadas somente com os contratos de `TASK-021`/`TASK-022` concluídos. Booking instantâneo (`TASK-023`) complementa `TASK-008` e antecede a integração pública em `TASK-024`.
- `TASK-017` depende de `TASK-009` e da documentação de `TASK-019`; `TASK-018` depende de `TASK-013` e `TASK-017`. Nenhuma das duas pode ser liberada ao piloto sem `TASK-017` e `TASK-018` concluídas.
- `TASK-005`, `TASK-008`, `TASK-009`, `TASK-010` e `TASK-017` dependem da documentação de `TASK-020`; a política de preço/catálogo/carrinho deve estar concluída antes da implementação dessas frentes.
- `TASK-028` é a documentação do saldo único de créditos e promoções (ADR 0013 substitui o modelo de créditos do ADR 0012); `TASK-027` depende de `TASK-009`, `TASK-011`, `TASK-013`, `TASK-017` e `TASK-028` para implementar o motor de créditos/contador; `TASK-029` depende de `TASK-005`, `TASK-006`, `TASK-021`, `TASK-024`, `TASK-027` e `TASK-028` para promoções/home. `TASK-009`/`TASK-017` entregam requests e têm a submissão integrada ao consumo em `TASK-027`; `TASK-013` expõe `monthly_credit_quota = 3` e selo; `TASK-011` emite level-up para o crédito permanente. A liberação de release só ocorre com `TASK-027`/`TASK-029` concluídas.
- As demais tasks seguem a ordem do roadmap. Independência teórica não autoriza paralelismo quando houver migração, contrato, módulo ou operação compartilhada sem dono definido.

## 4. Definition of Ready

Uma task só muda de `backlog` para `ready` quando todos os itens aplicáveis forem verdadeiros:

- [ ] `DOR-01` — Todas as dependências declaradas estão `done`, com evidências verificadas.
- [ ] `DOR-02` — Requisitos e critérios de aceite estão ligados a IDs/seções do PRD e, quando cabível, a schema e ADRs.
- [ ] `DOR-03` — Escopo, não escopo, workstream, responsável e limites de arquivos/módulos estão claros.
- [ ] `DOR-04` — Contratos, estados, autorização, privacidade, migrations e impacto em clientes foram analisados antes da implementação.
- [ ] `DOR-05` — Dependências externas e fornecedores necessários foram escolhidos por decisão própria ou substituídos por adapters/doubles explicitamente suficientes para a fase.
- [ ] `DOR-06` — Riscos e bloqueios não possuem alternativa ambígua; qualquer exceção está registrada.
- [ ] `DOR-07` — Comandos de validação planejados são executáveis no ambiente previsto ou possuem pré-requisitos claramente delimitados.
- [ ] `DOR-08` — Não existe outra task `in_progress` na mesma workstream.

Os checkboxes acima descrevem o ritual de avaliação; não representam o estado atual de nenhuma task futura.

## 5. Definition of Done

Uma task só muda para `done` quando:

- [ ] `DOD-01` — Todos os passos aplicáveis foram concluídos e cada critério de aceite possui evidência reproduzível.
- [ ] `DOD-02` — Builds, lint, typecheck e testes aplicáveis passam na toolchain fixada; comandos usados estão registrados.
- [ ] `DOD-03` — Autorização por recurso, idempotência, máquinas de estado, privacidade e constraints foram testadas conforme o risco.
- [ ] `DOD-04` — Testes de comportamento distribuído usam PostgreSQL e Redis/BullMQ reais em CI; `inline` não foi aceito como prova dessas propriedades.
- [ ] `DOD-05` — PRD, arquitetura, schema, ADRs, documentos de comando e roadmap foram reconciliados quando afetados, sem reescrever decisões históricas.
- [ ] `DOD-06` — O índice de tasks e o roadmap exibem o mesmo status; o progress log registra evidências e pendências.
- [ ] `DOD-07` — Mudanças significativas foram adicionadas ao `CHANGELOG`; marcações rotineiras de checkbox não viraram ruído no histórico.
- [ ] `DOD-08` — Não há funcionalidade futura apresentada como implementada nem segredo, dado real ou artefato destrutivo introduzido.

Uma task de documentação usa evidências documentais; uma task de implementação não pode ser fechada apenas porque seu planejamento foi detalhado.

## 6. Controle de mudanças

1. **Requisito de produto:** alterar comportamento, estado, política de privacidade, gratuidade ou ausência de publicidade exige revisão explícita do PRD, novo ID quando necessário e atualização da rastreabilidade. IDs removidos não são reutilizados.
2. **Decisão arquitetural:** substituir uma decisão aceita exige novo ADR, transição histórica para `Superseded` quando aplicável e reconciliação da arquitetura. Não se altera o passado para parecer que outra decisão existiu.
3. **Modelo de dados:** mudança física exige migration revisada, teste em PostgreSQL real, compatibilidade expand/contract quando houver rollout e preservação do ownership do Better Auth.
4. **Escopo de task:** mudança relevante registra motivo, impacto em dependências e data no progress log. Se alterar o objetivo ou critério de saída, roadmap e índice são atualizados na mesma revisão.
5. **Dependências:** uma nova dependência deve refletir necessidade real de artefato ou contrato, não apenas a posição visual na tabela. Ajustes exigem justificativa no roadmap.
6. **Release:** `R1+` não é promovido silenciosamente ao `MVP`. Publicidade, intermediação de pagamentos, billing automático e chat complexo não entram por conveniência técnica.
7. **Pagamento direto canônico:** todas as migrations e contracts dos engajamentos devem usar o mesmo enum `direct_payment_method` com exatamente `pix`, `cash`, `provider_card_machine` e `other_direct`, sem dados de gateway, preservando o aceite `AC-MVP-008`.

## 7. Regras de atualização da documentação

- Atualizar o arquivo da task sempre que status, bloqueio, escopo, decisão ou evidência mudar.
- Atualizar [docs/tasks/README.md](tasks/README.md) e a tabela deste roadmap na mesma alteração de status.
- Não mover arquivos para pastas de status; o caminho de uma task permanece estável.
- Acrescentar entradas datadas ao progress log sem apagar bloqueios ou decisões anteriores relevantes.
- Manter `implementation_status` distinto do status de trabalho: uma task `done` de documentação não transforma o produto em implementado.
- Ativar documentação de comandos somente quando os artefatos existirem e os comandos tiverem sido executados com sucesso.
- Relacionar mudanças duráveis aos ADRs e mudanças significativas ao [CHANGELOG](CHANGELOG.md); progresso miúdo permanece na task.
- Marcar `TASK-002` como `ready` somente após a verificação final e o fechamento de `TASK-001`; demais tasks seguem suas dependências e a Definition of Ready.

## 8. Rastreabilidade

A matriz abaixo e o frontmatter `requirements` de cada task inventariam requisitos **primários e não exaustivos**. Os corpos das tasks podem referenciar requisitos adicionais `FR-*`, `NFR-*`, `BR-*`, `DEP-*`, `RISK-*`, `AC-MVP-*` ou `JOURNEY-*` necessários ao escopo; as listas não precisam ser idênticas, desde que as referências permaneçam explícitas e verificáveis.

| Task | PRD: seções e IDs principais | Arquitetura/schema/ADRs relacionados |
|---|---|---|
| `TASK-001` | Seções 18.1 e 20; `DEP-DOCS-001`. | Todos os documentos-base e ADR 0001–0004. |
| `TASK-002` | Seção 18; `RISK-SCOPE-001`, `NFR-RELIABILITY-002`. | Arquitetura 3, 6, 7 e 14; ADR 0001 e 0002. |
| `TASK-003` | Seções 5.2 e 9.1; `FR-ACCOUNT-001`–`004`, `NFR-SECURITY-001`–`003`. | Arquitetura 4.1, 8, 11 e 13; schema 2 e 4.1; ADR 0004. |
| `TASK-004` | Seções 9.1, 9.15, 9.16 e 19; `FR-ACCOUNT-001`–`004`, `FR-CLIENT-001`/`002`, `FR-SITE-001`–`006`, `AC-MVP-024`/`027`. | Arquitetura 4.2–4.9, 8, 9 e 14; ADR 0001, 0003, 0004 e 0005; BRAND/DESIGN_SYSTEM. |
| `TASK-005` | Seções 2.4, 8, 9.2 e 9.18–9.19; `FR-CATALOG-001`–`011`, `FR-CONTACT-006`, `FR-SEARCH-001`–`004`, `FR-LOCATION-001`–`006`, `BR-CATALOG-001`, `BR-PRICE-001`, `BR-RANKING-001`, `BR-LOCATION-001`, `AC-MVP-031`/`032`. | Arquitetura 5, 5.2–5.5, 10.5, 10.6 e 11; schema 4.2–4.5, 4.12 e 7.1; ADR 0007, 0008, 0009 e 0010; tasks 021/022/024. |
| `TASK-006` | Seções 8 e 9.6; `FR-CLAIM-001`–`010`, `FR-ADMIN-002`/`003`/`010`, `FR-MEDIA-006`, `NFR-SECURITY-004`/`005`. | Arquitetura 5.2, 10.2 e 12; schema 4.2, 4.3, 4.13, 8.1 e 9; ADR 0008. |
| `TASK-007` | Seções 8, 9.4, 9.8, 9.9 e 14; `FR-CONTACT-001`–`004`, `FR-NOTIFICATION-001`–`015`, limitado aos primitives genéricos de lembretes/opportunity. | Arquitetura 6, 10.1 e 10.4; schema 4.1, 4.8, 5.6 e 8.8; ADR 0002; comportamento específico em `TASK-008`/`TASK-017`/`TASK-018`. |
| `TASK-008` | Seções 9.2, 9.3, 9.7, 9.9, 11.1, 13, 14 e 19; `FR-BOOKING-001`–`014`, `FR-CATALOG-011`, `FR-NOTIFICATION-009`–`015`, `FR-PAYMENT-001`–`005`, `AC-MVP-025`/`026`/`032`. | Arquitetura 10, 11 e 14; schema 4.1, 4.4, 4.5, 4.8, 8.2 e 10.3; ADR 0002/0003/0005/0007; DESIGN_SYSTEM. |
| `TASK-009` | Seções 9.2, 9.4, 9.7, 9.17 e 11.2; `FR-REQUEST-001`–`006`/`014`/`015`, `FR-MEDIA-003`/`005`/`006`, `FR-LOCATION-004`/`005`, `FR-CATALOG-010`, `FR-PAYMENT-001`–`005`. | Arquitetura 5.2, 5.3, 5.5, 5.7 e 12; schema 4.2, 4.3, 4.6, 8.3 e 10.3; ADR 0007/0008/0010/0013; tasks 021/022/027/028. |
| `TASK-010` | Seções 8, 9.2, 9.5, 11.3 e 19; `FR-ORDER-001`–`010`, `FR-CATALOG-004`/`011`, `FR-CONTACT-006`, `FR-PAYMENT-001`–`005`, `AC-MVP-033`. | Arquitetura 10.5, 11 e 14; schema 4.4, 4.7, 8.4 e 10.3; ADR 0007; DESIGN_SYSTEM. |
| `TASK-011` | Seções 9.11, 9.12, 9.18 e 12; `FR-REVIEW-001`–`008`, `FR-GAMIFICATION-001`–`008`, `FR-REQUEST-014`, `FR-ADMIN-004`/`005`/`007`, `FR-SEARCH-002`, `BR-RANKING-001`, `AC-MVP-036`/`039`. | Schema 4.10, 4.11, 8.5 e 8.6; arquitetura 5.4, 5.7, 12 e 14; ADR 0009/0013; tasks 027/028. |
| `TASK-012` | Seções 9.10 e 11.5; `FR-TRACKING-001`–`009`, `FR-ADMIN-009`, `NFR-LGPD-004`. | Arquitetura 10.3 e 12; schema 4.9, 5.5, 8.7 e 9.2. |
| `TASK-013` | Seções 9.4, 9.13, 9.18, 9.20 e 12.3; `FR-SUBSCRIPTION-001`–`007`, `FR-REQUEST-009`/`013`/`014`, `FR-PROMOTION-003`, `FR-PROFILE-001`, `FR-PROFILE-004`/`005`, `BR-RANKING-001`, `BR-QUOTA-001`, `BR-BENEFIT-002`, `BR-OPPORTUNITY-001`/`002`, `AC-MVP-039`. | Schema 4.12 e 5.7; arquitetura 5, 5.4, 5.7, 12 e 14; ADR 0006/0009/0013; tasks 021/024/027/028/029. |
| `TASK-014` | Seção 19; `AC-MVP-001`–`040` e todos os NFRs aplicáveis. | Arquitetura 6, 7, 12–15; schema 9 e 10; ADR 0002/0004/0005/0006/0007/0008/0009/0010/0011/0013; BRAND/DESIGN_SYSTEM; tasks 021–030. |
| `TASK-015` | Seções 9.3, 9.9, 9.15, 9.16 e 19; `FR-BOOKING-009`–`013`, `FR-NOTIFICATION-009`–`015`, `FR-CLIENT-001`/`002`, `FR-SITE-001`–`006`, `AC-MVP-024`–`027`. | ADR 0005; `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/brand/`; arquitetura/schema de agenda e notificações. |
| `TASK-016` | `DEP-DOCS-001`; refinamento visual da assinatura, sem novos requisitos funcionais. | `docs/BRAND.md`, `docs/brand/README.md`, lockup vertical e monograma `B!` em `docs/brand/`. |
| `TASK-017` | Seções 9.2, 9.4, 9.8, 9.17, 9.19, 11.2, 13.1 e 19; `FR-REQUEST-007`–`012`/`014`/`015`, `FR-MEDIA-003`/`005`/`006`, `FR-LOCATION-004`/`005`, `FR-CATALOG-010`, `FR-CONTACT-005`, `BR-CATALOG-001`, `AC-MVP-028`/`029`/`031`. | Arquitetura 5.2, 5.3, 5.5, 5.7, 8.4, 10.4, 12.2 e 14; schema 4.2, 4.3, 4.6, 5.3, 7, 8.3, 9 e 10.3; ADR 0006/0007/0008/0010/0013; DESIGN_SYSTEM 6.5/6.6/6.7/6.9/6.10. |
| `TASK-018` | Seções 9.4, 9.13, 12.3, 14 e 19; `FR-REQUEST-009`/`013`, `FR-SUBSCRIPTION-004`/`006`, `BR-OPPORTUNITY-001`/`002`, `AC-MVP-030`. | Arquitetura 5.3, 10.1, 10.4 e 14; schema 4.6, 4.12 e 8.3; ADR 0006; DESIGN_SYSTEM 6.5. |
| `TASK-019` | Seções 9.4, 9.13, 11.2 e 19; `FR-REQUEST-007`–`013`, `FR-CONTACT-005`, `BR-OPPORTUNITY-001`–`003`, `AC-MVP-028`–`030`. | ADR 0006; PRD/schema/arquitetura/design; tasks 017/018. |
| `TASK-020` | Seções 2.4, 9.2, 9.5, 13.1 e 19; `FR-CATALOG-010`/`011`, `FR-ORDER-009`/`010`, `FR-CONTACT-006`, `FR-BOOKING-014`, `BR-CATALOG-001`, `BR-PRICE-001`, `BR-CART-001`, `AC-MVP-031`–`033`. | ADR 0007; PRD/schema/arquitetura/design; tasks 005/008/010/017/014. |
| `TASK-021` | Seções 9.17 e 19; `FR-MEDIA-001`–`008`, `BR-MEDIA-001`/`002`, `AC-MVP-034`. | Arquitetura 5.2, 6, 10.6, 12 e 14; schema 4.3, 7.3 e 9; ADR 0008. |
| `TASK-022` | Seções 9.19 e 19; `FR-LOCATION-001`–`006`, `BR-LOCATION-001`, `AC-MVP-038`. | Arquitetura 5.5, 10.6, 12.2 e 14; schema 4.2, 4.6 e 7; ADR 0010. |
| `TASK-023` | Seções 9.3 e 19; `FR-BOOKING-003`/`004`/`015`–`017`, `FR-CONTACT-007`, `BR-BOOKING-001`, `AC-MVP-037`. | Arquitetura 5.6, 10.6, 12 e 14; schema 4.5, 5.2, 7, 8.2 e 9; ADR 0011. |
| `TASK-024` | Seções 9.13, 9.18 e 19; `FR-PROFILE-001`–`005`, `FR-SEARCH-001`–`004`, `FR-SUBSCRIPTION-004`/`006`, `BR-RANKING-001`, `BR-PROFILE-001`, `AC-MVP-035`/`036`. | Arquitetura 5.2, 5.4, 10.6, 14 e 15; schema 4.12, 7.1 e 9; ADR 0008/0009/0011; DESIGN_SYSTEM 6.8/6.9. |
| `TASK-025` | Seções 9.3, 9.17–9.19 e 19; `FR-MEDIA-001`, `FR-PROFILE-001`, `FR-BOOKING-015`, `FR-LOCATION-001`, `AC-MVP-034`–`038`. | ADR 0008–0011; PRD/schema/arquitetura/design; tasks 021–024. |
| `TASK-026` | Seções 8, 9.4, 9.13, 10, 12.2/12.3 e 19; `FR-REQUEST-014`/`015`, `FR-SUBSCRIPTION-005`, `FR-GAMIFICATION-005`, `BR-QUOTA-001`, `AC-MVP-039`. | ADR 0012 (Superseded pelo 0013); PRD/schema/arquitetura/design históricos; tasks 011/013/014/009/017/027. |
| `TASK-027` | Seções 9.4, 9.11, 9.13, 9.20, 12.2/12.3 e 19; `FR-REQUEST-014`/`015`, `FR-SUBSCRIPTION-004`/`005`, `FR-GAMIFICATION-005`, `FR-PROMOTION-003`, `BR-QUOTA-001`, `AC-MVP-039`. | Arquitetura 5.7, 5.8, 10.6 e 14; schema 4.6/4.11/4.12/4.14/7.3/8.6/10.3; ADR 0013; DESIGN_SYSTEM 6.10/6.11. |
| `TASK-028` | Seções 8, 9.4, 9.13, 9.20, 10, 12.2/12.3 e 19; `FR-REQUEST-014`/`015`, `FR-PROMOTION-001`–`008`, `FR-SUBSCRIPTION-004`/`005`, `FR-GAMIFICATION-005`, `BR-QUOTA-001`, `BR-PROMOTION-001`, `AC-MVP-039`/`040`. | ADR 0013; PRD/schema/arquitetura/design; tasks 011/013/014/026/027/029. |
| `TASK-029` | Seções 8, 9.18, 9.20, 10, 17 e 19; `FR-PROMOTION-001`–`008`, `FR-PROFILE-002`, `FR-ADMIN-011`, `BR-PROMOTION-001`, `BR-QUOTA-001`, `AC-MVP-040`. | Arquitetura 5.7, 5.8, 10.6 e 14; schema 4.14/5.8/7.3/8.6/10.3; ADR 0013; DESIGN_SYSTEM 6.10/6.11. |
| `TASK-030` | `DEP-DOCS-001`; substituição de identidade visual, sem novos requisitos funcionais. | `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/brand/README.md` e masters da Opção 04 em `docs/brand/`. |
| `TASK-031` | Refactor técnico sem novos requisitos funcionais; `NFR-SECURITY-001`. | Arquitetura 4.1 e 11.3; ADR 0014. |
| `TASK-032` | Contrato técnico sem novos requisitos funcionais. | Arquitetura 9.3 e 11.3; ADR 0015. |

`FR-TRACKING-010`, `FR-SUBSCRIPTION-008` e `FR-CATALOG-009` permanecem `R1+`, salvo mudança controlada de produto; não são critérios de conclusão antecipada das tasks do `MVP`. `FR-REQUEST-007` foi promovido ao `MVP` como pedido aberto controlado; `FR-NOTIFICATION-008` também integra o `MVP`, com fila real de produção obrigatória para release e `inline_adapter` exclusivamente local.

## 9. Foco atual

- **Fundação documental e experiência:** `PHASE-001` / `TASK-001` e `PHASE-001B` / `TASK-015`, status `done`.
- **Redesign concluído:** `PHASE-001C` / `TASK-016`, status `done`, `implementation_status: completed`.
- **Documentação de pedido aberto:** `PHASE-001D` / `TASK-019`, status `done`, `implementation_status: completed`.
- **Documentação de catálogo/carrinho:** `PHASE-001E` / `TASK-020`, status `done`, `implementation_status: completed`.
- **Documentação de mídia/perfil/booking/geodados:** `PHASE-001F` / `TASK-025`, status `done`, `implementation_status: completed`.
- **Documentação de `customer_pro`/créditos:** `PHASE-001G` / `TASK-026`, status `done`, `implementation_status: completed`; créditos superados por `TASK-028`/ADR 0013.
- **Documentação de créditos unificados e promoções:** `PHASE-001H` / `TASK-028`, status `done`, `implementation_status: completed`.
- **Identidade visual Opção 04:** `PHASE-001I` / `TASK-030`, status `done`, `implementation_status: completed`.
- **Concluída:** `PHASE-002` / `TASK-002`, com CI verde no GitHub.
- **Concluída:** `PHASE-003` / `TASK-003`, com CI verde no GitHub (fundação de API, banco e autenticação).
- **Concluída:** `PHASE-003B` / `TASK-031`, refactor de camadas e erros de domínio da API (ADR 0014).
- **Concluída:** `PHASE-003C` / `TASK-032`, envelope padrão de respostas da API (ADR 0015).
- **Encerradas em 2026-12-17:** `TASK-006`, `TASK-007`, `TASK-013`, `TASK-021`, `TASK-023` e `TASK-024`.
- **Encerradas em 2026-12-22:** `TASK-004`, `TASK-005`, `TASK-008` a `TASK-012`, `TASK-017`, `TASK-022` e `TASK-029`.
- **Pendente:** `TASK-034` reúne o que depende de produção, contas, aparelhos ou decisão do usuário; `TASK-014` está em `backlog`.
- **Estado do produto:** `not_implemented`; nenhum critério `AC-MVP-*` está sendo declarado como atendido por este roadmap.
