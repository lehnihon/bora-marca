# Bora Marca — modelo conceitual e lógico de dados

> **Status: alvo planejado.** Este documento descreve o schema pretendido para um projeto greenfield. Não afirma que tabelas, extensões, enums, índices ou constraints já existam, não é uma migração SQL e não representa um inventário do banco atual.
>
> **Referência técnica:** PostgreSQL, Drizzle ORM e Better Auth com Drizzle adapter. Os tipos abaixo são lógicos; a implementação deverá ser expressa no schema Drizzle e materializada por migrations revisadas.

Referências relacionadas: [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md) e [docs/ROADMAP.md](docs/ROADMAP.md). O PRD define produto e regras, a arquitetura define os limites técnicos e o roadmap define a ordem executável. Nenhuma prioridade neste documento deve ser lida como trabalho já concluído.

## 1. Objetivo, fases e limites

O Bora Marca permite que o mesmo `user` seja cliente e profissional. Não há um campo excludente `user_type`: a atuação como profissional decorre de `business_members`; a atuação como cliente decorre da participação em `appointments`, `service_requests`, `orders` e demais recursos.

### 1.1 Fases

- **MVP:** identidade, operação inicial em Socorro-SP com isolamento por `city_id`, negócios, claims, catálogo, agenda, pedidos sob demanda diretos, pedidos abertos por categoria com múltiplos orçamentos, pedidos de produtos, notificações, tracking consentido com polling, reviews, gamificação, planos free/manuais e administração.
- **R1+:** ativação operacional gradual de novas cidades, novas campanhas de gamificação, matching avançado de oportunidades e resposta pública do profissional, sempre após validação. Essas evoluções não exigem antecipar tabelas neste documento.
- **Futuro fora deste schema:** cobrança automática de assinaturas, gateway, split, carteira, tokens de cartão, publicidade, avaliação bilateral e um sistema autônomo de corridas. WebSocket para tracking também não é requisito do MVP; o acesso inicial é por polling autenticado.

Todas as tabelas listadas são **planejadas**, inclusive as de MVP.

### 1.2 Simplificações deliberadas

1. Um `appointments` possui exatamente um `services`; não existe `appointment_items` no MVP.
2. Um `service_requests` direto é dirigido a um único negócio; no modo aberto, não possui negócio inicial e recebe convites de todos os elegíveis. Cada convite aceita quotes/revisões do próprio negócio, sem leilão público ou visão de concorrentes.
3. Um `orders` pertence a um cliente e a um negócio; itens não misturam negócios ou moedas.
4. O pagamento de `orders` é apenas um acordo direto entre as partes, sem processamento financeiro interno.
5. `tracking_sessions` usa FKs nullable com exatamente uma origem, em vez de `entity_type`/`entity_id` sem integridade referencial.
6. Reviews do MVP são feitas pelo cliente sobre o negócio/profissional após engajamento real concluído.
7. Contextos de serviço em casa e semelhantes a corrida ficam em `service_requests`; não se criam prematuramente tabelas de veículos, motoristas ou corridas.

## 2. Convenções e propriedade do schema

### 2.1 Identificadores e tipos

- Tabelas de aplicação usam `id uuid` PK, gerado pelo banco, preferencialmente com `gen_random_uuid()`.
- `user`, `session`, `account` e `verification` são exceções: IDs, campos e defaults seguem a versão configurada do Better Auth. Toda FK de aplicação para `user.id` usa o **mesmo tipo gerado para `user.id`**, sem presumir UUID nem convertê-lo manualmente.
- Objetos de banco, enums e valores de status usam inglês e `snake_case`.
- Dinheiro usa inteiros em minor units, em colunas `*_minor bigint`, acompanhadas de `currency char(3)` ISO 4217. O MVP usa `BRL` e centavos; nunca ponto flutuante.
- Telefones usam `text` E.164, com validação lógica `^\+[1-9][0-9]{7,14}$`.
- Instantes usam `timestamptz` em UTC. Campos `timezone` guardam nomes IANA, como `America/Sao_Paulo`. Datas civis usam `date`; disponibilidade semanal usa `time` local e timezone explícito.
- Coordenadas usam `latitude numeric(9,6)` entre -90 e 90 e `longitude numeric(9,6)` entre -180 e 180.
- `jsonb` é usado para snapshots, metadados minimizados e eventos, não para substituir FKs centrais.

### 2.2 Colunas comuns, concorrência e exclusão

Salvo indicação contrária, tabelas mutáveis de aplicação têm `created_at timestamptz not null` e `updated_at timestamptz not null`, ambos UTC. Ledgers, históricos e eventos append-only têm apenas seu timestamp de criação/ocorrência.

- `deleted_at timestamptz null` é admitido em perfis de aplicação, negócios, locations, categorias, serviços, staff, produtos, opções e mídias. O registro sai de descoberta/edição comum, mas permanece para FKs e histórico.
- `appointments`, `service_requests`, `quotes` e `orders` usam cancelamento/estado, não soft delete operacional. Anonimização LGPD é processo distinto.
- Históricos de status, `point_transactions`, `outbox_events`, `audit_logs`, `user_consents` e `tracking_points` não recebem soft delete. Correção de ledger ocorre por reversão.
- FKs históricas são restritivas. Cascade físico só é aceito em joins estritamente dependentes e quando a política de retenção permitir.
- `version integer not null default 1` implementa concorrência otimista em `businesses`, `business_claims`, `appointments`, `appointment_reschedule_proposals`, `service_requests`, `quotes`, `orders`, `tracking_sessions` e `subscriptions`. Updates verificam o valor esperado e incrementam `version`; invariantes multi-linha também exigem locks transacionais.

### 2.3 Better Auth e Drizzle

O Better Auth é dono exclusivo de `user`, `session`, `account` e `verification`, incluindo campos finais, tipos de ID, índices e mudanças causadas por plugins. A aplicação é dona das demais tabelas.

Fluxo planejado obrigatório:

1. Fixar versão, plugins e configuração do Better Auth com Drizzle adapter.
2. Executar o gerador oficial de schema do Better Auth para essa configuração.
3. Manter as definições geradas de auth separadas das tabelas de aplicação e importá-las no schema Drizzle agregado.
4. Gerar e revisar migrations pelo fluxo Drizzle, aplicadas por um job controlado.
5. Após upgrade/mudança de plugin, regenerar o schema, revisar o diff e testar em PostgreSQL real.
6. Não renomear, remover, tipar ou acrescentar manualmente campos incompatíveis nas tabelas de auth. Extensões ficam em `user_profiles` e `user_consents`.

Assim, este documento deliberadamente não congela uma lista supostamente final de campos do Better Auth: o schema gerado na versão efetivamente configurada é a fonte autoritativa.

**Estado implementado (`TASK-003`):** Better Auth `1.7.30`, sem plugins, com e-mail e senha e `rateLimit.storage = 'database'`. O gerador oficial (`auth@1.7.30`) produz `user`, `session`, `account`, `verification` e `rate_limit` em `apps/api/src/database/schema/auth.generated.ts`; a configuração usada pelo gerador fica em `apps/api/src/modules/auth/auth.schema-config.ts` e compartilha as opções de schema com o runtime. Consequências registradas:

- `user.id` é `text`; toda FK de aplicação para `user.id` usa `text`.
- As colunas temporais geradas são `timestamp` sem timezone. É a única exceção à regra `timestamptz` e não deve ser corrigida à mão: toda conexão da API força `TimeZone=UTC`, de modo que os valores representam UTC.
- `user.image` existe no schema gerado, mas a API recusa e mantém nulo; a foto opcional do usuário fica em `user_profiles.photo_media_id` (ADR 0023).
- `pnpm --filter @bora-marca/api auth:check` regenera o schema e falha se divergir do arquivo versionado; `db:check` falha se o schema Drizzle mudou sem migration. Ambos rodam no CI.

## 3. Inventário faseado de entidades

| Domínio | Tabela planejada | Fase | Finalidade |
|---|---|---|---|
| Auth | `user`, `session`, `account`, `verification` | MVP | Núcleo gerado e possuído pelo Better Auth. |
| Identidade | `user_profiles` | MVP | Perfil de aplicação, sem papel excludente. |
| Identidade | `user_consents` | MVP | Histórico versionado de consentimentos. |
| Descoberta | `cities` | MVP | Cidade, timezone e ativação operacional. |
| Descoberta | `neighborhoods` | MVP | Bairros/centroides, precisão e fonte para busca aproximada. |
| Negócios | `businesses` | MVP | Perfil público, cidade, claim, moderação e opt-out. |
| Negócios | `business_locations` | MVP | Unidades, endereço, timezone e fulfillment. |
| Negócios | `business_members` | MVP | Membership e papéis operacionais. |
| Negócios | `business_capabilities` | MVP | Serviços agendados, sob demanda e/ou produtos. |
| Negócios | `business_quote_categories` | MVP | Categorias de serviço declaradas por perfil sem catálogo para orçamento público. |
| Negócios | `business_lead_preferences` | MVP | Opt-in/opt-out por categoria para oportunidades de orçamento. |
| Negócios | `business_sources` | MVP | Proveniência, finalidade e base legal. |
| Privacidade | `public_data_suppressions` | MVP | Supressão mínima contra reimportação após opt-out. |
| Negócios | `business_claims` | MVP | Processos de reivindicação. |
| Negócios | `claim_verifications` | MVP | OTP com hash ou evidência manual. |
| Catálogo | `categories` | MVP | Árvore para negócio, serviço ou produto. |
| Catálogo | `business_categories` | MVP | Categorias públicas do negócio. |
| Descoberta | `business_service_areas` | MVP | Raios e municípios atendidos. |
| Mídia | `media_assets`, `media_variants` | MVP | Objetos lógicos, estado, retenção, variantes WebP e escopo privado/público. |
| Mídia | `business_media`, `service_media`, `product_media` | MVP | Vínculos tipados por negócio, logo única e catálogo. |
| Serviços | `services` | MVP | Serviço agendado ou sob demanda. |
| Serviços | `staff_members` | MVP | Profissionais agendáveis. |
| Serviços | `service_staff` | MVP | Serviços que cada profissional executa. |
| Produtos | `products` | MVP | Produto, preço, preparo e fulfillment. |
| Produtos | `product_option_groups`, `product_options` | MVP | Opções e regras de escolha. |
| Agenda | `availability_rules`, `availability_exceptions` | MVP | Disponibilidade semanal e exceções. |
| Agenda | `appointments` | MVP | Reserva de um serviço. |
| Agenda | `appointment_reschedule_proposals` | MVP | Proposta sem invalidar o horário original antes do aceite. |
| Agenda | `appointment_status_history` | MVP | Histórico append-only. |
| Sob demanda | `service_requests` | MVP | Briefing direto ou aberto, privacidade, contexto e quote aceita. |
| Sob demanda | `service_request_invitations`, `service_request_invitation_status_history` | MVP | Convites duráveis por negócio/onda e histórico append-only de disponibilidade e resposta. |
| Sob demanda | `service_request_attachments` | MVP | Anexos privados liberados somente após o aceite no modo aberto. |
| Sob demanda | `quotes` | MVP | Propostas por negócio, preço, validade e versões independentes. |
| Sob demanda | `service_request_status_history`, `quote_status_history` | MVP | Históricos append-only. |
| Créditos | `credit_grants`, `credit_consumptions` | MVP | Saldo único de créditos de ação, recarga mensal e consumo atômico por cotação ou promoção. |
| Promoções | `promotion_posts`, `promotion_reports` | MVP | Promoções profissionais na home pública, moderação posterior e denúncias. |
| Pedidos | `orders` | MVP | Pedido, totais e acordo direto de pagamento. |
| Pedidos | `order_items`, `order_item_options` | MVP | Itens e opções com snapshots. |
| Pedidos | `order_status_history` | MVP | Histórico append-only. |
| Notificações | `device_tokens`, `notification_preferences` | MVP | Destinos e opt-ins/opt-outs. |
| Notificações | `notifications`, `notification_deliveries` | MVP | Comunicação e tentativas por adapter. |
| Notificações | `outbox_events` | MVP | Outbox transacional idempotente. |
| Tracking | `tracking_sessions`, `tracking_points` | MVP | Sessão temporária e posições consentidas. |
| Reviews | `reviews`, `review_revisions`, `review_reports` | MVP | Avaliação elegível, edição auditada e moderação. |
| Gamificação | `point_transactions` | MVP | Ledger append-only e idempotente. |
| Gamificação | `levels`, `badges`, `user_badges` | MVP | Progressão e conquistas. |
| Gamificação | `entitlement_grants` | MVP | Capacidades temporárias da plataforma. |
| Evolução | Nenhuma tabela adicional pré-criada | R1+ | Novos módulos somente após requisitos próprios; ativação de cidades usa `cities`. |
| Planos | `plans`, `plan_features`, `subscriptions` | MVP | Freemium/concessões manuais, `professional_plus` por negócio e `customer_pro`, ambos com recarga mensal de créditos de ação. |
| Administração | `admin_role_assignments`, `audit_logs` | MVP | RBAC administrativo e auditoria. |
| Privacidade | `privacy_requests` | MVP | Solicitações LGPD e opt-out. |

## 4. Especificação por domínio

### 4.1 Identidade, perfil e consentimento — MVP

#### `user`, `session`, `account`, `verification`

- **Finalidade:** identidade, sessões, contas/credenciais e verificações do Better Auth.
- **Campos e constraints:** exatamente os gerados para a versão/plugins configurados; não são redefinidos aqui.
- **Relacionamentos:** recursos pessoais referenciam `user.id` com tipo idêntico ao gerado. Relações internas seguem o Better Auth.
- **Proibições:** não adicionar manualmente `deleted_at`, papel de cliente/profissional ou campos de negócio; não criar tabelas paralelas de senha/sessão.

#### `user_profiles`

| Coluna | Tipo lógico e regras |
|---|---|
| `id` | UUID PK. |
| `user_id` | Mesmo tipo de `user.id`; FK e unique, um perfil por usuário. |
| `display_name` | `text not null`; nome de exibição. |
| `phone_e164` | `text null`, E.164; não é credencial por si só. |
| `locale` | `text not null default 'pt-BR'`. |
| `timezone` | Nome IANA, default `America/Sao_Paulo`; timezone do destinatário usado também para seus horários silenciosos. |
| `quiet_hours_start_local` | `time not null default '20:00'`; início local do horário silencioso de lembretes. |
| `quiet_hours_end_local` | `time not null default '08:00'`; fim local do horário silencioso de lembretes. |
| `deleted_at` | Soft delete de perfil quando cabível; não revoga sessões automaticamente. |

Os horários silenciosos usam `user_profiles.timezone`, sem duplicar timezone por finalidade. No MVP, início e fim devem ser diferentes; quando o início é posterior ao fim, o intervalo cruza a meia-noite, como no default `20:00`–`08:00`. A configuração vale para lembretes não críticos, nunca para avisos críticos de mudança de estado ou segurança.

Não há `role` nem `user_type`. `customer` é a capacidade de agir nos próprios recursos. No contrato do PRD, membership `owner`/`manager` concede `provider_owner` no respectivo negócio (capacidade `provider` na arquitetura), e `staff` concede `provider_staff` (capacidade `business_staff`), sempre com ownership. Esses papéis não removem `customer`. `admin` vem apenas de `admin_role_assignments`.

#### `user_consents`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `user_id` | UUID PK e FK obrigatória. |
| `consent_type` | Enum `consent_type`: `terms_of_service`, `privacy_policy`, `marketing_push`, `marketing_email`, `precise_location`. |
| `document_version` | Versão do texto/política, obrigatória. |
| `event` | Enum `consent_event`: `granted`, `revoked`. |
| `event_key` | `text not null unique`; idempotência. |
| `occurred_at` | Instante UTC do evento. |
| `source` | Origem controlada: `web`, `mobile` ou `admin_import`. |
| `ip_hash`, `user_agent` | Opcionais, minimizados/protegidos; nunca necessários em claro para consulta comum. |

É append-only, garantido também no banco: triggers recusam `UPDATE`, `DELETE` e `TRUNCATE` (migration `0001`). `event_key` é `<user_id>:<Idempotency-Key>`; repetir a chave com o mesmo conteúdo devolve o evento original e com outro conteúdo é conflito. O estado atual é o evento mais recente por usuário/tipo. Aceite de termos não implica marketing ou localização. Quando outra base legal for usada, o registro operacional não deve simular consentimento.

#### `favorites`

`user_id` (FK `user`), `business_id` (FK `businesses`), `created_at`; chave primária (`user_id`, `business_id`). Lista privada do usuário (`FR-CATALOG-012`), sem efeito em ranking.

### 4.2 Cidades, negócios, descoberta e proveniência — MVP

#### `cities`

| Coluna | Tipo lógico e regras |
|---|---|
| `id` | UUID PK. |
| `name`, `slug` | Nome e slug únicos; Socorro-SP é seed inicial, não regra fixa. |
| `state_code`, `country_code` | Unidade federativa e país ISO; default inicial `SP`/`BR`. |
| `timezone` | Nome IANA obrigatório, inicialmente `America/Sao_Paulo`. |
| `status` | Enum `city_status`: `inactive`, `active`, `suspended`; descoberta/contratação nova somente em `active`. |
| `activated_at`, `deactivated_at` | Marcos da operação. |

Todo negócio e engajamento possui `city_id`. Categorias/plans são globais no piloto; áreas, timezone, suporte e métricas respeitam a cidade. Criar uma cidade em `inactive` é preparação; ativação gradual de novas cidades é R1+ e exige os critérios operacionais do PRD.

#### `neighborhoods`

Possui `id`, `city_id`, `name`, `slug`, `centroid_latitude`, `centroid_longitude`, `precision`, `source`, `source_reference`, `is_active`, `created_at`, `updated_at` e `unique (city_id, slug)`.

- Coordenadas obrigatórias dentro de faixas válidas; `precision` controla confiança de bairro/cidade.
- `source` registra base pública/administrativa e referencia para revalidação; revisão admin pode corrigir centroide.
- Busca por bairro usa centroide sem API externa; dados rurais/amplos permanecem aproximados.

- Migration `0003_task022_geography` cria `cities` e `neighborhoods` (e a FK de `audit_logs.city_id`). Em `neighborhoods`, `precision` é restrita a `neighborhood`/`city`. As demais tabelas de negócio desta seção, exceto `business_lead_preferences`, supressões e claims, vêm em `0004_task005_businesses` (`business_sources` em `0012_task005_business_sources`; claims, `privacy_requests` e supressões em `0013_task006_claims`; outbox e notificações em `0014_task007_notifications`); o `kind` das categorias é garantido por trigger (`0005_task005_category_guards`).

#### `businesses`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `city_id` | UUID PK e FK obrigatória para `cities`; âncora de descoberta e autorização. |
| `name`, `slug` | Nome público e slug único entre registros não excluídos. |
| `legal_name` | Opcional e não público por padrão. |
| `description` | Texto público opcional. |
| `phone_e164`, `email`, `website_url` | Contatos públicos opcionais e validados. |
| `booking_enabled`, `catalog_visible`, `whatsapp_enabled` | `boolean not null default true`; chaves do responsável (`FR-CATALOG-015`, migration `0045`). |
| `default_timezone` | Nome IANA obrigatório, fallback da unidade. |
| `claim_state` | Enum `business_claim_state`: `unclaimed`, `pending`, `claimed`; default `unclaimed`. |
| `moderation_status` | Enum `business_moderation_status`: `pending`, `approved`, `rejected`, `suspended`; default `pending`. |
| `public_source_opt_out_at` | Quando aplicável, bloqueia exibição e reimportação automatizada. |
| `version`, `deleted_at` | Concorrência e soft delete. |

Descoberta pública exige cidade `active`, `deleted_at is null`, `moderation_status = approved` e ausência de opt-out aplicável. `claimed` não substitui moderação: um negócio reivindicado pode estar suspenso. Perfil `unclaimed` pode ser informativo, mas não recebe contratação na plataforma.

#### `business_locations`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `business_id` | UUID PK e FK obrigatória. |
| `name` | Rótulo da unidade. |
| `address_line1`, `address_line2`, `district`, `city`, `state_code`, `postal_code`, `country_code` | Endereço estruturado; país ISO 3166-1 alpha-2, default `BR`. |
| `latitude`, `longitude` | Ambas nulas ou ambas válidas; coordenadas privadas exatas quando `neighborhood_only`. |
| `location_precision` | Enum `location_precision`: `exact`, `street`, `neighborhood`, `city`; default `city` quando nulo. |
| `coordinates_source` | Enum `coordinates_source`: `device_gps`, `manual_pin`, `geocoded_address`, `neighborhood_centroid`, `city_centroid`. |
| `accuracy_m`, `geocoded_at`, `geocoding_provider` | Confiança, instante e adapter usados, sem segredo; baixa precisão não é tratada como exata. |
| `location_visibility` | Enum `location_visibility`: `exact`, `neighborhood_only`; default seguro `neighborhood_only`. |
| `timezone` | Nome IANA obrigatório por unidade. |
| `is_primary` | No máximo uma principal ativa por negócio. |
| `pickup_enabled`, `delivery_enabled` | Capacidades da unidade. |
| `deleted_at` | Soft delete; engajamentos preservam snapshots. |

#### `business_members`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `business_id`, `user_id` | PK e FKs; `unique (business_id, user_id)`. |
| `role` | Enum `business_member_role`: `owner`, `manager`, `staff`. |
| `status` | Enum `business_membership_status`: `invited`, `active`, `suspended`. |
| `invited_by_user_id`, `joined_at` | Origem do convite e ativação. |
| `operational_alerts` | `owner`/`manager` também recebe os lembretes dos atendimentos da equipe; default `false` (`FR-NOTIFICATION-010`). |

Toda operação deve preservar pelo menos um `owner` ativo. `owner`/`manager` administram o negócio; `staff` só acessa funções autorizadas. `staff_members.user_id`, quando presente, deve corresponder a membership ativo do mesmo negócio.

#### `business_capabilities`

Possui `id`, `business_id`, `capability`, `created_at` e `unique (business_id, capability)`.

Enum `business_capability`: `scheduled_services`, `on_demand_services`, `products`. Qualquer combinação é válida, inclusive negócio misto. Criar/publicar recursos exige a capability correspondente; a capability, sozinha, não publica conteúdo incompleto. `on_demand_services` sem itens é válido quando o negócio declara `business_quote_categories`; perfis sem itens não recebem booking/produto sem o recurso correspondente.

#### `business_quote_categories`

Possui `id`, `business_id`, `category_id`, `is_active`, `created_at`, `updated_at` e `unique (business_id, category_id)`.

- `category_id` deve ser categoria `service`; permite que perfil sem itens declare “atendo orçamentos nesta categoria”.
- É público, gerenciado apenas por `owner`/`manager` e não cria serviço, preço, duração, agenda ou promessa de execução.
- Um perfil sem catálogo precisa de ao menos uma categoria ativa para receber pedido aberto/direto; o WhatsApp comercial permanece disponível mesmo sem categoria.
- Negócios com catálogo também podem declarar categorias adicionais; o matching usa a união com categorias de serviços ativos, sem duplicar leads.

#### `business_lead_preferences`

Possui `id`, `business_id`, `category_id`, `enabled`, `created_at`, `updated_at` e `unique (business_id, category_id)`.

- `category_id` deve ser categoria `service` oferecida por serviço ativo ou `business_quote_categories`.
- Ausência de linha significa habilitado por padrão para categorias efetivamente ofertadas pelo catálogo; em perfil sem catálogo, é necessária uma categoria ativa em `business_quote_categories` e a preferência ausente/verdadeira permite a oportunidade.
- `enabled = false` é opt-out explícito daquelas oportunidades.
- Somente `owner`/`manager` altera a preferência. Isso não altera preferências de canal do usuário.
- O matching lê a categoria ofertada/serviço e a preferência; não cria linha para negócio sem oferta correspondente.

#### `categories` e `business_categories`

`categories` possui `id`, `parent_id` auto-FK nullable, `kind`, `name`, `slug`, `sort_order`, `is_active` e `deleted_at`.

- Enum `category_kind`: `business`, `service`, `product`.
- Pai e filho devem ter o mesmo `kind`; ciclos são impedidos na escrita.
- `unique (kind, slug)` entre registros ativos.
- `business_categories` possui `id`, `business_id`, `category_id`, `created_at` e `unique (business_id, category_id)`; a categoria deve ser `business`.

`services.category_id` e `products.category_id` exigem categorias `service` e `product`, respectivamente.

#### `business_service_areas`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `business_id`, `location_id` | PK e FKs; location nullable, mas pertencente ao mesmo negócio. |
| `area_kind` | Enum `service_area_kind`: `radius`, `municipality`. |
| `center_latitude`, `center_longitude`, `radius_m` | Obrigatórios para `radius`; raio inteiro positivo. |
| `city_id` | FK para `cities`, obrigatória para `municipality`; evita duplicar nome/UF como identidade. |
| `deleted_at` | Soft delete. |

A constraint `service_area_shape_check` exige os campos do tipo escolhido e impede misturar representações. Delivery/atendimento em casa é validado na confirmação; mudanças posteriores de área não reescrevem engajamentos aceitos.

#### `business_sources`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `business_id` | PK e FK. |
| `source_kind` | Enum `business_source_kind`: `manual`, `owner_submission`, `public_source`. |
| `source_name`, `source_url`, `external_record_key` | Origem e chave estável; nome obrigatório para fonte pública. |
| `collected_at`, `last_verified_at` | Coleta e última revalidação; perfil `unclaimed` é revalidado em até 180 dias. |
| `purpose`, `lawful_basis` | Finalidade e base legal registradas em cada importação; disponibilidade pública não basta. |
| `attribution_text` | Atribuição necessária, sem copiar conteúdo indevidamente. |

`unique (source_name, external_record_key)` quando houver chave externa. Não se armazena dump indiscriminado, CPF, contato privado, endereço residencial, dado de menor ou informação íntima.

#### `public_data_suppressions`

Possui `id`, `source_name`, `external_record_key_hash`, `contact_hash` nullable, `business_id` nullable, `reason`, `requested_at`, `created_at` e `retention_until` quando houver fundamento temporal. Unique parcial por `(source_name, external_record_key_hash)` impede reimportação da mesma origem. Guarda somente derivados mínimos e restritos, não uma cópia do perfil removido. Importadores consultam a supressão antes de criar/republicar; opt-out concluído despublica em até 2 dias úteis e mantém a trilha em `privacy_requests`/`audit_logs`.

#### `business_claims`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `business_id`, `claimant_user_id` | PK e FKs obrigatórias. A implementação atual não usa `idempotency_key` em claims: o unique de claim ativo torna o início repetível. |
| `status` | Enum `claim_status`: `started`, `pending_contact_verification`, `pending_manual_review`, `approved`, `rejected`, `expired`, `cancelled`. |
| `submitted_at`, `decided_at` | Marcos UTC. |
| `reviewer_user_id`, `decision_reason` | Revisão administrativa; motivo obrigatório para rejeição manual. |
| `appeal_reason`, `appealed_at`, `appeal_decided_at` | Recurso restrito e sua decisão, sem reabrir OTP consumido. |
| `idempotency_key` | Unique por claimant quando presente, para retry de criação. |
| `version` | Concorrência otimista. |

No máximo um claim ativo (`started`, `pending_contact_verification` ou `pending_manual_review`) por negócio. A verificação aprovada, o claim `approved`, o membership `owner` e o negócio `claimed` são persistidos em uma única transação. O estado do processo não se confunde com `businesses.claim_state`, que mantém o ciclo público `unclaimed`/`pending`/`claimed`; suspensão fica em moderação e opt-out em seu campo/supressão próprios.

#### `claim_verifications`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `claim_id` | PK e FK obrigatória. |
| `method` | Enum `claim_verification_method`: `otp`, `manual_evidence`. |
| `requester_ip_hash`, `requester_device_hash` | Resumos usados só para limitar pedidos por rede e por aparelho. |
| `channel` | Enum `verification_channel`: `whatsapp`, `corporate_email`; obrigatório para OTP e nulo para evidência manual. |
| `destination_masked`, `destination_ciphertext` | Destino mascarado para suporte e, se necessário ao envio, cifrado com acesso restrito. |
| `otp_hash` | Somente hash/keyed digest do OTP; **nunca OTP em claro**. Nulo para evidência manual. |
| `status` | Enum `claim_verification_status`: `pending`, `verified`, `expired`, `failed`, `cancelled`. |
| `expires_at` | Validade obrigatória de 10 minutos para OTP. |
| `attempt_count`, `max_attempts` | `0 <= attempt_count <= max_attempts`; default máximo de 5 tentativas por código. |
| `last_attempt_at`, `verified_at` | Auditoria temporal. |
| `manual_document_number_ciphertext`, `manual_document_number_hash` | CNPJ protegido quando necessário à revisão; isolado, ele não aprova claim. |
| `manual_evidence_media_id`, `manual_evidence_note` | Evidência complementar privada de vínculo e nota restrita. |
| `reviewer_user_id`, `reviewed_at` | Obrigatórios na decisão manual. |
| `idempotency_key` | Unique, para emissão/processamento repetido não duplicar efeitos. |

A constraint `claim_verification_shape_check` exige, para `otp`, canal, destino, `otp_hash` e `expires_at`, e impede campos manuais; para `manual_evidence`, exige CNPJ e evidência complementar e mantém `otp_hash`/canal nulos. Somente uma verificação `pending` por claim. Reemitir cancela a anterior; OTP expirado não é aceito; exceder tentativas gera `failed`; contadores são atualizados atomicamente. Há no máximo 3 envios por hora por destino, além de limites por conta/dispositivo/rede e respostas que não enumeram contatos. OTP é aleatório criptograficamente seguro, de uso único e vinculado a claim/finalidade. Usa HMAC com segredo fora do banco ou construção equivalente com salt e segredo, comparação em tempo constante. Hash não protegido de código curto é insuficiente. OTP, destino completo, CNPJ e evidências nunca vão a logs/traces/analytics. E-mail gratuito genérico não basta como `corporate_email`. Fallback manual exige revisor autorizado, evidência complementar e não contorna limites de segurança.

### 4.3 Mídia central, variantes e armazenamento — MVP

#### `media_assets`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `owner_user_id` | UUID PK e FK de quem fez upload; deve ter membership ativo para mídia de negócio/catálogo. |
| `business_id` | FK nullable; obrigatória para mídia de negócio/catálogo e nula para anexo/evidência sem negócio; consistente com o vínculo. |
| `purpose` | Enum `media_purpose`: `business_logo`, `business_cover`, `business_gallery`, `service_photo`, `product_photo`, `request_attachment`, `claim_evidence`. |
| `media_kind` | Enum `media_kind`: `image`, `audio`, `document`. Imagem/PDF conforme purpose (`audio` não é usado, ADR 0021); SVG e GIF animado de usuário são rejeitados. |
| `storage_provider`, `storage_key` | Provider lógico e chave única do master privado normalizado; nunca aponta para bucket público diretamente. |
| `mime_type`, `byte_size`, `width`, `height`, `duration_ms`, `checksum_sha256` | Metadados validados após processamento; dimensões/duração positivas conforme tipo. |
| `visibility` | Enum `media_visibility`: `private`, `public_profile`; `public_profile` representa derivados publicáveis somente com entitlement Pro ativo. |
| `status` | Enum `media_status`: `pending_upload`, `processing`, `ready`, `rejected`, `failed`, `deleted`; somente `ready` é vinculável/exibível. |
| `failure_reason`, `scan_status`, `scan_reason` | Diagnóstico sanitizado de processamento/segurança; nunca conteúdo binário. |
| `alt_text` | Obrigatório para imagem pública informativa quando `ready`; pode ser vazio apenas em imagem decorativa justificada. |
| `placeholder_hash` | Opcional (BlurHash/ThumbHash) para LQIP. |
| `moderation_reason`, `reviewed_by_user_id`, `reviewed_at` | Moderação quando aplicável. |
| `upload_expires_at`, `uploaded_at`, `processed_at` | Prazos/marcos UTC do ciclo de upload/processamento. |
| `created_at`, `updated_at`, `deleted_at`, `retention_until` | Auditoria e retenção; worker de retenção remove derivados e objeto físico. |

#### `media_variants`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `media_id` | UUID PK e FK obrigatória. |
| `variant_key`, `format` | Nome controlado (`logo_96`, `logo_192`, `logo_384`, `thumb_160`, `card_480`, `detail_960`, `request_320`, `request_720`, `request_1280` etc.) e `webp` para imagens; PDF preserva formato normalizado. |
| `storage_scope` | Enum `media_storage_scope`: `private`, `public`; público só existe após publicação autorizada de perfil Pro. |
| `storage_key`, `mime_type`, `width`, `height`, `byte_size`, `checksum_sha256` | Objeto derivado validado; `unique (media_id, variant_key, storage_scope)`. |
| `created_at` | Instante UTC de geração. |

#### Vínculos e limites

- `business_media`: `id`, `business_id`, `media_id`, `role` (`logo`, `cover`, `gallery`), `sort_order`, `is_primary`, `created_at`, `unique (business_id, media_id)`; no máximo uma logo ativa e um primary por papel aplicável.
- `service_media`/`product_media`: `id`, `business_id`, `service_id`/`product_id`, `media_id`, `sort_order`, `created_at`; FKs compostas com o negócio impedem usar mídia de outro tenant. Até 5 imagens ativas por serviço/produto no MVP.
- `service_request_attachments`: até 3 imagens privadas; `retention_until` conforme encerramento. Implementado em `2026-12-16` (migration `0032`), ainda sem `retention_until`. Não há anexo de áudio (ADR 0021).
- `claim_verifications.manual_evidence_media_id`: FK para mídia `claim_evidence` privada, `image` ou `document` PDF; ownership pelo claimant/negócio e retenção de até 180 dias.
- Perfil: cota inicial 5 mídias de apresentação no `free` e 30 no `professional_plus`, incluindo única logo, capa e galeria, com extensão temporária conforme gamificação.

#### Estado de implementação (`TASK-021`, núcleo)

- Migration `0002_task021_media` cria `media_assets` e `media_variants` com os enums desta seção. A FK de `business_id` entrou em `0004_task005_businesses`. Os vínculos acima também chegam com as tasks donas de negócio, catálogo, solicitação e claim. `business_media` entrou em `0021_task021_business_media`, com FK composta `(media_id, business_id)` e índice único parcial para a logo; por ora só o papel `logo` é usado.
- Checks no banco: chave do master sempre em `private/`; `media_kind` coerente com `purpose`; `business_id` obrigatório nas finalidades de negócio/catálogo; `public_profile` só para logo, capa, galeria e fotos de serviço e produto (migration `0043`); `ready` exige MIME, tamanho, checksum e `processed_at`; tamanhos e dimensões positivos; checksum SHA-256 hex; `status = 'deleted'` se e só se `deleted_at` preenchido. Variantes: chave `^[a-z]+_[0-9]+$` e prefixo coerente com o escopo (`private/media/` ou `public/profiles/`).
- Chaves de objeto: upload bruto em `private/uploads/<media_id>/<aleatório>`, apagado após o processamento; master normalizado em `private/media/<media_id>/master.webp` (ou `master.pdf`) e derivados em `private/media/<media_id>/<variant_key>.webp`.
- Limites iniciais: imagens JPEG/PNG/WebP de até 10 MB (anexo de solicitação até 5 MB); PDF só em `claim_evidence`; até 40 MP decodificados; menor lado de 64 px; master com maior lado de até 2560 px; imagem animada rejeitada; até 20 uploads pendentes por usuário; URL de upload válida por 15 min e de leitura por 5 min. Variante extra `evidence_1600` para evidência de claim.
- Ainda não implementados: `scan_status` (antimalware), `placeholder_hash`, publicação `public_profile` e purge por `retention_until`.
- `media_purpose = business_logo` é a única imagem de identidade do negócio, podendo ser foto do profissional ou logo. A foto do usuário usa `media_purpose = customer_photo`, privada, ligada por `user_profiles.photo_media_id` (FK `media_assets`, nula). Não existe avatar de staff, `review_media` ou mídia de comprovante de pagamento.

#### Upload, publicação e ownership

`ObjectStoragePort` usa armazenamento local no desenvolvimento e DigitalOcean Spaces em staging/produção. O upload direto ocorre em URL pré-assinada curta para prefixo privado; API emite intenção, `complete` valida objeto real e worker Sharp normaliza/gera variantes. Mídia privada é servida por URL assinada curta. Derivados `public` são publicados em CDN somente para perfil Pro ativo; expiração/remoção enfileira ACL privada/remoção e purge CDN. Nenhuma mídia `pending_upload`/`processing`/`rejected` é vinculada publicamente.

Toda imagem, pública ou privada, tem EXIF/GPS removido. Validação inclui magic bytes, tamanho, dimensões/pixels contra decompression bombs, MIME, malware conforme política e checksum. Prefixos privado/público, CORS, lifecycle de upload pendente e retenção são controlados pelo adapter. O banco nunca guarda binário nem URL permanente de mídia privada.

### 4.4 Serviços, equipe e produtos — MVP

#### `services`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `business_id`, `category_id` | PK e FKs; categoria do tipo `service`. |
| `name`, `slug`, `description` | Slug único por negócio entre registros não excluídos. |
| `booking_mode` | Enum `service_booking_mode`: `scheduled`, `on_demand`. |
| `fulfillment_mode` | Enum `service_fulfillment_mode`: `at_business`, `at_customer`, `online`. |
| `price_type` | Enum `price_type`: `fixed`, `from`, `range`, `on_request`; preço é referência e não cobrança. |
| `price_min_minor`, `price_max_minor`, `currency`, `price_note` | `currency` `BRL` no MVP. `fixed`: mínimo exato e máximo nulo; `from`: mínimo positivo e máximo nulo; `range`: ambos, mínimo <= máximo; `on_request`: ambos nulos. `price_note` é texto público curto e não contém contato. |
| `duration_minutes` | Positivo e obrigatório para `scheduled`; estimativa opcional para `on_demand`. |
| `buffer_minutes` | Inteiro não negativo, default 0; intervalo operacional após o serviço agendado. |
| `cancellation_policy_text` | Política informada antes da reserva; appointment guarda snapshot. |
| `status` | Enum `catalog_status`: `draft`, `published`, `archived`. |
| `deleted_at` | Soft delete. |

Serviço `scheduled` pode usar qualquer `price_type`, inclusive `on_request`; preço não bloqueia disponibilidade/confirmação. Serviço `on_demand` continua elegível a quote. Publicação exige categoria, duração coerente para `scheduled` e capability correspondente; ausência de preço nunca é persistida como zero. Categoria de orçamento declarada sem item vive em `business_quote_categories`.

#### `staff_members` e `service_staff`

`staff_members` possui `id`, `business_id`, `user_id` nullable, `display_name`, `bio`, `is_active` e `deleted_at`. O vínculo com `user` permite acesso operacional, mas não é obrigatório para todo profissional.

`service_staff` possui `id`, `service_id`, `staff_member_id`, `created_at` e `unique (service_id, staff_member_id)`. Serviço e profissional devem pertencer ao mesmo negócio. Appointment com staff só usa combinação ativa presente nessa tabela.

#### `products`, `product_option_groups`, `product_options`

| Tabela | Colunas importantes e regras |
|---|---|
| `products` | `id`, `business_id`, `category_id` do tipo `product`, `name`, `slug`, `description`, `product_kind`, `price_type` em `fixed`/`from`/`range`/`on_request`, `price_min_minor`, `price_max_minor`, `currency`, `price_note`, `is_available`, `preparation_minutes >= 0`, `minimum_lead_time_minutes >= 0`, `order_cutoff_local_time` nullable, `daily_capacity` nullable positivo, `fulfillment_mode`, `status` (`catalog_status`), `deleted_at`. |
| `product_option_groups` | `id`, `product_id`, `name`, `min_selections`, `max_selections`, `is_required`, `sort_order`, `deleted_at`; `0 <= min_selections <= max_selections`. |
| `product_options` | `id`, `group_id`, `name`, `additional_price_minor >= 0`, `is_available`, `sort_order`, `deleted_at`; herda `currency` do produto. |

Enum `product_kind`: `product`, `preorder`. Enum `product_fulfillment_mode`: `pickup`, `delivery`, `both`. `preorder` exige antecedência e validação de data/capacidade/corte no envio; não implica gestão completa de estoque. Produto `fixed` possui preço unitário exato e pode seguir pedido interno. Produtos `from`, `range` e `on_request` aparecem no catálogo e no carrinho com valores de referência/“a confirmar”; o pedido interno só é oferecido quando todos os itens e opções têm preço efetivo calculável — no MVP, itens `fixed` com opções numéricas —, então o total é recalculado e preservado em snapshot. Carrinho com qualquer item não calculável usa somente `cart_handoff` por WhatsApp, que não cria `orders`, reserva, review ou pontos.

### 4.5 Disponibilidade e agendamento — MVP

#### `availability_rules`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `business_id` | PK e FK. |
| `staff_member_id` | FK nullable; nulo significa regra padrão do negócio. |
| `location_id` | FK nullable, pertencente ao negócio. |
| `weekday` | `smallint` entre 0 e 6; domingo = 0. |
| `start_local_time`, `end_local_time` | `time`; início anterior ao fim no MVP. |
| `valid_from`, `valid_until` | `date`; intervalo opcional e válido. |
| `timezone` | Nome IANA obrigatório e compatível com location/negócio na escrita. |

Regra de staff prevalece sobre a padrão. Turnos que cruzam meia-noite são divididos em dois intervalos no MVP, evitando ambiguidade.

#### `availability_exceptions`

Possui `id`, `business_id`, `staff_member_id` nullable, `location_id` nullable, `kind`, `starts_at`, `ends_at`, `reason` e `created_at`.

- Enum `availability_exception_kind`: `closed`, `custom_open`.
- `ends_at > starts_at`; instantes UTC derivados de horário local/timezone na criação.
- `closed` bloqueia regras coincidentes; `custom_open` adiciona janela.
- Staff/location devem pertencer ao negócio.

#### Agenda profissional e semântica de bloqueios

`availability_rules`, `availability_exceptions`, `appointments` e seus históricos sustentam as visões de dia/semana, a navegação mensal e os escopos `my_agenda`/`business_agenda`; não se criam tabelas de calendário ou agendas duplicadas. Consultas de intervalo usam sobreposição half-open: `starts_at < range_end` e `ends_at > range_start`, com limites calculados no timezone IANA do negócio e persistidos/comparados em UTC. Autorização, filtros e índices seguem as seções 7.2 e 8.2.

Criar, editar ou remover regras e exceções `closed` exige `owner`/`manager`, ou `staff` somente no próprio escopo quando houver permissão explícita, e gera auditoria. Um bloqueio impede novas reservas no intervalo, mas **não cancela, remove nem oculta appointments existentes**. Reservas coincidentes continuam nas consultas da agenda com indicador de conflito e exigem resolução explícita por reagendamento ou cancelamento autorizado, com ator, motivo e notificações às partes afetadas. Remover o bloqueio também não reescreve o histórico.

#### `appointments`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `city_id`, `business_id`, `service_id`, `customer_user_id` | PK e FKs obrigatórias; cidade igual à do negócio e preservada para isolamento/métricas. |
| `location_id` | FK nullable; obrigatória quando o atendimento físico exigir unidade. |
| `staff_member_id` | FK nullable; se presente, staff apto para o serviço. |
| `status` | Enum `appointment_status`: `pending_provider`, `confirmed`, `on_the_way`, `in_progress`, `completed`, `rejected`, `cancelled`, `expired`, `no_show`. No booking online padrão nasce `confirmed`; `pending_provider` é somente fluxo manual opcional/legado. |
| `booking_mode` | Enum `appointment_booking_mode`: `instant`, `manual_optional`; default `instant`. |
| `confirmed_at` | Instante UTC em que o booking instantâneo bloqueou a capacidade; presente desde a criação no fluxo público. |
| `expires_at` | Obrigatório apenas em `manual_optional`/`pending_provider`: 24 horas ou `starts_at`; nulo no booking instantâneo confirmado. |
| `starts_at`, `ends_at` | UTC, `ends_at > starts_at`; intervalo `[starts_at, ends_at)` inclui duração e buffer. |
| `business_timezone` | Snapshot IANA obrigatório. |
| `service_name_snapshot`, `duration_minutes_snapshot`, `buffer_minutes_snapshot` | Serviço no momento da reserva. |
| `price_type_snapshot`, `price_min_minor_snapshot`, `price_max_minor_snapshot`, `price_note_snapshot`, `currency` | Preço de referência vigente na reserva. `on_request` mantém valores nulos e não vira zero; `range` preserva faixa. Nenhum desses campos processa pagamento ou bloqueia transições. |
| `business_name_snapshot`, `customer_name_snapshot`, `customer_phone_e164_snapshot`, `staff_name_snapshot` | Dados mínimos de operação após mudanças de perfil/catálogo/equipe. |
| `location_address_snapshot`, `cancellation_policy_snapshot` | Endereço/instruções e política vigentes na confirmação. |
| `customer_notes`, `business_notes` | Notas com visibilidade separada; não admitem dado clínico. |
| `cancellation_reason`, `cancelled_at`, `completed_at`, `no_show_party` | Dados condicionais; `no_show_party`: `customer` ou `provider`. |
| `dispute_status`, `dispute_reason`, `dispute_opened_by_user_id`, `dispute_opened_at`, `completion_reversed_at` | Disputa separada do status operacional; conclusão invalidada não é elegível. |
| `idempotency_key` | Unique por cliente quando presente; retry não duplica reserva. |
| `version` | Concorrência otimista. |

Não há itens de appointment. `pending_provider`, `confirmed`, `on_the_way` e `in_progress` são os estados de execução possíveis; somente `completed` sem disputa invalidante gera elegibilidade.

`appointments`, `service_requests` e `orders` compartilham o grupo lógico declarativo `payment_method`, `payment_status`, `payment_reported_by_user_id` e `payment_reported_at`. Enum `direct_payment_status`: `pending`, `reported_paid`, `reported_refunded`. O método segue `direct_payment_method` definido em `orders`; quem informou e quando são obrigatórios para declaração paga/estornada. Esses campos não verificam pagamento, não alteram execução automaticamente e nunca guardam chave Pix, QR, comprovante, cartão ou credencial.

#### `appointment_reschedule_proposals`

Possui `id`, `appointment_id`, `proposed_by_user_id`, `proposed_starts_at`, `proposed_ends_at`, `proposed_staff_member_id` nullable, `status`, `expires_at`, `decided_by_user_id`, `decided_at`, `version` e timestamps.

Enum `reschedule_proposal_status`: `pending`, `accepted`, `rejected`, `cancelled`, `expired`. No máximo uma proposta `pending` por appointment. O original permanece válido e bloqueando agenda até o aceite. Aceitar bloqueia appointment/proposta, valida autorização, prazo e conflito do novo intervalo e então substitui horário/staff e registra histórico/outbox em uma transação. Não se edita o horário original antes desse commit; appointment concluído não é reutilizado.

#### Prevenção de conflito e double booking

1. Criação, confirmação, atribuição de staff e reagendamento ocorrem em transação.
2. Com staff, a transação bloqueia a linha de `staff_members`; sem staff, bloqueia a linha de `businesses`. Depois verifica sobreposição em appointments `pending_provider`, `confirmed`, `on_the_way` ou `in_progress`, regras e exceções.
3. A capacidade do MVP é uma reserva por staff; reserva sem staff representa uma capacidade geral do negócio. Atribuir staff a reserva geral repete locks e checagens.
4. **Planejado, se suportado pelo ambiente:** `btree_gist` e duas exclusion constraints parciais com `tstzrange(starts_at, ends_at, '[)')`: uma por `staff_member_id` quando não nulo, outra por `business_id` quando staff for nulo, ambas somente para `pending_provider`, `confirmed`, `on_the_way` e `in_progress`. Assim não se depende da semântica de `NULL` em unique comum.
5. Sem `btree_gist`, locks e checagem transacional continuam obrigatórios. B-tree apenas acelera a busca; sozinho não impede overlap.

`pending_provider` existe somente em fluxo manual opcional/legado e bloqueia capacidade até confirmação/rejeição/cancelamento/expiração. Job idempotente expira no menor entre 24 horas e o início; não se usa `now()` em exclusion constraint. No booking online padrão `booking_mode = instant`, a criação já grava `confirmed` e o horário é barreira de capacidade; não há aprovação do profissional.

#### `appointment_status_history`

Possui `id`, `appointment_id`, `from_status` nullable apenas na criação, `to_status`, `changed_by_user_id` nullable para sistema, `reason`, `metadata` redactado e `created_at`. É append-only e toda transição segue a seção 5.

Implementado em `0015`/`0016` (TASK-008), ainda sem `business_notes`, `dispute_status`, `completion_reversed_at`, `metadata` do histórico e `version` da proposta; `appointment_reschedule_proposals` ganhou `proposed_by_role` (`customer`/`provider`).

### 4.6 Pedidos sob demanda e orçamentos — MVP

Implementado em `2026-12-16` somente o modo direto (migration `0022`): `business_id` obrigatório, contexto e endereços como snapshots, `expires_at` de 14 dias, `payment_method`/`payment_status` (mesmos enums de agendamento) no pedido e `quotes` com no máximo uma `accepted` por índice único parcial. `service_request_attachments`, localização estruturada e o modo aberto das tabelas abaixo ainda não existem.

#### `service_requests`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `city_id`, `customer_user_id` | PK e FKs obrigatórias; cidade é o escopo de descoberta e operação. |
| `business_id` | FK nullable; obrigatória somente em `request_mode = direct` e igual à cidade do negócio; nula em `open_category`. |
| `request_mode` | Enum `service_request_mode`: `direct`, `open_category`; default `direct`. |
| `service_id`, `category_id` | Categoria `service` obrigatória. No modo direto o serviço é opcional para descrição livre e, quando presente, deve ser `on_demand` do mesmo negócio; no aberto, `service_id` é nulo e a categoria, junto de descendentes, orienta o matching. |
| `location_id` | FK nullable; unidade do negócio somente no modo direto; nula no aberto antes da escolha. |
| `description` | Texto obrigatório mesmo com fotos, limitado e sanitizado; não deve conter contato/endereço completo por orientação de produto. |
| `urgency` | Enum `request_urgency`: `flexible`, `standard`, `urgent`; orienta expectativa, sem prometer atendimento. |
| `public_area_label` | Bairro ou área pública mínima; obrigatório no modo aberto e projetado aos convidados, sem rua, número, CEP ou coordenadas. |
| `service_address_snapshot` | `jsonb` nullable; endereço protegido de atendimento, nunca exposto à onda inicial do modo aberto. |
| `service_latitude`, `service_longitude`, `location_precision`, `coordinates_source` | Coordenadas protegidas do atendimento, precisão/fonte e uso somente para elegibilidade/área; nunca exibidas antes do aceite. |
| `preferred_starts_at`, `preferred_ends_at`, `preferred_timezone` | Janela UTC e timezone IANA; fim posterior ao início quando ambos existirem. |
| `context_type` | Enum `service_request_context`: `general`, `home_service`, `ride_like`. |
| `origin_address_snapshot`, `destination_address_snapshot` | Snapshots protegidos opcionais para `ride_like`; não criam sistema autônomo de transporte. |
| `status` | Enum `service_request_status`: `submitted`, `viewed`, `quoted`, `accepted`, `in_progress`, `completed`, `declined`, `cancelled`, `expired`; no aberto, `viewed`/`declined` pertencem ao convite e não são estados globais. |
| `accepted_quote_id` | FK nullable e única para `quotes`; obrigatória de `accepted` em diante e deve pertencer ao request e a um convite. |
| `on_the_way_at`, `arrived_at` | Marcos das ações de deslocamento/chegada; `on_the_way` é ação elegível de tracking, não um segundo status concorrente. |
| `expires_at` | Obrigatório no aberto e fixado em `created_at + 48h`; no direto, validade opcional conforme regra existente. |
| `cancellation_reason`, `declined_reason`, `completed_at` | Dados condicionais; `declined_reason` é usado no modo direto, enquanto a recusa aberta fica na invitation. |
| `dispute_status`, `dispute_reason`, `dispute_opened_by_user_id`, `dispute_opened_at`, `completion_reversed_at` | Disputa separada do status; invalidação remove elegibilidade. |
| `idempotency_key` | Unique por cliente quando presente. |
| `version` | Concorrência otimista. |

A constraint lógica `service_request_mode_shape_check` exige `business_id` no direto e a combinação `business_id is null`, `service_id is null`, `public_area_label not null` e `expires_at = created_at + interval '48 hours'` no aberto. A criação de qualquer request `direct`/`open_category` exige o consumo de 1 crédito de ação na mesma transação, via `credit_consumptions` com `action_type = quote_request` e unique por `service_request_id` (seção 8.6); sem crédito elegível não há request. `home_service` exige `service_address_snapshot`; `ride_like` exige origem/destino. A FK composta lógica `(accepted_quote_id, id)` referencia `(quotes.id, quotes.service_request_id)`, impedindo aceite de quote de outro request; `quotes` expõe unique auxiliar `(id, service_request_id)` (migration `0042`).

No pedido aberto ou direto de orçamento, o fornecedor pode ser um perfil com serviço `on_demand` ativo ou com categoria correspondente em `business_quote_categories`; essa segunda via não autoriza appointment/produto internos sem item. A projeção inicial de `open_category` não inclui `service_address_snapshot`, coordenadas ou nome completo; a foto do cliente não entra. As iniciais do cliente são derivadas de `user_profiles.display_name` na resposta (primeira letra do primeiro e do último nome; uma inicial se houver nome único), sem criar cópia pública do nome. O endereço completo e a mídia só são retornados para cliente e negócio escolhido após `accepted`, sob autorização revalidada. Antes do aceite não há foto do cliente (ADR 0023); as iniciais são derivadas e a imagem pública do negócio é a única logo/identidade definida em `business_media`.

> Implementação (`TASK-027`, migration `0029`): `source_event_key` faz também o papel da chave de idempotência (`unique (user_id, source_event_key)`; `free_initial`, `level:<id>`, `month:<AAAA-MM>`, `admin:<chave>`); revogação grava um lote `admin_adjustment` com quantidade 0; `promotion_post_id` ainda não tem FK.

#### `credit_grants`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `user_id` | UUID PK e FK do titular; créditos são pessoais, não transferíveis, não vendáveis e usados em nome do próprio usuário. |
| `source` | Enum `credit_source`: `free_initial`, `level_up`, `paid_monthly`, `admin_adjustment`. |
| `level_id`, `reference_subscription_id` | FKs nullable; `level_id` obrigatório em `level_up`; `reference_subscription_id` opcional em `paid_monthly` para auditoria da concessão que originou a recarga (mesmo com dois planos ativos há apenas uma recarga por usuário/período); nulos em `free_initial`. |
| `period_start`, `period_end` | Período mensal-calendário UTC (`period_start` primeiro dia 00:00 UTC; `period_end` primeiro dia do mês seguinte) obrigatório em `paid_monthly`; nulos nos demais. Não definem expiração de crédito, apenas idempotência da recarga. |
| `quantity`, `consumed_quantity` | `quantity >= 0` e `0 <= consumed_quantity <= quantity`; `free_initial = 1`; `level_up` registra `1` se adicionado ou `0` quando o saldo já estava no teto; `paid_monthly` registra `0..3` igual ao valor efetivamente adicionado após o teto; `admin_adjustment` registra o valor concedido. |
| `status` | Enum `credit_grant_status`: `active`, `revoked`; créditos não expiram individualmente. `revoked` exige auditoria e só atinge saldo não usado. |
| `granted_by_user_id`, `reason` | Obrigatórios em `admin_adjustment`; revogação/ajuste exige motivo e trilha. |
| `source_event_key`, `idempotency_key` | Identidades idempotentes: `free_initial` único por usuário; `level_up` único por `(user_id, level_id)`; `paid_monthly` único por `(user_id, period_start)`; `admin_adjustment` único por chave/usuário. |
| `created_at`, `updated_at` | Instantes UTC obrigatórios. |

O saldo é a soma de `quantity - consumed_quantity` dos lotes `active` e nunca pode ultrapassar **5**. Todo usuário recebe 1 `free_initial` uma vez, sem cota mensal. Cada nível 2–4 com `credit_bonus = 1` cria ou recupera um `level_up` único por usuário/nível; se o saldo já estava em 5, o lote é registrado com quantidade 0 (excedente descartado, sem crédito pendente). Queda de nível não revoga crédito, salvo fraude/ajuste auditado.

Enquanto houver ao menos um plano pago ativo do usuário (`customer_pro` ou `professional_plus`), o worker de recarga cria exatamente um `paid_monthly` por `(user_id, period_start)` no mês-calendário UTC, com `quantity = min(3, 5 - saldo_atual)`; se o saldo já for 5, registra quantidade 0 para marcar o período sem adicionar crédito. Os dois planos não somam recargas. Créditos não expiram individualmente enquanto a conta estiver ativa; a expiração do plano apenas interrompe novas recargas e não apaga saldo/histórico.

#### `credit_consumptions`

Possui `id`, `grant_id`, `user_id`, `action_type`, `service_request_id` nullable, `promotion_post_id` nullable, `quantity` com check `quantity = 1`, `consumed_at`. `action_type` é enum `credit_action_type`: `quote_request`, `promotion_publish`. Um check lógico exige exatamente uma das FKs de ação conforme o tipo; há unique parcial por `service_request_id` e por `promotion_post_id` e índice `(user_id, consumed_at)`. Consumos são append-only e não são apagados em cancelamento, expiração, pausa ou encerramento.

Toda ação que consome crédito executa na mesma transação: bloqueia os lotes `active` do usuário em ordem determinística, verifica saldo > 0, escolhe o lote FIFO mais antigo por `(created_at, id)` com `consumed_quantity < quantity`, insere a ação, insere `credit_consumptions` único para o recurso e incrementa `consumed_quantity`. `service_requests` direto/aberto usa `action_type = quote_request`; a publicação de `promotion_posts` usa `action_type = promotion_publish`. Falha de validação ou erro técnico reverte tudo sem consumo; retry com a mesma chave de idempotência retorna a ação/consumo existente sem novo débito. Cancelar/expirar request ou pausar/encerrar/expirar promoção não devolve crédito; somente `admin_adjustment` auditado compensa erro comprovado da plataforma ou revoga saldo não usado em fraude. O contador/barra `X/5` do app é projeção dos lotes/consumos ativos, sem tabela de saldo mutável paralela; créditos não alteram busca, propostas, agenda ou ranking.

> Implementação (`TASK-017`, migration `0026`): no modo aberto `business_id` e o nome do negócio são preenchidos no aceite; o local público é `public_area_label` (bairro da lista); convites são criados na transação do pedido e ainda não há onda/`scheduled` (`TASK-018`).

#### `service_request_invitations`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `service_request_id`, `business_id` | PK e FKs obrigatórias; `unique (service_request_id, business_id)` e unique auxiliar `(service_request_id, business_id)` para FKs de quote. |
| `wave` | Enum `invitation_wave`: `priority`, `standard`. |
| `status` | Enum `service_request_invitation_status`: `scheduled`, `invited`, `viewed`, `quoted`, `declined`, `expired`, `cancelled`. |
| `available_at` | Instante UTC em que o convite pode ser notificado/exibido; `priority` em `t0`, `standard` em `t0+6h`, exceto fallback sem prioritário em `t0`. |
| `eligibility_snapshot` | `jsonb` mínimo e redigido com serviço/categoria correspondente, indicador de área/cidade/preferência e feature da onda; sem contato, endereço ou mídia. |
| `notified_at`, `viewed_at`, `responded_at` | Marcos de entrega, leitura e primeira resposta. |
| `decline_reason`, `cancelled_reason` | Motivo condicional; recusa individual não altera o status global do request. |
| `idempotency_key` | Chave de criação de convite, unique por request/negócio quando repetível. |
| `created_at`, `updated_at` | Instantes UTC obrigatórios. |

O fan-out cria convites para todos os negócios elegíveis em uma transação/worker idempotente, sem limite arbitrário; processamento em lotes não pode omitir elegível. `scheduled` só pode ser notificado a partir de `available_at`; `cancelled`/`expired` não voltam a `active`. Ao aceitar um orçamento, os convites restantes passam a `cancelled`; ao expirar o request, a `expired`. Antes de notificar ou aceitar quote, a aplicação revalida que o negócio continua ativo/aprovado, com serviço na categoria/área e membership autorizado; suspensão/opt-out posterior suprime a nova notificação sem apagar o snapshot histórico. O histórico abaixo é append-only.

#### `service_request_invitation_status_history`

Possui `id`, `invitation_id`, `from_status` nullable apenas na criação, `to_status`, `changed_by_user_id` nullable para sistema, `reason`, `metadata` redigido e `created_at`. Toda transição de convite/onda registra linha; a recusa do profissional não é promovida a recusa global do pedido.

#### `service_request_attachments`

Possui `id`, `service_request_id`, `media_id`, `uploaded_by_user_id`, `sort_order`, `created_at` e `unique (service_request_id, media_id)`. A mídia é privada; no modo aberto, somente cliente e administradores autorizados acessam antes do aceite e, depois, somente cliente e negócio escolhido. O request admite até 3 imagens de 5 MB cada, opcionais; a descrição textual continua obrigatória e remoções antes do envio atualizam os vínculos. Nenhum convidado recebe URL de mídia na projeção inicial.

#### `quotes`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `service_request_id`, `business_id`, `created_by_user_id` | PK e FKs; `business_id` deve ter convite no request; autor deve ser membro autorizado desse negócio. |
| `quote_version` | Inteiro positivo; `unique (service_request_id, business_id, quote_version)`; cada revisão é uma nova versão imutável por negócio. |
| `amount_minor`, `currency` | Total final, inteiro não negativo e `BRL` no MVP. |
| `description`, `conditions_text`, `travel_terms_text` | Escopo, condições e deslocamento informados antes do aceite. |
| `estimated_duration_minutes` | Estimativa opcional positiva. |
| `proposed_starts_at`, `proposed_ends_at` | Disponibilidade/janela opcional UTC. |
| `valid_until` | Validade obrigatória. |
| `status` | Enum `quote_status`: `sent`, `accepted`, `rejected`, `withdrawn`, `expired`, `superseded`. |
| `version` | Concorrência otimista. |

Quote `sent` é imutável em preço/escopo; revisão cria outra versão do mesmo negócio e marca a anterior `superseded`. No modo aberto, a escrita valida em transação que existe invitation para `(service_request_id, business_id)` e que o autor é membro autorizado; a unique do convite é a barreira de corrida. O modo aberto aceita propostas independentes de vários negócios, mas somente uma `accepted` global; as demais são encerradas como `rejected` com motivo de não seleção e os convites viram `cancelled`. `service_requests.accepted_quote_id` é único e valida o request/convite. Nenhum negócio vê quotes de concorrentes. O valor aceito não muda com o catálogo.

`service_request_status_history`, `quote_status_history` e `service_request_invitation_status_history` seguem o padrão append-only: `id`, respectivamente `service_request_id`/`quote_id`/`invitation_id`, `from_status`, `to_status`, `changed_by_user_id`, `reason`, `metadata` e `created_at`.

### 4.7 Pedidos de produtos — MVP

Implementado em `2026-12-16` para retirada (migration `0023`). `delivery` existe nos enums e constraints, mas ainda não é aceito pela API; `location_id`, `estimated_fulfillment_at`, `payment_notes`, `dispute_status` e `completion_reversed_at` ainda não existem, e a disputa é registrada por motivo/autor/data.

#### `orders`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `order_number` | UUID PK e código público único, não sequencial previsível. |
| `city_id`, `business_id`, `customer_user_id`, `location_id` | FKs; cidade igual à do negócio e location compatível com fulfillment. |
| `status` | Enum `order_status`: `pending_provider`, `confirmed`, `preparing`, `ready_for_pickup`, `ready_for_delivery`, `out_for_delivery`, `completed`, `rejected`, `cancelled`, `expired`. |
| `fulfillment_type` | Enum `order_fulfillment_type`: `pickup`, `delivery`. |
| `fulfillment_address_snapshot` | `jsonb` obrigatório para delivery e nulo para pickup. |
| `requested_fulfillment_at`, `estimated_fulfillment_at`, `business_timezone` | Data desejada/previsão UTC e timezone; preorder valida corte/antecedência/capacidade. |
| `expires_at` | Limite de confirmação/rejeição calculado pelo prazo dos itens e exibido ao cliente. |
| `subtotal_minor`, `delivery_fee_minor`, `discount_minor`, `total_minor`, `currency` | Inteiros; taxas/descontos não negativos, total não negativo e moeda única. |
| `payment_method` | Enum `direct_payment_method`: `pix`, `cash`, `provider_card_machine`, `other_direct`; nullable até acordo. |
| `payment_notes` | Instruções não sensíveis; nunca cartão, autenticação ou token. |
| `business_name_snapshot`, `customer_name_snapshot`, `customer_phone_e164_snapshot` | Snapshots mínimos. |
| `cancellation_reason`, `confirmed_at`, `completed_at` | Marcos condicionais e ator no histórico. |
| `dispute_status`, `dispute_reason`, `dispute_opened_by_user_id`, `dispute_opened_at`, `completion_reversed_at` | Disputa separada; pagamento informado e execução permanecem independentes. |
| `idempotency_key` | Unique por cliente quando presente; retry não duplica pedido. |
| `version` | Concorrência otimista. |

`payment_method` registra apenas o meio direto combinado, não cobrança, confirmação bancária ou repasse. `other_direct` somente declara outro método direto previamente combinado; não habilita gateway nem armazenamento de instrumento de pagamento. Não existem `payment_transactions`, tokens de cartão, credenciais de gateway, split, merchant account ou wallet.

`orders` representa apenas o pedido interno criado a partir de um carrinho totalmente calculável. O `cart_handoff` por WhatsApp é construído no cliente a partir dos itens/opções e enviado ao contato comercial; não insere `orders`, não reserva capacidade/estoque, não cria histórico de pedido e não habilita review/pontos. Nenhuma URL de WhatsApp ou conteúdo da mensagem é armazenado como pedido.

> Implementação parcial (migration `0033`, `2026-12-17`): `appointments`, `service_requests` e `orders` ganharam `dispute_resolution` (`dismissed` ou `execution_invalidated`), `dispute_resolution_notes`, `dispute_resolved_by_user_id`, `dispute_resolved_at` e `completion_reversed_at`. O enum `engagement_dispute_status` ainda não existe: a contestação aberta é `dispute_opened_at` não nulo; rejeitá-la o zera (o histórico fica nessas colunas e na auditoria) e reverter a conclusão mantém `dispute_opened_at` e preenche `completion_reversed_at`.

Nos três engajamentos, enum `engagement_dispute_status`: `none`, `open`, `resolved`, `execution_invalidated`. Disputa não sobrescreve o histórico operacional nem prova pagamento. `execution_invalidated` exige `completion_reversed_at`, ator/motivo e dispara revisão de elegibilidade, review e estorno idempotente de pontos; `resolved` preserva elegibilidade somente se a execução continuar válida.

#### `order_items` e `order_item_options`

| Tabela | Colunas importantes e regras |
|---|---|
| `order_items` | `id`, `order_id`, `product_id`, `product_name_snapshot`, `unit_price_minor_snapshot`, `quantity`, `line_total_minor`, `preparation_minutes_snapshot`; quantidade positiva e preços não negativos. |
| `order_item_options` | `id`, `order_item_id`, `product_option_id`, `option_name_snapshot`, `unit_additional_price_minor_snapshot`, `created_at`; `unique (order_item_id, product_option_id)`. |

Cada adicional é unitário: `line_total_minor = quantity * (unit_price_minor_snapshot + soma(unit_additional_price_minor_snapshot))`. As opções devem satisfazer grupos, mínimos, máximos e disponibilidade na confirmação.

#### `order_status_history`

Padrão append-only com `id`, `order_id`, `from_status`, `to_status`, `changed_by_user_id`, `reason`, `metadata` e `created_at`.

### 4.8 Notificações e outbox — MVP

#### `device_tokens`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `user_id` | PK e FK. |
| `platform` | Enum `device_platform`: `ios`, `android`, `web`. |
| `provider_key` | Identificador neutro do adapter configurado, sem acoplar o schema a fornecedor. |
| `token_hash` | Hash de deduplicação; `unique (provider_key, token_hash)`. |
| `token_ciphertext` | Token cifrado, acessível somente ao fluxo de envio. |
| `device_name` | Rótulo opcional minimizado. |
| `last_seen_at`, `revoked_at` | Atividade e revogação; token revogado não recebe entrega. |

Push Expo previsto na arquitetura é um adapter possível; o modelo permanece provider-agnostic. Tokens inválidos são revogados, e tokens não são armazenados em logs ou analytics.

#### `notification_preferences`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `user_id`, `notification_type`, `channel` | PK, titular, tipo e canal; `unique (user_id, notification_type, channel)`. |
| `enabled` | Booleano obrigatório. Para `appointment_reminder`, a preferência transacional é habilitada por default e não depende de marketing; a entrega ainda exige canal disponível/verificado. |
| `reminder_offsets_minutes` | `integer[] null`; offsets habilitados naquela linha de canal, com inteiros positivos e sem duplicados. O conjunto default de produto é `'{1440,60}'`: push inicia com `'{1440,60}'` e email com `'{1440}'`, podendo o usuário incluir `60` no email. Obrigatório e não vazio somente para `appointment_reminder`; obrigatoriamente nulo nos demais tipos. `immediate` é comportamento derivado, não offset persistido. |
| `created_at`, `updated_at` | Timestamps UTC obrigatórios. |

- Enum `notification_channel`: `push`, `email`.
- Enum `notification_type`: `security`, `appointment_update`, `appointment_reminder`, `service_request_update`, `quote_update`, `quote_request_opportunity`, `order_update`, `tracking_update`, `review_request`, `gamification_update`, `marketing`.
- `quote_request_opportunity` é distinto de `quote_update`: o primeiro informa a existência de um pedido aberto elegível e respeita `business_lead_preferences` por categoria; o segundo cobre mudanças de uma proposta/negociação já existente. A oportunidade é transacional habilitada por padrão nos canais disponíveis, respeita opt-out/preferência do usuário e permanece na caixa interna mesmo quando push/e-mail estão desabilitados ou agrupados.
- A constraint lógica `notification_preferences_reminder_offsets_check` impede offsets em tipos diferentes de `appointment_reminder` e exige array válido nesse tipo. Alterações de offsets/canal substituem somente jobs ainda não enviados; histórico e chaves já aceitos não são reescritos.
- `appointment_reminder` separa preferências de lembrete de `appointment_update`, que permanece reservado às mudanças críticas de estado. Marketing também exige consentimento vigente. Comunicações `security` essenciais não são tratadas como marketing; permanecem sujeitas a minimização.

#### `notifications`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `user_id`, `notification_type`, `city_id` | Destinatário, classificação e contexto local quando aplicável. |
| `is_critical` | Define política de canais/tentativas; eventos críticos tentam push e email disponíveis/verificados. Todo `appointment_reminder` usa `false`. |
| `title`, `body` | Sem OTP, token, localização precisa ou dado sensível desnecessário. |
| `data` | `jsonb` com IDs/rotas mínimas; autorização é revalidada ao abrir. Em lembretes, guarda `appointment_id`, `reminder_offset`, `scheduled_starts_at` e `assigned_staff_member_id` para identidade/revalidação. |
| `deduplication_key` | `unique (user_id, notification_type, deduplication_key)`. Em lembretes, é a forma canônica da identidade completa definida abaixo, incluindo canal. |
| `status` | Enum `notification_status`: `queued`, `processing`, `sent`, `partially_sent`, `failed`, `cancelled`. |
| `scheduled_for` | Não enviar antes desse instante; considera offset e eventual deferimento por horário silencioso, sem substituir a validação de obsolescência. |

#### `notification_deliveries`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `notification_id`, `channel` | Uma linha por canal/destino lógico. |
| `device_token_id` | Obrigatório para push e nulo para email. |
| `destination_ciphertext`, `destination_masked` | Email protegido quando aplicável. |
| `provider_key` | Adapter escolhido. |
| `idempotency_key` | Unique; mesmo evento/destino/canal/finalidade não duplica envio. |
| `provider_message_id` | ID externo, com unicidade parcial por provider quando disponível. |
| `status` | Enum `notification_delivery_status`: `pending`, `retrying`, `sending`, `sent`, `delivered`, `failed`, `suppressed`. |
| `attempt_count`, `max_attempts`, `next_attempt_at` | Backoff com jitter e limite. |
| `last_error_code` | Classe sanitizada, sem payload/credencial. |
| `sent_at`, `delivered_at` | `sent` é aceite do provider; `delivered` exige confirmação suportada. |

Eventos críticos usam push e email quando ambos estiverem verificados/disponíveis; ausência/falha de um canal degrada para o outro e fica observável. A política default é no máximo 5 tentativas em 30 minutos para críticos e 3 em 15 minutos para não críticos, somente em erros transitórios. `max_attempts` materializa a política; estado atual continua consultável sem notificação.

#### Ciclo de vida de `appointment_reminder`

Não há tabela específica de lembretes. `notifications.scheduled_for`/`status`, `notification_deliveries`, `outbox_events.available_at` e workers representam jobs futuros, tentativas e resultados. Após a confirmação do appointment, os defaults são offsets `1440` e `60` minutos para cliente e profissional atribuído; 24h usa push/email conforme as preferências por canal e 1h prioriza push, com email opcional. Lembretes são transacionais habilitados por default, não exigem consentimento de marketing, usam `is_critical=false` e seguem o limite não crítico de 3 tentativas transitórias em 15 minutos.

1. **Identidade:** a chave canônica combina `appointment_id`, `reminder_offset` (`1440`, `60` ou `immediate`), `recipient_user_id`, `channel`, `scheduled_starts_at` e `assigned_staff_member_id`. `scheduled_starts_at` é o início do appointment usado no agendamento do lembrete, não `notifications.scheduled_for`; staff ausente tem representação canônica nula. `notifications.user_id` representa o destinatário, a serialização canônica/hash fica em `deduplication_key` e `notification_deliveries.idempotency_key` deriva da mesma identidade. Retry, replay e recuperação preservam exatamente essa identidade, sem novo envio após aceite já registrado.
2. **Destinatários:** o cliente é `appointments.customer_user_id`. O staff só recebe quando `staff_members.user_id` estiver preenchido e corresponder a `business_members` ativo no mesmo negócio. `owner`/`manager` recebe somente com alertas operacionais habilitados nas preferências aplicáveis. Se o staff atribuído não tiver conta ativa vinculada, o lembrete dele usa como fallback os `owner`/`manager` elegíveis, mantendo o `assigned_staff_member_id` original na identidade e deduplicando por `recipient_user_id`. Não se cria conta nem se duplica dado de usuário para staff sem vínculo.
3. **Cancelamento e substituição:** transições para `cancelled`, `completed`, `expired` ou `no_show` cancelam jobs ainda não enviados na mesma operação de domínio e suprimem deliveries pendentes. Reagendamento aceito cancela os jobs do horário anterior e cria os do novo, com nova `scheduled_starts_at`. Reatribuição cancela/substitui somente lembretes de staff/fallback, movendo-os ao novo staff; não reemite lembrete de cliente somente por essa mudança. Uma notification cancelada antes do envio nunca transiciona para `sent`. Mudanças críticas continuam usando `appointment_update`, sem sofrer cancelamento, preferência ou horário silencioso dos lembretes.
4. **Revalidação:** imediatamente antes de entregar, o worker relê appointment e destinatário, valida estado não terminal, `starts_at` atual, preferência/canal e staff atribuído quando aplicável. Não envia após o início nem se o job tiver sido substituído, cancelado ou se tornado obsoleto; a decisão e o claim do delivery são serializados para que cancelamento anterior ao envio não termine em `sent`.
5. **Pouca antecedência:** dentro de 24h, somente offsets cujo instante calculado ainda seja futuro são criados. Confirmação dentro de 1h pode criar no máximo um `immediate` por destinatário/canal, deduplicado pela mesma identidade; nesse caso não se cria outro job independente de `60` minutos.
6. **Timezone e horário silencioso:** `appointments.business_timezone` governa a apresentação e os cálculos civis do negócio; `user_profiles.timezone`, `quiet_hours_start_local` e `quiet_hours_end_local` governam a janela silenciosa de cada destinatário, default `20:00`–`08:00`. Um envio nessa janela é diferido para a próxima janela permitida, sem alterar sua identidade. Se o deferimento ultrapassar `starts_at`, o job é pulado/cancelado como obsoleto, nunca enviado tarde.

#### `outbox_events`

| Coluna | Tipo lógico e regras |
|---|---|
| `id` | UUID PK e ID usado pelos consumidores. |
| `event_type`, `aggregate_type`, `aggregate_id`, `city_id` | Metadados de integração controlados e escopo local; não substituem FKs transacionais. |
| `payload` | `jsonb` mínimo e versionado, sem segredos. |
| `idempotency_key` | `text not null unique`, estável para o fato de domínio. |
| `status` | Enum `outbox_status`: `pending`, `processing`, `published`, `failed`. |
| `available_at`, `attempt_count`, `max_attempts` | Agendamento e retry com backoff. |
| `locked_at`, `locked_by` | Lease do worker; processing expirado volta a `pending`. |
| `published_at`, `last_error_code` | Resultado e diagnóstico sanitizado. |

Mudança de domínio e insert no outbox compartilham a transação. Workers fazem claim com locks/`skip locked` conceitual, leases e consumidores idempotentes. A deduplicação final usa `outbox_events.id` e chaves de notificação/delivery. Não há tabela local de Redis: localmente a arquitetura usa adapter `inline`; CI/staging/produção usam Redis/BullMQ fora do schema relacional, sem torná-lo fonte de verdade.

### 4.9 Tracking consentido e temporário — MVP

#### `tracking_sessions`

| Coluna | Tipo lógico e regras |
|---|---|
| `id` | UUID PK. |
| `appointment_id`, `service_request_id`, `order_id` | FKs nullable para as três origens possíveis. |
| `status` | Enum `tracking_status`: `inactive`, `active`, `arrived`, `completed`, `cancelled`, `expired`. |
| `created_by_user_id` | Profissional/membro autorizado que iniciou. |
| `consent_granted_by_user_id`, `consented_at`, `consent_version` | Consentimento explícito do fornecedor por sessão antes da primeira posição. |
| `consent_revoked_at`, `revocation_reason` | Obrigatórios quando houver revogação, sem apagar o registro mínimo do consentimento; a sessão vai a `cancelled`. |
| `started_at`, `ended_at`, `last_point_at` | Ciclo de vida; `ended_at` obrigatório nos estados terminais, inclusive na revogação. |
| `expires_at` | Limite máximo de 12 horas para ativação; não confundir com autorização de leitura após o fim. |
| `access_expires_at` | Acesso curto à posição após encerramento, sempre no máximo 15 minutos após `ended_at`; um limite anterior já existente prevalece. |
| `retention_until` | Limite para retenção dos pontos precisos. |
| `access_token_hash` | Hash de token opcional de leitura; claro somente na emissão. |
| `version` | Concorrência otimista. |

A constraint `tracking_exactly_one_source` exige exatamente uma das três FKs não nula. Todas são FKs reais, indexadas; não há polimorfismo solto. Unique parcial em cada FK admite no máximo uma sessão por engajamento no MVP.

Uma sessão pode ser preparada como `inactive`, sem coordenadas, mas sua ativação para `active` só é válida na mesma transação da ação `on_the_way` e com consentimento vigente:

- em appointment, a transição é para `appointments.status = on_the_way`;
- em request, a ação grava `service_requests.on_the_way_at` e o estado operacional `in_progress`;
- em order delivery, a ação `on_the_way` produz `orders.status = out_for_delivery`.

Chegada, conclusão, cancelamento ou expiração encerra a coleta. Chegada/conclusão/cancelamento da origem e a atualização correspondente da sessão ocorrem na mesma transação; atingir 12 horas gera `expired`.

A revogação de consentimento, tanto a partir de `inactive` quanto de `active`, transiciona a sessão para `cancelled` na mesma transação, grava `consent_revoked_at`, `revocation_reason` e `ended_at` e passa a rejeitar imediatamente novos pontos. Nessa mesma escrita, `access_expires_at` é definido ou mantido de modo a não ultrapassar 15 minutos após `ended_at`. Não há coleta antes da ativação nem após `ended_at`; nenhum estado terminal para coleta retorna a `active` ou reabre a sessão.

Na migration `0038` ainda não existem `access_token_hash` (não há leitura por token), `speed_mps` nem `heading_degrees`; entram quando houver quem os use.

#### `tracking_points`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `tracking_session_id` | PK e FK obrigatória. |
| `sequence_no` | Inteiro positivo; `unique (tracking_session_id, sequence_no)`. |
| `client_event_id` | UUID/chave do cliente; `unique (tracking_session_id, client_event_id)` para ingestão idempotente. |
| `recorded_at` | Instante UTC da medição, com tolerância de atraso. |
| `latitude`, `longitude` | Coordenadas válidas e precisas. |
| `accuracy_m` | Precisão do dispositivo; valores implausíveis são rejeitados. |
| `speed_mps`, `heading_degrees` | Opcionais, com faixas válidas. |
| `created_at` | Recebimento no servidor; append-only. |

Somente o fornecedor participante autorizado envia pontos; nunca se coleta localização do cliente. Cliente da origem e membros autorizados leem por polling autenticado; suporte exige caso ativo, escopo temporal e auditoria. Token convidado é somente leitura, expira e é revogado no encerramento. Ingestão valida sessão `active`, autenticidade, freshness, frequência-alvo de 30 segundos e precisão; após 120 segundos, a interface marca dado desatualizado. Chegada manual é permitida sem usar localização como prova. Localização nunca é pública nem aparece em logs/métricas.

#### `tracking_access_grants`

Acesso excepcional do suporte (migration `0041`): `id`, `tracking_session_id` (cascade), `granted_to_user_id`, `case_reference`, `justification`, `expires_at` (5 a 60 minutos) e `created_at`. A leitura exige a mesma pessoa e prazo vigente, respeita o limite de 15 minutos após o fim da sessão e é auditada (`tracking_access_granted`, `tracking_access_read`), sem coordenadas na auditoria.

### 4.10 Reviews e moderação — MVP

#### `reviews`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `author_user_id`, `business_id` | Autor e negócio avaliado. |
| `staff_member_id` | FK nullable; staff pertence ao negócio e deve ter participado quando a origem tiver staff explícito. |
| `appointment_id`, `service_request_id`, `order_id` | FKs nullable para a origem real. |
| `rating` | `smallint`, check entre 1 e 5. |
| `comment` | Texto opcional limitado e moderável. |
| `status` | Enum `review_status`: `published`, `hidden`, `removed`. |
| `current_revision` | Inteiro positivo; aponta logicamente para a revisão publicada mais recente. |
| `submitted_at`, `editable_until` | Envio em até 30 dias da conclusão e edição permitida por 7 dias após o envio. |
| `moderation_reason`, `moderated_by_user_id`, `moderated_at` | Trilha da decisão, sem alterar nota para favorecer uma parte. |
| `appeal_reason`, `appealed_at`, `appeal_decision`, `appeal_decision_reason`, `appeal_decided_at` | Recurso do autor (um por avaliação) e decisão fundamentada; `appeal_decision` é o enum `review_appeal_decision` (`restored`, `upheld`). Restauração volta a `published` se elegível. |

A constraint `review_exactly_one_source` exige exatamente uma FK de origem. Três unique parciais, uma por FK não nula, garantem uma review por origem. FKs compostas lógicas `(source_id, business_id)` para as origens garantem o mesmo negócio; as origens expõem unique auxiliar `(id, business_id)`.

Elegibilidade transacional:

- appointment `completed`, com autor igual a `customer_user_id`;
- service request `completed`, com quote aceita e autor cliente;
- order `completed`, com autor cliente;
- nos três casos, `dispute_status` não pode ser `open` nem `execution_invalidated`, `completion_reversed_at` deve ser nulo e o envio deve ocorrer em até 30 dias da conclusão.

A criação bloqueia/valida a origem; FK sozinha não prova elegibilidade. Revisão de conclusão por suporte registra disputa/ator/motivo e pode invalidar elegibilidade sem apagar histórico. Review não nasce de intenção, contato externo, pagamento informado, localização ou claim. O mesmo usuário não pode contratar a si mesmo para gerar review/pontos.

#### `review_revisions`

Possui `id`, `review_id`, `revision_number`, `rating`, `comment`, `edited_by_user_id`, `created_at` e `unique (review_id, revision_number)`. É append-only e guarda cada versão, inclusive a inicial. A FK composta lógica `(reviews.id, reviews.current_revision)` referencia `(review_revisions.review_id, review_revisions.revision_number)`, impedindo apontar para revisão de outra review; essa FK é adiável dentro da transação de criação. Somente o autor edita dentro de `editable_until`; moderação não cria edição de conteúdo em nome do autor. Agregados usam somente a revisão atual de reviews `published` e elegíveis, exibindo média e contagem juntas.

#### `review_reports`

Possui `id`, `review_id`, `reporter_user_id`, `reason`, `details`, `status`, `resolution_notes`, `reviewed_by_user_id`, `reviewed_at` e timestamps.

- Enum `review_report_reason`: `spam`, `offensive`, `harassment`, `discrimination`, `personal_data`, `conflict_of_interest`, `not_related_to_engagement`, `fake`, `other`.
- Enum `review_report_status`: `open`, `under_review`, `resolved`, `dismissed`.
- No máximo uma denúncia `open`/`under_review` por `(review_id, reporter_user_id)`.
- Ocultar/remover review e resolver denúncia gera `audit_logs` na mesma operação.

Resposta do profissional e review bilateral são extensões futuras; não se adiciona um campo polimórfico de autor/alvo ao MVP.

### 4.11 Gamificação — MVP

> Implementação (`TASK-011`, migration `0028`): `point_transactions` guarda também `occurred_at` (instante do fato, base do limite mensal); a primeira conquista de nível fica em `level_achievements` (`unique (user_id, level_id)`), consumida por `TASK-027`. `badges` e `user_badges` ainda não existem. `entitlement_grants` existe desde a migration `0035` (ver §`entitlement_grants`). `provider_unlocks` (migration `0037`) guarda a liberação temporária de fornecedor do nível 3: `unique (user_id, level_id)`, `expires_at` 30 dias e, ao ativar, `activated_at` + `grant_id` da concessão `profile_photo_bonus`.

#### `point_transactions`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `user_id` | PK e titular. |
| `points` | `integer not null`, diferente de zero; positivo para crédito e negativo para débito. |
| `transaction_type` | Enum `point_transaction_type`: `earn`, `expire`, `adjustment`, `reversal`. |
| `event_type` | Regra controlada: `recurrence_completed`, `review_published`, `punctuality_confirmed`, `profile_completed`, `admin_adjustment` ou `reversal`. |
| `rule_version` | Versão obrigatória da regra; mudanças não são retroativas, salvo correção documentada. |
| `source_entity_id` | UUID lógico da origem quando aplicável; metadado histórico, não FK polimórfica. |
| `source_event_key` | Chave estável derivada da origem e `event_type`, sem variar com `rule_version`; `unique (user_id, source_event_key)` impede prêmio duplicado. |
| `idempotency_key` | Unique por usuário para repetir exatamente a mesma escrita sem duplicar lançamento. |
| `reverses_transaction_id` | Auto-FK nullable e única; obrigatória para `reversal`, nunca autorreferente. |
| `description`, `metadata` | Explicação e metadados mínimos, sem dado sensível. |
| `created_at` | Único timestamp; append-only. |

O saldo de pontos é a soma dos lançamentos; qualquer projeção/cache é reconstruível e não substitui o ledger. Nível usa pontos válidos elegíveis. Não existe resgate de pontos por cupons, bens, serviços ou créditos de cotação, nem conversão em dinheiro, transferência ou pagamento de contratação; pontos servem a níveis, selos e critérios de progresso. Apenas reversões de créditos anteriormente válidos podem produzir saldo negativo, sem gerar dívida/cobrança. Ajuste administrativo exige auditoria.

#### `levels`, `badges`, `user_badges`

- `levels`: `id`, `code` único, `name`, `minimum_lifetime_points >= 0`, `credit_bonus >= 0` default `0`, `sort_order` único, `is_active`. Seed: `level_1` com bônus `0`; `level_2`–`level_4` com bônus `1`, cada nível concedendo +1 crédito permanente de ação na primeira conquista, uma vez por usuário/nível.
- `badges`: `id`, `code` único, `name`, `description`, `kind`, `criteria_key` controlado, `is_active`; enum `badge_kind`: `community`, `highlight`, `verified`. `verified` só decorre de verificação cadastral/claim e nunca de pontos/plano.
- `user_badges`: `id`, `user_id`, `badge_id`, `source_event_key`, `awarded_at`; `unique (user_id, badge_id)` para conquistas únicas e `unique (user_id, source_event_key)` para idempotência.

Critérios são código versionado, não SQL arbitrário persistido. Eventos repetidos não duplicam pontos/badges.

#### `entitlement_grants`

Possui `id`, `user_id`, `entitlement_key`, `source_event_key`, `point_transaction_id` nullable, `starts_at`, `ends_at`, `status`, `revoked_at`, `created_at` e `updated_at`.

- Enum `entitlement_grant_status`: `active`, `revoked`.
- `ends_at > starts_at`; `unique (user_id, source_event_key, entitlement_key)`.
- Benefício efetivo exige `active` e instante dentro da vigência; expiração deriva de `ends_at`, sem status redundante.

Seu escopo é exclusivamente conceder **capacidades temporárias da plataforma**, como a liberação de 2 fotos adicionais de fornecedor por 7 dias. Não representa cupom, crédito de ação, quantidade de cota ou resgate; créditos de ação usam `credit_grants`/`credit_consumptions` e nunca são substituídos por um registro de `entitlement_grants`. Não há cupons, campanhas de benefícios de parceiros ou benefícios resgatáveis no MVP.

Não há compra de ranking, prioridade de review ou promessa pay-to-win. Pontos/planos não alteram a autenticidade de reviews nem a ordem orgânica de forma oculta.

Não existem `benefit_campaigns`, `benefit_redemptions`, `partner_coupon`, campanhas de benefícios de parceiros ou resgates de pontos no MVP. A monetização ocorre apenas por planos, e os pagamentos de contratações seguem externos entre cliente e profissional.

### 4.12 Planos e entitlements — MVP, sem billing automático

> Implementação (`TASK-013`, migration `0025`): `free` é o padrão sem linha em `subscriptions`; vigência é decidida por data, mesmo antes de o status virar `expired`; `entitlement_grants` (migration `0035`: só `profile_photo_bonus`, 1 a 2 fotos por até 7 dias, checados no banco, concedido só pelo `admin` com auditoria) e o evento `subscription.entitlement_changed` na outbox existem; trial ainda não.

#### `plans`

Possui `id`, `code`, `name`, `description`, `audience`, `status`, `created_at`, `updated_at` e `unique (code, audience)`.

- Enum `plan_audience`: `professional`, `customer`.
- Enum `plan_status`: `active`, `inactive`.
- Seeds: `free` para cada audiência, `professional_plus` para `professional` e `customer_pro` para `customer`. Não há preço de cobrança, external customer ID, gateway, anúncios ou feature ad-free.

#### `plan_features`

Possui `id`, `plan_id`, `feature_key`, `enabled`, `numeric_limit` nullable e timestamps; `unique (plan_id, feature_key)` e `numeric_limit >= 0`.

`feature_key` é identificador controlado, como `scheduled_services_enabled`, `on_demand_services_enabled`, `product_limit`, `profile_photo_limit`, `catalog_item_limit`, `public_profile_page_enabled`, `search_ranking_weight`, `monthly_credit_quota` ou `quote_lead_early_access_minutes`. Para cada feature, o contrato define se `numeric_limit = null` significa “não se aplica” ou “sem limite”; a interpretação não varia por plano. Não se admite `ad_free` nem entitlement de remoção de publicidade.

`quote_lead_early_access_minutes` é inteiro entre `0` e `360`; `free` recebe `0` e `professional_plus` recebe `360`. `search_ranking_weight` é multiplicador adicional (`0` no `free`, `0.25` no `professional_plus`), aplicado após o score orgânico e nunca sobre filtros. `public_profile_page_enabled` é booleano do plano; `profile_photo_limit` é 5/30 e `catalog_item_limit` 20/100. `monthly_credit_quota` é inteiro não negativo: `3` no `customer_pro` e `3` no `professional_plus`; `0`/não aplicável no `free`/audiência sem recarga. Havendo ao menos um plano pago ativo do usuário, há uma única recarga de +3 por mês-calendário UTC, não cumulativa entre planos e limitada ao teto 5. O selo “Cliente Pro” é derivado de `subscriptions` ativas do plano `customer_pro` no perfil do cliente, nunca de `verified_badge`. Concessões manuais/promocionais ativas usam os mesmos direitos; não existe cobrança automática no MVP. Prioridade temporal de pedido aberto, peso de busca e página pública são benefícios distintos, auditáveis e não alteram ordem de quotes nem garantem contratação.

#### `subscriptions`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `user_id`, `plan_id`, `business_id` | PK e FKs; `user_id` é titular/concessor e `business_id` é obrigatório para `audience = professional` e nulo para `customer`. O usuário deve ser `owner`/`manager` ativo do negócio ao conceder. |
| `audience` | Mesmo enum de `plans`; FK composta `(plan_id, audience)` para unique auxiliar de `plans` impede divergência. |
| `status` | Enum `subscription_status`: `trialing`, `active`, `comped`, `expired`, `cancelled`. |
| `source` | Enum `subscription_source`: `free_default`, `manual_grant`, `promotional_grant`; concessões têm ator e motivo. |
| `starts_at`, `current_period_start`, `current_period_end` | Vigência com `starts_at <= current_period_start < current_period_end`; `current_period_start`/`end` delimitam o período mensal corrente e a renovação manual/promocional, sem cobrança recorrente. |
| `trial_ends_at` | Obrigatório para `trialing` e coerente com a vigência. |
| `granted_by_user_id`, `grant_reason` | Concessão auditável; motivo obrigatório para `comped`. |
| `cancelled_at`, `cancellation_reason` | Dados de cancelamento. |
| `version` | Concorrência otimista. |

No máximo uma subscription `trialing`, `active` ou `comped` por `(business_id, audience)` quando profissional e por `(user_id, audience)` quando cliente; check lógico garante a combinação. `active` pode significar free/concessão manual, nunca cobrança confirmada. Trial expira sem dívida. O entitlement efetivo de capacidades da plataforma combina subscription vigente, `plan_features` e `entitlement_grants` válidos. Qualquer plano pago ativo (`customer_pro` ou `professional_plus`) participa da recarga única de créditos de ação: exatamente um lote `paid_monthly` por `(user_id, period_start)` do mês-calendário UTC, com valor efetivamente adicionado até o teto 5. Ter os dois planos não gera duas recargas. A expiração do plano interrompe novas recargas, mas não apaga créditos existentes nem histórico; créditos não expiram individualmente.

Ao ativar/expirar `professional_plus`, uma transição de entitlement/outbox publica ou revoga página pública, peso de busca e derivados públicos de mídia; o perfil e o histórico não são apagados. O peso de busca só se aplica a negócio `claimed`/aprovado e nunca a `unclaimed`. Ao expirar/encerrar `customer_pro`, o selo desaparece do perfil e os créditos mensais não utilizados expiram com o período; créditos permanentes e histórico de cotações permanecem.

> Implementação (`TASK-033`, migration `0034`, [ADR 0018](docs/adr/0018-recurring-plan-billing-with-abacatepay.md)): `subscription_source` ganhou `paid`. `subscriptions` ganhou `provider_subscription_id` (único quando não nulo), `provider_checkout_id`, `plan_price_id`, `payment_failed_at` (cobrança recusada; o direito segue até `current_period_end`) e `cancel_requested_at` (não renova; direito até o fim do período). Não há status `past_due`. Tabelas novas: `plan_prices` (centavos BRL mensais, um ativo por plano, histórico arquivado; mínimo R$ 1,00), `provider_customers`, `billing_checkouts` (um pendente por titular/plano/negócio) e `billing_webhook_events` (id do evento do provedor, para deduplicar; sem corpo). Nenhum dado de cartão é guardado.

A cobrança fica em módulo próprio (`apps/api/src/modules/billing`) e não se mistura ao acordo P2P de `orders`.

### 4.13 Administração, auditoria e LGPD — MVP

#### `admin_role_assignments`

Possui `id`, `user_id`, `role`, `granted_by_user_id`, `granted_at`, `revoked_at` e unique `(user_id, role)`, reativado em vez de duplicado. Concessões e revogações são serializadas por advisory lock da transação e reconferem que o ator ainda é `admin`; revogar o último `admin` ativo é recusado.

Enum `admin_role`: `support_agent`, `moderator`, `admin`. Suporte não recebe automaticamente acesso a OTP, tokens ou localização; moderador trata conteúdo; admin gerencia concessões privilegiadas. Toda ação sensível é auditada e também valida ownership/escopo por cidade. Acesso excepcional a tracking exige caso ativo, justificativa e prazo.

#### `audit_logs`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `actor_user_id` | PK e FK nullable para sistema. |
| `actor_type` | Enum `audit_actor_type`: `user`, `admin`, `system`. |
| `action` | Identificador controlado, como `business_claim_approved` ou `review_hidden`. |
| `target_type`, `target_id` | Referência histórica intencionalmente genérica, sem FK, para sobreviver à retenção do alvo. |
| `request_id`, `city_id` | Correlação e escopo de cidade quando aplicável. |
| `before_data`, `after_data` | `jsonb` redactado/minimizado; nunca OTP, sessão, tokens ou coordenadas brutas. |
| `reason`, `created_at` | Justificativa e timestamp; append-only. |

O alvo genérico é exceção restrita à auditoria, não padrão de relacionamento de domínio. Triggers recusam `UPDATE`, `DELETE` e `TRUNCATE`. `city_id` tem FK para `cities` desde a `TASK-022`.

#### `privacy_requests`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `user_id` | Usuário autenticado quando existir. |
| `business_id` | Negócio relacionado, especialmente em opt-out público. |
| `request_type` | Enum `privacy_request_type`: `access`, `export`, `correction`, `erasure`, `public_source_opt_out`. |
| `requester_contact_ciphertext`, `requester_contact_hash` | Contato protegido para pedido sem conta; hash para deduplicação. |
| `status` | Enum `privacy_request_status`: `received`, `in_review`, `awaiting_requester`, `completed`, `rejected`, `cancelled`. |
| `details` | Informação mínima necessária. |
| `requested_at`, `due_at`, `completed_at` | Prazos operacionais configuráveis. |
| `processed_by_user_id`, `resolution_notes` | Responsável e resultado. |

Exige `user_id` ou contato verificável protegido. Opt-out concluído atualiza `businesses.public_source_opt_out_at`, remove o perfil da descoberta, audita e bloqueia reimportação pela proveniência. Exclusão pode exigir anonimização quando houver retenção legal documentada.

### 4.14 Promoções profissionais — MVP

#### `promotion_posts`

| Coluna | Tipo lógico e regras |
|---|---|
| `id`, `business_id`, `city_id`, `created_by_user_id` | PK e FKs; negócio `claimed`/aprovado e da cidade ativa; autor com membership `owner`/`manager` ativo. `unclaimed`, suspenso ou inativo não cria promoção. |
| `promotion_kind` | Enum `promotion_kind`: `service`, `product`, `custom`. |
| `service_id`, `product_id`, `category_id` | `category_id` obrigatória e ativa. Em `service`, `service_id` obrigatório, ativo/publicado do mesmo negócio e da categoria; `product_id` nulo. Em `product`, `product_id` obrigatório, ativo/publicado do mesmo negócio e da categoria; `service_id` nulo. Em `custom`, ambos nulos e a categoria é escolhida pelo autor. |
| `title`, `description`, `offer_terms` | Título e descrição obrigatórios, limitados/sanitizados; termos opcionais. Não são permitidos contato, link externo, código de cupom, dados de pagamento ou promessa de garantia pela plataforma. |
| `media_id` | FK nullable para `media_assets` `ready`; deve pertencer ao negócio ou ao serviço/produto vinculado e ter `alt_text` quando informativo. Um único destaque opcional; não cria avatar nem mídia privada pública. |
| `status` | Enum `promotion_post_status`: `draft`, `active`, `paused`, `ended`, `expired`, `removed`. Não existe `pending_approval`; `draft` não consome crédito nem aparece na home. |
| `starts_at`, `ends_at` | UTC; obrigatórios fora de `draft` e `removed`; `ends_at > starts_at` e duração máxima de 30 dias. Aplicação usa 7 dias como padrão; não há renovação automática. Expiração é derivada de `ends_at` e worker idempotente atualiza o estado. |
| `published_at`, `paused_at`, `ended_at`, `removed_at` | Marcos UTC condicionais às transições; `removed` exige motivo, ator e auditoria. |
| `removal_reason`, `removed_by_user_id` | Obrigatórios quando `status = removed`; remoção administrativa ou denúncia procedente registra trilha. |
| `idempotency_key` | Unique por `created_by_user_id` para retry de publicação sem duplicar consumo/promoção. |
| `version` | Concorrência otimista. |

No máximo **5 promoções ativas** (não expiradas) por `business_id`. A publicação ocorre sem aprovação prévia: na mesma transação, bloqueia o negócio/slot de promoções de forma determinística, valida perfil/cidade/categoria/item/mídia/conteúdo, verifica `count(active com ends_at > now()) < 5`, consome 1 crédito via `credit_consumptions` (`action_type = promotion_publish`, unique por `promotion_post_id`) e insere o post `active` com `starts_at = now()` e `ends_at` escolhido (padrão +7 dias, máximo +30). Qualquer falha reverte post e consumo. Retry com a mesma idempotência retorna o post/consumo existentes. Pausar, encerrar, expirar ou remover não devolve o crédito; somente ajuste administrativo auditado compensa erro comprovado da plataforma.

A home pública consulta somente `status = active`, `starts_at <= now() < ends_at`, cidade ativa, negócio `claimed`/aprovado e item/categoria ativos; `unclaimed`, suspensos, inativos e expirados ficam fora. Promoções de perfis pagos e gratuitos usam o mesmo critério, ordenação orgânica/cronológica/rotativa e posição, sem boost por plano, “patrocinado” ou leilão. O card/detalhe público de promoção de perfil gratuito exibe somente o conteúdo da promoção, nome do negócio, categoria e cidade; perfil completo, catálogo e contato exigem login (exceção limitada à visibilidade de perfil gratuito). Não há push/notificação em massa de promoções.

> Implementação (`TASK-029`, migration `0030`): `promotion_posts` ganhou `published_at` obrigatório, `moderation_hold` (pausa da moderação que o negócio não retoma) e `unique (created_by_user_id, idempotency_key)`; o estado `draft` existe no enum, mas ainda não é usado; `credit_consumptions.promotion_post_id` agora tem FK.

#### `promotion_reports`

Possui `id`, `promotion_post_id`, `reporter_user_id`, `reason`, `details`, `status`, `resolution_notes`, `reviewed_by_user_id`, `reviewed_at`, `created_at`, `updated_at`. Enum `promotion_report_reason`: `spam`, `misleading_offer`, `prohibited_content`, `personal_data`, `other`. Enum `promotion_report_status`: `open`, `under_review`, `resolved`, `dismissed`. No máximo uma denúncia `open`/`under_review` por `(promotion_post_id, reporter_user_id)`; denúncia não aprova previamente nem remove automaticamente, mas operação autorizada pode pausar/remover com motivo, ator e auditoria.


## 5. Enums e transições de estado

Os valores técnicos são ingleses. Podem ser enums PostgreSQL ou checks/domínios controlados no Drizzle; uma escolha física não pode alterar a semântica. Toda mudança de estado operacional grava seu histórico e, quando relevante, seu evento outbox na mesma transação.

### 5.1 Claims e moderação

| Elemento | Valores/transições permitidas |
|---|---|
| `businesses.claim_state` | `unclaimed -> pending -> claimed`. `pending -> unclaimed` se não restar claim ativo (`started`, `pending_contact_verification`, `pending_manual_review`). `claimed -> pending` somente em disputa manual auditada; depois, `pending -> claimed` ou `unclaimed` conforme a decisão. Opt-out/suspensão não falsificam esse ciclo. |
| `businesses.moderation_status` | `pending -> approved` ou `rejected`; `approved -> suspended`; `suspended -> approved`; `rejected -> pending` após correção. Independente do claim. |
| `business_claims.status` | `started -> pending_contact_verification`, `pending_manual_review` ou `cancelled`; `pending_contact_verification -> approved`, `pending_manual_review`, `rejected`, `expired` ou `cancelled`; `pending_manual_review -> approved`, `rejected` ou `cancelled`. Recurso é registrado sem apagar decisão anterior; reabertura exige nova tentativa controlada. |
| `claim_verifications.status` | `pending -> verified`, `expired`, `failed` ou `cancelled`. Reemissão cancela a pendente e cria nova linha. |

### 5.2 Appointments

| Estado atual | Próximos estados |
|---|---|
| Criação `booking_mode = instant` | `confirmed` diretamente, após lock/validação de slot e limite; não passa por `pending_provider`. |
| `pending_provider` | `confirmed`, `rejected`, `cancelled`, `expired`; somente fluxo manual opcional/legado. |
| `confirmed` | `on_the_way`, `in_progress`, `no_show`, `cancelled`. |
| `on_the_way` | `in_progress`, `cancelled`; tracking possui `arrived` separado. |
| `in_progress` | `completed`, `cancelled`. |
| `completed`, `rejected`, `cancelled`, `expired`, `no_show` | Terminal para o fluxo operacional; correção de conclusão usa disputa/auditoria, não transição comum. |

Conclusão pressupõe execução registrada por fornecedor autorizado e permite confirmação/contestação do cliente por disputa separada. `no_show` exige `no_show_party` e não gera review/pontos de conclusão. O fluxo público padrão é cancelar o ativo e reservar novamente outro horário; `reschedule_proposal_status` assistida (`pending -> accepted`, `rejected`, `cancelled` ou `expired`) permanece exceção opcional, sempre preservando o original até aceite.

O limite por cliente consulta `confirmed`, `on_the_way` e `in_progress` com `ends_at > now()`, agrupando por staff atribuído ou `business_id` quando staff é nulo, mais o total global. `ends_at <= now()` libera a cota independentemente de baixa; o registro continua visível como “Aguardando atualização do profissional” e não vira `completed` automaticamente. Cancelamento/recusa libera imediatamente.

### 5.3 Service requests e quotes

| Elemento/estado | Próximos estados |
|---|---|
| Direct request `submitted` | `viewed`, `quoted`, `declined`, `cancelled`, `expired`. |
| Direct request `viewed` | `quoted`, `declined`, `cancelled`, `expired`. |
| Direct request `quoted` | `quoted` por nova `quote_version`, `accepted`, `declined`, `cancelled`, `expired`. |
| Open request `submitted` | `quoted`, `cancelled`, `expired`; recusas/leituras individuais ficam nas invitations. |
| Open request `quoted` | `quoted` por novo orçamento/versão, `accepted`, `cancelled`, `expired`; permanece aberto até aceite ou 48h. |
| Request `accepted` | `in_progress`, `cancelled`. |
| Request `in_progress` | `completed`, `cancelled`; a ação `on_the_way` também grava seu timestamp e ativa tracking elegível. |
| Request `completed`, `cancelled`, `declined`, `expired` | Terminal para o fluxo operacional; contestação usa disputa separada. `declined` é do modo direto. |
| Invitation `scheduled` | `invited` em `available_at`; `cancelled`/`expired` antes do envio conforme request. |
| Invitation `invited` | `viewed`, `quoted`, `declined`, `expired`, `cancelled`. |
| Invitation `viewed` | `quoted`, `declined`, `expired`, `cancelled`. |
| Invitation `quoted` | `quoted` em nova versão, `cancelled` no aceite de outro/expiração; terminal para aquele negócio. |
| Invitation `declined`, `expired`, `cancelled` | Terminal; não reabre no mesmo request. |
| Quote `sent` | `accepted`, `rejected`, `withdrawn`, `expired`, `superseded`. |
| Quote `accepted`, `rejected`, `withdrawn`, `expired`, `superseded` | Terminal; cancelar request não reescreve a quote aceita histórica. |

No modo direto, somente request `submitted`/`viewed`/`quoted` recebe nova quote. No aberto, somente request `submitted`/`quoted` e invitation `invited`/`viewed`/`quoted` recebem nova versão. Só quote `sent`, do request, do negócio convidado e com `valid_until` futuro pode ser aceita. O aceite referencia uma `quote_version` específica, guarda o snapshot combinado, fecha as demais quotes como `rejected`, cancela os convites restantes e altera o request para `accepted`.

### 5.4 Orders

| Estado atual | Próximos estados |
|---|---|
| `pending_provider` | `confirmed`, `rejected`, `cancelled`, `expired`. |
| `confirmed` | `preparing`, `cancelled`. |
| `preparing` | `ready_for_pickup`, `ready_for_delivery`, `cancelled`; escolha compatível com fulfillment. |
| `ready_for_pickup` | `completed`, `cancelled`. |
| `ready_for_delivery` | `out_for_delivery`, `cancelled`. |
| `out_for_delivery` | `completed`, `cancelled`; corresponde à ação `on_the_way` para tracking. |
| `completed`, `rejected`, `cancelled`, `expired` | Terminal para o fluxo operacional; contestação usa disputa separada. |

Combinar `payment_method` não executa transição financeira nem altera `status` automaticamente. Cliente pode cancelar até `preparing`; depois disso, cancelamento exige ciência do fornecedor ou suporte com ator/motivo. Devolução ocorre fora da plataforma e pode gerar apenas declaração `reported_refunded`/disputa.

### 5.5 Tracking

| Estado atual | Próximos estados |
|---|---|
| Criação opcional | `inactive`, sem pontos; ativação somente pela ação `on_the_way` com consentimento. |
| `inactive` | `active`, `cancelled`, `expired`. |
| `active` | `arrived`, `completed`, `cancelled`, `expired`. |
| `arrived` | `completed`, `cancelled`; terminal para coleta, embora a contratação possa continuar. |
| `arrived`, `completed`, `cancelled`, `expired` para coleta | Nenhum retorno a `active`; `ended_at` obrigatório. |

Se a origem concluir sem etapa `arrived`, a sessão vai diretamente a `completed`. Cancelamento da origem propaga `cancelled` para a sessão na mesma transação. Revogação de consentimento em `inactive` ou `active` também leva a `cancelled`, gravando `consent_revoked_at`, `revocation_reason` e `ended_at`, rejeitando novos pontos imediatamente e limitando `access_expires_at` a no máximo 15 minutos após `ended_at`. O limite de 12 horas encerra a coleta como `expired`. Nenhum estado terminal para coleta retorna a `active`.

### 5.6 Notifications, deliveries e outbox

| Elemento | Transições permitidas |
|---|---|
| `notifications` | `queued -> processing -> sent`, `partially_sent` ou `failed`; `queued -> cancelled`; `processing -> cancelled` somente antes de qualquer aceite de envio e com deliveries pendentes suprimidas; `failed`/`partially_sent -> processing` apenas se houver delivery elegível para retry. `cancelled` é terminal e nunca transiciona para `sent`. |
| `notification_deliveries` | `pending`/`retrying -> sending` ou `suppressed`; `sending -> sent`, `retrying` ou `failed`; `sent -> delivered` por callback. `delivered`, `suppressed` e `failed` sem retry são finais. Delivery de lembrete cuja notification foi cancelada antes do envio não pode avançar para `sent`. |
| `outbox_events` | `pending -> processing`; `processing -> published`, `pending` para lease/retry ou `failed` ao esgotar tentativas; `failed -> processing` só por replay manual auditado; `published` é terminal. |

`delivered` não é obrigatório quando o provider não oferece webhook: `sent` registra aceite. Retry usa a mesma chave de idempotência. Após esgotamento, dead letter/alerta é responsabilidade da fila e do worker, sem apagar o histórico relacional.

### 5.7 Subscriptions

| Estado atual | Próximos estados |
|---|---|
| `trialing` | `active`, `expired`, `cancelled`. |
| `active` | `expired`, `cancelled`. |
| `comped` | `expired`, `cancelled`. |
| `expired`, `cancelled` | Terminal; nova concessão cria outra subscription. |

Não existem `past_due`, cobrança automática ou renovação financeira no MVP.

### 5.8 Estados auxiliares

- `business_membership_status`: `invited -> active` ou `suspended`; `active <-> suspended` por administração autorizada.
- `catalog_status`: `draft -> published -> archived`; `archived -> draft` para edição, sem tocar snapshots.
- `media_status`: `pending_upload -> processing`; `processing -> ready`, `rejected` ou `failed`; `rejected`/`failed -> processing` somente para reprocessamento validado; `ready -> deleted` por retenção/remoção. Publicação de variantes `public` é derivada de entitlement e não altera o status lógico.
- `review_status`: `published -> hidden` ou `removed`; `hidden -> published` após revisão; `removed` é terminal para exibição.
- `review_report_status`: `open -> under_review -> resolved` ou `dismissed`; `open -> dismissed` quando inválida.
- `privacy_request_status`: `received -> in_review` ou `cancelled`; `in_review <-> awaiting_requester`; `in_review -> completed`, `rejected` ou `cancelled`; `awaiting_requester -> cancelled` por falta de retorno.
- `entitlement_grant_status`: `active -> revoked`; fim natural deriva de `ends_at`.
- `credit_grant_status`: `active -> revoked` somente para saldo não usado e com auditoria; não há expiração individual; `revoked` é terminal.
- `promotion_post_status`: `draft -> active`; `active <-> paused`; `active`/`paused -> ended` ou `expired`; qualquer estado não terminal pode ir a `removed` com motivo/auditoria; `ended`, `expired` e `removed` são terminais para exibição. Publicação não passa por `pending_approval`; `expires_at`/`ends_at` vencido torna a promoção inelegível mesmo antes do worker atualizar o estado.
- `promotion_report_status`: `open -> under_review -> resolved` ou `dismissed`; `open -> dismissed` quando inválida.
- `city_status`: `inactive -> active`; `active -> suspended` ou `inactive`; `suspended -> active` ou `inactive`. Cidade inativa/suspensa preserva histórico, mas não recebe nova contratação.
- `engagement_dispute_status`: `none -> open`; `open -> resolved` ou `execution_invalidated`; nova contestação após `resolved` abre outro ciclo registrado em auditoria. `execution_invalidated` exige reversão/estornos idempotentes.
- `direct_payment_status`: `pending -> reported_paid -> reported_refunded`; correções retornam a `pending` somente com ator, data e justificativa, nunca como confirmação financeira.
- Enums de classificação (`price_type`, `business_capability`, `category_kind`, `service_area_kind`, `direct_payment_method`, `service_request_mode`, `invitation_wave`, canais, papéis e contextos) não possuem máquina temporal; `service_request_invitation_status` possui as transições definidas em 5.3.

## 6. Visão geral ER

O diagrama contém somente entidades/relações principais. Joins, históricos, mídias, preferências e administração foram omitidos para evitar um diagrama ilegível; suas cardinalidades estão nas especificações.

```mermaid
erDiagram
    user ||--|| user_profiles : has
    user ||--o{ user_consents : records
    user ||--o{ business_members : joins
    cities ||--o{ businesses : contains
    businesses ||--o{ business_members : has
    businesses ||--o{ business_locations : operates
    businesses ||--o{ business_capabilities : offers
    businesses ||--o{ business_sources : cites
    businesses ||--o{ business_claims : receives
    user ||--o{ business_claims : submits
    business_claims ||--o{ claim_verifications : requires
    categories ||--o{ categories : contains
    businesses ||--o{ business_categories : classified_by
    categories ||--o{ business_categories : classifies
    businesses ||--o{ business_service_areas : serves
    businesses ||--o{ services : publishes
    businesses ||--o{ staff_members : employs
    services ||--o{ service_staff : offers
    staff_members ||--o{ service_staff : performs
    businesses ||--o{ products : sells
    products ||--o{ product_option_groups : groups
    product_option_groups ||--o{ product_options : contains
    businesses ||--o{ availability_rules : defines
    staff_members |o--o{ availability_rules : follows
    businesses ||--o{ appointments : receives
    services ||--o{ appointments : reserves
    user ||--o{ appointments : books
    staff_members |o--o{ appointments : assigned_to
    appointments ||--o{ appointment_reschedule_proposals : proposes
    businesses ||--o{ service_requests : receives
    user ||--o{ service_requests : creates
    service_requests ||--o{ service_request_invitations : invites
    businesses ||--o{ service_request_invitations : receives
    categories ||--o{ business_quote_categories : offers
    businesses ||--o{ business_quote_categories : configures
    categories ||--o{ business_lead_preferences : scopes
    businesses ||--o{ business_lead_preferences : configures
    service_requests ||--o{ quotes : receives
    businesses ||--o{ quotes : submits
    businesses ||--o{ orders : fulfills
    user ||--o{ orders : places
    orders ||--o{ order_items : contains
    products ||--o{ order_items : snapshots
    order_items ||--o{ order_item_options : selects
    appointments |o--o{ tracking_sessions : sources
    service_requests |o--o{ tracking_sessions : sources
    orders |o--o{ tracking_sessions : sources
    tracking_sessions ||--o{ tracking_points : records
    businesses ||--o{ reviews : receives
    user ||--o{ reviews : writes
    reviews ||--o{ review_revisions : versions
    reviews ||--o{ review_reports : flagged_by
    user ||--o{ notifications : receives
    notifications ||--o{ notification_deliveries : attempts
    plans ||--o{ plan_features : grants
    plans ||--o{ subscriptions : selected_by
    user ||--o{ subscriptions : holds
    user ||--o{ point_transactions : earns
    user ||--o{ credit_grants : earns
    credit_grants ||--o{ credit_consumptions : consumed_by
    user ||--o{ credit_consumptions : performs
    service_requests ||--o| credit_consumptions : consumes
    promotion_posts ||--o| credit_consumptions : consumes
    businesses ||--o{ promotion_posts : publishes
    user ||--o{ promotion_posts : creates
    categories ||--o{ promotion_posts : classifies
    promotion_posts ||--o{ promotion_reports : flagged_by
    badges ||--o{ user_badges : awarded_as
    user ||--o{ user_badges : earns
```

As três relações de `tracking_sessions` são alternativas, não três origens simultâneas: `tracking_exactly_one_source` garante exatamente uma. O mesmo vale para as origens de `reviews`, omitidas do desenho para não sugerir múltiplas origens; a constraint `review_exactly_one_source` e as FKs reais são normativas.

## 7. Estratégia de índices e consultas

Índices abaixo são alvo lógico. O schema Drizzle deve nomeá-los em inglês; medições de `EXPLAIN` e cardinalidade real podem justificar ajustes sem mudar invariantes.

### 7.1 Descoberta local e catálogo

| Consulta | Estratégia |
|---|---|
| Negócio público por slug | Unique parcial de `businesses.slug` onde `deleted_at is null`; índice de publicação `(city_id, moderation_status)` com filtros de opt-out e cidade `active`. |
| Descoberta por cidade/categoria | `businesses (city_id, moderation_status, id)` e `business_categories (category_id, business_id)` mais índice reverso `(business_id, category_id)`. Toda query aplica `city_id`, cidade ativa e publicação antes de paginar. |
| Busca por texto | Índices GIN sobre expressões `tsvector` de nome/descrição em negócios, serviços e produtos, com configuração `portuguese`; ranking depois de filtros de publicação/tenant. |
| Proximidade no MVP | `business_locations (latitude, longitude)` e `business_service_areas (center_latitude, center_longitude)` para bounding box; centroides em `neighborhoods(city_id, slug)`; a aplicação calcula Haversine/raio e valida precisão/área. Não se promete busca geográfica apenas com B-tree; PostGIS é otimização futura. |
| Município | `business_service_areas (city_id, business_id)` e join de locations/businesses por `city_id`; nomes de exibição não são chaves de filtro. |
| Catálogo público | `services (business_id, status, category_id)` e `products (business_id, status, category_id)`, parciais para `deleted_at is null`; unique parcial `(business_id, slug)`. |
| Matching de pedido aberto | União de `services (category_id, business_id)` para serviço `on_demand` ativo/não excluído com `business_quote_categories (category_id, business_id)` ativo; combina `businesses (city_id, moderation_status, claim_state)`, capability `on_demand_services`, `business_service_areas` e `business_lead_preferences (business_id, category_id, enabled)`. Categoria inclui descendentes por consulta hierárquica; distância é validada pela aplicação sobre bounding box de locations/áreas. |
| Staff e opções | `service_staff (staff_member_id, service_id)` além da unique; `product_options (group_id, is_available, sort_order)`; joins de mídia por recurso e `sort_order`. |

PostGIS/GiST geográfico é otimização futura caso bounding box e volume não bastem; não é dependência do modelo MVP. Não se armazenam polígonos prematuramente.

### 7.2 Agenda, ownership e filas operacionais

- `availability_rules (business_id, staff_member_id, weekday, valid_from, valid_until)` e `availability_exceptions (business_id, staff_member_id, starts_at, ends_at)` sustentam montagem de agenda. Índices com `NULL` são complementados por consultas explícitas à regra padrão; filtros por unidade usam índice complementar `availability_exceptions (business_id, location_id, starts_at, ends_at)`.
- `appointments (staff_member_id, starts_at, ends_at)` parcial para staff não nulo e estados ativos; `appointments (business_id, starts_at, ends_at)` parcial para staff nulo/estados ativos. As exclusion constraints planejadas são a garantia adicional, não apenas esses índices.
- Para a agenda completa, inclusive estados terminais e conflitos com bloqueios, índices não parciais `appointments (business_id, starts_at, ends_at, status)` e `appointments (staff_member_id, starts_at, ends_at, status)` atendem o predicado de overlap `starts_at < range_end AND ends_at > range_start`. Filtros de `location_id`, `service_id` e demais escopos são aplicados sem exigir correspondência na disponibilidade atual, para não ocultar appointments existentes; índices adicionais dependem de medição.
- Histórico do cliente: `appointments (customer_user_id, starts_at desc)`, `service_requests (customer_user_id, created_at desc)` e `orders (customer_user_id, created_at desc)`.
- Operação por cidade/negócio: índices `(city_id, business_id, status, starts_at)` para appointments e `(city_id, business_id, status, created_at)` para requests/orders. Históricos usam `(entity_id, created_at)`; reschedule usa unique parcial `pending` por appointment.
- Quotes: `(service_request_id, business_id, status, valid_until)`, unique `(service_request_id, business_id, quote_version)` e unique parcial de `accepted` por request.
- Ranking/agenda: índices parciais de `appointments (customer_user_id, status, ends_at)` para limite temporal e de `businesses`/serviços/categorias/áreas para candidatos antes do score; `media_assets (status, retention_until)` e `media_variants (media_id, variant_key, storage_scope)` para processamento/entrega/limpeza; `subscriptions (business_id, audience, status)` para página Pro e peso.
- Convites: unique `(service_request_id, business_id)`; caixa do profissional usa `(business_id, status, available_at desc)`, fan-out/onda usa `(service_request_id, status, available_at)`, expiração usa `(status, available_at)` e o request mantém `(city_id, status, expires_at)` para encerramento.
- `business_quote_categories`: unique `(business_id, category_id)`, busca reversa `(category_id, is_active, business_id)` e índice público da categoria; serve ao matching de perfis sem itens.
- Mídia: unique de `business_media` para uma logo principal ativa, unique de vínculo por recurso, `media_variants (media_id, variant_key, storage_scope)`, índices de `status/retention_until`, `business_id`, `owner_user_id` e `purpose`.
- Localização/ranking: `neighborhoods (city_id, is_active)`, locations/áreas para bounding box e índices de negócio/serviço/categoria/disponibilidade/reviews para filtros obrigatórios.
- `business_lead_preferences`: unique por `(business_id, category_id)` e busca reversa `(category_id, enabled, business_id)` para matching.
- Claims: unique parcial por negócio para `started`, `pending_contact_verification` e `pending_manual_review`, índice `(claimant_user_id, created_at)` e fila de verificação por `(status, expires_at)`.
- Membership: unique `(business_id, user_id)` mais índice `(user_id, status, business_id)` para resolver escopo de tenant.

### 7.3 Unicidade, idempotência e workers

- Unique parcial de slug evita colisão apenas entre registros vivos; snapshots mantêm nomes antigos.
- `orders`, `appointments` e `service_requests`: unique `(customer_user_id, idempotency_key)` quando a chave existe. Claims usa escopo equivalente por claimant.
- Convites abertos: unique `(service_request_id, business_id)` é a barreira contra fan-out duplicado; `service_request_invitations.idempotency_key` cobre criação/retry e jobs de onda usam a identidade request/negócio/onda.
- `outbox_events.idempotency_key` unique e índice parcial `(status, available_at, created_at)` para `pending`/`processing` expirado; workers usam leases.
- `notifications`: unique por usuário/tipo/deduplication key; índice parcial `(status, scheduled_for)` para jobs `queued`/`processing` devidos, incluindo lembretes; `notification_deliveries.idempotency_key` unique e fila `(status, next_attempt_at)` para pendências/retries.
- `device_tokens`: unique `(provider_key, token_hash)` e índice `(user_id, revoked_at)`.
- `point_transactions`: unique `(user_id, source_event_key)`, unique `(user_id, idempotency_key)` e índice `(user_id, event_type, created_at)` para saldo, extrato e limites mensais; `reverses_transaction_id` unique.
- `user_badges` e `entitlement_grants`: constraints de fonte já descritas, sem depender apenas de verificação prévia em aplicação.
- Créditos: uniques parciais por origem (`free_initial` único por usuário; `level_up` único por usuário/nível; `paid_monthly` único por usuário/`period_start`; `admin_adjustment` idempotente), unique parcial de `credit_consumptions (service_request_id)` para `quote_request` e `(promotion_post_id)` para `promotion_publish`, índice de saldo ativo `(user_id, status, created_at)` e de extrato `(user_id, consumed_at desc)`.
- Promoções: índice de home parcial `promotion_posts (city_id, starts_at, ends_at, status)` para `status = active`; gestão `(business_id, status, ends_at)`; unique parcial de denúncia aberta `(promotion_post_id, reporter_user_id)` para `open`/`under_review`; verificação transacional de até 5 ativas por `business_id` com lock no negócio.
- Reviews: três unique parciais de origem, índices `(business_id, status, created_at)` e `(author_user_id, created_at)`.
- Tracking: unique parcial por origem, `(tracking_session_id, recorded_at desc)` para posição recente e `(retention_until)` nas sessões para retenção.
- Subscriptions: unique parcial `(business_id, audience)` para profissional e `(user_id, audience)` para cliente nos estados `trialing`/`active`/`comped`; índice `(status, current_period_end)` para expiração e `(audience, current_period_start, status)` para renovação; a recarga mensal de créditos usa o mês-calendário UTC e unique de `credit_grants (user_id, period_start)` para `paid_monthly`.

### 7.4 Retenção e particionamento

Índices por `created_at`/`retention_until` atendem jobs em `tracking_points`, mídias/anexos, notifications/deliveries, outbox e auditoria. Particionamento temporal de `tracking_points`, `outbox_events` e `audit_logs` só é introduzido quando volume medido justificar; constraints e FKs precisam ser testadas na estratégia escolhida. Paginação de listas longas usa cursor e ordenação estável, não offset ilimitado.

## 8. Transações e invariantes

As constraints de banco sustentam forma e unicidade; regras que envolvem várias tabelas são executadas nos casos de uso, em transações PostgreSQL. Validação de DTO/Zod não substitui essas garantias.

### 8.1 Ownership e claim

1. Verificar elegibilidade, opt-out, moderação e inexistência de outro claim ativo; abrir `started` e mudar o negócio de `unclaimed` para `pending` na mesma transação.
2. Criar OTP somente com hash, expiração de 10 minutos e contador; reemissão cancela a verificação anterior.
3. Na tentativa, bloquear a verificação, validar prazo/tentativas e incrementar atomicamente, inclusive em erro.
4. No sucesso OTP ou aprovação manual, bloquear claim e negócio; marcar verificação como `verified` e claim como `approved`, criar ou reativar membership `owner`, mudar `claim_state` para `claimed`, gravar `audit_logs` e outbox.
5. Unique parcial impede dois claims ativos; a transação impede dois owners concorrentes oriundos do mesmo processo de claim. A última ownership ativa nunca pode ser removida.

### 8.2 Double booking e agenda

- A transação usa o lock de staff ou negócio descrito em 4.5 e valida cidade `active`, negócio `claimed`/`approved`, capability, serviço publicado, duração+buffer, staff apto, regras/exceções e sobreposição. Perfil `unclaimed` é informativo e não recebe contratação; a mesma regra de elegibilidade vale para requests/orders.
- Com `btree_gist` planejado, a exclusion constraint é a última barreira contra writers concorrentes. Sem ela, todos os caminhos de escrita precisam obrigatoriamente usar o mesmo protocolo de lock; testes de concorrência são quality gate.
- O intervalo é `[start, end)`: uma reserva que termina às 10h não conflita com outra que começa às 10h.
- No booking online padrão (`booking_mode = instant`), a mesma transação que valida disponibilidade/limites insere o appointment já em `confirmed`; `pending_provider` não é usado e profissional não precisa aprovar. O limite do cliente verifica `confirmed`/`on_the_way`/`in_progress` com `ends_at > now()`, 1 por staff ou business sem staff e 3 global; `ends_at <= now()` não conta mesmo sem baixa. Concorrência usa o mesmo lock/exclusion e nunca cria double booking ou duas cotas acima do limite.
- Cancelar libera imediatamente a cota; para novo horário no mesmo profissional o cliente cancela e reserva novamente. `pending_provider` de fluxo manual opcional ainda bloqueia até decisão/expiração, mas não é caminho do agendamento público.
- Atribuir/remover staff e reagendar são mutações críticas equivalentes à criação. Estados finais liberam capacidade apenas por transição válida. Reatribuição valida elegibilidade e conflito do novo staff, registra histórico/outbox e notifica as partes afetadas sem duplicar lembretes do cliente. Passado sem baixa não é marcado `completed` automaticamente e permanece em atualização operacional.
- Criar/editar/remover regras ou exceções de disponibilidade não atualiza nem filtra appointments existentes. Overlaps com `closed` permanecem visíveis como conflito até reagendamento/cancelamento explícito e auditado; a transação de resolução notifica as partes afetadas.
- `my_agenda` resolve staff por `staff_members.user_id` e membership ativo; `business_agenda` exige `owner`/`manager` ou permissão explícita de `staff`. Toda consulta aplica negócio, ownership e intervalo antes dos demais filtros.
- Conversões usam timezone IANA, não offset fixo. Testes cobrem mudanças de horário civil e regras locais; UTC permanece o valor persistido.

### 8.3 Matching, convites e aceite de uma única quote

1. Criar request aberto e outbox na mesma transação após validar cliente, categoria, cidade, bairro, contexto e `expires_at = created_at + 48h`.
2. Worker de fan-out bloqueia/usar serialização por request, resolve todos os negócios elegíveis e cria ou recupera uma invitation única por request/negócio. Processa em lotes idempotentes, sem omitir elegível e sem criar convite para negócio sem serviço na categoria/descendente ou fora da área.
3. Classificar cada invitation com o plano vigente no `created_at` do request: `priority` disponível em `t0`; `standard` em `t0+6h` quando houver ao menos um priority, ou em `t0` quando não houver. A classification é persistida e não muda com upgrade/downgrade posterior do plano.
4. No aceite, bloquear o request e verificar `quoted`, cliente autorizado, ausência de `accepted_quote_id`, invitation `invited`/`viewed`/`quoted` do mesmo negócio e quote `sent`/válida do mesmo request.
5. Marcar somente ela `accepted`; preencher `accepted_quote_id`; marcar demais quotes `sent` como `rejected` com motivo de não seleção; mudar o request para `accepted`; cancelar convites restantes; impedir que qualquer onda futura seja enviada.
6. Expor mídia, endereço completo e contato aos participantes escolhidos no mesmo commit lógico de autorização; revogar o acesso dos demais e registrar históricos/outbox/auditoria.
7. Unique parcial de quote aceita e unique de `accepted_quote_id` são barreiras finais. Retry retorna o resultado já aceito quando a mesma chave de idempotência for usada; nunca aceita uma segunda proposta.

No modo aberto, recusar uma invitation não altera o request para `declined`; `expired`/`cancelled` encerram convites conforme o estado do request. O worker revalida `available_at`, request aberto, ausência de aceite, categoria, área, opt-out e preferências antes de notificar; job atrasado após aceite/cancelamento/expiração é descartado.

### 8.4 Orders e totais

- Na criação/alteração antes de `confirmed`, bloquear o pedido e recalcular no servidor produtos, preços, quantidades e opções. O cliente não envia um total confiável.
- Cada item satisfaz `line_total_minor = quantity * (unit_price_minor_snapshot + soma dos adicionais unitários)`.
- `subtotal_minor = soma(line_total_minor)` e `total_minor = subtotal_minor + delivery_fee_minor - discount_minor`, com total não negativo.
- Todos os valores compartilham `orders.currency`; produtos/opções pertencem ao mesmo negócio. Desconto exige origem/regra autorizada, ainda que sua engine seja posterior.
- Confirmar congela nomes, preços, preparo, endereço e totais. Mudança posterior de catálogo não recalcula pedido histórico. Qualquer correção operacional pré-conclusão exige fluxo explícito, nova versão e auditoria.
- `payment_method` é descritivo e não participa do cálculo como confirmação de pagamento.

### 8.5 Review elegível

A criação bloqueia a origem e valida: exatamente uma FK, origem `completed`, autor cliente diferente do prestador, mesmo negócio/cidade, prazo de 30 dias, staff participante quando informado e ausência de disputa `open`/`execution_invalidated` ou `completion_reversed_at`. As três unique parciais impedem duplicidade sob concorrência. Correção administrativa de conclusão usa disputa/auditoria e pode invalidar elegibilidade sem apagar histórico. Moderação não altera rating/comentário silenciosamente; edições do autor em 7 dias geram `review_revisions`.

### 8.6 Pontos, níveis e créditos de ação; promoções

- O evento de domínio concluído e sua chave estável alimentam o consumidor de gamificação. Insert do ledger usa `source_event_key`; conflito significa evento já processado, não novo prêmio. Crédito de pontos, badge e entitlement relacionados a um único fato são gravados em uma transação idempotente; estorno usa lançamento `reversal`, nunca update/delete.
- Pontos servem a níveis, selos e critérios de progresso; não há resgate por cupons, bens, serviços, créditos de ação ou dinheiro. `rule_version` fixa a regra da origem e não há benefício pay-to-win, compra de `verified_badge` ou pontos por nota positiva/autoavaliação.
- Todo usuário recebe exatamente um `credit_grants` `free_initial` (`quantity = 1`) na primeira criação de perfil/uso autenticado, sem cota mensal; retry não duplica. O saldo máximo é 5 créditos.
- Ao conquistar pela primeira vez um nível com `credit_bonus > 0`, a mesma transação de gamificação/outbox cria ou recupera um `credit_grants` `level_up` único por `(user_id, level_id)`, com `quantity = min(1, 5 - saldo_atual)`; se o saldo já for 5, registra quantidade 0 e o excedente é descartado, sem crédito pendente. Queda posterior de nível não revoga crédito já concedido, salvo fraude/ajuste auditado.
- Enquanto houver ao menos um plano pago ativo (`customer_pro` ou `professional_plus`), o worker de recarga/fechamento cria no início de cada mês-calendário UTC exatamente um `credit_grants` `paid_monthly` por `(user_id, period_start)`, com `quantity = min(3, 5 - saldo_atual)`; se o saldo já for 5, registra quantidade 0 para marcar o período. Os dois planos não somam recargas; créditos mensais não expiram individualmente. Ativação durante o mês pode gerar a recarga daquele mês uma única vez, se ainda não existir, sempre limitada ao teto 5; retry/retrocesso é idempotente e não gera recarga retroativa duplicada.
- Toda ação que consome crédito (`service_requests` direto/aberto com `action_type = quote_request` ou publicação de `promotion_posts` com `action_type = promotion_publish`) executa na mesma transação: bloqueia os lotes ativos do usuário em ordem determinística, verifica saldo > 0, escolhe o lote FIFO mais antigo por `(created_at, id)` com `consumed_quantity < quantity`, insere a ação, insere `credit_consumptions` com unique pelo recurso e incrementa `consumed_quantity`. Qualquer falha reverte ação, consumo e incremento juntos; retry com a mesma chave de idempotência retorna ação/consumo existentes sem novo débito.
- Erro de validação ou falha técnica antes do commit não consome. Cancelamento/expiração/recusa de request ou pausa/encerramento/expiração/remoção de promoção não devolve crédito; somente `admin_adjustment` auditado compensa erro comprovado da plataforma ou revoga saldo não usado em fraude. Consumos são append-only; créditos não são transferíveis, vendáveis, convertíveis em dinheiro ou usados como pagamento e não alteram busca, propostas, agenda ou ranking.
- A publicação de `promotion_posts` bloqueia o negócio/slot de promoções, valida perfil `claimed`/aprovado e cidade ativa, categoria e item ativo do mesmo negócio quando aplicável, mídia/alt, limites de conteúdo e `count(active com ends_at > now()) < 5`; consome 1 crédito e insere o post `active` na mesma transação. Sem aprovação prévia; denúncia/administração pode pausar/remover com auditoria. Sem push/notificação em massa.
- O contador e a barra `X/5` são projeções consultáveis dos lotes ativos e consumos: saldo total nunca excede 5, créditos não expiram individualmente, a recarga mensal é +3 enquanto houver plano pago ativo e o bloqueio por esgotamento indica a próxima recarga. Não existe tabela de saldo mutável paralela que possa divergir do ledger de lotes/consumos.

### 8.7 Tracking sincronizado

A ação `on_the_way`, o consentimento e a ativação da sessão para `active` ocorrem juntos; uma eventual linha `inactive` anterior nunca aceita pontos. Inserir ponto exige lock/validação transacional da sessão `active`, janela válida e chave inédita. `arrived`, `completed` ou `cancelled` na origem e na sessão são atualizados na mesma transação, preservando `ended_at`.

A revogação de consentimento em `inactive` ou `active` grava, em uma única transação, `status = cancelled`, `consent_revoked_at`, `revocation_reason`, `ended_at` e `access_expires_at` no máximo 15 minutos após o encerramento, preservando um limite de acesso anterior se já existir. A serialização entre ingestão e revogação impede aceite de novos pontos após esse commit. Atingir 12 horas gera `expired`. Nenhum estado terminal para coleta retorna a `active`, e encerramento/expiração do acesso não ficam pendentes de job. O job de retenção remove dados expirados e trata abandono, sem ser a garantia primária de encerramento.

### 8.8 Outbox e entrega

1. Estado de domínio, histórico e `outbox_events` fazem commit juntos.
2. Dispatcher faz claim com lease; crash devolve evento expirado a `pending` sem duplicar efeito de domínio.
3. Consumer cria/recupera `notifications` e `notification_deliveries` pelas chaves únicas.
4. Adapter recebe chave estável; resultado, tentativa, retry/backoff ou falha final são persistidos antes do ack adequado.
5. Preferências/opt-outs são reavaliados antes da entrega. Erros permanentes não são repetidos; erros transitórios têm limite, jitter e dead letter operacional.
6. Para `appointment_reminder`, o worker também bloqueia/revalida o job e o estado atual do appointment imediatamente antes do envio. Cancelamento/conclusão/expiração/`no_show`, início ultrapassado, horário/staff substituído ou destinatário inelegível impedem o envio; quiet hours podem deferir `scheduled_for`, mas nunca alteram a identidade nem permitem lembrete após o início.

A garantia é “pelo menos uma vez” entre componentes com efeitos idempotentes, não uma promessa impossível de entrega externa exatamente uma vez. Para lembretes, essa garantia não transforma job obsoleto em envio obrigatório: cancelamento e stale validation prevalecem sobre novas tentativas.

## 9. Privacidade, segurança e retenção

### 9.1 Controles por classe de dado

| Classe | Controle obrigatório |
|---|---|
| Auth e sessões | Better Auth como dono; cookies seguros/SecureStore conforme arquitetura; nenhum token em logs, analytics ou payload outbox. |
| OTP de claim | Somente `otp_hash`, HMAC/segredo fora do banco ou equivalente; expiração curta, uso único, tentativas e rate limit. Nunca armazenar/logar plaintext OTP. |
| Tokens push/tracking | Ciphertext para token de envio e hash para lookup; token de tracking somente hash, escopo de leitura, expiração/revogação. |
| RBAC/ownership | Toda query protegida aplica papel, membership ativo e ownership. `provider` ou `business_staff` não concede acesso irrestrito. Admin age com menor privilégio e auditoria. |
| Fonte pública | Guardar origem, URL/chave, data e atribuição mínimas; documentar base legal/finalidade no inventário de tratamento; opt-out bloqueia exibição e reimportação. |
| Categorias de orçamento e preço público | `business_quote_categories` e `price_note` são conteúdo público de catálogo, sem contato pessoal ou dados de cliente; não inferem disponibilidade além do declarado. |
| `cart_handoff` | Mensagem montada no cliente com dados comerciais e itens; não é armazenada como pedido nem contém contato do cliente por padrão. Endereço completo só é compartilhado após consentimento no contato escolhido. |
| Mídia | `media_assets` + `media_variants` centralizados; master privado no Spaces, URLs assinadas curtas, validação MIME/magic/pixels/malware, remoção de EXIF/GPS de toda imagem e variantes WebP. Derivados CDN só de perfil Pro ativo; evidências/anexos sempre privados; demais convidados nunca recebem URL. |
| Pedido aberto inicial | Projeção separada sem nome completo, contato, endereço, coordenadas ou fotos; apenas iniciais derivadas, bairro, categoria, descrição, urgência e janela. Opt-out/preferência de categoria e autorização de membership são reaplicados. |
| Contato pós-aceite | Liberado somente entre cliente e negócio escolhido após `accepted`, com consentimento/avisos; ações `wa.me`/e-mail sem criar chat. Revogação remove novos acessos de convidados não escolhidos. |
| Localização precisa | Consentimento explícito e finalidade visível; coleta só após ação `on_the_way` com sessão `active`; acesso por participantes; nunca em logs/métricas ou descoberta pública. |
| Auditoria | Append-only lógico, acesso restrito, payloads redactados e proteção contra adulteração. Não registrar segredos para “facilitar” suporte. |

Criptografia de campos usa chaves fora do banco e rotação planejada. Hash de telefone/contato não substitui criptografia quando o valor precisa ser recuperado para envio.

### 9.2 Prazos-alvo de retenção

Os prazos abaixo são defaults de produto planejados, configuráveis antes do go-live após revisão legal; não autorizam retenção indefinida.

| Dado | Prazo-alvo e destino |
|---|---|
| OTP/destino cifrado | Expiração operacional em minutos; purge do hash/destino em até 30 dias após decisão/expiração, salvo investigação documentada. |
| Upload pendente/incompleto | URL e intenção expiram em até 24 horas; lifecycle remove objeto órfão e metadado `pending_upload`/`failed` sem vínculo, com reconciliação. |
| Mídia rejeitada/quarentena | Remoção do objeto em até 24 horas após decisão de rejeição, mantendo somente metadado mínimo de auditoria sem binário. |
| Mídia de perfil/catálogo | Retida enquanto o negócio/conta estiver ativo e houver finalidade; após exclusão válida, master, variantes e metadados são removidos em até 30 dias, salvo obrigação documentada. Excedentes de plano expirado não são apagados automaticamente, apenas indisponíveis para nova publicação. |
| Derivados públicos Pro/CDN | Revogação e purge em até 24 horas após expiração/suspensão/remoção; master privado preservado. |
| Evidência manual de claim | Até 180 dias após decisão, depois exclusão/anonimização; acesso e retenção excepcional auditados. |
| Sessão de tracking | Duração operacional máxima default de 12 horas; abandono é encerrado por job idempotente. |
| Acesso à posição após tracking | `access_expires_at` até 15 minutos após `ended_at`; token revogado no encerramento. |
| `tracking_points` | Exclusão física em até 24 horas após `arrived`, `completed`, `cancelled` ou `expired`, respeitando `retention_until`; não converter em histórico permanente. |
| Metadados de `tracking_sessions` | Até 90 dias sem pontos precisos, depois exclusão ou anonimização, salvo necessidade legal documentada. |
| Anexos de request concluído/fechado | Até 90 dias; mídia de pedido aberto nunca é pública e fica restrita como definido acima; remoção após finalidade, opt-out ou solicitação válida. |
| Convites/status history de pedido aberto | Metadados operacionais mantidos enquanto o pedido estiver ativo e até 90 dias após encerramento, exceto retenção legal/auditoria documentada; depois, purge ou anonimização. |
| Device token revogado | Purge em até 30 dias; token inválido é revogado imediatamente para novos envios. |
| Notifications e deliveries | Conteúdo/destinos por até 90 dias e logs técnicos minimizados por até 180 dias; depois, somente métricas agregadas sem destinatário/conteúdo. |
| Perfil `unclaimed` | Revalidação em até 180 dias; remoção se desatualizado, sem base legal ou sem necessidade. |
| Conta e contratações | Após eliminação válida, remover/anonimizar em até 30 dias o que não tiver fundamento de retenção documentado. |
| Outbox publicado | Purge em até 30 dias após processamento; evento falho segue runbook limitado, sem payload sensível. |
| Consentimentos e auditoria | Prazo definido pela finalidade/obrigação legal; snapshots são redactados e revisados periodicamente, não retidos por conveniência. |
| Engajamentos/reviews | Retenção operacional/legal documentada; pedido de eliminação prefere anonimizar dados pessoais quando o registro histórico precisar ser mantido. |

| Créditos e consumos de ação | Mantidos enquanto a conta estiver ativa para contador e defesa do usuário; créditos não expiram individualmente. Após eliminação válida, remover/anonymizar em até 30 dias os vínculos pessoais, preservando apenas agregados sem `user_id`. |
| Promoções e denúncias | Promoções encerradas/expiradas/removidas mantêm metadados mínimos para auditoria e histórico do negócio; após eliminação válida do negócio/conta, anonimizar/remover em até 30 dias, preservando somente agregados e obrigações legais documentadas. |
Backups criptografados têm ciclo próprio: exclusões são propagadas por expiração dos backups, sem restaurar dados apagados para produção. Restores de recuperação devem reaplicar supressões/opt-outs pendentes.

### 9.3 LGPD e moderação

`privacy_requests` centraliza acesso, exportação, correção, eliminação e opt-out. Solicitações exigem verificação reforçada e auditoria. Exportações usam arquivos temporários, autorização e expiração; não são enviadas por notificação pública.

Reviews podem ser ocultas/removidas por denúncia; negócios podem ser suspensos independentemente do claim. Dados pessoais em comentários são tratados pela moderação. O modelo não usa “fonte pública” como justificativa para ignorar titular, finalidade ou opt-out.

## 10. Migrations, seeds e dados de teste

### 10.1 Migrations e evolução

1. O schema Drizzle de aplicação e o schema gerado pelo Better Auth são versionados, com fronteira de ownership clara.
2. Drizzle migrations são geradas/revisadas e testadas em PostgreSQL real; o job one-shot controlado aplica mudanças, nunca cada réplica no startup.
3. Mudanças usam expand/contract quando houver rollout: adicionar estrutura compatível, migrar/backfill, trocar leitura/escrita e remover depois.
4. Checks, FKs compostas, unique parciais e históricos entram em migrations explícitas. Não se confia apenas em validação TypeScript.
5. `btree_gist` e exclusion constraints ficam em migration planejada separada, condicionada à disponibilidade da extensão e a testes de concorrência. O fallback transacional continua especificado e testado.
6. Upgrades do Better Auth regeneram auth e revisam diff; nenhuma correção manual incompatível é aplicada às tabelas geradas.
7. Nenhuma migration de produção executa seed/reset. Rollback de aplicação não implica rollback destrutivo do banco.

### 10.2 Seeds

- Seeds de referência são idempotentes por `code`/`slug`: `cities` (Socorro-SP ativa), `categories`, `free` por audiência, `professional_plus`, `customer_pro`, suas `plan_features` (`monthly_credit_quota = 3` nos planos pagos), `levels` (`credit_bonus`: `0` no `level_1`, `1` nos níveis 2–4) e `badges` do MVP.
- Seeds de desenvolvimento são determinísticos e sintéticos: usuários fictícios, negócios `unclaimed`/`pending`/`claimed`, locations/timezones, `neighborhoods`/centroides de Socorro-SP e cidade de teste com fonte/precisão, catálogos mistos, mídias de exemplo sem dados reais, disponibilidade, planos/entitlements e engajamentos em estados variados.
- Seeds nunca incluem dados pessoais reais, OTPs reais, tokens, coordenadas de pessoas ou credenciais reutilizáveis.
- Referências usam chaves estáveis, sem inserir lançamentos financeiros/pontos duplicados em cada execução. Não há seed ou reset em staging/produção; staging usa dados sintéticos ou anonimizados por processo controlado.

### 10.3 Testes obrigatórios do modelo

| Categoria | Casos mínimos |
|---|---|
| Schema | Migrations em PostgreSQL real, FKs, checks de moeda/rating/coordenadas, exactly-one de tracking/review, `notification_preferences_reminder_offsets_check`, defaults de quiet hours e soft delete; checks de `price_type` `fixed`/`from`/`range`/`on_request`. |
| Catálogo opcional e preços | Perfil sem itens é descoberto/recebe orçamento pelas `business_quote_categories`, mas não gera booking sem serviço nem carrinho sem produto; preço `on_request` é nulo (nunca zero) e não bloqueia confirmação de appointment; `fixed`/`from`/`range` preservam min/max/nota e snapshots após alteração. |
| Mídia | `media_assets`/`media_variants` com status/escopo, única logo/negócio, quotas 5/30 e 20/100, EXIF/GPS removido de toda imagem, MIME/magic/pixels, acesso cruzado/URL expirada negados, CDN público só Pro ativo, purge/retention/reconciliação de objetos e nenhuma mídia de review/avatar/comprovante. |
| Visibilidade e ranking | Visitante só acessa Pro/unclaimed mínimo; logado acessa aprovados gratuitos; unclaimed sem mídia/catálogo/agenda/WhatsApp/reviews/peso; filtros precedem score 30/25/15/15/10/5, Bayesian/valor neutro, `professional_plus` ×`1,25` após filtros sem topo garantido e expiração revoga página/CDN/peso. |
| Booking instantâneo e limites | Criação `instant` confirmada na mesma transação, corrida sem double booking, limite 1 por staff/business e 3 global apenas com `confirmed`/`on_the_way`/`in_progress` e `ends_at > now()`, passado sem baixa libera sem `completed`, cancelar/rebook e share sem mutação. |
| Localização e distância | Precisão/fonte/visibilidade, coordenadas dentro de faixas, CEP/GPS/pin/cache, cobertura raio/município, bounding box + Haversine, valor neutro sem dado/baixa precisão, consentimento e ausência de endereço/coordenada exata em DTO/log/página. |
| Carrinho e WhatsApp | Handoff monta itens/opções/quantidades e preços conhecidos, usa fallback de cópia para URL longa e não cria `orders`/reserva/review/pontos; pedido interno só existe com todos os itens/opções calculáveis e recalcula total exato. |
| Concorrência | Dois agendamentos no mesmo intervalo, mudança de staff, dois aceites de quote, duas reviews da mesma origem e dois créditos do mesmo evento. |
| Estados | Todas as transições permitidas/proibidas de claims, appointments, requests/quotes, orders, tracking, notifications, subscriptions, `credit_grants` e `promotion_posts`; lembrete cancelado antes do envio nunca chega a `sent`; promoção `expired`/`removed` não aparece na home e crédito não expira individualmente. |
| Tempo | UTC, timezone IANA, virada de data, DST quando aplicável, validade de quote/OTP e intervalo `[start, end)`. |
| Agenda profissional | Overlap de range com todos os estados, filtros e ownership de `my_agenda`/`business_agenda`, bloqueio sobre appointment existente sem ocultação/cancelamento, resolução explícita e reatribuição com conflito/notificações. |
| Pedido aberto | Matching por categoria/descendente, cidade, área, claim/moderação, serviço ativo e opt-out; fan-out para todos os elegíveis sem limite arbitrário e retry idempotente; waves `priority`/`standard`, fallback imediato sem prioritário, snapshot de plano na criação, 48h e descarte de job obsoleto; projeção inicial sem nome/contato/endereço/coordenadas/mídia; múltiplos quotes por negócio, um único aceite, encerramento dos concorrentes, liberação/revogação de mídia e contato após escolha. |
| Lembretes | Defaults e preferências por canal, staff sem conta com fallback e sem duplicar usuário, offsets futuros dentro de 24h, `immediate` único dentro de 1h, identidade estável em retry/replay, cancelamento/substituição/reatribuição, quiet hours por destinatário, DST e stale validation antes do envio. |
| Orders | Snapshot após mudança de catálogo, opções/min/max, quantidade, arredondamento inteiro, subtotal/total e moeda única. |
| Créditos de ação | `free_initial` único por usuário; `level_up` único por usuário/nível e preservado em queda; `paid_monthly` único por usuário/mês-calendário UTC, +3 limitado ao teto 5, sem somar `customer_pro`+`professional_plus` e com quantidade 0 quando já no teto; consumo de 1 crédito por `service_request` direto/aberto ou promoção publicada na mesma transação, FIFO entre lotes, retry idempotente, bloqueio em saldo 0, sem expiração individual e sem efeito no ranking. Testar erro técnico sem consumo, cancelamento/expiração/pausa sem reembolso, ajuste auditado e recarga não duplicada. |
| Promoções profissionais | Publicação sem aprovação prévia de serviço ativo, produto ativo ou custom com categoria; `unclaimed`/suspenso/cidade inativa/item inativo/mídia inválida rejeitados; duração 7/30; 5 ativas por perfil sob concorrência; publicação consome 1 crédito e falha reverte; pausa/encerramento/expiração/remoção não devolvem; home pública filtra cidade/área/validade, inclui pagos e gratuitos com igual ordenação sem boost, exclui `unclaimed`/expirados; promoção de perfil gratuito tem card público com login para perfil/catálogo/contato; denúncia e moderação auditadas, sem push. |
| Segurança | Ownership cruzado, último owner, OTP expirado/tentativas, token revogado, mídia privada e tracking fora da janela. |
| Assíncrono | Retry, backoff, lease expirado, crash/replay, consumidores duplicados e dead letter com Redis/BullMQ real em CI; adapter `inline` só para smoke local. |
| Retenção/LGPD | Expiração/purge, opt-out sem reimportação, exportação autorizada e anonimização sem quebrar snapshots obrigatórios. |

Fixtures usam factories com dados sintéticos. Para OTP, testes controlam gerador/relógio por interfaces e verificam que plaintext não aparece no banco/logs; não inserem OTP em claro como atalho.

## 11. Decisões de implementação ainda abertas, deliberadamente limitadas

As decisões abaixo não deixam o modelo central indefinido:

1. **Versão/plugins do Better Auth:** determinarão os campos físicos finais de `user`, `session`, `account` e `verification`; a ownership e as FKs compatíveis já estão definidas.
2. **Disponibilidade de `btree_gist`:** define se as exclusion constraints planejadas serão adicionadas; o protocolo transacional anti-double-booking é obrigatório em ambos os casos.
3. **PostGIS:** somente otimização de descoberta geográfica se métricas exigirem; não altera entidades nem invariantes do MVP.
4. **Adapters e segredos:** fornecedores de push/email/storage e mecanismo de envelope encryption serão escolhidos atrás de adapters; `provider_key` e colunas protegidas já bastam ao modelo.
5. **Prazos legais finais:** os defaults da seção 9 serão validados antes do go-live; qualquer alteração muda configuração/runbook, não as relações centrais.

Não ficam abertos: cardinalidade das origens, regra de aceite de quote, elegibilidade de review, moeda/minor units, pagamento apenas direto e os quatro valores de `direct_payment_method`, ausência de ads, estratégia de idempotência ou ownership do schema.

## 12. Rastreabilidade aos domínios do PRD

A tabela usa os domínios funcionais principais do [PRD.md](PRD.md), sem presumir numeração de seções. A decomposição técnica corresponde aos módulos de [ARCHITECTURE.md](ARCHITECTURE.md#5-módulos-de-domínio), e a ordem de entrega deve ser reconciliada com [docs/ROADMAP.md](docs/ROADMAP.md).

| Domínio de produto | Entidades/regras deste modelo | Fase |
|---|---|---|
| Contas, sessões e mesmo usuário cliente/profissional | Better Auth, `user_profiles`, `user_consents`, `business_members`, RBAC + ownership | MVP |
| Descoberta local, Socorro-SP e isolamento por cidade | `cities`, `businesses.city_id`, engagements com `city_id`, locations, categories, service areas, mídia e índices de proximidade/texto | MVP; novas ativações R1+ |
| Importação de fonte pública e direito do titular | `business_sources`, `public_source_opt_out_at`, `privacy_requests`, bloqueio de reimportação | MVP |
| Reivindicação de negócio | `business_claims`, `claim_verifications`, OTP hash, WhatsApp/email corporativo, evidência manual e auditoria | MVP |
| Negócio agendado, sob demanda, produtos ou misto | `business_capabilities` e constraints de compatibilidade | MVP |
| Catálogo de serviços/profissionais | `services`, `staff_members`, `service_staff`, preço `fixed`/`from`/`quote`, duração e mídia | MVP |
| Catálogo de produtos | `products`, option groups/options, preparo, pickup/delivery e mídia | MVP |
| Agenda e prevenção de conflito (`FR-BOOKING-001`–`013`) | Rules/exceptions, `appointments`, ranges para `my_agenda`/`business_agenda`, bloqueios sem ocultar reservas, timezone/DST, snapshots, lock transacional, `btree_gist` planejado e histórico | MVP |
| Pedidos sob demanda e orçamentos diretos (`FR-REQUEST-001`–`006`/`014`/`015`) | `service_requests` direct, anexos, `quotes`, endereço/janela, contexto opcional, aceite único, históricos, `credit_grants`/`credit_consumptions` e contador transacional | MVP |
| Pedido aberto por categoria (`FR-REQUEST-007`–`013`, `FR-CONTACT-005`) | `service_requests` open, `service_request_invitations`/history, `business_quote_categories`, `business_lead_preferences`, quotes por negócio, projeções inicial/protegida, waves `quote_lead_early_access_minutes` e contato pós-aceite | MVP |
| Catálogo opcional e preços de referência (`FR-CATALOG-006`/`010`/`011`, `FR-BOOKING-014`) | Perfil com zero itens, `business_quote_categories`, `price_type` `fixed`/`from`/`range`/`on_request`, snapshots de faixa/nota e WhatsApp comercial | MVP |
| Carrinho WhatsApp-first (`FR-ORDER-009`/`010`, `FR-CONTACT-006`) | Carrinho efêmero, `cart_handoff` sem linhas de `orders`, pedido interno somente com total calculável, snapshots e eventos de pedido apenas no caminho interno | MVP |
| Pedidos de produtos e pagamento direto (`FR-PAYMENT-001`–`005`) | `orders`, itens/opções com snapshots, totais, pickup/delivery e `direct_payment_method` exatamente com `pix`, `cash`, `provider_card_machine`, `other_direct`, todos apenas descritivos e sem instrumentos armazenados | MVP |
| Notificações confiáveis (`FR-NOTIFICATION-001`–`015`) | Device tokens, preferências com `appointment_reminder`/`reminder_offsets_minutes`, quiet hours em `user_profiles`, notifications/deliveries/outbox com identidade e ciclo de vida de lembretes, fallback, retries e stale validation; sem tabela de lembretes ou Redis | MVP |
| Tracking de deslocamento | Exactly-one source, consentimento por sessão, ativação `on_the_way`, revogação de `inactive`/`active` para `cancelled` com `consent_revoked_at`, `revocation_reason`, `ended_at` e acesso de no máximo 15 minutos, polling e retenção | MVP |
| Reviews e moderação | Rating 1–5, comentário, elegibilidade concluída sem disputa invalidante, uma por origem, `review_revisions` e `review_reports` | MVP |
| Gamificação e recompensas | Ledger de pontos com `rule_version`, `levels.credit_bonus`, levels/badges, `credit_grants` permanentes por nível, `entitlement_grants` somente para capacidades temporárias da plataforma, unique source keys e não pay-to-win | MVP |
| Créditos unificados, `customer_pro` e selo (`FR-REQUEST-014`/`015`, `FR-SUBSCRIPTION-004`/`005`, `FR-GAMIFICATION-005`, `FR-ADMIN-006`, `AC-MVP-039`) | `credit_grants`/`credit_consumptions`, `monthly_credit_quota = 3` nos planos pagos, recarga única por usuário/mês UTC com teto 5, `levels.credit_bonus`, saldo único sem expiração individual, selo derivado no perfil do cliente, contador/barra `X/5`, consumo FIFO atômico para cotação/promoção | MVP |
| Promoções profissionais e home pública (`FR-PROMOTION-001`–`008`, `FR-ADMIN-011`, `BR-PROMOTION-001`, `AC-MVP-040`) | `promotion_posts`/`promotion_reports`, vínculo a serviço/produto/custom, mídia opcional, status draft/active/paused/ended/expired/removed, duração 7/30, limite 5 ativas por perfil, publicação sem aprovação, home pública igualitária paga/gratuita, exceção de card de perfil gratuito, moderação posterior e ausência de push | MVP |
| Freemium profissional/cliente | `plans`, `plan_features` (incluindo `monthly_credit_quota = 3` nos planos pagos e `quote_lead_early_access_minutes` no `professional_plus`), `subscriptions` trial/manual/comped com período corrente, créditos unificados de ação, sem billing automático e sem ads | MVP |
| Administração, auditoria e LGPD | `admin_role_assignments`, `audit_logs`, moderação e `privacy_requests` | MVP |
| Billing de assinatura | Separação futura de billing e P2P; nenhuma tabela antecipada | Futuro |
| Review bilateral e resposta do profissional | Extensão explícita sem comprometer a review professional-focused atual | Futuro |

## 13. Critério de aceite deste documento

Este modelo é considerado coerente quando o schema Drizzle gerado preservar: ownership do Better Auth; FKs e exactly-one checks; moedas inteiras; UTC/timezones; snapshots; máquinas de estado e históricos; locks/constraints contra concorrência; chaves únicas de idempotência; outbox transacional; autorização por ownership; e políticas de retenção/LGPD. A presença deste arquivo não altera o estado `documentation-only` nem comprova a existência de qualquer objeto físico no banco.


## Tabelas da TASK-034 (encerramento das tasks 006/007/013/021/023/024)

> Implementação (migrations `0035` e `0036`, 2026-12-17).

| Tabela | Finalidade | Regras |
|---|---|---|
| `app_events` | Registro mínimo de eventos de produto ([ADR 0019](docs/adr/0019-minimal-product-events.md)). | Só `event`, `user_id`, `subject_type`, `subject_id`, `occurred_at`; `event` limitado a `whatsapp_shortcut_opened` e `subject_type` a `appointment`/`service_request`/`order` por `CHECK`; único por `(event, user_id, subject_type, subject_id)`; sem texto de mensagem nem contato. |
| `booking_restriction_rules` | Regra única de pausa de novas reservas por cancelamentos e ausências do cliente. | Uma linha (`id = 1`); limiares e janelas em dias e `pause_days` (1 a 90) com `CHECK`; editável só pelo `admin`, auditada. Sem linha valem 3 cancelamentos em 7 dias ou 2 ausências em 30 dias, pausa de 7 dias. A pausa é derivada de `appointment_status_history` e de `appointments.no_show_party`, sem estado próprio. |
| `entitlement_grants` | Capacidade temporária da plataforma por negócio. | `feature_key = 'profile_photo_bonus'`, `amount` de 1 a 2, `ends_at <= starts_at + 7 dias`; soma vigente limitada a 2 no serviço, sob trava por negócio. |
| `catalog_media` | Fotos de serviço e produto (até 5 por item). | Exatamente um entre `service_id` e `product_id`; FK composta `(media_id, business_id)` com `media_assets` impede mídia de outro negócio; `media_id` único impede usar a mesma imagem em dois lugares. |

`media_variants` com `storage_scope = 'public'` só existe enquanto o negócio tem plano profissional vigente: o `PublicMediaPublisher` cria e remove esses derivados e pede o purge do CDN. `notification_type` ganhou `plan_update`.
