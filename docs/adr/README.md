# Architecture Decision Records

Este diretório registra decisões arquiteturais duráveis do Bora Marca. Um ADR explica o contexto e as consequências de uma escolha; a [arquitetura-alvo](../../ARCHITECTURE.md) descreve o estado resultante, enquanto o [ROADMAP](../ROADMAP.md) e as [tasks](../tasks/) descrevem quando e como implementá-la.

Os ADRs atuais registram decisões aceitas para um repositório ainda em estado `documentation-only`. O status `Accepted` não significa que a implementação correspondente esteja concluída.

## 1. Quando escrever um ADR

Crie um ADR para decisões com impacto relevante em estrutura, segurança, dados, integração, operação ou dependências de longo prazo. Não é necessário registrar escolhas facilmente reversíveis e locais, como renomear uma função interna.

Uma mudança que substitua uma decisão existente deve gerar um novo ADR. Não reescreva o ADR antigo para aparentar que a decisão histórica foi diferente.

## 2. Nome e numeração

- Use `NNNN-short-title.md`.
- `NNNN` é sequencial, tem quatro dígitos e começa em `0001`.
- O sufixo usa palavras em inglês, minúsculas e separadas por hífen.
- Não reutilize números de ADRs substituídos ou depreciados.
- Mantenha um assunto principal por arquivo e use título descritivo em PT-BR no conteúdo.

Exemplo de nome: `0001-monorepo-structure.md`.

## 3. Status permitidos

Os valores são sempre escritos em inglês e com a capitalização abaixo:

| Status | Significado |
|---|---|
| `Accepted` | A decisão está aceita e orienta a arquitetura-alvo, ainda que sua implementação esteja pendente. |
| `Superseded` | A decisão foi substituída por outro ADR; o registro deve conter link para o sucessor. |
| `Deprecated` | A decisão deixou de ser aplicável sem um sucessor direto; o registro deve explicar o motivo e o impacto. |

Ao substituir um ADR, altere o antigo para `Superseded`, ligue-o ao novo e faça o novo referenciar o antigo. Ao depreciar, atualize a arquitetura e os documentos afetados para que não continuem indicando a decisão como vigente.

## 4. Template

Copie a estrutura abaixo, substitua os marcadores e mantenha todas as seções. A prosa explicativa deve estar em PT-BR; identificadores, comandos, rotas, arquivos e status permanecem em inglês.

```markdown
# ADR NNNN: [Título da decisão em PT-BR]

- **Status:** Accepted
- **Data:** YYYY-MM-DD

## Contexto

[Problema, forças, restrições e estado atual. Relacione PRD, schema ou roadmap quando relevante.]

## Decisão

[Escolha objetiva, escopo, limites e convenções adotadas. Indique claramente o que é arquitetura-alvo.]

## Alternativas consideradas

### [Nome da alternativa]

[Descrição e motivo da rejeição nesta decisão.]

## Consequências

### Positivas

[Benefícios esperados.]

### Negativas, riscos e custos

[Trade-offs, limitações, trabalho adicional e mitigação quando necessária.]

### Impacto na implementação e na operação

[Efeitos em tasks, testes, ambientes, migrations ou deployment.]

## Referências

- [Architecture](../../ARCHITECTURE.md)
- [PRD](../../PRD.md)
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md)
- [ROADMAP](../ROADMAP.md)
- [Tasks](../tasks/)
```

A data usa ISO 8601 (`YYYY-MM-DD`) e representa a data da decisão, não a data de uma futura implementação.

## 5. Manutenção e rastreabilidade

- Revise links para [ARCHITECTURE.md](../../ARCHITECTURE.md), [PRD.md](../../PRD.md), [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), [ROADMAP.md](../ROADMAP.md) e [tasks](../tasks/) quando a decisão afetar esses documentos.
- Atualize o índice abaixo ao criar ou alterar o status de um ADR.
- Não use ADR como diário de tarefas; progresso e critérios de aceite pertencem às tasks.
- Preserve o histórico e registre explicitamente relações de substituição ou depreciação.
- Quando um ADR apenas ampliar outro, registre a extensão no novo documento e, se necessário para evitar interpretação restritiva, acrescente uma clarificação curta ao anterior sem alterar sua decisão histórica nem marcá-lo `Superseded`. O ADR 0005 estende o ADR 0001 dessa forma.
- Explique diferenças entre arquitetura-alvo e estado implementado para evitar que um leitor execute recursos ainda inexistentes.

## 6. Índice

| ADR | Decisão | Status | Data |
|---|---|---|---|
| [0001](0001-monorepo-structure.md) | pnpm workspaces, Turborepo, base do monorepo e separação original web/admin, ampliada pelo ADR 0005 | `Accepted` | 2026-12-11 |
| [0002](0002-local-infrastructure.md) | PostgreSQL como único Docker local, filas `inline` e stack production-like | `Accepted` | 2026-12-11 |
| [0003](0003-form-validation.md) | Bit Form + Zod em web/admin/mobile e validação independente no backend | `Accepted` | 2026-12-11 |
| [0004](0004-authentication.md) | Better Auth em NestJS, web, admin e Expo, com sessões e deep links seguros | `Accepted` | 2026-12-11 |
| [0005](0005-client-surfaces-and-experience.md) | Site institucional independente, paridade web/mobile, superfícies, tokens/assets de marca e qualidade de experiência | `Accepted` | 2026-12-11 |
| [0006](0006-open-category-quote-distribution.md) | Pedido aberto por categoria, ondas de prioridade temporal, fan-out e privacidade progressiva | `Accepted` | 2026-12-14 |
| [0007](0007-optional-catalog-and-whatsapp-commerce.md) | Catálogo opcional, preços de referência e carrinho WhatsApp-first com pedido interno condicional | `Accepted` | 2026-12-14 |
| [0008](0008-media-storage-and-upload.md) | DigitalOcean Spaces, upload direto, Sharp/WebP, variantes privadas e CDN público restrito a Pro | `Accepted` | 2026-12-14 |
| [0009](0009-professional-public-profile-and-visibility.md) | Página pública Pro, visibilidade por login/claim e ranking orgânico com multiplicador explícito | `Accepted` | 2026-12-14 |
| [0010](0010-location-and-proximity.md) | Centroides de bairro, geocoding com fallback, precisão/privacidade e Haversine | `Accepted` | 2026-12-14 |
| [0011](0011-instant-booking-and-anti-abuse.md) | Booking instantâneo confirmado, limites temporais e compartilhamento WhatsApp sem estado | `Accepted` | 2026-12-14 |
| [0012](0012-customer-pro-plan-and-quote-credits.md) | `customer_pro`, créditos de cotação, cota mensal de 5 sem acúmulo e remoção de cupons/benefícios/early access — substituído pelo ADR 0013 | `Superseded` | 2026-12-14 |
| [0013](0013-unified-credits-and-professional-promotions.md) | Saldo único de créditos, recarga +3/mês, teto 5 e promoções profissionais na home pública | `Accepted` | 2026-12-14 |
| [0014](0014-api-layering-and-domain-errors.md) | Camadas da API (controller/service/repository) e `DomainError` sem HTTP mapeado pelo filter | `Accepted` | 2026-12-15 |
| [0015](0015-api-response-envelope.md) | Envelope de respostas `{ data, meta }`, paginação por cursor em `meta.page` e erro `{ error }` | `Accepted` | 2026-12-15 |
| [0016](0016-neighborhood-proximity-in-ranking.md) | Centroide de bairro conta na distância do ranking; amplia o ADR 0010 | `Accepted` | 2026-12-16 |
| [0017](0017-brevo-and-whatsapp-cloud-api-without-sms.md) | E-mail pela Brevo, código de verificação pela Cloud API da Meta e nenhum SMS | `Accepted` | 2026-12-16 |
| [0018](0018-recurring-plan-billing-with-abacatepay.md) | Cobrança recorrente mensal dos planos pela AbacatePay, preço editável pelo admin | `Accepted` | 2026-12-17 |
| [0019](0019-minimal-product-events.md) | Registro mínimo de eventos de produto (`whatsapp_shortcut_opened`), sem pipeline de analytics | `Accepted` | 2026-12-17 |
| [0020](0020-notifications-push-and-in-app-only.md) | Avisos só por push e alerta no app; e-mail só transacional, WhatsApp só no claim | `Accepted` | 2026-12-17 |
| [0021](0021-no-audio-attachments.md) | Sem anexos de áudio; substitui essa parte do ADR 0008 | `Accepted` | 2026-12-21 |
| [0022](0022-local-disk-media-storage-first.md) | Mídia em disco local no início; Spaces adiado, substitui essa parte do ADR 0008 | `Accepted` | 2026-12-22 |
| [0023](0023-optional-customer-photo.md) | Foto de perfil opcional do usuário, privada e visível ao negócio só após a contratação | `Accepted` | 2026-12-22 |
| [0024](0024-unified-catalog-items.md) | Serviços e produtos viram um único item de catálogo; substitui essa parte do ADR 0007 | `Accepted` | 2026-12-23 |
| [0025](0025-expo-push.md) | Push no celular pela Expo, atrás do port existente | `Accepted` | 2026-12-23 |
| [0026](0026-separate-customer-and-professional-accounts.md) | Contas separadas de cliente e de profissional | `Accepted` | 2026-12-23 |
| [0027](0027-one-booking-flow-for-any-item.md) | Um fluxo só para qualquer item: horário com várias linhas ou pedido de retirada | `Accepted` | 2026-12-29 |
| [0028](0028-openfreemap-and-business-map-pin.md) | Mapa do OpenFreeMap e pin obrigatório do negócio | `Accepted` | 2026-12-31 |
| [0029](0029-plan-tiers-and-monthly-credits.md) | Plano Profissional Plus 3, limite de negócios e créditos mensais do cliente; substitui parte do ADR 0013 | `Accepted` | 2026-12-31 |
