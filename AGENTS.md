# AGENTS.md — Bora Marca

Estas instruções se aplicam a todo o repositório. O objetivo é preservar a rastreabilidade entre produto, arquitetura, dados, tarefas e implementação.

## 1. Estado do projeto

Em `2026-12-22` as tasks de produto foram encerradas com código e testes locais; o que depende de produção, contas, aparelhos ou decisão do usuário está em `TASK-034`, e o produto segue sem aceite de release. Histórico da fundação: o repositório estava em fase de fundação (`TASK-003` e os refactors `TASK-031`/`TASK-032` concluídos; `TASK-004` em andamento, com `packages/brand`, `apps/site`, `apps/web` e `apps/admin` entregues). Existem o workspace pnpm/Turborepo, `packages/config`, `packages/contracts`, `Makefile`, `compose.yaml`, CI e a fundação de `apps/api` (PostgreSQL/Drizzle com migrations, Better Auth, perfil, consentimentos, papéis administrativos e auditoria, em camadas controller/service/repository com `DomainError`), `packages/brand` (tokens e logos), `apps/site` (homepage institucional static-first) `apps/web` (shell, contas com Better Auth client, cliente HTTP único e kit de formulários Bit Form), `apps/admin` (backoffice restrito com guard server-side e gestão de papéis administrativos) e `apps/mobile` (fundação Expo SDK 58/Expo Router com `@better-auth/expo`, SecureStore, cliente HTTP e kit Bit Form nativos, ainda sem smoke test em aparelho); `TASK-006`, `TASK-007`, `TASK-013`, `TASK-021`, `TASK-023` e `TASK-024` foram encerradas em 2026-12-17, e o que depende de contas, infraestrutura ou aparelhos reais (Brevo, Meta, push, Redis/worker, Spaces/CDN, AbacatePay, hospedagem, aparelhos) está na `TASK-034`; `TASK-005`, `TASK-008` e outras seguem em andamento, com API e web parciais; o que falta está no `progress log` e nos critérios abertos de cada task. Caminhos e comandos marcados como planejados ou como ainda não executados no [README](README.md#7-automação) não devem ser tratados como disponíveis.

A conclusão da documentação não altera o estado do produto: ele permanece `not_implemented` até existir implementação verificada.

## 2. Leitura obrigatória

Antes de qualquer alteração:

1. Leia [PRD.md](PRD.md) para comportamento, escopo e critérios de aceite.
2. Leia [ARCHITECTURE.md](ARCHITECTURE.md) para limites técnicos e convenções.
3. Consulte [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) antes de alterar dados, estados ou integrações.
4. Consulte os [ADRs](docs/adr/README.md) relacionados.
5. Localize a tarefa no [índice](docs/tasks/README.md) e confira dependências, escopo e `progress log`.
6. Verifique o [ROADMAP](docs/ROADMAP.md) antes de mudar prioridade ou fase.

Não inicie trabalho fora de uma tarefa rastreável. Se a necessidade não existir no roadmap, crie uma proposta de tarefa antes da implementação.

## 3. Idioma e nomenclatura

- Prosa documental e textos de interface: PT-BR.
- Código, comentários técnicos, variáveis, funções, classes, rotas, DTOs, schemas, tabelas, colunas, enums, status, eventos, comandos e nomes de arquivos técnicos: inglês.
- Banco de dados: `snake_case`.
- Tasks e requisitos: IDs estáveis em inglês, sem reutilização.
- Não misture português e inglês no mesmo identificador.

## 4. Guardrails de produto

Nenhuma alteração pode introduzir sem uma mudança explícita e aprovada de produto:

- publicidade, espaços patrocinados ou benefício `ad_free`;
- gateway, split, custódia ou taxa transacional sobre a contratação, ou armazenamento de dados de cartão;
- cobrança de assinatura que não seja a mensalidade de plano via AbacatePay ([ADR 0018](docs/adr/0018-recurring-plan-billing-with-abacatepay.md)), nem dados de cartão na plataforma;
- chat interno complexo no `MVP`;
- interpretação de abertura do WhatsApp como mensagem enviada, entregue ou lida;
- avaliação sem contratação real concluída;
- pontuação duplicada ou recompensa condicionada a avaliação positiva;
- coleta de localização antes do consentimento ou após estado terminal;
- expansão para novas cidades sem ativação controlada;
- ranking pago de propostas, exclusividade de pedido aberto, prioridade paga além da antecedência temporal de 6h ou garantia de topo na busca; o peso de `professional_plus` é multiplicador explícito de `1,25` após filtros orgânicos;
- página pública completa, mídia, catálogo, agenda, WhatsApp, reviews ou peso para perfil `unclaimed`; visitante só vê perfil Pro completo, página mínima de claim ou card/detalhe de promoção ativa (nome/oferta/categoria/cidade), e perfil gratuito completo/catálogo/contato continuam exigindo login;
- avatar de staff, foto em review ou comprovante de pagamento como mídia; existe uma única logo/imagem principal por negócio, podendo ser foto do profissional ou logo; a foto de perfil do usuário é opcional, privada e só visível ao negócio após a contratação ([ADR 0023](docs/adr/0023-optional-customer-photo.md));
- contato direto entre cliente e profissional não escolhido ou chat interno no pedido aberto;
- catálogo obrigatório para todo profissional ou item fictício para habilitar contato;
- interpretar preço de catálogo como cobrança, garantia de valor final ou pagamento processado;
- converter clique/abertura do WhatsApp em pedido, reserva, envio ou leitura confirmados;
- expor mídia privada, endereço exato ou coordenadas em CDN/DTO/log/página pública; EXIF/GPS deve ser removido de toda imagem e derivados públicos Pro revogados na expiração;
- aprovação obrigatória do profissional no booking online padrão, conclusão automática de atendimento passado ou bloqueio de cota por `ends_at <= now()`;
- distância exata inventada/zero a partir de dado ausente ou exposição pública de localização privada; geocoding pago não é requisito;
- peso de busca aplicado antes de filtros orgânicos, em perfil `unclaimed`/gratuito ou como garantia de topo; gamificação não soma percentual oculto.
- cupons, `partner_coupon`, `benefit_campaigns`/`benefit_redemptions`, resgates de benefícios de parceiros ou alertas/acesso antecipado a novas vagas no MVP;
- saldo de créditos acima de 5, recarga mensal somando `customer_pro`+`professional_plus`, expiração individual de crédito ou crédito sem consumo atômico/idempotente por cotação/promoção; crédito permanente revogado por queda de nível sem fraude; selo “Cliente Pro” tratado como verificação/garantia de pagamento ou exibido a profissionais antes do aceite;
- promoção com aprovação prévia, push, cupom/checkout/pagamento pela plataforma, patrocínio/boost pago, tratamento diferente entre pago e gratuito, mais de 5 ativas por perfil ou exposição de perfil/catálogo/contato gratuito a visitante.

O essencial permanece gratuito. Destaque de plano ou gamificação não pode eliminar relevância, distância e regras transparentes de ranking. O detalhamento está nos ADRs 0006–0013 e no PRD.

## 5. Stack e estrutura-alvo

- pnpm workspaces + Turborepo.
- TypeScript `strict` e ESM.
- `apps/api`: NestJS 12, Drizzle ORM, PostgreSQL, Better Auth, Zod e Swagger.
- Mídia: disco local em volume persistente ([ADR 0022](docs/adr/0022-local-disk-media-storage-first.md); DigitalOcean Spaces adiado) atrás de `ObjectStoragePort`, upload direto assinado, Sharp/WebP no worker, variantes e CDN público somente para derivados Pro ativos.
- `apps/site`: Next.js 16 independente para o site público institucional, com conteúdo static-first.
- `apps/web`: Next.js 16 para a versão web responsiva das jornadas centrais de `apps/mobile`.
- `apps/admin`: Next.js 16 separado e restrito para o backoffice.
- `apps/mobile`: React Native com Expo para as jornadas centrais nativas.
- `packages/brand`: somente tokens de marca e assets estáticos de logo, sem componentes ou regras de negócio.
- `packages/contracts`: contratos Zod/DTO compartilhados.
- `packages/config`: tooling compartilhado.

Site, web e admin usam Tailwind CSS v4 e shadcn/ui com Base UI. As quatro superfícies voltadas a usuários mantêm layouts, navegação e deployments apropriados a seus públicos; web/mobile têm paridade funcional, não visual pixel a pixel. Não crie microserviços, pacote UI universal ou pacotes compartilhados prematuramente; qualquer mudança arquitetural durável exige ADR.

## 6. Regras para Next.js

Em `apps/site`, `apps/web` e `apps/admin`:

- `app/` é somente para rotas e arquivos do App Router (`page`, `layout`, `loading`, `error`, `not-found`, route handlers e metadata relacionada).
- Telas completas ficam em `screens/` e são importadas pelas rotas.
- Componentes reutilizáveis ficam em `components/`; hooks em `hooks/`; integrações e utilitários de cliente em `lib/`.
- Não coloque regras de negócio extensas em arquivos de rota.
- Use client boundaries no menor nível adequado; não marque a árvore inteira com `use client`.
- Não importe código server-only, conexão de banco ou segredos em componentes de cliente.

## 7. Marca e experiência

Antes de qualquer trabalho visual, leia [docs/BRAND.md](docs/BRAND.md), [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) e [docs/brand/README.md](docs/brand/README.md). Essas referências são obrigatórias e se aplicam junto com as jornadas do PRD.

- Use os tokens e os assets oficiais de `docs/brand/`; quando existir, distribua somente esses formatos pelo futuro `packages/brand`, sem criar valores ou logos concorrentes.
- Não crie pacote UI universal entre DOM e React Native. `packages/brand` contém somente tokens e assets estáticos, nunca componentes, telas, hooks ou regras de negócio.
- Preserve a identidade do negócio como uma única logo/foto principal; clientes sem foto usam iniciais (foto opcional e privada pelo ADR 0023), sem avatar de staff ou foto em review.
- Não use padrões genéricos de IA: gradientes roxos, glow, glassmorphism, sparkles, bento grids genéricos, cards aninhados, excesso de pills/sombras, emoji como ícone funcional ou prova social fabricada. Modernidade deve vir de hierarquia, tipografia, ritmo, composição e conteúdo específico, não de efeitos.
- Escreva conteúdo real e verificável em PT-BR. Não invente métricas, avaliações, depoimentos, parceiros, certificações, disponibilidade, screenshots ou outros elementos de confiança.
- Projete layouts próprios por superfície: site editorial público e static-first; web responsivo para as jornadas centrais mobile, sem esticar um telefone no desktop; mobile com navegação nativa; admin denso, separado e restrito. Web/mobile compartilham capacidades e dados, não componentes ou pixels obrigatórios.
- Atenda WCAG 2.2 AA com semântica, teclado, leitor de tela, contraste, foco visível, alvos de toque, ampliação/reflow e estados que não dependam só de cor. Respeite reduced motion e nunca faça animação atrapalhar a tarefa.
- Execute QA visual nas larguras representativas de phone, tablet e desktop definidas pelo design system, incluindo menor largura, zoom/reflow, conteúdo longo em PT-BR e estados de loading, vazio, erro e sucesso. Registre a revisão visual como evidência de qualidade e release.

Na agenda profissional, preserve visões operacionais, escopos autorizados, timezone IANA, conflitos/bloqueios visíveis e alternativa acessível de dia/lista; no booking público, preserve confirmação imediata, limites temporais, cancelar-e-reservar e share WhatsApp sem mutação. Nos lembretes, preserve offsets, destinatários/fallback, cancelamento/substituição, deduplicação, horário silencioso e revalidação no worker. Estas expectativas resumem `FR-BOOKING-009`–`017` e `FR-NOTIFICATION-009`–`015` do [PRD](PRD.md#93-agendamentos), rastreadas em [TASK-008](docs/tasks/TASK-008-scheduled-bookings.md), [TASK-023](docs/tasks/TASK-023-instant-booking-and-limits.md) e [TASK-024](docs/tasks/TASK-024-professional-public-profile-and-visibility.md), sem substituir os requisitos completos.

## 8. Formulários e contratos

- Use `@lehnihon/bit-form` em todo formulário de web, admin e mobile, inclusive formulários de um campo (busca, filtro com submit, OTP).
- Repositório oficial: <https://gitlab.com/kenji.ccp-group/bit-form>.
- Máscaras sempre pelo bit-form (`@lehnihon/bit-form/mask`: presets como `maskPhone`, `maskCEP`, `maskBRL`, `maskDate`, `maskTime`, `maskCPF`/`maskCNPJ`, ou `createPatternMask`/`createCurrencyMask`). Não use outra biblioteca de máscara nem formatação manual em `onChange`/componente.
- Validação de cliente sempre pelo resolver Zod do bit-form (`@lehnihon/bit-form/resolvers/zod`); erros `422` da API entram no formulário pelos erros de servidor do bit-form. Não crie validação ad hoc em componentes, hooks ou handlers.
- Cada superfície (web, admin, mobile) tem um kit próprio e reutilizável de campos ligados ao bit-form em `components/form/` (texto, textarea, número/valor, telefone, CEP, data, hora, select, combobox, radio group, checkbox e switch; o admin tem também o resumo de erros). Em web e app, erro de envio aparece só em toast, com o campo errado marcado. Telas usam esse kit e não montam inputs/máscaras/erros soltos. Não há kit compartilhado entre superfícies sem ADR (vale a regra de não criar pacote UI universal).
- Máscara é apresentação: o DTO enviado usa o formato canônico (telefone E.164, CEP só dígitos, dinheiro em minor units com moeda, datas/horários em ISO), nunca o texto mascarado.
- Use Zod para schemas e validação independente no backend.
- Compartilhe por `packages/contracts` somente contratos realmente comuns; schemas específicos de formulário permanecem no cliente correspondente.
- Mapeie erros `422` da API para os campos; o que não tem campo vai para o toast (web e app) ou para o resumo (admin).
- Validação cliente melhora UX, mas nunca substitui autorização, validação ou invariantes do servidor.
- Não exponha segredos ou adapters server-only nos bundles.

## 9. API, autenticação e dados

- API de negócio: `/api/v1`.
- Better Auth: `/api/auth/*`.
- Swagger: `/api/docs`, protegido ou desabilitado em produção conforme deployment.
- Better Auth é dono do schema gerado de auth; não faça alterações manuais incompatíveis.
- Extensões de perfil ficam nas tabelas de aplicação.
- Toda FK para `user.id` deve usar o tipo gerado pelo Better Auth.
- Camadas na API ([ADR 0014](docs/adr/0014-api-layering-and-domain-errors.md)): controller só valida, delega a um método do service e serializa; service aplica regras e lança `DomainError` (factories em `common/errors.ts` e `<module>.errors.ts`); repository só persiste. Repository nunca retorna string/union de status (ex.: `'invalid_quiet_hours'`) como canal de erro nem lança erro de domínio; controller nunca interpreta resultado para decidir erro.
- Respostas de `/api/v1` ([ADR 0015](docs/adr/0015-api-response-envelope.md)): sucesso `{ data, meta }`, lista `{ data: [], meta: { page } }` por cursor, erro `{ error }`. Controller devolve o DTO puro ou `PageResult`; o interceptor monta o envelope. Nunca monte `{ data }` à mão nem crie `message` de sucesso.
- Código de erro novo exige `apiErrorCodeSchema` no contracts, mensagem padrão e status no `AllExceptionsFilter`. Clientes decidem por `error.code`, nunca pela mensagem, via um único cliente HTTP por superfície em `lib/api/` (ARCHITECTURE §9.3).
- Aplique RBAC e resource ownership no servidor.
- Use transações para invariantes multi-linha e idempotency keys para operações repetíveis.
- Em pedido aberto, faça matching apenas de negócios reivindicados/aprovados, ativos na categoria/descendente, cidade/área e preferência; crie convite durável para todos os elegíveis sem limite arbitrário.
- Materialize `priority`/`standard` com o plano vigente no `created_at`: `professional_plus` recebe em `t0`; os demais em `t0+6h` se houver prioritário, ou imediatamente se não houver. Nunca altere ordem de quotes, elegibilidade ou aceite por plano.
- Projeções inicial/protegida são contratos distintos; libere mídia, endereço completo e contato somente ao cliente e negócio escolhido após o aceite e revogue os demais. WhatsApp/e-mail são externos, sem chat.
- Preserve máquinas de estado e históricos append-only.
- Instantes em UTC com `timestamptz`; timezone de negócio em IANA.
- Dinheiro em minor units com moeda explícita; telefones em E.164.
- Catálogo é um só cadastro de `items`, sem variações ([ADR 0024](docs/adr/0024-unified-catalog-items.md)): cada item tem uma ação (`book`, `quote`, `order`). É opcional: perfil sem itens declara `business_quote_categories`; agendamento interno exige item `book` e carrinho interno exige item `order` com preço `fixed`.
- Preço usa `fixed`, `from`, `range` ou `on_request`; `on_request` mantém valores nulos e nunca é convertido em zero.
- O carrinho pode terminar em `cart_handoff` por WhatsApp com itens/preços conhecidos, mas isso não cria order, reserva, review ou pontos; pedido interno só existe quando todos os itens têm preço efetivo calculável.
- Visibilidade pública: visitante sem login só vê página Pro completa e página mínima de `unclaimed`; cliente autenticado vê também perfis gratuitos aprovados. Busca aplica filtros obrigatórios antes dos pesos orgânicos (30/25/15/15/10/5); Negócios por conta: `free` e `professional_plus` 1, `professional_multi` 3. `professional_plus` e `professional_multi` multiplicam por `1,25` apenas após filtros, vinculado ao `business_id` e sem garantia de topo. Gamificação é selo/desempate, nunca percentual oculto.
- Booking online padrão nasce `confirmed` em transação atômica, sem aprovação do profissional. O limite é 1 ativo por cliente/staff (ou negócio sem staff) e 3 futuros globais, contando somente `confirmed`/`on_the_way`/`in_progress` com `ends_at > now()`; passado sem baixa não conta nem vira `completed`. Cancelar libera e permite rebook; share WhatsApp pós-confirmação não muta estado.
- Localização registra precisão, fonte, acurácia e visibilidade (`exact`/`neighborhood_only`); use centroides de `neighborhoods`, bounding box e Haversine com valor neutro para dados ausentes. Endereço/coordenadas exatas são privados, nunca expostos em CDN/DTO/log/página pública. Geocoding pago não é requisito.
- Mídia usa `media_assets` + `media_variants`, valida tipo/tamanho/pixels no servidor e remove EXIF/GPS de toda imagem; derivados WebP públicos de Pro são revogados/purgados na expiração. A foto de perfil do usuário segue o ADR 0023; não crie avatar de staff, mídia de review ou comprovante de pagamento.
- Créditos de ação: saldo único por usuário com teto 5, sem expiração individual enquanto a conta estiver ativa. `free` recebe 1 crédito inicial permanente e +1 permanente por nível 2–5, uma vez, sem substituição; a conta de cliente recebe +1 por mês e mais +1 a partir do nível 3 ([ADR 0029](docs/adr/0029-plan-tiers-and-monthly-credits.md)); qualquer plano pago ativo (`customer_pro` ou `professional_plus`) concede uma única recarga de +3 por mês-calendário UTC, mesmo com os dois planos, limitada ao teto 5 e sem crédito pendente. Cada `service_request` direto/aberto ou promoção publicada consome 1 crédito, FIFO, na mesma transação/idempotência; rascunho/erro não consome e não há devolução padrão após envio/publicação. Créditos do `professional_plus` ficam no `user_id` titular da concessão e podem ser usados em qualquer negócio com membership autorizado. O selo “Cliente Pro” fica só no perfil do cliente, não é verificação nem garantia de pagamento e não altera ranking. Não existem cupons/benefícios de parceiros/early access.
- Promoções profissionais: perfil `claimed`/aprovado publica promoção de item ativo ou custom com categoria, sem aprovação prévia e sem push, consumindo 1 crédito, duração padrão 7/máx. 30 dias e até 5 ativas por perfil. Home pública em `apps/web`/app exibe “Promoção” de perfis pagos e gratuitos com mesmo tratamento/posição, sem patrocínio/boost; `unclaimed`/suspensos/expirados não entram; card de perfil gratuito não libera perfil completo/catálogo/contato sem login.
- Não crie SQL/migrations divergentes do schema documentado sem reconciliar a documentação.

## 10. Ambientes e filas

### Local

- Somente PostgreSQL no Docker.
- API, site, web, admin e Expo no host.
- Notificações e filas atrás de ports/adapters com implementação `inline`.
- Não adicione Redis como dependência obrigatória do desenvolvimento local.

### CI, staging e produção

- Use Redis/BullMQ real para integração, retries, concorrência e recuperação.
- Não aceite testes `inline` como evidência de comportamento distribuído.
- Production-like inclui PostgreSQL, Redis, API, worker, site, web e admin.
- Expo/EAS cuida de builds mobile; mobile não é um serviço Docker persistente.
- Seeds e resets são exclusivos de desenvolvimento e protegidos por guardas.
- Produção usa migrations controladas, nunca seed/reset automático.

## 11. Automação

Os targets `make` disponíveis e verificados estão listados no [README](README.md#7-automação); os demais continuam planejados até a conclusão das tarefas correspondentes. Contrato dos targets:

- `make dev` deve preparar PostgreSQL, aguardar health check, migrar e iniciar API, site, web e admin no host;
- `make mobile` inicia o Expo separadamente;
- `make prod` executa build, migration controlada e stack production-like;
- `make validate` reúne os quality gates aplicáveis;
- `make help` lista os targets disponíveis.

Não documente um comando como disponível antes de executá-lo com sucesso. Deploy remoto e `make deploy` dependem de escolha futura de provedor.

## 12. Fluxo de tasks

1. Confirme a Definition of Ready e as dependências.
2. Mantenha no máximo uma task `in_progress` por workstream.
3. Atualize a task antes de iniciar e registre progresso significativo.
4. Marque checkboxes somente com evidência.
5. Ao alterar status, sincronize frontmatter, [índice](docs/tasks/README.md) e [ROADMAP](docs/ROADMAP.md).
6. Não mova tasks entre pastas de status.
7. Registre bloqueios com causa, responsável e condição de desbloqueio.
8. Não enfraqueça critérios de aceite para facilitar o fechamento.
9. Antes de `done`, execute validações e preencha evidências de conclusão.
10. Ao concluir, reavalie apenas as tasks diretamente dependentes.

Novas tasks seguem [docs/tasks/TEMPLATE.md](docs/tasks/TEMPLATE.md).

## 13. Evolução da documentação

- Mudança de requisito: atualizar PRD e rastreabilidade.
- Mudança de arquitetura: atualizar arquitetura e criar ADR quando durável.
- Substituição de decisão: novo ADR e transição do anterior para `Superseded`.
- Mudança de modelo: atualizar schema, migration e testes de invariantes.
- Mudança de comandos: atualizar README, arquitetura e instruções afetadas somente após validação.
- Mudança significativa: atualizar [CHANGELOG](docs/CHANGELOG.md).
- Progresso miúdo permanece no `progress log`, sem gerar ruído no changelog.

## 14. Qualidade e segurança

- Faça mudanças mínimas e coerentes com o escopo da task.
- Adicione testes proporcionais ao risco e ao comportamento alterado.
- Teste autorização negativa, concorrência e idempotência nos fluxos críticos.
- Use PostgreSQL real para constraints/migrations e Redis real para filas distribuídas.
- Não versionar segredos, dados pessoais reais, tokens OTP ou dumps de produção.
- Não execute reset, seed ou operação destrutiva fora de desenvolvimento.
- Execute `git diff --check` e revise `git status --short` antes de concluir.
- Não faça commit, push ou outra mutação Git sem solicitação explícita do usuário.

A task só está concluída quando implementação, testes, documentação e evidências estiverem reconciliados.
