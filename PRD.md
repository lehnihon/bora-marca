# Bora Marca — Documento de Requisitos do Produto

## 1. Controle do documento

| Campo | Valor |
|---|---|
| `document_version` | `0.4.0` |
| `document_status` | `documentation_planning` |
| `implementation_status` | `not_implemented` |
| `product_stage` | `planning` |
| `initial_city` | Socorro-SP |
| `last_updated` | `2026-12-14` |
| `language` | `pt-BR` |

> **Estado do projeto:** documentação e planejamento. O Bora Marca **não está implementado**. Esta entrega não disponibiliza aplicação, API, banco de dados, integração, fila, cobrança ou funcionalidade a usuários. Metas e critérios de aceite descrevem uma futura primeira versão utilizável, não resultados já alcançados.

Documentos de planejamento relacionados:

- [ARCHITECTURE.md](ARCHITECTURE.md): decisões de arquitetura e integrações.
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md): modelo lógico e físico de dados.
- [docs/ROADMAP.md](docs/ROADMAP.md): priorização e sequenciamento das entregas.
- [docs/BRAND.md](docs/BRAND.md) e [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md): referências de experiência, identidade visual e regras de design planejadas para as superfícies cliente.

### 1.1 Convenções

- `MVP`: escopo obrigatório da primeira versão utilizável.
- `R1+`: evolução posterior, não comprometida com o MVP e dependente de validação.
- **Deve** indica obrigação na versão indicada; **pode** indica comportamento permitido, sem obrigar implementação.
- Identificadores, estados, eventos, campos e valores técnicos usam inglês; a experiência do usuário deverá estar em português do Brasil.
- `engagement` é a contratação concreta originada por agendamento confirmado, orçamento aceito ou pedido confirmado. O conceito serve para regras comuns e não cria um quarto fluxo para o usuário.

## 2. Visão, problema e proposta de valor

### 2.1 Visão

Ser a porta de entrada digital do comércio local: permitir que moradores descubram profissionais e produtos da própria cidade, agendem serviços, solicitem orçamentos ou façam pedidos, enquanto pequenos negócios ganham presença digital sem comissão por transação.

A operação começará em **Socorro-SP**, com configuração e isolamento por cidade desde o modelo conceitual. Novas cidades deverão ser ativadas na mesma aplicação, sem duplicação por localidade e sem pressupor que regras de Socorro sejam universais.

### 2.2 Problemas abordados

1. **Descoberta fragmentada:** informações comerciais estão dispersas, desatualizadas ou limitadas a contatos informais.
2. **Baixa digitalização:** pequenos negócios nem sempre têm tempo ou conhecimento para manter catálogo, agenda e presença digital próprios.
3. **Contratação incerta:** clientes alternam ligações e mensagens sem clareza sobre disponibilidade, preço, andamento e condições.
4. **Formatos distintos:** um salão precisa de agenda por profissional e duração; um eletricista precisa entender um problema; uma confeiteira precisa receber encomendas.
5. **Excesso de complexidade:** intermediar pagamentos e repasses adicionaria custos e riscos incompatíveis com o MVP.
6. **Confiança e privacidade:** perfis sem origem clara, avaliações sem contratação real e localização excessiva prejudicam as partes.

### 2.3 Proposta de valor

- **Clientes:** encontrar oferta local, comparar opções, contratar, acompanhar estados e combinar detalhes finais diretamente com o fornecedor.
- **Profissionais e produtores:** obter perfil reivindicável, publicar serviços e produtos, organizar solicitações e construir reputação sem taxa transacional.
- **Cidade:** ampliar visibilidade e circulação de renda local.
- **Sustentabilidade:** oferecer planos opcionais de produtividade, visibilidade orgânica limitada e créditos de ação (cotações e promoções), mantendo o uso essencial gratuito.

### 2.4 Catálogo híbrido

| Tipo técnico | Exemplos | Informação central | Contratação no `MVP` |
|---|---|---|---|
| `scheduled_service` | Salões, barbearias, clínicas e beleza | Horário, duração, disponibilidade e `staff` | Reserva com confirmação do fornecedor |
| `quote_service` | Eletricistas, encanadores, construtores, fretes e motoristas independentes | Descrição, bairro/local autorizado e fotos privadas | Solicitação direta a um fornecedor ou pedido aberto por categoria, com orçamentos e aceite |
| `item` com ação de pedido | Bolos, doces, refeições e produtores locais | Item, quantidade, preço de referência ou sob consulta | Carrinho de fornecedor único com envio por WhatsApp; pedido interno opcional quando o total é calculável |

Clínicas entram apenas no agendamento administrativo. O MVP não deve coletar prontuário, diagnóstico, laudo ou outro dado clínico sensível.

## 3. Objetivos mensuráveis e métricas

### 3.1 Objetivos

| ID | Objetivo | Indicador |
|---|---|---|
| `GOAL-SUPPLY-001` | Formar oferta local administrada pelos responsáveis | `active_claimed_providers` |
| `GOAL-DEMAND-001` | Gerar contratações concluídas, não apenas visitas | `completed_engagements` |
| `GOAL-RELIABILITY-001` | Reduzir incerteza na resposta e execução | `response_rate`, `completion_rate` |
| `GOAL-RETENTION-001` | Estimular recorrência por utilidade e confiança | `repeat_customer_rate` |
| `GOAL-TRUST-001` | Construir reputação e comunicação confiáveis | `review_coverage`, `critical_notification_dispatch_success_rate` |
| `GOAL-PRIVACY-001` | Impedir uso excessivo de localização | `tracking_consent_coverage`, `post_terminal_location_points` |

### 3.2 Metas de validação do piloto

As metas são hipóteses para os **primeiros 90 dias após a abertura pública em Socorro-SP**, não desempenho atual. Só podem ser revistas por mudança controlada após existir linha de base; não podem ser alteradas retrospectivamente para mascarar insucesso.

| Métrica | Definição | Meta inicial |
|---|---|---:|
| `active_claimed_providers` | Perfis `claimed`, publicados, com item ativo ou categoria de orçamento declarada e ação de gestão nos últimos 30 dias | Pelo menos `50` |
| `completed_engagements` | Agendamentos, orçamentos aceitos e pedidos validamente em `completed`; testes e reversões excluídos | Pelo menos `200` |
| `booking_confirmation_rate` | Agendamentos confirmados em até 4 horas úteis, excluídos os cancelados pelo cliente antes da resposta | Pelo menos `80%` |
| `quote_response_rate` | Solicitações diretas com `quoted` ou `declined` em até 4 horas úteis, excluídas as canceladas antes da resposta | Pelo menos `70%` |
| `quote_opportunity_response_rate` | Convites de pedido aberto com orçamento ou recusa antes do encerramento, excluídos pedidos cancelados antes da onda | Linha de base nos primeiros 30 dias; não otimizar volume de push em detrimento da qualidade |
| `completion_rate` | Contratações confirmadas ou aceitas e vencidas que chegaram a `completed`, incluindo cancelamentos no denominador | Pelo menos `75%` |
| `repeat_customer_rate` | Clientes com primeira conclusão que concluem outra contratação em até 60 dias | Pelo menos `25%` |
| `review_coverage` | Contratações concluídas elegíveis avaliadas em até 30 dias | Pelo menos `35%` |
| `critical_notification_dispatch_success_rate` | Eventos críticos aceitos para envio em ao menos um canal configurado em até 5 minutos; aceite não é leitura | Pelo menos `98%` |
| `tracking_consent_coverage` | Sessões de rastreamento com consentimento explícito válido do fornecedor | `100%` |
| `post_terminal_location_points` | Pontos precisos aceitos após estado terminal da sessão | `0` |

A métrica principal é `completed_engagements` por cidade e mês, segmentada por `catalog_type`. Cliques são auxiliares. Abrir `wa.me` não comprova mensagem enviada, entregue ou lida; pagamento informado não é receita processada. Não se deve usar rastreamento entre sites, gravação de sessão, impressão digital do dispositivo ou conteúdo pessoal para inflar resultados.

## 4. Não objetivos e políticas explícitas

1. **Nenhuma publicidade:** não haverá anúncios em qualquer área, plano, cidade ou formato. Não existirão entidades ou telas de publicidade, campanhas publicitárias, leilões, espaços patrocinados ou métricas publicitárias. Cupons, benefícios de parceiros e campanhas promocionais de terceiros não existem no MVP. Promoções publicadas por profissionais são conteúdo próprio e identificado do marketplace, sem publicidade de terceiros, patrocínio ou leilão de posição. É política de todo o produto, não benefício de assinatura.
2. **Nenhuma intermediação de pagamentos entre clientes e fornecedores no `MVP`:** sem gateway, custódia, divisão de valores ou repasses; o pagamento é direto.
3. **Nenhum dado sensível de cartão:** não solicitar nem armazenar número, código de segurança, senha, dados completos ou tokens equivalentes.
4. **Cobrança só da mensalidade dos planos:** `professional_plus` e `customer_pro` são cobrados por assinatura mensal recorrente da AbacatePay, em checkout hospedado ([ADR 0018](docs/adr/0018-recurring-plan-billing-with-abacatepay.md)). Concessões manuais continuam possíveis. Não há cobrança sobre a contratação entre cliente e profissional.
5. **Nenhuma conversa interna complexa no `MVP`:** sem mensagens livres, indicador de digitação ou leitura. Histórico estruturado de estados e orçamentos não é conversa.
6. **Nenhum rastreamento contínuo:** sem segundo plano permanente, histórico público de deslocamento ou monitoramento fora de contratação elegível.
7. **Nenhuma dependência de WebSockets no `MVP`:** atualizações periódicas e consulta autenticada bastam.
8. **Nenhuma expansão nacional imediata:** o piloto é Socorro-SP; o modelo admite várias cidades, mas a expansão depende de validação.
9. **Nenhuma gestão empresarial completa:** folha, contabilidade, estoque de insumos, prontuário, rotas avançadas e preço dinâmico ficam fora.
10. **Nenhuma garantia automática de pagamento ou execução:** a plataforma registra combinados e dá suporte, sem declarar recebimento ou garantia por terceiros.
11. **Nenhum leilão de visibilidade:** destaques de plano ou gamificação são limitados, transparentes e subordinados à relevância orgânica.
12. **Nenhum ranking pago de propostas:** a prioridade do `professional_plus` em pedido aberto antecipa apenas o aviso por 6 horas; não altera ordem, elegibilidade, preço ou escolha do cliente.
13. **Nenhum contato antes da escolha:** em pedido aberto, profissionais convidados não recebem nome completo, contato, endereço exato, coordenadas ou fotos; a foto do cliente não aparece antes da escolha e WhatsApp/e-mail entre as partes só é liberado após o aceite.

## 5. Personas e papéis de acesso

### 5.1 Personas prioritárias

| Persona | Necessidade | Restrição a respeitar |
|---|---|---|
| Cliente residente | Encontrar, comparar e contratar pelo celular em poucos passos | Conexão variável; uma só conta para comprar e oferecer serviços |
| Profissional autônomo | Receber solicitações, organizar agenda ou deslocamentos e construir reputação | Sem comissão e sem ferramenta empresarial complexa |
| Pequeno comércio ou produtor | Publicar itens, controlar antecedência e combinar direto como o cliente recebe | Preço, disponibilidade e contato fáceis de atualizar |
| Responsável por perfil pré-cadastrado | Corrigir, reivindicar ou remover seus dados comerciais | Origem visível, verificação segura e oposição simples |
| Suporte e moderação | Resolver reivindicações, denúncias e inconsistências | Menor privilégio, sobretudo para localização e dados pessoais |

### 5.2 Papéis

Um único `user` pode ser cliente e fornecedor. Receber `provider_owner` ou `provider_staff` não remove `customer`; compras pessoais e atuação profissional são separadas por contexto e autorização, sem nova conta.

| Papel técnico | Permissões essenciais | Limites |
|---|---|---|
| `guest` | Consultar catálogo, selecionar cidade e iniciar cadastro | Não contratar, avaliar, reivindicar ou ver localização |
| `customer` | Agendar, solicitar orçamento, pedir, acompanhar, avaliar e usar planos e créditos | Só acessa os próprios registros e rastreamentos autorizados |
| `provider_owner` | Gerir perfil, catálogo, agenda, equipe, contratações e configurações do negócio | Só após reivindicação; sem acesso a outros fornecedores |
| `provider_staff` | Atuar nos serviços atribuídos e atualizar estados permitidos | Não gerencia propriedade, plano ou equipe sem permissão explícita |
| `support_agent` | Consultar o necessário e corrigir estados com justificativa | Sem localização histórica por padrão ou autoaprovação sensível |
| `moderator` | Analisar denúncias e visibilidade de conteúdo | Não altera nota para favorecer uma parte |
| `admin` | Configurar cidades, categorias, planos e permissões; ações excepcionais auditadas | Autenticação reforçada e menor privilégio por função |

## 6. Glossário do domínio

| Termo técnico | Definição |
|---|---|
| `city` | Unidade de descoberta, catálogo, disponibilidade e suporte |
| `service_area` | Área de atendimento ou entrega, sem expor localização em tempo real |
| `provider_profile` | Página pública de profissional ou negócio local |
| `unclaimed_profile` | Perfil oriundo de dados comerciais públicos e ainda não administrado pelo responsável |
| `claimed_profile` | Perfil verificado e vinculado a um `provider_owner` |
| `catalog_item` | Item publicado pelo negócio, serviço ou produto, com uma ação: marcar horário, pedir orçamento ou fazer um pedido ([ADR 0024](docs/adr/0024-unified-catalog-items.md)) |
| `scheduled_service` | Item de ação `book`: horário, duração e, quando aplicável, membro da equipe |
| `quote_service` | Item de ação `quote`: descrito antes da proposta de preço e condições |
| `ordered_item` | Item de ação `order`: entra no carrinho do fornecedor |
| `appointment` | Agendamento de item de ação `book` |
| `quote_request` | Pedido de orçamento direto a um fornecedor ou aberto por categoria a todos os elegíveis |
| `open_quote_request` | Pedido aberto por categoria, com convites privados, 48 horas de vigência e escolha de um orçamento |
| `quote_version` | Versão imutável de preço, escopo, condições e validade, pertencente a um negócio |
| `invitation_wave` | Onda de disponibilidade de um convite: `priority` ou `standard` |
| `product_order` | Pedido de itens de um único fornecedor |
| `engagement` | Contratação real derivada de um dos três fluxos |
| `claim` | Verificação para assumir a gestão de perfil |
| `direct_payment` | Pagamento fora da plataforma, diretamente entre as partes |
| `tracking_session` | Período autorizado de compartilhamento periódico da localização do fornecedor |
| `on_the_way` | Ação que informa deslocamento e pode iniciar rastreamento |
| `review` | Nota de 1 a 5 (somente estrelas, sem texto) após contratação concluída |
| `point_transactions` | Livro-razão imutável de pontos e estornos |
| `entitlement` | Direito de plano ou crédito de ação, com origem e validade |
| `highlight_badge` | Selo de destaque elegível, distinto de verificação |
| `verified_badge` | Selo cadastral que não pode ser comprado nem obtido só por pontos |
| `business_quote_category` | Categoria de serviço declarada por um perfil sem catálogo para receber pedidos de orçamento |
| `price_reference` | Valor ou faixa pública de referência que não representa pagamento processado nem garantia de preço final |
| `cart_handoff` | Mensagem estruturada de itens enviada ao WhatsApp comercial, sem criar pedido/reserva automaticamente |
| `action_credit` | Crédito único por usuário que autoriza uma solicitação de orçamento ou uma publicação de promoção; inicial, permanente por nível ou recarga mensal de plano pago, com limite total de 5 |
| `promotion` | Publicação de oferta de um profissional sobre serviço, produto ou oferta customizada, exibida na home pública de clientes |

## 7. Premissas e restrições

1. Dados comerciais públicos não são livres para qualquer finalidade; base legal, origem, necessidade, aviso e oposição devem ser validados antes da importação em produção.
2. Perfis `unclaimed` são informativos e não confirmam transações na plataforma. Contato externo direto não gera `engagement`, avaliação ou pontos.
3. Detalhes podem ser combinados fora da plataforma, mas os estados estruturados devem ser atualizados para preservar histórico e elegibilidade.
4. `wa.me` depende de navegador ou aplicação compatível; sua indisponibilidade não impede contratar, cancelar ou atualizar estado.
5. Preço, disponibilidade, escopo, deslocamento e cancelamento são informados pelo fornecedor antes da confirmação.
6. Socorro-SP usa `America/Sao_Paulo` na experiência e UTC nos registros; novas cidades devem ter fuso configurável.
7. Valores usam `BRL`, sem processamento financeiro pela plataforma.
8. Fotos complementam a descrição textual obrigatória; a plataforma não recebe áudio, que as partes trocam livremente pelo WhatsApp depois do aceite (ADR 0021).
9. Rastreamento depende de permissão, sinal e bateria; a interface mostra a última atualização e não apresenta dado antigo como atual.
10. Moderação, reivindicação manual, planos, créditos e suporte podem ser manuais no piloto, desde que auditáveis.
11. A mídia começa em disco local, com DigitalOcean Spaces como destino posterior ([ADR 0022](docs/adr/0022-local-disk-media-storage-first.md)); fornecedores de mapas/geocoding, mensageria, e-mail, push, verificação e hospedagem permanecem atrás de adapters e decisão própria.

## 8. Jornadas delimitadas

### `JOURNEY-DISCOVERY-001` — Descoberta local

1. Selecionar Socorro-SP, pesquisar por categoria e filtrar por contratação, disponibilidade, preço ou atendimento. Visitante sem login vê perfis `professional_plus` e páginas mínimas de `unclaimed`; cliente autenticado vê também profissionais gratuitos na listagem.
2. Consultar perfil, origem quando `unclaimed`, itens quando existirem, categorias de atendimento, avaliações e condições. Perfil sem catálogo não é tratado como vazio ou erro: exibe “Atende sob consulta” e ações de orçamento/WhatsApp.
3. Ordenação aplica filtros obrigatórios e score orgânico; `professional_plus` recebe peso +25% e selo, sem ultrapassar filtros de relevância, área ou disponibilidade.
4. Iniciar agendamento, orçamento, contato por WhatsApp ou carrinho quando a oferta permitir; autenticação é exigida para confirmar booking/negociação interna.

Rastreabilidade: `FR-CATALOG-001` a `FR-CATALOG-008`.

### `JOURNEY-BOOKING-001` — Serviço agendado

1. Cliente autenticado escolhe serviço, equipe quando aplicável, data e horário compatível com duração e intervalos; visitante pode consultar disponibilidade, mas login é necessário para confirmar.
2. Sistema valida limites do cliente e conflito; se elegível, cria o agendamento diretamente em `confirmed` e bloqueia o horário sem aprovação do profissional.
3. Revisão mostra preço de referência ou “sob consulta”, cancelamento e pagamento direto; compartilhamento WhatsApp pós-confirmação é opcional e não altera estado.
4. Para outro horário com o mesmo profissional, cliente cancela o ativo e reserva novamente; proposta de troca assistida permanece exceção.
5. O atendimento chega a `completed` ou termina em estado não concluído; só conclusão válida habilita avaliação e recorrência. Agendamento passado sem baixa não bloqueia novo booking nem vira `completed` automaticamente.

Rastreabilidade: `FR-BOOKING-001` a `FR-BOOKING-023`, `FR-CONTACT-007`, `FR-NOTIFICATION-009` a `FR-NOTIFICATION-015`, `FR-PAYMENT-001` a `FR-PAYMENT-004`.

### `JOURNEY-REQUEST-001` — Descrição e orçamento

1. Escolher um fornecedor, descrever necessidade, local e urgência e, opcionalmente, anexar fotos.
2. O fornecedor recusa com motivo ou envia proposta com escopo, valor, condições, disponibilidade e validade.
3. Revisões geram `quote_version`; o cliente aceita uma versão específica e registra o método direto combinado.
4. Se houver deslocamento, o fornecedor aciona `on_the_way`, consente com o rastreamento e permite acompanhamento até chegada, conclusão ou cancelamento.

Rastreabilidade: `FR-REQUEST-001` a `FR-REQUEST-006`, `FR-TRACKING-001` a `FR-TRACKING-009`.

### `JOURNEY-REQUEST-002` — Pedido aberto por categoria

1. Escolher categoria e serviço desejado, descrever a necessidade, urgência, janela e bairro; fotos podem ser anexadas, mas permanecem privados até a escolha.
2. Revisar a explicação de privacidade e de distribuição: profissionais `professional_plus` ativos recebem primeiro; os demais recebem após 6 horas se o pedido continuar aberto, ou imediatamente se não houver prioritário elegível.
3. Profissionais elegíveis veem iniciais do cliente, bairro, categoria, descrição, urgência e janela; enviam orçamentos independentes sem ver os concorrentes.
4. O cliente compara os orçamentos e aceita um único; os demais convites/orçamentos são encerrados e nenhum contato direto ocorre antes desse aceite.
5. Após o aceite, apenas cliente e profissional escolhido recebem dados completos, mídia e ações de WhatsApp/e-mail; o profissional inicia deslocamento, execução e conclusão conforme os estados da contratação.

Rastreabilidade: `FR-REQUEST-007` a `FR-REQUEST-013`, `FR-CONTACT-005`, `FR-TRACKING-001` a `FR-TRACKING-009`.

### `JOURNEY-ORDER-001` — Pedido de itens

1. Escolher itens e quantidades de um único fornecedor, depois dia e horário, no mesmo fluxo da marcação.
2. A plataforma registra o que foi pedido e para quando; como receber é combinado direto, pelo WhatsApp. Preços conhecidos aparecem como referência e itens sob consulta permanecem “a confirmar”.
3. Item sem preço fixo leva a combinar por **WhatsApp**, com mensagem pronta; a abertura do atalho não cria pedido, reserva, envio confirmado ou leitura.
4. Quando todos os itens tiverem preço efetivo calculável, oferecer também o pedido interno: fornecedor confirma/rejeita, atualiza preparo e fulfillment, e conclusão válida habilita avaliação/recorrência.
5. Pagamento e devolução ocorrem sempre fora da plataforma; o handoff por WhatsApp não gera avaliação ou pontos automaticamente.

Rastreabilidade: `FR-ORDER-001` a `FR-ORDER-008`.

### `JOURNEY-CLAIM-001` — Reivindicação ou oposição

1. Abrir perfil `unclaimed`, consultar origem e escolher correção, `opt_out` ou reivindicação.
2. Verificar por WhatsApp ou e-mail corporativo associado ao domínio comercial público.
3. OTP expira em 10 minutos, é armazenado só com hash e tem limites de uso e envio.
4. Se necessário, usar revisão manual com CNPJ e evidência complementar; CNPJ sozinho não prova autorização.
5. Aprovação transforma o perfil em `claimed`; rejeição informa motivo e recurso.

Rastreabilidade: `FR-CLAIM-001` a `FR-CLAIM-010`.

### `JOURNEY-TRACKING-001` — Deslocamento com privacidade

1. O fornecedor aciona `on_the_way` em contratação elegível.
2. Tela contextual explica finalidade, destinatários, duração e retenção; o consentimento vale para aquela sessão.
3. O cliente autorizado recebe aviso e consulta posição periódica e horário da última atualização.
4. Não há coleta antes da ativação nem localização contínua do cliente.
5. Chegada, conclusão, cancelamento, expiração ou revogação interrompe a coleta. Falha de sinal não impede atualização manual.

Rastreabilidade: `FR-TRACKING-001` a `FR-TRACKING-009`.

### `JOURNEY-REVIEW-001` — Avaliação e moderação

1. Após `completed`, o cliente recebe convite e tem 30 dias para enviar nota inteira de 1 a 5. No início a avaliação é só em estrelas, sem comentário em texto, para não exigir moderação de conteúdo.
2. Pontos, quando elegíveis, independem da nota.
3. Denúncias seguem critérios públicos de moderação e auditoria; contatos externos e conclusões revertidas não são elegíveis.

Rastreabilidade: `FR-REVIEW-001` a `FR-REVIEW-008`.

### `JOURNEY-BENEFITS-001` — Recorrência, planos e créditos de ação

1. Ações elegíveis geram pontos por regras públicas e lançamentos idempotentes.
2. Níveis e selos liberam vantagens reais, sem conversão em dinheiro ou compra de verificação.
3. Todo usuário começa em `free` com 1 crédito inicial permanente (a conta de cliente recebe também +1 por mês, e +2 a partir do nível 3); cada novo nível 2–5 adiciona +1 crédito permanente, uma única vez, sem substituição, mesmo se o nível cair depois.
4. Enquanto houver ao menos um plano pago ativo (`customer_pro` ou `professional_plus`), o usuário recebe uma única recarga mensal de +3 créditos por mês-calendário UTC, independentemente de ter os dois planos. A recarga só completa até o teto de 5; não há crédito acima do teto nem expiração individual enquanto a conta estiver ativa.
5. O mesmo crédito pode ser consumido por uma solicitação de orçamento (`service_request` direto/aberto) ou por uma publicação de promoção profissional. Cada ação consome 1 crédito; rascunho não consome; erro técnico/validação não consome e não há devolução padrão após envio/publicação/pausa/encerramento.
6. O contador/barra do app mostra um único saldo `X/5`, próxima recarga e motivo de bloqueio, sem efeito em busca, propostas ou ranking. O `professional_plus` credita a recarga no usuário titular da concessão, que pode usar o saldo em qualquer negócio onde tenha membership autorizado.

### `JOURNEY-PROMOTION-001` — Promoção profissional na home pública

1. Profissional com perfil `claimed`/aprovado escolhe um item ativo ou cria uma promoção customizada com categoria, título, descrição e termos opcionais.
2. Ao publicar, consome 1 crédito do saldo único, define duração padrão de 7 dias (máximo 30) e respeita o limite de 5 promoções ativas no mesmo perfil. Não há aprovação prévia nem push.
3. A promoção ativa aparece na home pública de clientes em seção identificada como “Promoção”, por cidade/área, com o mesmo tratamento para perfis pagos e gratuitos e sem posicionamento pago.
4. Promoção de perfil gratuito pode aparecer como card/detalhe público, mas perfil completo, catálogo e contato exigem login. `unclaimed`, suspensos e expirados não entram.
5. Denúncia ou decisão administrativa pode pausar/remover a promoção com auditoria; pausar, encerrar ou expirar não devolve o crédito.

Rastreabilidade: `FR-PROMOTION-001` a `FR-PROMOTION-008`, `FR-REQUEST-014`/`015`, `BR-QUOTA-001` e `BR-PROMOTION-001`.

## 9. Requisitos funcionais rastreáveis

### 9.1 Conta e papéis

| ID | Requisito | Versão |
|---|---|---|
| `FR-ACCOUNT-001` | Permitir cadastro, autenticação e recuperação seguros, com verificação do contato usado. | `MVP` |
| `FR-ACCOUNT-002` | Cada `user` é uma conta de cliente ou de profissional, escolhida no cadastro e sem troca. Só cliente agenda, pede orçamento, faz pedido, favorita e avalia; só profissional reivindica, cria e administra negócio. Quem quer os dois usa duas contas, com e-mails diferentes. | `MVP` |
| `FR-ACCOUNT-003` | Aplicar autorização por recurso e `provider_id`; possuir um papel não concede acesso a qualquer negócio. | `MVP` |
| `FR-ACCOUNT-004` | Permitir revisar contatos, preferências de notificação, consentimentos e pedidos de privacidade. | `MVP` |
| `FR-ACCOUNT-005` | Permitir ao usuário enviar e trocar uma foto de perfil opcional, pelo “+” na Conta. As interfaces não oferecem remoção (decisão de 2026-12-30). A foto é privada (URL assinada curta, sem EXIF/GPS); o negócio só a vê depois de reserva confirmada ou proposta aceita com aquele cliente. Sem foto, usam-se as iniciais ([ADR 0023](docs/adr/0023-optional-customer-photo.md)). | `MVP` |
| `FR-ACCOUNT-006` | A conta de profissional abre direto nas abas do negócio (Hoje, Promoções, Agenda, Catálogo e Negócio), no negócio padrão e sem modo de cliente. O tipo de conta não substitui a conferência do vínculo em cada recurso. | `MVP` |
| `FR-ACCOUNT-007` | O profissional cria o perfil do zero (nome, serviços, bairro e telefone) ou reivindica um pré-cadastrado, sugerido quando o nome é parecido. O perfil novo só aparece para clientes depois de aprovado no backoffice, com motivo, auditoria e aviso ao responsável; há no máximo um aguardando aprovação por conta. | `MVP` |

### 9.2 Catálogo e descoberta

| ID | Requisito | Versão |
|---|---|---|
| `FR-CATALOG-001` | Filtrar toda descoberta por `city_id`, impedir resultados de cidades inativas e não fixar Socorro-SP nas regras de negócio. | `MVP` |
| `FR-CATALOG-002` | Ter um único cadastro de item, serviço ou produto, em que o responsável escolhe uma ação de contratação: marcar horário (`book`), pedir orçamento (`quote`) ou fazer um pedido (`order`). | `MVP` |
| `FR-CATALOG-003` | Para item de ação `book`, exigir `duration_minutes`, disponibilidade e `staff` elegível; permitir `buffer_minutes`. O preço é referência opcional, exibido como fixo, a partir de, faixa ou sob consulta, e não bloqueia a solicitação de horário. Item `book` também pode receber orçamento. | `MVP` |
| `FR-CATALOG-004` | Todo item tem nome, descrição, categoria, preço de referência ou “sob consulta”, fotos opcionais e publicado/rascunho. Não há variações, retirada/entrega por item, preparo, antecedência, encomenda, corte, capacidade ou disponibilidade momentânea; o que o cliente precisa saber vai na descrição. Item sem preço fixo usa finalização por WhatsApp em vez de pedido interno. | `MVP` |
| `FR-CATALOG-005` | Exibir perfil `unclaimed` com origem, coleta, ausência de verificação e ações de correção, reivindicação e remoção. | `MVP` |
| `FR-CATALOG-006` | Após reivindicação, permitir que `provider_owner` gerencie apresentação, contatos comerciais, equipe, agenda, categorias de orçamento, itens e área de atendimento; o catálogo de itens é opcional. | `MVP` |
| `FR-CATALOG-007` | Ordenar por correspondência, cidade, disponibilidade, distância aproximada quando disponível e qualidade; bônus limitados só atuam depois dos filtros essenciais. | `MVP` |
| `FR-CATALOG-008` | Permitir denúncia de informação incorreta sem exigir que o denunciante seja proprietário. | `MVP` |
| `FR-CATALOG-009` | Permitir ativação operacional gradual de novas cidades, com categorias, fuso, área e suporte configuráveis. | `R1+` |
| `FR-CATALOG-010` | Permitir perfil `claimed` e aprovado sem item publicado, declarando categorias de serviço para orçamento (`business_quote_category`) e exibindo ações de orçamento/WhatsApp. Sem item ativo, o perfil não recebe agendamento ou carrinho interno daquele tipo; pode receber orçamento quando a categoria for compatível. | `MVP` |
| `FR-CATALOG-011` | Representar preço de referência como `fixed`, `from`, `range` ou `on_request`, com valor mínimo/máximo e observação quando aplicáveis. Preço é informativo, não processa pagamento nem garante execução; `on_request` exibe “sob consulta” e não pode ser convertido em valor zero ou receita presumida. | `MVP` |
| `FR-CATALOG-012` | Permitir ao usuário autenticado favoritar e desfavoritar negócio reivindicado e aprovado; a lista é privada, não altera ranking e não revela quem favoritou ao negócio. | `MVP` |
| `FR-CATALOG-013` | Permitir buscar profissional somente pelo nome, como atalho para marcar horário; perfil `unclaimed` não entra. | `MVP` |
| `FR-CATALOG-014` | A linha de um profissional nas listas mostra foto, nome, cadastro verificado, distância aproximada quando houver, destaque do plano e favorito, sem botões nem preços, e abre o perfil. O perfil mostra apenas as ferramentas que o negócio usa: marcar (agenda ativa), catálogo (itens publicados) e WhatsApp. O negócio não é classificado por “tipo de atendimento”. No catálogo, “Consultar preço” abre o WhatsApp com o item na mensagem, sem consumir crédito nem criar pedido. | `MVP` |
| `FR-CATALOG-015` | O responsável liga e desliga, no próprio negócio, marcar horário, mostrar catálogo e falar no WhatsApp. Desligado, a ferramenta some das telas e a API a recusa; horários e pedidos já feitos não mudam. A mudança é auditada e não altera ranking. | `MVP` |

### 9.3 Agendamentos

| ID | Requisito | Versão |
|---|---|---|
| `FR-BOOKING-001` | Gerar horários por duração, intervalo, expediente, exceções e equipe; nunca oferecer horário passado. | `MVP` |
| `FR-BOOKING-002` | Impedir conflito atomicamente, considerando `pending_provider` e `confirmed`, inclusive em confirmações simultâneas. | `MVP` |
| `FR-BOOKING-003` | Na agenda online padrão, confirmar e bloquear o horário imediatamente, sem `pending_provider`. Se um fluxo manual opcional existir, `pending_provider` expira no menor entre 24 horas e o início, liberando a agenda; esse fluxo não é pré-requisito do agendamento público. | `MVP` |
| `FR-BOOKING-004` | Permitir cancelamento e `no_show` com ator, motivo e data; no fluxo público padrão o cliente cancela e reserva novamente para outro horário. Proposta de remarcação assistida, quando existir, preserva o original até aceite e não é necessária para o booking instantâneo. | `MVP` |
| `FR-BOOKING-005` | Guardar instantâneo de item, duração, equipe, preço, política e endereço, evitando alteração retroativa pelo catálogo. | `MVP` |
| `FR-BOOKING-006` | Exibir cancelamento e método direto antes do envio; mudanças posteriores exigem registro e ciência das partes. | `MVP` |
| `FR-BOOKING-007` | Permitir início e conclusão pelo fornecedor autorizado e confirmação ou contestação pelo cliente, registrando o ator. | `MVP` |
| `FR-BOOKING-008` | Emitir lembretes configuráveis e avisos críticos sem transformar notificações em conversa. | `MVP` |
| `FR-BOOKING-009` | Oferecer à agenda profissional visões operacionais de dia e semana, com navegação por mês e intervalos contínuos; limites civis e transições de DST usam o timezone IANA do negócio e instantes UTC, sem offset fixo. | `MVP` |
| `FR-BOOKING-010` | Disponibilizar `my_agenda` para os atendimentos atribuídos ao profissional vinculado e `business_agenda` somente a `owner`/`manager` ou `staff` com permissão explícita no negócio; ambas respeitam autorização e filtros por staff, location, serviço, status e intervalo. | `MVP` |
| `FR-BOOKING-011` | Sinalizar pendências, propostas de reagendamento e conflitos, com detalhes e ações acessíveis; no mobile, priorizar visão responsiva de dia/lista e, em todas as plataformas, garantir teclado, leitor de tela e status com texto ou forma, nunca somente cor. | `MVP` |
| `FR-BOOKING-012` | Permitir criar, editar e remover disponibilidade e bloqueios `closed` conforme o papel: `owner`/`manager` no negócio e `staff` apenas no próprio escopo com permissão. Bloqueios impedem novas reservas, mas appointments existentes permanecem visíveis e exigem resolução explícita, sem cancelamento ou ocultação silenciosa. | `MVP` |
| `FR-BOOKING-013` | Permitir atribuir e reatribuir staff elegível com nova verificação transacional de conflito e notificar as partes afetadas, incluindo cliente e staff anterior/novo quando houver; sincronização com Google/Apple Calendar fica explicitamente fora do `MVP`. | `MVP` |
| `FR-BOOKING-014` | Permitir serviço agendado com preço de referência `fixed`, `from`, `range` ou `on_request`. Preço ausente/sob consulta não bloqueia envio, confirmação, execução ou conclusão; a interface informa que valor e pagamento são combinados diretamente, e o snapshot preserva o tipo/faixa sem inventar valor final. | `MVP` |
| `FR-BOOKING-015` | Cliente autenticado reserva horário livre e recebe `confirmed` imediatamente, com bloqueio transacional e sem aprovação do profissional. Visitante pode ver disponibilidade, mas precisa login para confirmar. Profissional configura horários, pode cancelar com motivo, bloquear cliente e desativar agenda online do serviço. | `MVP` |
| `FR-BOOKING-016` | Limitar o cliente a 1 agendamento ativo por profissional/negócio (ou por negócio quando não há staff) e 3 ativos futuros globalmente, contando somente `confirmed`, `on_the_way` ou `in_progress` com `ends_at > now()`. Cancelamento libera; para outro horário com o mesmo profissional, cliente cancela e reserva novamente. Rate limits, conta/contato verificado e cooldown por cancelamentos abusivos/`no_show` protegem a agenda: o cooldown pausa novas reservas do cliente por uma semana, com limiares e duração configuráveis pelo admin (padrão: 3 cancelamentos em 7 dias ou 2 ausências em 30 dias; decisão de 2026-12-17). | `MVP` |
| `FR-BOOKING-017` | Agendamento passado com `ends_at <= now()` sem baixa do profissional não conta no limite, não é marcado `completed` automaticamente e aparece como “Aguardando atualização do profissional” (o que já está `in_progress` aparece como “Em atendimento”); somente conclusão real libera review/pontos. | `MVP` |
| `FR-BOOKING-018` | Permitir ao cliente autenticado marcar por horário: escolher categoria e dia, ver os horários livres e os negócios disponíveis em cada um, na ordem orgânica da busca; a confirmação segue o booking do negócio escolhido. | `MVP` |
| `FR-BOOKING-019` | Agendar em etapas, com o dia escolhido num calendário que desabilita, antes do toque e sem depender só de cor, os dias passados, além do horizonte ou sem horário livre. Vale para o booking por horário e pelo profissional. | `MVP` |
| `FR-BOOKING-020` | Cada negócio escolhe a antecedência mínima da marcação (nenhuma, 1h, 2h ou 1 dia; padrão 2h). Vale para listar, marcar e propor remarcação pelo cliente; quem atende propondo, ou o aceite de uma proposta, não depende dela. | `MVP` |
| `FR-BOOKING-021` | O expediente é ajustado com os dias atendidos e um horário (com almoço opcional), com ajuste dia a dia quando necessário; folgas e aberturas extras são lançadas à parte, inclusive de dia inteiro. O negócio vê o que falta para receber marcações e quantos horários já marcados ficaram fora de uma mudança. Quem trabalha sozinho tem uma agenda única; item cuja equipe está toda fora da agenda não oferece horário. | `MVP` |
| `FR-BOOKING-022` | Marcar e pedir usam um fluxo só: o cliente escolhe um ou mais itens `book` ou `order` do mesmo negócio, com quantidade (até 30 itens e 99 unidades de cada). Havendo item com duração, o resultado é um horário com todos os itens, confirmado na hora. | `MVP` |
| `FR-BOOKING-023` | A duração do horário é a soma das durações pelas quantidades, e o profissional escolhido faz todos os itens com duração. Total com item sem preço definido aparece como “a combinar”, nunca zero; preço alterado entre a escolha e o envio é recusado. | `MVP` |

### 9.4 Solicitações e orçamentos

| ID | Requisito | Versão |
|---|---|---|
| `FR-REQUEST-001` | Exigir fornecedor, categoria, descrição textual, local pretendido e urgência; endereço detalhado só é visível às partes autorizadas. | `MVP` |
| `FR-REQUEST-002` | Aceitar até 3 fotos de 5 MB cada, opcionais, com validação e remoção antes do aceite. Não há anexo de áudio (ADR 0021). | `MVP` |
| `FR-REQUEST-003` | Permitir recusa fundamentada ou proposta com escopo, valor, condições, disponibilidade, validade e deslocamento. | `MVP` |
| `FR-REQUEST-004` | Versionar alterações; aceite referencia uma única `quote_version` válida e cria instantâneo imutável do combinado. | `MVP` |
| `FR-REQUEST-005` | Permitir cancelamento antes do aceite, recusa na negociação e expiração em `valid_until`. | `MVP` |
| `FR-REQUEST-006` | Após aceite, permitir início, deslocamento elegível, conclusão e cancelamento; só essa contratação gera avaliação ou pontos. | `MVP` |
| `FR-REQUEST-007` | Oferecer o modo `direct`, em que o cliente escolhe um fornecedor, e o modo `open_category`, em que escolhe categoria/serviço sem negócio inicial; o pedido aberto fica disponível por 48 horas e aceita orçamentos de profissionais elegíveis. | `MVP` |
| `FR-REQUEST-008` | No modo aberto, considerar elegível todo negócio reivindicado, aprovado, ativo na cidade, com capability de serviço sob demanda e área que atenda ao bairro/local; a categoria deve constar de serviço ativo na categoria/descendente ou de `business_quote_category` declarada por perfil sem catálogo. Respeitar preferência e não impor limite arbitrário de destinatários. | `MVP` |
| `FR-REQUEST-009` | No modo aberto, convidar imediatamente os negócios com `professional_plus` ativo no instante da criação. Se ao menos um prioritário for elegível, convidar os demais em `created_at + 6h` apenas se o pedido seguir aberto e sem aceite; se nenhum prioritário for elegível, convidar todos imediatamente. No MVP, concessões manuais/promocionais ativas contam como plano ativo. | `MVP` |
| `FR-REQUEST-010` | Antes do aceite, expor ao profissional apenas iniciais do cliente, bairro, categoria, descrição, urgência e janela; não expor nome completo, contato, endereço completo, coordenadas ou fotos. Cliente não possui avatar; a imagem pública do negócio segue regra própria. Após o aceite, liberar dados completos, mídia e contato autorizado somente ao cliente e ao negócio escolhido, revogando os demais. | `MVP` |
| `FR-REQUEST-011` | Criar convite durável para cada elegível, com estados `scheduled`, `invited`, `viewed`, `quoted`, `declined`, `expired` e `cancelled`; recusa individual não encerra o pedido aberto. A oportunidade é habilitada por padrão nos canais disponíveis, respeita opt-out de categoria/canal, notifica membros `owner`/`manager` autorizados a responder orçamento e permanece na caixa interna mesmo se push/e-mail falharem ou forem agrupados. | `MVP` |
| `FR-REQUEST-012` | Permitir que cada negócio convidado envie versões imutáveis do próprio orçamento sem ver propostas concorrentes; aceitar no máximo um orçamento por pedido, encerrar atomicamente os demais e expirar pedido/convites em 48 horas, salvo aceite ou cancelamento anterior. | `MVP` |
| `FR-REQUEST-013` | A prioridade do `professional_plus` é exclusivamente temporal: não altera elegibilidade, ordem das propostas, preço, distância, reputação, seleção do cliente ou acesso de profissionais gratuitos enquanto o pedido estiver aberto; a regra deve ser explicada ao cliente e ao profissional, sem anúncio ou leilão. | `MVP` |
| `FR-REQUEST-014` | Manter um saldo único de créditos de ação por usuário, com teto total de 5 e sem expiração individual enquanto a conta estiver ativa. Todo usuário recebe 1 crédito inicial permanente, e +1 crédito permanente por nível 2–5, uma única vez, sem substituição; queda de nível não revoga crédito, salvo fraude/ajuste auditado. A conta de cliente recebe ainda, por mês-calendário UTC, +1 crédito e, a partir do nível 3, mais +1 ([ADR 0029](docs/adr/0029-plan-tiers-and-monthly-credits.md)). Enquanto houver ao menos um plano pago ativo (`customer_pro` ou `professional_plus`), conceder uma única recarga mensal de +3 por mês-calendário UTC, mesmo com os dois planos ativos; a recarga só adiciona até o teto de 5 e não cria saldo acima dele. | `MVP` |
| `FR-REQUEST-015` | Consumir exatamente 1 crédito por `service_request` submetido (`direct`/`open_category`) ou por promoção publicada, na mesma transação da ação e com idempotência/lock; rascunho, erro de validação ou falha técnica não consome; cancelamento/expiração/pausa/encerramento posterior não devolve crédito, salvo ajuste administrativo auditado por erro da plataforma. Exibir contador/barra único `X/5`, próxima recarga e motivo de bloqueio, com ingestão/consumo determinísticos (FIFO entre lotes ativos), sem efeito em busca, propostas ou ranking. | `MVP` |

Nas telas, o pedido aberto por categoria chama-se **Propostas** (função do cliente, limitada pelo saldo de créditos). O pedido `direct` a um só negócio deixa de ser oferecido pelas telas do cliente desde a `TASK-038`; a API e o histórico continuam.

### 9.5 Pedidos de produtos

| ID | Requisito | Versão |
|---|---|---|
| `FR-ORDER-001` | Manter carrinho simples de um único `provider_id`; trocar de fornecedor exige decisão explícita sobre o carrinho atual. | `MVP` |
| `FR-ORDER-002` | No caminho de pedido interno, recalcular preço, quantidade e total no servidor, guardando instantâneo dos itens; o caminho só é oferecido quando todos os itens têm preço fixo. | `MVP` |
| `FR-ORDER-003` | Exigir data e horário pedidos no futuro, dentro do expediente do negócio e da antecedência mínima. | `MVP` |
| `FR-ORDER-004` | O pedido interno não define forma de entrega; os detalhes são combinados direto com o fornecedor pelo WhatsApp, com atalho no pedido. | `MVP` |
| `FR-ORDER-005` | Exigir confirmação ou rejeição até `expires_at`, de no máximo 24 horas e nunca depois da data pedida, exibido ao cliente. | `MVP` |
| `FR-ORDER-006` | Disponibilizar estados de preparo, pedido pronto e conclusão; a plataforma não acompanha entrega. | `MVP` |
| `FR-ORDER-007` | Permitir cancelamento pelo cliente até `preparing`; depois, exigir ciência do fornecedor ou suporte. Devoluções ocorrem fora da plataforma. | `MVP` |
| `FR-ORDER-008` | Registrar conclusão e contestação com ator e data; pedido rejeitado, expirado ou cancelado não é concluído. | `MVP` |
| `FR-ORDER-009` | Tornar o WhatsApp o caminho principal de finalização do carrinho: montar mensagem com nome do negócio, itens, quantidades, observações, `pickup`/`delivery`, bairro quando necessário e preços somente quando conhecidos, usando “valor a confirmar” para `from`/`range`/`on_request`; se a URL exceder o limite, oferecer cópia do pedido. | `MVP` |
| `FR-ORDER-010` | Oferecer pedido interno como ação secundária somente quando todos os itens tiverem preço efetivo calculável. O pedido interno preserva estados, snapshots, confirmação do fornecedor e elegibilidade de review/pontos; o `cart_handoff` por WhatsApp não cria pedido, reserva estoque/capacidade, nem gera review ou pontos. | `MVP` |
| `FR-ORDER-011` | Carrinho só com itens sem duração segue o mesmo fluxo de marcação (itens, dia, horário, confirmação) e vira pedido a confirmar pelo negócio. | `MVP` |

O `cart_handoff` não entra na máquina de estados de `orders`, não reserva estoque/capacidade e não gera review/pontos. Somente o pedido interno, quando todos os itens possuem total calculável, segue estados e snapshots.

### 9.6 Reivindicação e dados públicos

| ID | Requisito | Versão |
|---|---|---|
| `FR-CLAIM-001` | Registrar `source_name`, `source_url`, `collected_at`, `last_verified_at`, `purpose` e `lawful_basis` em cada importação. | `MVP` |
| `FR-CLAIM-002` | Limitar importação ao contato comercial necessário; não importar CPF, contato privado, endereço residencial, dado de menor ou informação íntima. | `MVP` |
| `FR-CLAIM-003` | Disponibilizar `opt_out` acessível e despublicar em até 2 dias úteis; impedir reimportação por supressão mínima e restrita. | `MVP` |
| `FR-CLAIM-004` | Verificar por WhatsApp no telefone comercial associado ou por e-mail corporativo de domínio verificável; e-mail gratuito genérico não basta sozinho. | `MVP` |
| `FR-CLAIM-005` | Gerar OTP aleatório, de uso único e válido por 10 minutos, armazenado só com hash seguro e nunca registrado em logs. | `MVP` |
| `FR-CLAIM-006` | Limitar a 5 tentativas por código e 3 envios por hora por destino, além de limites por conta, dispositivo e rede, sem revelar existência do contato. | `MVP` |
| `FR-CLAIM-007` | Invalidar OTP após sucesso, expiração ou nova emissão para o desafio e impedir reutilização em outro perfil ou finalidade. | `MVP` |
| `FR-CLAIM-008` | Oferecer revisão manual com CNPJ e evidência complementar de vínculo; CNPJ isolado ou documento público não aprova a reivindicação. | `MVP` |
| `FR-CLAIM-009` | Registrar decisão, revisor, motivo e evidências mínimas com acesso restrito; informar resultado e recurso. | `MVP` |
| `FR-CLAIM-010` | Na aprovação, vincular `provider_owner` idempotentemente e preservar histórico sem republicar dados removidos. | `MVP` |

### 9.7 Pagamento direto

| ID | Requisito | Versão |
|---|---|---|
| `FR-PAYMENT-001` | Registrar somente o método combinado: `pix`, `cash`, `provider_card_machine` ou `other_direct`, com observação opcional não sensível. | `MVP` |
| `FR-PAYMENT-002` | Não iniciar, receber, dividir, custodiar ou repassar valores e não cobrar taxa da plataforma sobre a transação. | `MVP` |
| `FR-PAYMENT-003` | Não armazenar chave Pix, código QR de pagamento, comprovante, dados de cartão ou credenciais bancárias no fluxo do MVP. | `MVP` |
| `FR-PAYMENT-004` | Permitir que parte autorizada informe `pending`, `reported_paid` ou `reported_refunded`, com `reported_by` e `reported_at`, deixando claro que não há verificação financeira. Na agenda, concluir o atendimento registra `reported_paid` por quem atende. | `MVP` |
| `FR-PAYMENT-005` | Em divergência, registrar disputa e suporte sem alterar saldo, reter valor ou declarar pagamento comprovado. | `MVP` |

### 9.8 Coordenação externa

| ID | Requisito | Versão |
|---|---|---|
| `FR-CONTACT-001` | Exibir atalho `wa.me` apenas com telefone comercial autorizado e contexto mínimo, como identificador público, sem dado sensível no endereço. | `MVP` |
| `FR-CONTACT-002` | Abrir o atalho sem mudar estados, concluir contratação ou afirmar envio, entrega ou leitura. | `MVP` |
| `FR-CONTACT-003` | Manter confirmar, cancelar, aceitar e atualizar estado dentro da plataforma mesmo com coordenação externa. | `MVP` |
| `FR-CONTACT-004` | Não importar histórico, contatos, conteúdo ou confirmações do WhatsApp no MVP. | `MVP` |
| `FR-CONTACT-005` | Em pedido aberto, liberar ações contextuais de WhatsApp ou e-mail entre cliente e profissional somente após o aceite do orçamento, usando contatos autorizados; o aceite deve informar que o contato será compartilhado com o profissional escolhido. Antes da escolha, não expor contato nem permitir mensagem entre as partes e não criar chat interno. | `MVP` |
| `FR-CONTACT-006` | Permitir que o cliente abra o WhatsApp comercial direto no perfil de um profissional sem catálogo, orçamento ou pedido, com contexto mínimo. No carrinho, gerar mensagem estruturada com itens, opções, quantidades, observações e preços apenas quando conhecidos; a abertura não cria pedido, reserva, envio, leitura ou pagamento. | `MVP` |
| `FR-CONTACT-007` | Após um agendamento confirmado, oferecer botão para compartilhar no WhatsApp o resumo com serviço, data, horário e profissional; o clique não altera estado, não confirma envio/leitura e não substitui notificações/ações da plataforma. | `MVP` |

### 9.9 Notificações

| ID | Requisito | Versão |
|---|---|---|
| `FR-NOTIFICATION-001` | Entregar todo aviso na caixa interna do app/painel e, quando houver aparelho registrado, também por `push`; não há aviso por e-mail nem WhatsApp (ADR 0020). Sem aparelho, o aviso vale só na caixa e o estado atual segue consultável. A caixa mostra o número de não lidos, permite marcar como lido e é acessível pelo sino das telas principais; o push no celular usa a Expo ([ADR 0025](docs/adr/0025-expo-push.md)). | `MVP` |
| `FR-NOTIFICATION-002` | Permitir preferências para eventos não críticos, sem exigir consentimento de marketing; avisos essenciais ficam limitados à finalidade transacional ou de segurança. | `MVP` |
| `FR-NOTIFICATION-003` | Incluir título compreensível, cidade, horário local e ligação ao registro correto, sem expor conteúdo privado na tela bloqueada. | `MVP` |
| `FR-NOTIFICATION-004` | Deduplicar por `event_id`, destinatário e canal, evitando repetição em reprocessamentos. | `MVP` |
| `FR-NOTIFICATION-005` | Repetir falhas temporárias críticas até 5 vezes em 30 minutos e alertar a operação; o estado atual deve continuar consultável sem notificação. | `MVP` |
| `FR-NOTIFICATION-006` | Separar `queued`, `sent`, `delivered` quando houver confirmação do canal e `failed`; ausência de confirmação nunca é apresentada como leitura. | `MVP` |
| `FR-NOTIFICATION-007` | Enviar OTP somente pelo canal escolhido, sem duplicá-lo em push, logs comuns ou outro destinatário. | `MVP` |
| `FR-NOTIFICATION-008` | Usar em produção o `queue_adapter` com Redis/BullMQ real, tentativas, isolamento de falhas, idempotência e inspeção operacional, validando o comportamento real de fila em CI, staging e produção; o `inline_adapter` local executa imediatamente e preserva o mesmo contrato visível ao usuário, sem reproduzir semântica distribuída. | `MVP` |
| `FR-NOTIFICATION-009` | Após a confirmação, programar por padrão `appointment_reminder` 24 horas (`1440`) e 1 hora (`60`) antes para o cliente; o lado do profissional recebe só o de 1 hora. As antecedências são configuráveis (1 dia e 1 hora) por push, sempre também na caixa interna; não há lembrete por e-mail. Lembretes transacionais são habilitados por padrão, não exigem consentimento de marketing, usam `is_critical=false` e no máximo 3 tentativas para falhas transitórias em 15 minutos. | `MVP` |
| `FR-NOTIFICATION-010` | Resolver destinatários como o cliente; o staff atribuído somente quando tiver conta ativa vinculada ao mesmo negócio; e `owner`/`manager` somente com alertas operacionais habilitados. Se o staff atribuído não tiver conta ativa vinculada, usar `owner`/`manager` elegível como fallback, sem criar conta nem duplicar destinatário. | `MVP` |
| `FR-NOTIFICATION-011` | Cancelar lembretes pendentes em `cancelled`, `completed`, `expired` ou `no_show`; reagendamento aceito substitui os jobs antigos e reatribuição de staff move os lembretes do profissional, preservando os do cliente sem reenvio só por essa mudança. Avisos críticos separados de mudança de estado permanecem inalterados. | `MVP` |
| `FR-NOTIFICATION-012` | Revalidar no worker, imediatamente antes de cada envio, estado atual, horário, elegibilidade do destinatário e staff atribuído quando aplicável; nunca enviar após o início ou em estado terminal e descartar reprocessamentos obsoletos. | `MVP` |
| `FR-NOTIFICATION-013` | Em agendamento criado dentro de 24 horas, programar somente offsets ainda futuros; confirmação dentro de 1 hora pode gerar no máximo um lembrete `immediate` deduplicado, sem um segundo lembrete separado de 1 hora. | `MVP` |
| `FR-NOTIFICATION-014` | Deduplicar cada lembrete pela identidade `appointment_id + reminder_offset (1440/60/immediate) + recipient_user_id + channel + scheduled_starts_at + assigned_staff_member_id`; retries e replays preservam essa identidade. | `MVP` |
| `FR-NOTIFICATION-015` | Exibir data e horário no timezone do negócio, mas aplicar horário silencioso no timezone do destinatário, default `20:00`–`08:00` e configurável; diferir o envio até a próxima janela permitida e, se isso ultrapassar o início, pular o lembrete em vez de enviar aviso obsoleto. O lembrete de 1 hora e o `immediate` não são diferidos. | `MVP` |
| `FR-NOTIFICATION-016` | Avisar, uma única vez cada: convite para avaliar 2 horas após a conclusão; atendimento sem baixa 2 horas após o fim; agenda do dia do profissional às 8h, um aviso com quantidade e primeiro horário; lembrete da data combinada em orçamento aceito (cliente 24h e 1h, profissional 1h); outro profissional escolhido; plano que não renova, 3 dias antes. Não há aviso de orçamento, pedido ou promoção perto de expirar. | `MVP` |

### 9.10 Rastreamento

| ID | Requisito | Versão |
|---|---|---|
| `FR-TRACKING-001` | Permitir rastreamento somente em contratação aceita ou confirmada com deslocamento elegível e após o fornecedor acionar `on_the_way`. | `MVP` |
| `FR-TRACKING-002` | Obter consentimento explícito do fornecedor por sessão, com finalidade, destinatários, início, fim e retenção; registrar `consented_at`, `consent_version` e revogação. | `MVP` |
| `FR-TRACKING-003` | Restringir acesso ao fornecedor participante, cliente, membros autorizados e, excepcionalmente, suporte com caso ativo, prazo limitado e auditoria. | `MVP` |
| `FR-TRACKING-004` | Coletar só a localização do fornecedor, periodicamente, com atualização do dispositivo e consulta autenticada; não exigir WebSockets no MVP. | `MVP` |
| `FR-TRACKING-005` | Exibir `last_point_at`, marcar dado desatualizado após 120 segundos e informar perda de permissão ou rede. | `MVP` |
| `FR-TRACKING-006` | Interromper imediatamente o aceite e a exibição de novos pontos em `arrived`, `completed`, `cancelled` ou `expired`; cancelamento da contratação e revogação do consentimento são condições de parada que encerram a sessão em `cancelled`. | `MVP` |
| `FR-TRACKING-007` | Limitar sessão a 12 horas, não reabrir sessão terminal e exigir nova contratação elegível para outra sessão. | `MVP` |
| `FR-TRACKING-008` | Excluir pontos precisos em até 24 horas após estado terminal e metadados sem coordenadas em até 90 dias, salvo retenção legal documentada e restrita. | `MVP` |
| `FR-TRACKING-009` | Não usar localização como única prova de chegada, conclusão ou pagamento; falha ou revogação não impede atualização manual. | `MVP` |
| `FR-TRACKING-010` | Avaliar WebSockets apenas se latência, custo e confiabilidade medidos demonstrarem necessidade. | `R1+` |

### 9.11 Avaliações

| ID | Requisito | Versão |
|---|---|---|
| `FR-REVIEW-001` | Permitir uma avaliação por cliente e contratação real em `completed`, sem conclusão revertida ou disputa que invalide a execução. | `MVP` |
| `FR-REVIEW-002` | Exigir nota inteira de 1 a 5, sem comentário em texto, enviada em até 30 dias da conclusão. | `MVP` |
| `FR-REVIEW-003` | Impedir avaliação de contato externo, perfil visualizado, agendamento cancelado, orçamento não aceito ou pedido não confirmado. | `MVP` |
| `FR-REVIEW-004` | Permitir edição por 7 dias, com histórico restrito e agregados baseados só na versão publicada mais recente. | `MVP` |
| `FR-REVIEW-005` | Permitir denúncia por spam, ofensa, discriminação, exposição de dados, conflito de interesse ou falta de relação com a contratação. | `MVP` |
| `FR-REVIEW-006` | Permitir ocultação durante moderação, decisão fundamentada, recurso e restauração; nota negativa isolada não justifica remoção. | `MVP` |
| `FR-REVIEW-007` | Calcular média e quantidade só com avaliações elegíveis publicadas, exibindo sempre a quantidade junto à média. | `MVP` |
| `FR-REVIEW-008` | Não condicionar pontos ou créditos de ação a nota positiva e não permitir avaliação pelo fornecedor em nome do cliente. | `MVP` |
| `FR-REVIEW-009` | As avaliações são lidas na própria página do negócio, com estrelas acompanhadas de texto, poucas de início e mais a pedido. | `MVP` |

### 9.12 Gamificação

| ID | Requisito | Versão |
|---|---|---|
| `FR-GAMIFICATION-001` | Conceder pontos por recorrência, avaliação elegível, pontualidade e perfil completo conforme a seção 12. | `MVP` |
| `FR-GAMIFICATION-002` | Registrar créditos e estornos em `point_transactions` imutável, com `user_id`, `event_type`, `source_entity_id`, `rule_version` e `idempotency_key`. | `MVP` |
| `FR-GAMIFICATION-003` | Repetir evento não pode duplicar pontos; reversões criam lançamento compensatório e nunca apagam histórico. | `MVP` |
| `FR-GAMIFICATION-004` | Exibir nível, saldo, origem e critérios de progresso dos créditos de ação. | `MVP` |
| `FR-GAMIFICATION-005` | Oferecer vantagens reais: selo elegível, desempate orgânico sem percentual numérico oculto, medalha do nível (`FR-GAMIFICATION-009`), +1 crédito permanente de ação por nível 2–5 e liberações temporárias de fornecedor. Não existem cupons, campanhas/resgates de benefícios de parceiros ou resgate de pontos por bens/serviços. | `MVP` |
| `FR-GAMIFICATION-006` | Vincular `verified_badge` só à verificação cadastral; pontos e assinatura não compram verificação. | `MVP` |
| `FR-GAMIFICATION-007` | Aplicar limites de frequência, impedir autoavaliação e conluio, excluir testes e estornar origem cancelada ou revertida. | `MVP` |
| `FR-GAMIFICATION-008` | Impedir transferência, saque, conversão em dinheiro ou uso como pagamento da contratação; pontos não são resgatáveis por cupons, benefícios de parceiros ou créditos de ação. | `MVP` |
| `FR-GAMIFICATION-009` | Mostrar os 5 níveis (Bronze, Prata, Ouro, Platina, Diamante) com nome, ícone, posição e pontos que faltam na própria conta; na listagem, medalha do dono a partir de Ouro; no perfil público, somente Diamante. Sem alterar a ordem da busca. | `MVP` |

### 9.13 Planos e assinaturas

| ID | Requisito | Versão |
|---|---|---|
| `FR-SUBSCRIPTION-001` | Manter descoberta, contratação, pagamento direto, avaliação e gestão essencial 100% gratuitos, sem comissão ou taxa transacional. | `MVP` |
| `FR-SUBSCRIPTION-002` | Representar `free`, `professional_plus` (1 negócio), `professional_multi` (“Profissional Plus 3”, até 3 negócios do dono) e `customer_pro`, com limite de negócios por plano, com `entitlement`, `starts_at`, `ends_at` e origem da concessão. | `MVP` |
| `FR-SUBSCRIPTION-003` | Permitir concessão manual ou promocional e expiração, e cobrar a mensalidade por assinatura recorrente da AbacatePay com preço editável pelo admin, sem armazenar dados de cartão. | `MVP` |
| `FR-SUBSCRIPTION-004` | Em `professional_plus`, oferecer mais fotos e itens, página pública compartilhável, tratamento visual no próprio perfil, `highlight_badge` elegível, peso de busca de +25%, prioridade temporal de 6 horas para pedidos abertos e participação na recarga mensal única de +3 créditos de ação quando o plano estiver ativo. | `MVP` |
| `FR-SUBSCRIPTION-005` | Em `customer_pro`, adicionar participação na recarga mensal única de +3 créditos de ação (cotações ou promoções) quando houver ao menos um plano pago ativo, sem acumular com o `professional_plus` e limitada ao teto de 5, e exibir o selo “Cliente Pro” apenas no perfil do cliente. O selo não é verificação nem garantia de pagamento, não aparece a profissionais antes do aceite e não altera busca, propostas ou ranking. Não há cupons, benefícios de parceiros ou antecipação de agenda. | `MVP` |
| `FR-SUBSCRIPTION-006` | Distinguir destaque de verificação; o peso de busca `professional_plus` é `+25%` multiplicativo após filtros obrigatórios e nunca garante topo sobre perfil muito mais relevante/próximo/disponível. A página pública, o peso e a prioridade temporal de pedido aberto são benefícios do mesmo plano vigente e não criam anúncio, leilão ou ranking de propostas. | `MVP` |
| `FR-SUBSCRIPTION-007` | Na expiração, preservar dados, histórico e créditos de ação existentes; créditos não expiram individualmente enquanto a conta estiver ativa e não há saldo acima do teto de 5. A expiração interrompe novas recargas mensais e excedentes de plano ficam indisponíveis para nova publicação até regularização, sem bloquear função essencial. | `MVP` |
| `FR-SUBSCRIPTION-008` | Cobrar automaticamente somente a mensalidade dos planos ([ADR 0018](docs/adr/0018-recurring-plan-billing-with-abacatepay.md)); isso não autoriza intermediação das transações locais. | `R1+` |

### 9.14 Administração e operação

| ID | Requisito | Versão |
|---|---|---|
| `FR-ADMIN-001` | Gerenciar cidades, categorias e configurações sem alterar indevidamente registros de outra cidade. | `MVP` |
| `FR-ADMIN-002` | Revisar importações, origem, correções, `opt_out` e supressões com trilha de acesso e decisão. | `MVP` |
| `FR-ADMIN-003` | Analisar reivindicações manuais com segregação para alto risco e sem exposição pública de evidências. | `MVP` |
| `FR-ADMIN-004` | Moderar avaliações, mídias de perfil/catálogo e denúncias com motivo, histórico, recurso e restauração cabível; avaliações não possuem mídia. | `MVP` |
| `FR-ADMIN-005` | Corrigir estados e reverter conclusões com justificativa; reversão recalcula avaliação e pontos relacionados. | `MVP` |
| `FR-ADMIN-006` | Administrar planos, validades, concessões manuais e ajustes auditados de créditos de ação, sem cobrança automática no MVP; não existem campanhas ou resgates de benefícios de parceiros. | `MVP` |
| `FR-ADMIN-007` | Consultar e estornar pontos por regra, sem editar ou apagar lançamentos. | `MVP` |
| `FR-ADMIN-008` | Monitorar e reprocessar notificações idempotentemente, sem acesso a conversas externas. | `MVP` |
| `FR-ADMIN-009` | Exigir caso ativo, justificativa, escopo temporal e trilha para acesso excepcional a dados restritos e rastreamento. | `MVP` |
| `FR-ADMIN-010` | Atender acesso, correção, exportação e eliminação conforme LGPD, preservando apenas o que tiver base legal documentada. | `MVP` |
| `FR-ADMIN-011` | Moderar promoções denunciadas, podendo pausar, remover ou encerrar com motivo, ator e auditoria, sem aprovação prévia de toda publicação. | `MVP` |

### 9.15 Superfícies cliente e paridade

| ID | Requisito | Versão |
|---|---|---|
| `FR-CLIENT-001` | Oferecer paridade funcional essencial entre `apps/web`, versão web responsiva das jornadas centrais do aplicativo, e `apps/mobile` em Expo, usando a mesma API, contratos compartilhados e identidade de marca; `apps/site` permanece institucional independente e `apps/admin`, backoffice restrito. | `MVP` |
| `FR-CLIENT-002` | Admitir as exceções apropriadas à plataforma previstas na matriz, incluindo captura nativa, sessão segura e upload adaptado, sem exigir interface universal, componentes compartilhados ou paridade visual pixel a pixel. | `MVP` |

| Capacidade | `apps/web` | `apps/mobile` |
|---|---|---|
| Descoberta e catálogo | Jornada central completa | Jornada central completa |
| Agendamentos e agenda profissional | Reserva, gestão e agenda operacional | Reserva, gestão e agenda operacional |
| Orçamentos | Jornada central completa | Jornada central completa |
| Pedidos | Jornada central completa | Jornada central completa |
| Avaliações, gamificação e planos | Jornada central completa | Jornada central completa |
| Permissão e registro de push | Fora do `MVP`; email e estado consultável permanecem disponíveis | Captura nativa no `MVP`, com preferência e revogação |
| Captura de localização do fornecedor | Busca/cadastro por bairro, CEP/endereço ou pin manual; GPS do navegador opcional com consentimento e sem rastreamento contínuo | Captura nativa por GPS/pin com consentimento; rastreamento de deslocamento somente em sessão elegível |
| Visualização de rastreamento | Consulta autenticada com indicação de atualização | Consulta autenticada com indicação de atualização |
| Sessão | Cookies `HttpOnly`, `Secure` fora de HTTP local e `SameSite` adequado | `expo-secure-store`, sem usar cookies do navegador como sessão nativa genérica |
| Upload de foto | Seletor do navegador e mesmos limites/contratos | Adaptação a seletores, captura e permissões nativas, com os mesmos limites/contratos |

O backoffice fica exclusivamente em `apps/admin` e não integra as superfícies de consumo `apps/web`/`apps/mobile`. A paridade é de comportamento e dados, não de apresentação literal; [docs/BRAND.md](docs/BRAND.md) e [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) orientam a marca comum e as adaptações por plataforma.

### 9.16 Site público institucional

| ID | Requisito | Versão |
|---|---|---|
| `FR-SITE-001` | Manter `apps/site` como aplicação Next.js pública, institucional e de divulgação, independente de `apps/web` e `apps/admin`, publicada na rota raiz `/` do domínio público configurado; `app/` contém somente arquivos do App Router e telas completas ficam em `screens/`, fora de `app/`. | `MVP` |
| `FR-SITE-002` | Apresentar proposta de valor e conteúdo institucional reais, com CTAs claros para descobrir e contratar em `apps/web`, acessar/baixar `apps/mobile` e cadastrar ou gerenciar atuação profissional, sem simular funcionalidades disponíveis antes da implementação. | `MVP` |
| `FR-SITE-003` | Adotar renderização static-first e assets otimizados, com metadata por página, `sitemap`, `robots`, Open Graph, URLs canônicas e desempenho acessível em rede móvel, sem depender de autenticação para indexação. | `MVP` |
| `FR-SITE-004` | Incluir seções concretas de descoberta local, como funciona, categorias, profissionais, confiança e pagamento direto, acesso ao aplicativo e FAQ; pode usar “Seu bairro tem talento. Bora marcar?” como headline. Copy e assets devem representar o produto real, sem métricas, depoimentos, parceiros ou selos fabricados. | `MVP` |
| `FR-SITE-005` | Atender WCAG 2.2 AA e uso responsivo em teclado, leitor de tela, ampliação e telas móveis, com hierarquia, contraste, foco, texto alternativo e redução de movimento coerentes com as referências de experiência. | `MVP` |
| `FR-SITE-006` | Não incluir publicidade, espaços patrocinados, autenticação, backoffice ou dados privados/privilegiados; exibir somente conteúdo público necessário e CTAs para as superfícies apropriadas. | `MVP` |

### 9.17 Mídia, upload e armazenamento

| ID | Requisito | Versão |
|---|---|---|
| `FR-MEDIA-001` | Centralizar metadados em `media_assets` com `purpose`, tipo, estado, checksum, dimensões, `retention_until` e vínculos tipados; armazenar derivados em `media_variants`. | `MVP` |
| `FR-MEDIA-002` | Enviar mídia ao storage privado por URL pré-assinada curta, fora das rotas de negócio da API (disco local no início, DigitalOcean Spaces depois; ADR 0022), e processar de forma idempotente antes de marcar `ready`. | `MVP` |
| `FR-MEDIA-003` | Otimizar no cliente mobile com Expo: redimensionar/corrigir orientação/comprimir em WebP; fallback JPEG/PNG em plataformas sem WebP; HEIC convertido antes do envio. | `MVP` |
| `FR-MEDIA-004` | Revalidar no servidor com Sharp: magic bytes, pixels, dimensões, MIME, malware conforme política, orientação, remoção de EXIF/GPS de toda imagem e geração de variantes WebP sem upscale. | `MVP` |
| `FR-MEDIA-005` | Aplicar variantes e limites por finalidade: única logo principal/negócio (96/192/384), perfil/capa/galeria, até 5 imagens por item, 3 fotos privadas por request e evidência image/PDF; cota 5/30 no perfil com temporário conforme plano. | `MVP` |
| `FR-MEDIA-006` | Manter todo perfil gratuito, anexo, evidência e mídia privada com URL assinada curta; publicar em CDN somente derivados de perfil `professional_plus` ativo e revogar/purgar ao expirar, mudar visibilidade ou excluir. | `MVP` |
| `FR-MEDIA-007` | Não criar foto em avaliação nem avatar de membro da equipe; a foto de perfil do usuário é opcional e restrita por `FR-ACCOUNT-005`; o negócio tem única logo/imagem (foto ou logo) e não aceitar comprovante de pagamento como mídia. | `MVP` |
| `FR-MEDIA-008` | Aplicar retenção e lifecycle a uploads pendentes, anexos/evidências, variantes e objetos Spaces; exclusão lógica remove físicos/derivados nos prazos. | `MVP` |

### 9.18 Perfil público, visibilidade e busca

| ID | Requisito | Versão |
|---|---|---|
| `FR-PROFILE-001` | Exibir `unclaimed` somente em busca por categoria/página mínima com nome, categoria, cidade/bairro, origem/data, aviso de não verificado e CTA de claim; sem mídia, catálogo, agenda, reviews, WhatsApp ou peso de ranking. | `MVP` |
| `FR-PROFILE-002` | Ocultar perfis `claimed` gratuitos de visitantes sem login; exibi-los somente em busca/listagem autenticada, com menos destaque e mídia privada assinada. Exceção limitada: card/detalhe público de promoção ativa pode mostrar nome do negócio, oferta, imagem, categoria e cidade, mas perfil completo, catálogo e contato exigem login. | `MVP` |
| `FR-PROFILE-003` | Oferecer página pública compartilhável/SEO/OG somente a negócio `claimed` com `professional_plus` ativo, contendo logo, bio, categorias, catálogo quando existir, área/horários, reviews elegíveis, disponibilidade/agenda e CTA WhatsApp. | `MVP` |
| `FR-PROFILE-004` | Permitir visitante visualizar página/disponibilidade Pro, mas exigir login para confirmar agendamento, orçamento ou contato interno transacional. | `MVP` |
| `FR-PROFILE-005` | Vincular `professional_plus` ao `business_id` concedido (manual/promocional no MVP). Na expiração, desativar página/link/SEO, peso e derivados públicos, preservar perfil/logado, catálogo, histórico e permitir republicação ao renovar. | `MVP` |
| `FR-SEARCH-001` | Aplicar antes do score filtros obrigatórios de cidade, categoria/serviço, área, moderação, disponibilidade, visibilidade e opt-out; bônus nunca inclui perfil fora de filtro. | `MVP` |
| `FR-SEARCH-002` | Calcular score orgânico 0–100 com correspondência 30%, distância aproximada 25%, disponibilidade 15%, avaliações 15%, confiabilidade operacional 10% e completude 5%; dados ausentes usam valor neutro e distância aproximada nunca expõe localização exata. | `MVP` |
| `FR-SEARCH-003` | Aplicar `search_ranking_weight = 0,25` multiplicativo a `professional_plus` ativo após o score orgânico; não garantir primeiro lugar, não dar peso a `unclaimed`/suspenso, marcar “Destaque” na linha e explicar a regra uma vez por lista e no perfil. | `MVP` |
| `FR-SEARCH-004` | Tratar avaliações como apenas 15% do score orgânico via média bayesiana com volume, neutralidade para perfis sem histórico e somente reviews de contratações concluídas; gamificação não soma percentual oculto e pode ser selo/desempate. | `MVP` |

### 9.19 Localização, geocoding e distância

| ID | Requisito | Versão |
|---|---|---|
| `FR-LOCATION-001` | Manter base de bairros/centroides por cidade com fonte e precisão revisável, usada para busca aproximada sem API externa obrigatória. | `MVP` |
| `FR-LOCATION-002` | Exigir, para salvar o endereço do negócio, um ponto confirmado no mapa: o profissional arrasta o mapa sob o pin, que abre na posição do aparelho (com permissão), na rua digitada ou no bairro, nessa ordem; o endereço digitado aproxima o mapa e o ponto confirmado preenche os campos vazios, sem sobrescrever o que foi digitado; registrar fonte, precisão, `accuracy_m` e data ([ADR 0028](docs/adr/0028-openfreemap-and-business-map-pin.md)). | `MVP` |
| `FR-LOCATION-003` | Permitir `location_visibility` `exact` ou `neighborhood_only`: profissional que atende em casa guarda pin privado e exibe apenas bairro/área; cliente usa bairro/GPS efêmero na busca e endereço protegido no pedido. | `MVP` |
| `FR-LOCATION-004` | Validar cobertura por raio (`radius_m`) ou município e calcular proximidade aproximada por bounding box/Haversine/PostGIS opcional, sem API paga em runtime; dados ausentes/baixa precisão recebem tratamento neutro. | `MVP` |
| `FR-LOCATION-005` | Nunca expor coordenadas exatas do cliente ou profissional `neighborhood_only` publicamente, em notificações, logs ou analytics; endereço completo só é liberado ao profissional escolhido após aceite onde exigido. | `MVP` |
| `FR-LOCATION-006` | Usar distância aproximada por bairro/GPS consentido no critério de proximidade, com faixas/buckets na UI e revalidação após endereço exato. A origem é o bairro escolhido ou, a pedido do cliente logado, o bairro mais próximo da posição, guardado só no aparelho e apagável, que mede sem filtrar. A localização é pedida no primeiro acesso autenticado; negada, um lembrete aparece no máximo a cada 3 dias, e quem apaga não é perguntado de novo (ligar e apagar ficam na Conta); as promoções da home usam esse bairro como área; `unclaimed` não exibe mapa/pin. | `MVP` |

### 9.20 Créditos unificados e promoções de profissionais

As regras de saldo e consumo únicos estão em `FR-REQUEST-014`/`015` e `BR-QUOTA-001`; as promoções compartilham esse saldo e não possuem créditos separados.

| ID | Requisito | Versão |
|---|---|---|
| `FR-PROMOTION-001` | Permitir que negócio `claimed`, aprovado e de cidade ativa com qualquer plano (`free` ou pago) publique promoção de item ativo ou oferta customizada; `unclaimed`, suspenso, inativo ou fora da cidade não publica. | `MVP` |
| `FR-PROMOTION-002` | Exigir vínculo a exatamente um item ativo do próprio negócio, ou modo customizado com título, descrição, categoria obrigatória e termos opcionais; permitir imagem opcional de mídia aprovada do negócio/item (o cartão usa a foto do item promovido e, sem ela, a capa ou a logo do negócio); não aceitar cupom, código promocional, checkout ou pagamento pela plataforma. | `MVP` |
| `FR-PROMOTION-003` | Publicar sem aprovação prévia após validação automática; consumir 1 crédito do saldo único; permitir duração padrão de 7 dias e máxima de 30 dias, sem renovação automática; limitar a 5 promoções ativas simultâneas por perfil; pausar, encerrar, expirar ou remover não devolve crédito, salvo ajuste auditado por erro da plataforma. | `MVP` |
| `FR-PROMOTION-004` | Exibir promoções ativas em seção própria da home pública de clientes (`apps/web`/app), logo abaixo do topo (a primeira em destaque e as demais em miniaturas), filtradas pela cidade e, quando a pessoa informou onde está, pela área e sujeitas à validade; pagos e gratuitos têm o mesmo tratamento, ordem orgânica/cronológica rotativa e posição, sem “patrocinado”, leilão, boost ou efeito no ranking de busca. | `MVP` |
| `FR-PROMOTION-005` | Permitir que card/detalhe público de promoção de perfil gratuito mostre nome do negócio, oferta, imagem, categoria e cidade; perfil completo, catálogo e contato continuam exigindo login. É exceção explícita e limitada à visibilidade de perfil gratuito; `apps/site` institucional não recebe promoções. | `MVP` |
| `FR-PROMOTION-006` | Permitir denúncia de promoção e decisão administrativa de pausar, remover ou encerrar com motivo, ator e auditoria, sem fila de aprovação prévia; conteúdo removido não aparece na home. | `MVP` |
| `FR-PROMOTION-007` | Não enviar push ou notificação em massa de promoções; a descoberta ocorre pela home pública e pelo próprio perfil, respeitando estados vazio, carregando, erro e acessibilidade. | `MVP` |
| `FR-PROMOTION-008` | Exibir condição/oferta como conteúdo informativo do profissional, sem converter preço em cobrança da plataforma, sem cupom e sem garantia de pagamento; pagamento e contratação seguem diretamente entre cliente e profissional. | `MVP` |

## 10. Regras de negócio transversais

| ID | Regra |
|---|---|
| `BR-GENERAL-001` | Toda contratação pertence a uma cidade, cliente e fornecedor. O mesmo usuário pode ter papéis distintos, mas não pode contratar a si mesmo para gerar pontos ou avaliação. |
| `BR-GENERAL-002` | Perfil `unclaimed` é informativo e não verificado. Após `claimed` e aprovado, o perfil pode receber orçamento com categoria declarada ou item ativo; agendamento interno exige item ativo de ação `book`, e pedido interno exige itens de ação `order` com preço fixo. |
| `BR-GENERAL-003` | Datas usam o fuso da cidade na interface e UTC na auditoria. Mudança de catálogo não altera instantâneos contratados. |
| `BR-GENERAL-004` | O uso essencial é gratuito e sem taxa transacional. Benefício nunca elimina segurança, consentimento ou moderação. |
| `BR-RANKING-001` | Filtros de cidade, categoria, área, moderação, disponibilidade e visibilidade precedem o ranking. Score orgânico usa correspondência 30%, proximidade 25%, disponibilidade 15%, reputação/avaliações 15%, confiabilidade 10% e completude 5%. `professional_plus` multiplica por `1,25` após o score; avaliação é apenas um fator bayesiano, gamificação atua como selo/desempate e não soma outro percentual oculto. O resultado e a regra são explicáveis, sem leilão de posição. |
| `BR-ENGAGEMENT-001` | Conclusão exige origem válida, execução registrada e `completed`. Contato externo, clique, pagamento informado ou localização não bastam. |
| `BR-ENGAGEMENT-002` | Disputa usa `dispute_status` separado para preservar o histórico. Reversão de conclusão recalcula avaliação e pontos. |
| `BR-CANCELLATION-001` | Cancelamento exige ator, motivo e instante. Não há multa automática; obrigações entre as partes são resolvidas diretamente. |
| `BR-PAYMENT-001` | Método e estado de pagamento são declarativos e independentes da execução. `reported_paid` não significa validação pela plataforma. |
| `BR-REVIEW-001` | Só o cliente da contratação avalia, uma vez e após `completed`. A nota não altera o direito a pontos por participação elegível. |
| `BR-TRACKING-001` | Rastreamento é temporário e opcional para o marketplace. Não há coleta do cliente, histórico público ou compartilhamento com outros fornecedores. |
| `BR-QUOTA-001` | Existe um saldo único de créditos de ação por usuário, com teto de 5 e sem expiração individual enquanto a conta estiver ativa. Free recebe 1 crédito inicial permanente e +1 crédito permanente por nível 2–5, uma única vez, sem substituição; a conta de cliente recebe +1 por mês e mais +1 a partir do nível 3; plano pago ativo (`customer_pro` ou `professional_plus`) concede uma única recarga de +3 por mês-calendário UTC, mesmo com os dois planos, apenas até o teto 5 (excedente descartado, sem crédito pendente). Cada `service_request` direto/aberto ou promoção publicada consome 1 crédito, em transação atômica/idempotente e FIFO entre lotes ativos; rascunho, erro técnico/validação não consome e não há devolução padrão após envio/publicação; créditos não alteram busca, propostas, elegibilidade ou ranking. |
| `BR-PROMOTION-001` | Promoções de profissionais são conteúdo próprio identificado na home pública, sem publicidade de terceiros, patrocínio, leilão ou boost por plano; perfis pagos e gratuitos têm o mesmo tratamento e posição. Só entram promoções ativas de negócios claimed/aprovados em cidade ativa; `unclaimed`, suspensos e expirados ficam fora. Promoção de perfil gratuito pode ter card/detalhe público, mas perfil completo, catálogo e contato exigem login. Publicação é imediata após validação, sem push e sem aprovação prévia, com moderação posterior por denúncia/decisão administrativa. |
| `BR-BENEFIT-002` | `highlight_badge` e `verified_badge` têm significado, texto e ícone distintos e não dependem só de cor; `professional_plus` e `customer_pro` não compram verificação. |
| `BR-OPPORTUNITY-001` | Em pedido aberto, `professional_plus` ativo na criação recebe a oportunidade imediatamente; os demais recebem em `created_at + 6h` se houver ao menos um prioritário elegível e o pedido continuar aberto/sem aceite, ou imediatamente se não houver prioritário. No MVP, concessões manuais/promocionais ativas contam como plano ativo. |
| `BR-OPPORTUNITY-002` | A prioridade é somente temporal. Nunca altera elegibilidade, ordem/preço das propostas, reputação, distância, decisão do cliente ou acesso dos gratuitos; a regra é sempre comunicada antes do envio e não cria anúncio, leilão ou exclusividade. |
| `BR-OPPORTUNITY-003` | Antes do aceite, o pedido aberto expõe apenas iniciais do primeiro e último nome (por exemplo, `M. S.`, ou uma inicial quando houver nome único) e bairro do cliente, sem nome completo, contato, endereço completo, coordenadas ou fotos. Somente cliente e negócio escolhido recebem os dados completos e contato após o aceite; os demais perdem acesso. |
| `BR-CATALOG-001` | Catálogo de itens é opcional. Perfil sem itens pode ser descoberto e receber orçamentos pelas categorias de serviço declaradas, mas não pode receber agendamento ou pedido interno que dependam de item. Ausência de catálogo não é erro de cadastro nem justifica item fictício. |
| `BR-PRICE-001` | Preço no catálogo é referência pública, não cobrança nem confirmação de pagamento. `fixed` mostra valor exato; `from`/`range` são estimativas; `on_request` exibe “sob consulta”. Alterações nunca reescrevem snapshots históricos, e ausência de preço não pode ser convertida em zero. |
| `BR-CART-001` | Finalização por WhatsApp apenas monta uma mensagem externa; não confirma envio, pedido, reserva, estoque, pagamento, review ou pontos. Pedido interno é oferecido em separado somente quando o servidor calcula um total válido para todos os itens. |
| `BR-MEDIA-001` | Toda mídia pertence a um propósito/autorização; EXIF/GPS é removido de toda imagem, mídia privada nunca vira URL pública e somente perfil Pro ativo publica derivados em CDN. Upload pendente/rejeitado não é exibido nem vinculado publicamente. |
| `BR-MEDIA-002` | Existe uma única logo/imagem principal por negócio, podendo ser foto do profissional ou logo; não há avatar de staff; a foto do cliente é privada e opcional (`FR-ACCOUNT-005`). Avaliações são somente texto, fotos de review e comprovantes de pagamento são proibidos. |
| `BR-PROFILE-001` | A visibilidade pública depende do estado: visitante vê Pro ativo e `unclaimed` mínimo; cliente logado vê também gratuitos; suspenso/opt-out não aparece. Expiração Pro revoga página/CDN/peso sem apagar perfil/histórico. |
| `BR-BOOKING-001` | Booking online padrão é confirmado imediatamente e bloqueia capacidade atomicamente sem aprovação do profissional. O limite conta somente estados ativos com `ends_at > now()`: 1 por cliente/profissional ou negócio sem staff e 3 no total. Passado sem baixa não bloqueia, não vira `completed` e não gera review/pontos. |
| `BR-LOCATION-001` | Latitude/longitude exige fonte/precisão; coordenadas e endereço exato são privados, distância é aproximada/em faixas e o cálculo local não obriga API paga. Raio/município e confirmação pós-aceite resolvem incerteza de baixa precisão. |

## 11. Máquinas de estado

Os estados são valores técnicos em inglês. Toda transição deve validar ator e pré-condições, registrar `from_status`, `to_status`, `actor_id`, `reason` e `occurred_at`, e ser idempotente diante de repetição da mesma solicitação.

### 11.1 Agendamento — `appointment`

```mermaid
stateDiagram-v2
    [*] --> confirmed: instant booking online
    [*] --> pending_provider: optional manual mode
    pending_provider --> confirmed
    pending_provider --> rejected
    pending_provider --> cancelled
    pending_provider --> expired
    confirmed --> on_the_way
    confirmed --> in_progress
    confirmed --> no_show
    confirmed --> cancelled
    on_the_way --> in_progress
    on_the_way --> cancelled
    in_progress --> completed
    in_progress --> cancelled
```

| Estado | Significado e saída |
|---|---|
| `pending_provider` | Modo manual opcional; não é usado pelo agendamento público instantâneo. Horário aguarda fornecedor e expira se aplicável. |
| `confirmed` | Estado inicial do booking online: horário bloqueado após validação de disponibilidade/limites, sem aprovação do profissional. Permite deslocamento, início, cancelamento ou `no_show`. |
| `on_the_way` | Deslocamento informado; permite início na chegada ou cancelamento. Rastreamento tem estado próprio. |
| `in_progress` | Execução iniciada; permite conclusão ou cancelamento excepcional. |
| `completed` | Execução registrada; habilita avaliação e recorrência enquanto não revertida. |
| `rejected` | Fornecedor não aceitou apenas no modo manual opcional; horário liberado. |
| `cancelled` | Encerrado antes da conclusão; agenda e rastreamento são encerrados e o limite do cliente é liberado. |
| `expired` | Sem resposta no prazo do modo manual opcional; horário liberado. |
| `no_show` | Ausência com `no_show_party` igual a `customer` ou `provider`; permite contestação, não avaliação automática. |

O limite de reservas conta `confirmed`, `on_the_way` e `in_progress` somente com `ends_at > now()`. Após `ends_at`, mesmo sem baixa, o registro sai do limite; permanece no histórico como “Aguardando atualização do profissional” e nunca vira `completed` automaticamente.

O fluxo público padrão orienta o cliente a cancelar o ativo e reservar outro horário para mudar de data. `reschedule_proposal` assistida permanece exceção opcional, preserva o original até aceite e revalida conflito.

### 11.2 Solicitação — `quote_request`

```mermaid
stateDiagram-v2
    [*] --> submitted
    submitted --> viewed
    submitted --> quoted
    submitted --> declined
    submitted --> cancelled
    submitted --> expired
    viewed --> quoted
    viewed --> declined
    viewed --> cancelled
    viewed --> expired
    quoted --> accepted
    quoted --> declined
    quoted --> cancelled
    quoted --> expired
    accepted --> in_progress
    accepted --> cancelled
    in_progress --> completed
    in_progress --> cancelled
```

- `submitted`: aguardando resposta do fornecedor escolhido.
- `viewed`: leitura operacional registrada, sem obrigação de aceite.
- `quoted`: existe proposta válida; revisões mantêm o estado e acrescentam `quote_version`.
- `accepted`: versão específica aceita; mudança posterior exige nova aceitação registrada.
- `in_progress`: deslocamento ou execução começou; `on_the_way` pode marcar esse estado.
- `completed`: serviço executado e elegível às regras comuns.
- `declined`: recusa com `declined_by` e motivo, antes ou depois da proposta.
- `cancelled`: cancelamento antes do aceite ou encerramento excepcional posterior, com motivo.
- `expired`: solicitação ou última proposta perdeu validade sem aceite.

#### Modo aberto — `open_category`

```mermaid
stateDiagram-v2
    [*] --> submitted
    submitted --> quoted
    submitted --> cancelled
    submitted --> expired
    quoted --> quoted: novo orçamento ou nova versão
    quoted --> accepted
    quoted --> cancelled
    quoted --> expired
    accepted --> in_progress
    accepted --> cancelled
    in_progress --> completed
    in_progress --> cancelled
```

No modo aberto, `viewed` e `declined` pertencem ao convite individual e não encerram o pedido global. O pedido passa a `quoted` com o primeiro orçamento válido e permanece aberto até aceite, cancelamento ou `created_at + 48h`. Cada negócio possui suas próprias versões; o cliente vê os orçamentos recebidos, mas um profissional nunca vê propostas concorrentes. O aceite de uma única versão encerra os demais convites/orçamentos de forma atômica.

### 11.3 Pedido — `product_order`

```mermaid
stateDiagram-v2
    [*] --> pending_provider
    pending_provider --> confirmed
    pending_provider --> rejected
    pending_provider --> cancelled
    pending_provider --> expired
    confirmed --> preparing
    confirmed --> cancelled
    preparing --> ready_for_pickup
    preparing --> ready_for_delivery
    preparing --> cancelled
    ready_for_pickup --> completed
    ready_for_pickup --> cancelled
    ready_for_delivery --> out_for_delivery
    ready_for_delivery --> cancelled
    out_for_delivery --> completed
    out_for_delivery --> cancelled
```

| Estado | Uso |
|---|---|
| `pending_provider` | Aguardando decisão até `expires_at`. |
| `confirmed` | Pedido aceito, sem preparo iniciado. |
| `preparing` | Produção ou separação em andamento. |
| `ready_for_pickup` | Pedido pronto; a conclusão registra que o cliente recebeu. |
| `ready_for_delivery` | Preparado para saída, ainda sem deslocamento. |
| `out_for_delivery` | Saiu para entrega; pode haver `tracking_session` autorizada. |
| `completed` | Produto entregue ou retirado, sem reversão. |
| `rejected` | Recusado antes de confirmar, com motivo. |
| `cancelled` | Encerrado conforme regras; devolução ocorre fora da plataforma. |
| `expired` | Fornecedor não respondeu no prazo. |

### 11.4 Reivindicação — `claim`

```mermaid
stateDiagram-v2
    [*] --> started
    started --> pending_contact_verification
    started --> pending_manual_review
    started --> cancelled
    pending_contact_verification --> approved
    pending_contact_verification --> pending_manual_review
    pending_contact_verification --> rejected
    pending_contact_verification --> expired
    pending_contact_verification --> cancelled
    pending_manual_review --> approved
    pending_manual_review --> rejected
    pending_manual_review --> cancelled
```

- `started`: processo iniciado, sem vínculo concedido.
- `pending_contact_verification`: desafio emitido; sucesso e correspondência com o perfil podem aprovar.
- `pending_manual_review`: evidências aguardam revisor, com resposta operacional em até 5 dias úteis.
- `approved`: vínculo criado uma vez e perfil alterado para `claimed`.
- `rejected`: evidência insuficiente, conflitante ou inválida; motivo e recurso registrados.
- `expired`: desafio vencido; exige nova emissão.
- `cancelled`: desistência antes da aprovação.

O estado do processo não se confunde com o mapeamento físico de `businesses.claim_state`, que admite `unclaimed`, `pending` e `claimed`. A suspensão é uma dimensão independente em `businesses.moderation_status`; a oposição de origem pública fica em `businesses.public_source_opt_out_at` e nos registros de supressão e privacidade (`public_data_suppressions` e `privacy_requests`). Suspensão e oposição não são estados do processo de reivindicação, e o `opt_out` impede a reimportação automatizada.

### 11.5 Rastreamento — `tracking_session`

```mermaid
stateDiagram-v2
    [*] --> inactive
    inactive --> active
    inactive --> cancelled
    inactive --> expired
    active --> arrived
    active --> completed
    active --> cancelled
    active --> expired
    arrived --> completed
    arrived --> cancelled
```

| Estado | Coleta e acesso |
|---|---|
| `inactive` | Não iniciada; nenhuma coordenada aceita ou exibida. |
| `active` | `on_the_way` e consentimento válidos; pontos periódicos só de participante autorizado. |
| `arrived` | Chegada informada; coleta cessa e a contratação pode continuar sem localização. |
| `completed` | Contratação concluída; nenhum ponto novo aceito. |
| `cancelled` | Contratação ou sessão cancelada; coleta cessa e o acesso remanescente expira em até 15 minutos. |
| `expired` | Limite de 12 horas atingido; encerramento automático. |

A revogação do consentimento em `inactive` ou `active` transiciona a sessão para `cancelled`, registra `consent_revoked_at`, `revocation_reason` e `ended_at`, interrompe imediatamente a ingestão e inicia o prazo de expiração do acesso remanescente, com `access_expires_at` no máximo 15 minutos após `ended_at`.

`arrived`, `completed`, `cancelled` e `expired` são terminais para coleta, e nenhum estado terminal retorna a `active`.

## 12. Regras iniciais de gamificação e planos

### 12.1 Pontos e limites

| `event_type` | Público | Regra inicial | Limite |
|---|---|---|---|
| `recurrence_completed` | Cliente | `20` pontos a partir da segunda conclusão com o mesmo fornecedor em 90 dias | Até 5 origens premiadas por mês |
| `review_published` | Cliente | `5` pontos pela primeira avaliação elegível publicada, independentemente da nota | Até 5 por mês; estorno se perder elegibilidade |
| `punctuality_confirmed` | Fornecedor | `10` pontos quando início ou chegada ocorrer até 10 minutos após o confirmado, por registros de estado e não localização isolada | Até 20 origens por mês |
| `profile_completed` | Fornecedor | `25` pontos após descrição, contato comercial, cidade, horários, área, foto e ao menos um item válido | Uma vez por perfil; editar e repetir não gera novo crédito |

### 12.2 Níveis, selos e vantagens reais

| Nível | Faixa de pontos válidos | Efeito |
|---|---:|---|
| `level_1` Bronze | `0` a `99` | 1 crédito inicial permanente de ação; participação e histórico visíveis |
| `level_2` Prata | `100` a `299` | +1 crédito permanente de ação |
| `level_3` Ouro | `300` a `699` | +1 crédito permanente de ação, liberação temporária de fornecedor, medalha na listagem e elegibilidade ao destaque comunitário |
| `level_4` Platina | `700` a `1499` | +1 crédito permanente de ação e medalha na listagem |
| `level_5` Diamante | `1500` ou mais | +1 crédito permanente de ação (total 5, o teto), destaque Diamante na listagem e medalha no perfil público |

A medalha é o nível do dono do negócio, sempre com o nome ao lado; não é verificação, não altera a ordem da busca e se soma ao destaque do plano. Perfil sem dono não tem medalha.

- `community_featured`: exige `level_3` ou superior, ao menos 5 contratações concluídas em 90 dias, média mínima de `4.5` com ao menos 5 avaliações válidas e nenhuma sanção ativa. O selo expira ao deixar de cumprir os critérios.
- `verified_badge`: exige reivindicação aprovada e verificações cadastrais aplicáveis; independe de nível ou plano.
- `temporary_unlock`: ao alcançar `level_3`, o fornecedor recebe uma liberação temporária de 30 dias e pode liberar 2 fotos adicionais por 7 dias. Não há antecipação de agenda ou de novas disponibilidades para cliente.
- **Créditos de ação:** a conta de cliente recebe +1 por mês e mais +1 a partir do nível 3 ([ADR 0029](docs/adr/0029-plan-tiers-and-monthly-credits.md)); existe um saldo único por usuário, com teto total de 5 e sem expiração individual enquanto a conta estiver ativa. Todo usuário recebe 1 crédito inicial permanente e +1 permanente por nível 2–5, uma única vez, sem substituição; créditos permanecem se o nível cair, salvo fraude/estorno administrativo. Enquanto houver ao menos um plano pago ativo (`customer_pro` ou `professional_plus`), há uma única recarga mensal de +3 por mês-calendário UTC, mesmo com os dois planos; a recarga só completa até 5 e o excedente é descartado, sem crédito pendente. O mesmo crédito é consumido por cotação (`service_request` direto/aberto) ou promoção publicada.
- **Sem cupons ou parceiros:** não existem `partner_coupon`, `benefit_campaigns`, `benefit_redemptions`, resgates de pontos por bens/serviços ou campanhas de benefícios de parceiros no MVP. Pontos servem para níveis e critérios de progresso, não têm valor financeiro e não podem ser transferidos, vendidos ou trocados por dinheiro.
- Gamificação não adiciona outro percentual numérico ao ranking: badges/níveis atuam como selo e desempate, enquanto o peso de plano é o multiplicador explícito de `+25%` documentado em `BR-RANKING-001`.

Pontos não têm validade financeira. Estornos podem tornar o saldo negativo apenas para refletir reversão, sem gerar cobrança. Regras carregam `rule_version`; alterações não são retroativas, salvo correção de abuso ou erro documentada.

### 12.3 Limites e direitos dos planos

| Recurso | `free` | `professional_plus` | `customer_pro` |
|---|---|---|---|
| Contratação e gestão essencial | Integral e gratuita | Integral e gratuita | Integral e gratuita |
| Fotos ativas de perfil de fornecedor | Até `5` | Até `30` | Não se aplica |
| Itens ativos de fornecedor | Até `20` | Até `100` | Não se aplica |
| Relatórios operacionais | Fora do MVP (decisão de 2026-12-17: não há relatórios no plano gratuito nem no Plus) | Fora do MVP | Fora do MVP |
| Apresentação orgânica | Padrão | Destaque visual no próprio perfil, `highlight_badge` elegível e prioridade limitada | Padrão |
| Pedidos abertos | Todos os elegíveis, após 6h quando houver prioritário | Todos os elegíveis imediatamente quando o plano estiver ativo | Todos os elegíveis, sem prioridade de fornecedor |
| Página pública e link | Não tem página pública para visitante | Página pública, SEO/link, mídia CDN e booking público | Não se aplica |
| Peso na busca | `1,00` (visível só logado) | `1,25` após filtros orgânicos | Não se aplica |
| Créditos de ação (cotações ou promoções) | 1 inicial permanente + 1 permanente por nível 2–5; sem cota mensal | Participa da recarga única de +3/mês-calendário UTC; teto 5 | Participa da recarga única de +3/mês-calendário UTC; teto 5, sem somar com `professional_plus` |
| Promoções profissionais | Permite publicar com créditos; até 5 ativas por perfil; mesmo tratamento na home | Permite publicar com créditos e recebe +3/mês; até 5 ativas; mesmo tratamento na home | Não se aplica ao perfil de cliente |
| Selo do cliente | Nenhum | Não se aplica | “Cliente Pro” apenas no perfil do cliente |

A antecedência de pedidos abertos é a única vantagem temporal do `professional_plus` nesse fluxo: não antecipa a exibição de propostas ao cliente, não reduz o prazo dos gratuitos enquanto o pedido estiver aberto e não garante contratação. Se não houver prioritário elegível, gratuitos recebem imediatamente. O plano profissional é concedido a um negócio específico (`business_id`), não a todos os negócios do mesmo usuário (exceto o `professional_multi`, que vale para até 3 negócios do dono); concessões manuais/promocionais ativas contam no MVP.

O saldo único de créditos de ação não altera busca, propostas, elegibilidade, agenda ou ranking. Free recebe 1 inicial e +1 por nível; qualquer plano pago ativo concede uma única recarga de +3 por mês-calendário UTC, limitada ao teto 5 e sem expiração individual; o teto descarta excedente e não há crédito pendente. O selo “Cliente Pro” indica apenas plano ativo no perfil do cliente: não é “Verificado”, não garante pagamento e não é exibido a profissionais antes do aceite. Promoções de perfis pagos e gratuitos têm o mesmo tratamento na home pública.

O peso de busca `+25%` multiplica o score orgânico de perfis Pro após filtros, não altera a ordem de propostas de orçamento e não garante o primeiro lugar. Gamificação entra como selo/desempate, sem segundo percentual oculto.

Os limites são configuração inicial de produto, não cobrança por item. Não há preço ou renovação automática no primeiro MVP: `subscription_source` admite `free_default`, `manual_grant` ou `promotional_grant`; `free_default` representa a linha de base gratuita atribuída automaticamente, sem cobrança. Toda concessão manual ou promocional tem `starts_at`, `ends_at` e `actor_id`. Preços e cobrança futura exigem nova decisão de produto. O saldo máximo é 5 créditos de ação; a recarga mensal é +3 enquanto houver plano pago ativo e não cria saldo acima de 5. O contador/barra exibe um único saldo `X/5`, sem separar permanentemente créditos de cotação e promoção.

## 13. Comportamento de WhatsApp e pagamento

### 13.1 Atalho externo sem falsa confirmação

O endereço segue o formato `https://wa.me/{phone_e164}?text={encoded_message}`. O telefone deve ser comercial e autorizado; o texto preenchido pode conter somente identificador público e resumo não sensível da contratação.

1. A contratação e seu estado são registrados na plataforma **antes** de oferecer a coordenação externa.
2. O toque abre o destino externo e registra, no máximo, `whatsapp_shortcut_opened`.
3. Abrir o atalho não prova que o usuário enviou a mensagem, que o destinatário a recebeu ou que houve leitura.
4. Não há alteração para `confirmed`, `completed`, `reported_paid` ou qualquer outro estado por causa do clique.
5. Se o atalho falhar, telefone e ações estruturadas continuam disponíveis conforme as permissões e a política de contato.
6. Não há importação de conversas, lista de contatos ou confirmações externas no MVP.

#### Contato direto no perfil e carrinho

- O perfil aprovado pode oferecer WhatsApp comercial sem exigir catálogo, orçamento ou pedido; o cliente inicia o contato e nenhum dado de cliente é exposto pela plataforma.
- O carrinho monta uma mensagem com nome do negócio, itens, opções, quantidades, observações, fulfillment, bairro quando necessário e preços somente quando conhecidos. Itens `from`, `range` ou `on_request` aparecem como “valor a confirmar”.
- Carrinhos longos podem exceder limites de URL: a interface deve oferecer copiar o pedido ou compartilhamento nativo, sem perder itens.
- O `cart_handoff` não cria pedido interno, não reserva estoque/capacidade e não ativa avaliação ou pontos. O estado interno só existe quando o cliente escolhe o pedido calculável.
- Após agendamento online já `confirmed`, o botão de WhatsApp apenas compartilha o resumo; não confirma envio/leitura nem substitui a notificação/estado da plataforma.
- A mensagem não inclui dados desnecessários; endereço completo, quando necessário, deve ser compartilhado com consentimento no contato com o negócio escolhido.

### 13.2 Pagamento sempre direto

| Valor técnico | Significado apresentado ao usuário |
|---|---|
| `pix` | Cliente e fornecedor trocam os dados e realizam Pix diretamente |
| `cash` | Pagamento em dinheiro diretamente ao fornecedor |
| `provider_card_machine` | Cartão aceito na maquininha do próprio fornecedor |
| `other_direct` | Outro método direto previamente combinado, sem processamento pela plataforma |

- Preço de catálogo, faixa ou “sob consulta” é referência pública; não é cobrança, garantia de preço final, receita ou confirmação de pagamento.
- A plataforma guarda `payment_method` e, se informado, `payment_status`, com ator e data. Não guarda instrumentos, chaves, comprovantes ou credenciais.
- `payment_status` admite `pending`, `reported_paid` e `reported_refunded`. A interface deve dizer quem informou e que o dado não foi verificado financeiramente.
- Valor, taxa e forma de pagamento são revistos antes da contratação; mudança posterior exige registro. Não há cobrança, divisão, repasse ou taxa transacional da plataforma.
- Estorno ou devolução é tratado diretamente entre as partes. Suporte registra disputa e decisões operacionais, sem movimentar dinheiro.
- Concluir um serviço e informar pagamento são ações independentes; nenhuma comprova a outra automaticamente.

## 14. Matriz de eventos de notificação

### 14.1 Política de entrega

- Eventos marcados como críticos usam `push` **e** `email` quando ambos os contatos estiverem verificados e disponíveis. Se houver apenas um, ele é usado e a ausência do outro fica observável.
- Falha de canal não bloqueia agendamento, orçamento, pedido, cancelamento ou rastreamento. A tela da contratação é a fonte consultável do estado atual.
- Eventos críticos têm até 5 tentativas em 30 minutos; não críticos, até 3 em 15 minutos. Repetição respeita a mesma identidade de evento e não duplica avisos já aceitos.
- `appointment.reminder` é essencial transacional configurável, não crítico (`is_critical=false`) e não exige consentimento de marketing. Seus destinatários, canais, offsets, horário silencioso, deduplicação, cancelamento, substituição e validação de obsolescência seguem integralmente `FR-NOTIFICATION-009` a `FR-NOTIFICATION-015`; avisos críticos de mudança de estado permanecem separados e inalterados.
- Avisos imediatos de segurança, cancelamento e rastreamento não aguardam horário comercial. Benefícios respeitam preferências e faixa local configurada.
- Oportunidades de orçamento são transacionais por categoria, respeitam opt-out e preferências de canal, mas permanecem sempre na caixa interna. Push/e-mail podem ser agrupados sob volume; a oportunidade não pode desaparecer nem ser omitida de um profissional elegível.
- A onda padrão de pedido aberto usa job durável para `created_at + 6h`; o worker revalida pedido aberto, ausência de aceite, categoria e preferência antes de enviar e descarta jobs obsoletos. Se não houver `professional_plus` elegível, a onda padrão usa `t0`.
- A arquitetura local usa `inline_adapter` para execução imediata, preservando o mesmo contrato visível ao usuário sem reproduzir semântica distribuída. Para a liberação do `MVP`, produção deve usar `queue_adapter` com Redis/BullMQ real, tentativas, idempotência, isolamento de falhas e inspeção operacional; CI, staging e produção validam filas reais, sem alterar esta matriz.

### 14.2 Eventos

| Evento técnico | Disparo | Destinatário | `push` | `email` | Criticidade |
|---|---|---|---|---|---|
| `appointment.requested` | Agendamento enviado | Fornecedor | Sim | Sim | Crítica |
| `appointment.confirmed` | Fornecedor confirmou | Cliente e equipe afetada | Sim | Sim | Crítica |
| `appointment.rejected` | Fornecedor recusou | Cliente | Sim | Sim | Crítica |
| `appointment.rescheduled` | Reagendamento aceito | Ambas as partes | Sim | Sim | Crítica |
| `appointment.cancelled` | Cancelamento efetivado | Outra parte e equipe afetada | Sim | Sim | Crítica |
| `appointment.reminder` | Antecedência configurada ou `immediate` elegível | Cliente, staff atribuído e fallback operacional elegível | 24h e 1h conforme preferências; 1h prioritário | 24h conforme preferências; 1h opcional | Essencial transacional configurável; `is_critical=false` |
| `appointment.completed` | Conclusão registrada | Cliente | Sim | Opcional | Não crítica |
| `quote_request.submitted` | Solicitação direta enviada | Fornecedor escolhido | Sim | Sim | Crítica |
| `quote_request.invited` | Oportunidade aberta disponível na onda `priority` ou `standard` | Negócio elegível autorizado a orçar | Sim, conforme preferência | Sim, conforme preferência | Essencial transacional configurável; `is_critical=false` |
| `quote_request.quoted` | Nova proposta enviada | Cliente | Sim | Sim | Crítica |
| `quote_request.accepted` | Proposta escolhida | Profissional escolhido e cliente | Sim | Sim | Crítica |
| `quote_request.declined` | Recusa de solicitação direta | Outra parte | Sim | Sim | Crítica |
| `quote_request.closed` | Pedido aceito em outro orçamento ou cancelado | Profissionais não escolhidos que enviaram orçamento | Não | Não | In-app; não crítica |
| `quote_request.expired` | Validade de 48h encerrada | Cliente e participantes do pedido aberto | Sim | Opcional | Não crítica |
| `order.submitted` | Pedido enviado | Fornecedor | Sim | Sim | Crítica |
| `order.confirmed` | Pedido confirmado | Cliente | Sim | Sim | Crítica |
| `order.rejected` | Pedido rejeitado | Cliente | Sim | Sim | Crítica |
| `order.ready` | Retirada ou expedição preparada | Cliente | Sim | Sim | Crítica |
| `order.out_for_delivery` | Entrega iniciada | Cliente | Sim | Sim | Crítica |
| `order.completed` | Pedido concluído | Cliente e fornecedor | Sim | Opcional | Não crítica |
| `order.cancelled` | Pedido cancelado | Outra parte | Sim | Sim | Crítica |
| `tracking.started` | `on_the_way` com consentimento | Cliente | Sim | Sim | Crítica |
| `tracking.arrived` | Chegada informada | Cliente | Sim | Opcional | Essencial |
| `tracking.ended` | Sessão encerrada | Cliente e fornecedor | Sim | Opcional | Não crítica |
| `claim.approved` | Reivindicação aprovada | Solicitante | Sim | Sim | Crítica |
| `claim.rejected` | Reivindicação rejeitada | Solicitante | Sim | Sim | Crítica |
| `claim.verification_requested` | OTP solicitado | Destino verificável escolhido | Não | Só se for o canal escolhido | Segurança; OTP não é duplicado |
| `review.received` | Avaliação publicada | Fornecedor | Sim | Opcional | Não crítica |
| `review.moderation_updated` | Conteúdo ocultado ou restaurado | Autor e denunciante quando cabível | Sim | Sim | Essencial |
| `subscription.entitlement_changed` | Direito iniciado, alterado ou expirado | Titular | Sim | Sim | Crítica |
| `privacy.opt_out_completed` | Oposição atendida | Solicitante | Se houver conta | Sim | Essencial |
| `security.suspicious_activity` | Risco de conta ou reivindicação | Titular e operação restrita | Sim | Sim | Segurança |

Cada notificação contém apenas o mínimo necessário. Nenhum evento inclui OTP fora do canal próprio, endereço detalhado em tela bloqueada, coordenadas no corpo da mensagem, dados de pagamento.

Em `quote_request.invited`, o título da notificação não inclui nome, contato, endereço ou descrição livre do cliente; informa somente categoria e que há uma oportunidade disponível. Os destinatários são membros autorizados a responder orçamento no negócio elegível. Recusa individual gera estado no convite e não dispara `quote_request.declined` ao cliente; esse evento permanece específico do modo direto.

## 15. Requisitos não funcionais

### 15.1 Segurança

| ID | Requisito | Versão |
|---|---|---|
| `NFR-SECURITY-001` | Usar transporte criptografado em todos os ambientes não locais, criptografia de dados e segredos em repouso e gestão de segredos fora do código. | `MVP` |
| `NFR-SECURITY-002` | Aplicar autorização no servidor por objeto, ação, cidade e `provider_id`; identificadores fornecidos pelo cliente nunca bastam para autorizar acesso. | `MVP` |
| `NFR-SECURITY-003` | Exigir autenticação reforçada para funções administrativas, sessões com expiração e revogação de credenciais comprometidas. | `MVP` |
| `NFR-SECURITY-004` | Gerar OTP com fonte criptograficamente segura, hash com sal e comparação em tempo constante; códigos são de uso único, expiram e nunca aparecem em logs ou analítica. | `MVP` |
| `NFR-SECURITY-005` | Aplicar limites por destino, conta, dispositivo e rede em autenticação, reivindicação, mídia e ações comerciais, com respostas que não enumerem contatos. | `MVP` |
| `NFR-SECURITY-006` | Validar tipo, tamanho e conteúdo de arquivos, isolar armazenamento, verificar código malicioso e remover metadados de localização das fotos por padrão. | `MVP` |
| `NFR-SECURITY-007` | Prevenir injeção, execução de conteúdo enviado, falsificação de requisição e exposição de dados entre usuários; realizar revisão de segurança antes do piloto. | `MVP` |
| `NFR-SECURITY-008` | Manter auditoria imutável de ações privilegiadas, reivindicações, acessos a localização, reversões, concessões de planos e ajustes de créditos de ação, sem segredos nos registros. | `MVP` |
| `NFR-SECURITY-009` | Restringir exportações e dados de suporte por finalidade e prazo; acesso a mídia e localização usa autorização de curta duração. | `MVP` |

### 15.2 LGPD e privacidade

| ID | Requisito | Versão |
|---|---|---|
| `NFR-LGPD-001` | Documentar controlador, operadores, finalidade e base legal por tratamento antes de importar dados reais; disponibilidade pública não substitui essa análise. | `MVP` |
| `NFR-LGPD-002` | Exibir aviso de privacidade compreensível e, para cada perfil importado, origem, data, finalidade e canais de correção e oposição. | `MVP` |
| `NFR-LGPD-003` | Tratar dados de profissionais individuais com o mesmo cuidado dos demais dados pessoais, mesmo quando usados em contexto comercial; coletar somente o necessário. | `MVP` |
| `NFR-LGPD-004` | Registrar consentimento granular para localização e comunicações opcionais; revogar deve ser tão simples quanto consentir e interromper novas coletas. | `MVP` |
| `NFR-LGPD-005` | Oferecer confirmação, acesso, correção, portabilidade quando aplicável, informação sobre compartilhamento, oposição e eliminação, com autenticação proporcional ao risco. | `MVP` |
| `NFR-LGPD-006` | Não vender, alugar ou compartilhar dados para publicidade, não usar rastreadores entre contextos e não tomar decisões automatizadas com efeito relevante sem revisão e informação. | `MVP` |
| `NFR-LGPD-007` | Aplicar privacidade por padrão: perfis e contatos pessoais restritos, endereço detalhado só entre partes, localização desativada e analítica não essencial dependente da base adequada. | `MVP` |
| `NFR-LGPD-008` | Manter procedimento de incidente com contenção, avaliação, registro e comunicação aos titulares e à autoridade quando legalmente exigido. | `MVP` |

#### Retenção mínima de produto

Os prazos são limites padrão, não autorização para conservar tudo até o fim. Exceções legais ou de disputa devem ter fundamento, responsável, escopo e `retention_until`, com acesso restrito e revisão periódica.

| Categoria | Limite padrão após o evento de referência |
|---|---|
| Pontos precisos de `tracking_session` | Exclusão em até 24 horas após `arrived`, `completed`, `cancelled` ou `expired` |
| Metadados de rastreamento sem coordenadas | Exclusão em até 90 dias após o estado terminal |
| Desafios OTP e tentativas detalhadas | Invalidação no prazo e exclusão dos artefatos em até 30 dias; métricas agregadas podem permanecer sem código |
| Mídia de solicitação sem contratação aceita | Exclusão em até 90 dias após encerramento, salvo disputa documentada |
| Mídia de contratação concluída | Exclusão em até 90 dias após conclusão, salvo necessidade legal ou disputa documentada |
| Conteúdo de notificações | Exclusão em até 90 dias; logs técnicos minimizados em até 180 dias |
| Perfil `unclaimed` | Revalidação em até 180 dias; remoção se desatualizado, sem base ou sem necessidade |
| Registro de `opt_out` | Supressão mínima, preferencialmente derivada e com acesso restrito, apenas pelo tempo necessário para evitar reimportação |
| Conta e contratações | Retenção definida por finalidade e obrigação legal antes do piloto; após pedido válido de eliminação, remover ou anonimizar em até 30 dias o que não tiver fundamento de retenção |

Antes do piloto, uma matriz de retenção validada juridicamente deve cobrir todas as categorias restantes. Nenhuma categoria pode ter retenção indefinida por padrão.

### 15.3 Acessibilidade e experiência

| ID | Requisito | Versão |
|---|---|---|
| `NFR-A11Y-001` | Atender WCAG 2.2 nível AA nas jornadas essenciais, incluindo teclado, leitor de tela, ampliação, orientação e reorganização do conteúdo em telas móveis. | `MVP` |
| `NFR-A11Y-002` | Garantir contraste, foco visível, áreas de toque adequadas, rótulos, instruções e erros associados aos campos; não depender só de cor, ícone ou som. | `MVP` |
| `NFR-A11Y-003` | Usar linguagem clara para preço, validade, cancelamento, pagamento informado, origem do perfil e limitações do rastreamento. | `MVP` |
| `NFR-A11Y-004` | Manter descrição textual obrigatória no pedido e texto alternativo em imagens informativas; estados e selos devem ter equivalente textual. | `MVP` |
| `NFR-A11Y-005` | Permitir uso sem localização precisa, reduzir movimento quando solicitado e tornar espera, desatualização e falha de rede compreensíveis. | `MVP` |

### 15.4 Desempenho, disponibilidade e confiabilidade

| ID | Requisito | Versão |
|---|---|---|
| `NFR-PERFORMANCE-001` | Em celular intermediário e rede móvel comum, atingir no percentil 75 `LCP <= 2.5s`, `INP <= 200ms` e `CLS <= 0.1` nas páginas de descoberta, perfil e contratação. | `MVP` |
| `NFR-PERFORMANCE-002` | Sob carga esperada do piloto, manter percentil 95 de leitura em até `500ms` e escrita em até `800ms`, excluindo espera externa identificada e medindo no servidor. | `MVP` |
| `NFR-PERFORMANCE-003` | Em condições normais, buscar atualização de localização a cada 30 segundos e permitir consulta autenticada sem prometer precisão contínua; após 120 segundos, mostrar desatualização. | `MVP` |
| `NFR-PERFORMANCE-004` | Otimizar imagens, paginar catálogo e histórico e evitar que mídia ou consulta de localização degrade as jornadas essenciais. | `MVP` |
| `NFR-RELIABILITY-001` | Tornar agendamento, aceite, pedido, reivindicação, notificação e pontos idempotentes; duas ações simultâneas não podem duplicar reserva, contratação ou crédito. | `MVP` |
| `NFR-RELIABILITY-002` | Após confirmação persistente, não perder contratação ou transição; manter cópias de segurança, restauração testada e objetivo de disponibilidade mensal de `99.5%`, excluída manutenção comunicada. | `MVP` |
| `NFR-RELIABILITY-003` | Falha de push, e-mail, WhatsApp ou localização deve degradar somente o canal afetado, preservando acesso ao estado e às ações essenciais. | `MVP` |

### 15.5 Observabilidade e operação

| ID | Requisito | Versão |
|---|---|---|
| `NFR-OBSERVABILITY-001` | Emitir logs estruturados com `correlation_id`, `city_id`, operação e resultado, sem OTP, tokens, conteúdo livre, coordenadas ou dados de pagamento. | `MVP` |
| `NFR-OBSERVABILITY-002` | Medir latência, erros, conflitos de agenda, falhas de notificação, reprocessamentos, acessos restritos e atraso de localização, com alertas acionáveis. | `MVP` |
| `NFR-OBSERVABILITY-003` | Manter rastreabilidade entre evento comercial, transição e notificação sem registrar conteúdo externo; possibilitar diagnóstico por identificador público. | `MVP` |
| `NFR-OBSERVABILITY-004` | Definir procedimentos para indisponibilidade, fila acumulada, abuso de OTP, incidente de privacidade e correção de estado antes da abertura pública. | `MVP` |
| `NFR-OBSERVABILITY-005` | Disponibilizar visão operacional por cidade e fluxo, com dados mínimos e agregados; acesso individual exige finalidade e auditoria. | `MVP` |

## 16. Analítica sem rastreamento invasivo

### 16.1 Princípios

1. Métricas comerciais devem derivar primeiro de registros operacionais necessários, com agregação sempre que possível. Analítica não essencial respeita a base legal e a escolha do usuário.
2. Propriedades comuns limitam-se a `event_id`, `occurred_at`, `city_id`, `catalog_type`, `anonymous_session_id` rotativo quando não autenticado e `user_id` pseudônimo somente quando necessário.
3. Não coletar texto livre de pesquisa ou solicitação, telefone, e-mail, conteúdo de mensagens, imagem, contatos, coordenadas, endereço completo, OTP, dado de cartão ou comprovante.
4. Não usar gravação de sessão, impressão digital do dispositivo, rastreamento entre aplicações ou sites, nem enriquecimento com bases de terceiros.
5. Eventos têm finalidade, responsável e retenção documentados. Relatórios usam agregação e limites mínimos de grupo quando houver risco de reidentificação.
6. `anonymous_session_id` não deve virar identificador permanente; `opt_out` interrompe coleta não essencial futura, sem impedir o serviço.

### 16.2 Eventos permitidos

| Evento técnico | Quando ocorre | Propriedades específicas | Finalidade |
|---|---|---|---|
| `city_selected` | Cidade escolhida | `selection_method` | Medir uso por cidade |
| `search_submitted` | Busca executada | `category_id`, `result_count_bucket` | Avaliar descoberta sem guardar texto livre |
| `provider_viewed` | Perfil aberto | `provider_id`, `claim_state` | Entender interesse e qualidade da oferta |
| `catalog_item_viewed` | Item aberto | `catalog_item_id`, `catalog_type` | Avaliar clareza do catálogo |
| `booking_submitted` | Agendamento persistido | `appointment_id`, `provider_id` | Funil agendado |
| `booking_confirmed` | Confirmação persistida | `appointment_id`, `response_time_bucket` | Resposta do fornecedor |
| `quote_request_submitted` | Solicitação persistida | `quote_request_id`, `has_photo` | Funil de orçamento, sem mídia ou texto |
| `promotion_published` | Promoção publicada | `promotion_id`, `promotion_kind`, `city_id` | Funil de promoções, sem expor título/descrição |
| `quote_submitted` | Proposta persistida | `quote_request_id`, `response_time_bucket` | Tempo de resposta |
| `quote_accepted` | Aceite persistido | `quote_request_id`, `quote_version_id` | Conversão real em contratação |
| `order_submitted` | Pedido persistido | `order_id`, `fulfillment_type`, `item_count_bucket` | Funil de produtos |
| `order_confirmed` | Pedido confirmado | `order_id`, `response_time_bucket` | Resposta e disponibilidade |
| `engagement_completed` | Qualquer conclusão válida | `engagement_id`, `catalog_type`, `completion_actor_role` | Métrica principal |
| `engagement_cancelled` | Cancelamento persistido | `engagement_id`, `catalog_type`, `cancel_reason_code`, `actor_role` | Identificar fricção, sem motivo em texto livre |
| `whatsapp_shortcut_opened` | Atalho acionado | `engagement_id`, `surface` | Medir somente clique, nunca envio ou entrega |
| `claim_started` | Reivindicação iniciada | `claim_id`, `verification_method` | Funil de apropriação do perfil |
| `claim_approved` | Reivindicação aprovada | `claim_id`, `verification_method`, `elapsed_time_bucket` | Ativação de oferta |
| `opt_out_requested` | Oposição registrada | `request_id`, `source_type` | Atendimento de direitos |
| `tracking_started` | Sessão autorizada iniciada | `tracking_session_id`, `consent_version` | Adoção e conformidade |
| `tracking_ended` | Sessão terminada | `tracking_session_id`, `end_reason`, `duration_bucket` | Confiabilidade sem coordenadas |
| `review_submitted` | Avaliação elegível enviada | `review_id`, `rating` | Cobertura e qualidade |
| `review_reported` | Denúncia enviada | `review_id`, `report_reason_code` | Risco de conteúdo |
| `points_awarded` | Lançamento válido criado | `event_type`, `points_bucket`, `rule_version` | Eficácia e abuso, sem duplicar origem |
| `subscription_entitlement_changed` | Direito alterado | `plan_id`, `change_type`, `subscription_source` | Operação dos planos |
| `notification_failed` | Tentativa falhou | `event_type`, `channel`, `error_category`, `attempt_number` | Confiabilidade, sem destinatário ou conteúdo |

Eventos de segurança e registros legais seguem finalidade própria e não são reaproveitados para perfil de comportamento. Qualquer novo evento exige revisão de minimização antes de entrar em produção.

## 17. MVP e versões posteriores

| Capacidade | `MVP` | `R1+` |
|---|---|---|
| Região | Operação pública em Socorro-SP; modelo e testes com isolamento por cidade | Ativação gradual de novas cidades após critérios operacionais |
| Site institucional | `apps/site` Next.js independente em `/`, static-first, institucional, acessível e com CTAs para web/mobile/profissionais, sem ads ou dados privilegiados | Evolução editorial e de aquisição orgânica sem métricas, depoimentos ou parceiros fabricados |
| Web e mobile | `apps/web` como versão web responsiva das jornadas centrais e `apps/mobile` Expo, com paridade funcional essencial e exceções de push, localização, sessão e upload; `apps/admin` separado e restrito | Novas capacidades somente com paridade ou exceção de plataforma explicitamente revista |
| Catálogo | Perfil com ou sem itens, itens únicos com ação de horário, orçamento ou pedido, e preços de referência `fixed`/`from`/`range`/`on_request` | Modelos avançados de preço e novas formas de catálogo somente após validação |
| Produtos e carrinho | Carrinho de fornecedor único com WhatsApp como finalização principal; pedido interno opcional quando todos os itens têm preço efetivo calculável | Recursos avançados de carrinho, estoque ou promoções de terceiros somente com requisitos próprios |
| Agenda profissional | Dia/semana/mês, escopos/filtros, bloqueios, gestão de staff, booking online `confirmed` imediato, limites 1 por profissional/3 global, cancelar/rebook e share WhatsApp; Google/Apple Calendar fora do `MVP` | Confirmação instantânea configurável/manual e sincronização externa após requisitos próprios |
| Mídia | Spaces privado, upload direto, WebP/fallback, Sharp, variantes, EXIF removido, URL assinada, CDN público só Pro e retenção | Codecs/formatos adicionais e otimização de vídeo após validação |
| Perfil público e busca | Página/link/SEO Pro, unclaimed mínimo, gratuito só logado, ranking orgânico + peso +25%, avaliações bayesianas parciais | Personalização e novos sinais de ranking somente com revisão de privacidade/fairness |
| Localização | Bairros/centroides, CEP/GPS/pin, precisão, Haversine e cobertura raio/município sem API paga obrigatória | PostGIS/rotas/ETA ou mapas avançados se métricas justificarem |
| Orçamento | Modo direto a um fornecedor e pedido aberto por categoria com todos os elegíveis, 48h, múltiplos orçamentos e ondas `professional_plus` imediata/gratuita em 6h; créditos de ação com contador/barra único `X/5` | Matching avançado e automações adicionais somente após medir spam, resposta e qualidade |
| Promoções profissionais | Promoções de item ou customizadas na home pública; 7/30 dias; até 5 ativas por perfil; sem aprovação prévia/push/patrocínio; pagos e gratuitos no mesmo tratamento | Formatos ou automações promocionais adicionais após métricas e revisão de publicidade |
| Coordenação | Estados estruturados, push, e-mail, WhatsApp comercial direto no perfil e `cart_handoff` estruturado | Melhorias estruturadas baseadas em pesquisa; sem presumir leitura externa |
| Pagamento local | `direct_payment_method` com `pix`, `cash`, `provider_card_machine` ou `other_direct` (outro método direto previamente combinado); apenas método e declaração, sem processamento ou intermediação | Qualquer mudança exige novo PRD, análise legal e de risco; não é evolução automática |
| Notificações | Comportamento, deduplicação, tentativas, `inline_adapter` local e `queue_adapter` de produção com Redis/BullMQ real, idempotência, isolamento de falhas e inspeção; lembretes de 24h/1h com fallback, `immediate`, horário silencioso e cancelamento/substituição conforme `FR-NOTIFICATION-009`–`015` | Somente otimizações de escala e operação justificadas por medições |
| Rastreamento | Ativação por `on_the_way`, consentimento, pontos periódicos e consulta autenticada | WebSockets apenas se métricas justificarem |
| Reputação | Avaliação pós-conclusão, denúncia, moderação e agregados | Resposta pública do fornecedor e recursos adicionais, se validados |
| Gamificação | Pontos, níveis, selos, +1 crédito permanente de ação por nível 2–5 e livro-razão idempotente; sem cupons ou benefícios de parceiros | Novas campanhas de gamificação não financeiras, após revisão antiabuso |
| Planos | `free`, concessão manual/promocional de `professional_plus` e `customer_pro`, sem cobrança automática; qualquer plano pago ativo adiciona uma única recarga de +3 créditos de ação/mês, teto 5; `customer_pro` tem selo no perfil; `professional_plus` inclui página pública, mídia CDN, peso +25% e prioridade de oportunidade em 6h | Cobrança automática somente de assinatura, após requisitos próprios |
| Operação | Suporte, moderação, reivindicação, planos, créditos e promoções com processos manuais auditáveis | Automação apenas de tarefas repetitivas e mensuradas |

Critérios para ativar nova cidade: responsável operacional, categorias e área configuradas, fornecedores iniciais verificados, suporte e moderação disponíveis, avisos locais revisados, métricas isoladas e ausência de incidentes críticos abertos no piloto de expansão.

## 18. Dependências e riscos

### 18.1 Dependências para uma futura implementação

| ID | Dependência | Condição necessária |
|---|---|---|
| `DEP-LEGAL-001` | Revisão jurídica e de privacidade | Bases legais, avisos, contratos, retenção e tratamento de dados públicos aprovados antes de dados reais |
| `DEP-DATA-001` | Fontes comerciais públicas | Origem registrável, atualização, correção e mecanismo de supressão por `opt_out` |
| `DEP-OPS-001` | Operação local em Socorro-SP | Responsáveis por fornecedores, suporte, reivindicações manuais e moderação |
| `DEP-COMMS-001` | Canais de push, e-mail e WhatsApp para OTP | E-mail pela Brevo e WhatsApp pela Cloud API da Meta, sem SMS ([ADR 0017](docs/adr/0017-brevo-and-whatsapp-cloud-api-without-sms.md)); push ainda sem fornecedor; falha isolada dos fluxos principais |
| `DEP-LOCATION-001` | Localização e representação geográfica | Permissões, limites de precisão, alternativa sem mapa e retenção validadas |
| `DEP-VERIFICATION-001` | Evidências de vínculo e CNPJ | Critérios manuais, proteção de documentos e revisores treinados |
| `DEP-DOCS-001` | Detalhamento técnico | [ARCHITECTURE.md](ARCHITECTURE.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) e [docs/ROADMAP.md](docs/ROADMAP.md) devem preservar os IDs e comportamentos deste PRD |

Preços futuros de assinatura, identidade visual final, fornecedores técnicos e datas de expansão permanecem em aberto e não bloqueiam a definição deste MVP. Nenhum desses itens deve ser presumido como já decidido.

### 18.2 Riscos e respostas

| ID | Risco | Probabilidade | Impacto | Mitigação e sinal de alerta |
|---|---|---|---|---|
| `RISK-ADOPTION-001` | Oferta insuficiente ou fornecedores que não respondem | `high` | Alto | Ativação por categorias prioritárias, gestão assistida e monitoramento de `response_rate`; não abrir cidade sem oferta mínima |
| `RISK-DATA-001` | Perfil público desatualizado ou importado indevidamente | `high` | Alto | Origem visível, revalidação em 180 dias, correção e `opt_out`; aumento de reclamações exige pausar importação da fonte |
| `RISK-CLAIM-001` | Reivindicação por pessoa não autorizada | `medium` | Alto | OTP limitado, verificação de correspondência, revisão manual e auditoria; conflito suspende novo vínculo |
| `RISK-STATUS-001` | Coordenação externa deixar estados desatualizados | `high` | Médio | Lembretes, ações simples e histórico interno; divergência reduz elegibilidade até correção, sem presumir mensagem externa |
| `RISK-PAYMENT-001` | Disputa ou interpretação de que a plataforma recebeu valor | `medium` | Alto | Textos explícitos, `reported_by`, ausência de instrumentos financeiros e suporte sem movimentação de dinheiro |
| `RISK-TRACKING-001` | Coleta excessiva, acesso indevido ou precisão equivocada | `medium` | Muito alto | Consentimento por sessão, autorização por recurso, expiração, retenção curta e auditoria; incidente desativa o recurso por cidade |
| `RISK-TRACKING-002` | Rede, bateria ou permissão prejudicar acompanhamento | `high` | Médio | Atualização periódica, indicação de dado antigo e conclusão manual; não usar GPS como prova única |
| `RISK-NOTIFICATION-001` | Canal externo falhar ou duplicar aviso | `medium` | Alto | Caixa interna sempre, push quando houver aparelho, deduplicação, tentativas limitadas, alertas e tela consultável |
| `RISK-FRAUD-001` | Avaliações, conclusões ou pontos fraudulentos | `high` | Alto | Origem real obrigatória, limites, idempotência, estorno e moderação; padrões anômalos bloqueiam novos créditos para revisão |
| `RISK-RANKING-001` | Selos de plano/gamificação prejudicarem relevância ou parecerem publicidade | `medium` | Alto | Pesos transparentes, filtros primeiro, selo explicado e ausência de espaço patrocinado; queda de conclusão por posição exige revisão |
| `RISK-QUOTA-001` | Créditos de ação acumularem acima de 5, serem consumidos duas vezes ou gerarem spam | `high` | Alto | Saldo único com teto 5, recarga mensal única de +3 sem somar planos, descarte de excedente, consumo atômico/idempotente por cotação ou promoção, locks e testes de concorrência; sem alteração de ranking |
| `RISK-PROMOTION-001` | Promoções saturarem a home, parecerem anúncio pago ou exporem perfil gratuito além do permitido | `medium` | Alto | Seção própria identificada como “Promoção”, limite de 5 ativas/perfil, duração 7/30 dias, mesmo tratamento pago/gratuito, ordenação orgânica sem boost, card público limitado com login para perfil completo/contato e moderação posterior |
| `RISK-SCOPE-001` | Escopo técnico crescer antes da validação | `high` | Médio | Preservar três fluxos simples, consulta autenticada, processos manuais e ausência de pagamento intermediado no MVP |
| `RISK-PRIVACY-001` | Analítica ou suporte expor dados pessoais | `medium` | Muito alto | Propriedades permitidas, logs minimizados, acesso excepcional e revisão de novos eventos |
| `RISK-OPPORTUNITY-001` | Pedido aberto gerar excesso de convites, fadiga e respostas de baixa qualidade | `high` | Alto | Matching estrito por serviço/categoria/área, opt-out por categoria, caixa interna, agrupamento de canais e monitoramento de `opportunity_response_rate`; pausar categoria se spam aumentar |
| `RISK-OPPORTUNITY-002` | Prioridade paga ser percebida como leilão ou ranking de profissionais | `medium` | Alto | Regra pública de 6h, somente temporal, sem alterar ordem de propostas/aceite; gratuitos mantêm acesso enquanto o pedido estiver aberto e fallback imediato sem prioritário |
| `RISK-PRIVACY-002` | Descrição, anexos ou DTO expor identidade/endereço antes da escolha | `medium` | Muito alto | Projeções separadas inicial/protegida, iniciais/bairro, mídia oculta, aviso contra dados pessoais no texto, testes de autorização e revogação após aceite |
| `RISK-PRICE-001` | Preço de referência ser interpretado como cobrança garantida ou valor final | `medium` | Alto | Rotular fixo, a partir de, faixa e sob consulta; explicar pagamento externo; preservar snapshot; nunca converter ausência em zero |
| `RISK-CART-001` | Mensagem do carrinho exceder URL, vazar dados ou ser interpretada como pedido confirmado | `high` | Alto | Copiar pedido como fallback, conteúdo mínimo, sem confirmação automática, sem reserva/review/pontos; teste de limites e conteúdo |
| `RISK-CATALOG-001` | Perfil sem catálogo ser tratado como incompleto ou gerar leads irrelevantes | `medium` | Médio | Categorias de orçamento explícitas, CTA de WhatsApp, matching por área/categoria, estados vazios honestos e monitoramento de `quote_opportunity_response_rate` |
| `RISK-MEDIA-001` | Mídia privada/Exif vazar, ficar pública após expiração ou consumir storage sem limite | `medium` | Muito alto | Prefixos privados/assinados, remoção EXIF, processamento server-side, quotas, purge CDN/objetos, lifecycle e testes de autorização |
| `RISK-RANKING-002` | Peso pago ou avaliações distorcerem descoberta e prejudicarem novos profissionais | `medium` | Alto | Pesos transparentes e configuráveis, filtros primeiro, bônus +25 limitado, Bayesian prior neutro e selo explícito |
| `RISK-BOOKING-002` | Cliente bloquear agenda com reservas instantâneas ou acumular no-show | `medium` | Alto | Limite 1 por profissional/3 global com `ends_at > now`, cancelar/rebook, rate limits, cooldown e bloqueio pelo profissional |
| `RISK-LOCATION-002` | Distância imprecisa ou coordenada exata expor cliente/profissional | `medium` | Muito alto | Fonte/precisão explícitas, `neighborhood_only`, faixas/buckets, endereço privado, pino nunca público e revalidação pós-aceite |

## 19. Critérios de aceite da primeira versão utilizável

Estes critérios são **condições futuras de aceite**, não uma declaração de prontidão atual. A primeira versão só pode ser aberta ao piloto quando todos os itens `MVP` aplicáveis tiverem evidência de teste e os incidentes críticos estiverem resolvidos.

| ID | Critério verificável | Requisitos principais |
|---|---|---|
| `AC-MVP-001` | Socorro-SP está configurada como cidade ativa; uma segunda cidade de teste demonstra isolamento de catálogo e contratações sem ramificar a aplicação. Nenhum dado cruza cidades indevidamente. | `FR-CATALOG-001`, `FR-ADMIN-001` |
| `AC-MVP-002` | Um cliente conclui o fluxo de serviço agendado com duração, equipe, preço, cancelamento e pagamento direto. Dois pedidos simultâneos para o mesmo recurso não geram dupla reserva. | `FR-BOOKING-001` a `FR-BOOKING-007` |
| `AC-MVP-003` | Um cliente envia descrição com e sem mídia, recebe proposta versionada e aceita uma versão; recusa, cancelamento, validade, início e conclusão seguem a máquina de estado. | `FR-REQUEST-001` a `FR-REQUEST-006` |
| `AC-MVP-004` | Um carrinho de fornecedor único gera o handoff no WhatsApp com itens e quantidades; quando todos os itens têm preço fixo, o pedido interno valida preço e data e conclui sem pagamento processado pela plataforma. | `FR-ORDER-001` a `FR-ORDER-010` |
| `AC-MVP-005` | Perfil `unclaimed` mostra origem e permite correção e oposição. Reivindicações por WhatsApp e e-mail corporativo são testadas, além da revisão manual com CNPJ e evidência complementar. | `FR-CLAIM-001` a `FR-CLAIM-004`, `FR-CLAIM-008` a `FR-CLAIM-010` |
| `AC-MVP-006` | OTP não aparece em texto puro, expira em 10 minutos, não pode ser reutilizado e bloqueia a sexta tentativa; limites de envio por destino, conta, dispositivo e rede são demonstrados sem enumeração de contato. | `FR-CLAIM-005` a `FR-CLAIM-007`, `NFR-SECURITY-004`, `NFR-SECURITY-005` |
| `AC-MVP-007` | Um pedido de `opt_out` despublica o perfil em até 2 dias úteis e impede reimportação; solicitação de acesso, correção ou eliminação é atendida com trilha e minimização. | `FR-CLAIM-003`, `FR-ADMIN-010`, `NFR-LGPD-001` a `NFR-LGPD-008` |
| `AC-MVP-008` | Os quatro métodos diretos podem ser registrados sem dados financeiros sensíveis. Não há gateway, divisão, custódia, repasse ou taxa; `reported_paid` identifica o declarante e não é exibido como verificação. | `FR-PAYMENT-001` a `FR-PAYMENT-005` |
| `AC-MVP-009` | Abrir `wa.me` gera no máximo evento de clique e não muda contratação nem indica envio, entrega ou leitura. Confirmar, cancelar e atualizar continuam disponíveis sem WhatsApp. | `FR-CONTACT-001` a `FR-CONTACT-004` |
| `AC-MVP-010` | Eventos críticos ficam na caixa interna e disparam push quando há aparelho; falha temporária é repetida sem duplicar, esgotamento gera alerta e o usuário consulta o estado atual mesmo sem push. | `FR-NOTIFICATION-001` a `FR-NOTIFICATION-008` |
| `AC-MVP-011` | Antes de `on_the_way` não existe ponto de localização. Sem consentimento ou autorização o acesso é negado; a consulta periódica mostra atualização e dado antigo corretamente. | `FR-TRACKING-001` a `FR-TRACKING-005` |
| `AC-MVP-012` | Chegada, conclusão, cancelamento, revogação do consentimento e expiração impedem novos pontos; teste de retenção elimina coordenadas em 24 horas e metadados em 90 dias, e acesso excepcional do suporte fica auditado. | `FR-TRACKING-006` a `FR-TRACKING-009`, `FR-ADMIN-009` |
| `AC-MVP-013` | Apenas contratação real `completed` aceita uma avaliação de 1 a 5 em estrelas, sem comentário; cancelados e contatos externos são rejeitados. Denúncia, ocultação, recurso, restauração e agregados são testados. | `FR-REVIEW-001` a `FR-REVIEW-008` |
| `AC-MVP-014` | Reprocessar o mesmo evento não duplica pontos; reversão cria estorno e não apaga o livro-razão. Recorrência, avaliação, pontualidade e perfil completo respeitam limites, e cada nível concede +1 crédito permanente de ação uma única vez, sem cupons ou resgate de pontos por bens/serviços. | `FR-GAMIFICATION-001` a `FR-GAMIFICATION-008` |
| `AC-MVP-015` | O plano gratuito executa todas as funções essenciais sem taxa. Concessões manuais de planos alteram somente direitos previstos, expiram sem apagar histórico e não existe cobrança ou renovação automática; cupons/benefícios de parceiros e acesso antecipado não existem no MVP. | `FR-SUBSCRIPTION-001` a `FR-SUBSCRIPTION-007` |
| `AC-MVP-016` | Conta de cliente compra e conta de profissional gerencia o fornecedor autorizado, sem uma fazer o papel da outra; testes de acesso negam recursos de outros clientes, negócios e cidades, inclusive por alteração direta de identificador. | `FR-ACCOUNT-001` a `FR-ACCOUNT-004`, `NFR-SECURITY-002` |
| `AC-MVP-017` | Moderadores e administradores executam denúncia, correção, reversão, ajuste de créditos de ação e estorno com motivo e auditoria; não conseguem apagar livro-razão nem consultar localização histórica sem fluxo excepcional. | `FR-ADMIN-002` a `FR-ADMIN-009` |
| `AC-MVP-018` | Revisão de segurança não encontra segredo no código, OTP em logs, mídia pública indevida ou falha crítica conhecida; arquivos têm validação e metadados de localização removidos. | `NFR-SECURITY-001` a `NFR-SECURITY-009` |
| `AC-MVP-019` | As jornadas essenciais passam por avaliação WCAG 2.2 AA com teclado e leitor de tela; orçamento com fotos mantém descrição textual e selos não dependem só de cor. | `NFR-A11Y-001` a `NFR-A11Y-005` |
| `AC-MVP-020` | Teste com carga esperada atinge os limites de desempenho; falha de canal externo não derruba contratação; cópia de segurança é restaurada em ensaio documentado. | `NFR-PERFORMANCE-001` a `NFR-RELIABILITY-003` |
| `AC-MVP-021` | Logs, alertas e analítica sustentam as métricas sem OTP, conteúdo livre, contatos, mídia ou coordenadas; `whatsapp_shortcut_opened` é interpretado apenas como clique. | `NFR-OBSERVABILITY-001` a `NFR-OBSERVABILITY-005`, seção 16 |
| `AC-MVP-022` | Inspeção funcional e de modelo confirma ausência de publicidade, conversa interna complexa, cobrança automática de assinatura, dados de cartão e rastreamento fora de sessão autorizada. | Seções 4, 9, 11 e 13 |
| `AC-MVP-023` | Suporte e moderação concluem exercícios de reivindicação conflitante, incidente de privacidade, disputa de pagamento, notificação acumulada e cancelamento com rastreamento antes da abertura pública. | `FR-ADMIN-001` a `FR-ADMIN-010`, `NFR-OBSERVABILITY-004` |
| `AC-MVP-024` | O site público independente é entregue em `apps/site` na raiz `/`, com telas fora de `app/`, conteúdo e CTAs reais, SEO/Open Graph, static-first, responsividade e avaliação WCAG 2.2 AA; testes confirmam ausência de auth/backoffice, dados privilegiados, anúncios e provas sociais ou parcerias fabricadas. | `FR-SITE-001` a `FR-SITE-006` |
| `AC-MVP-025` | A agenda profissional permite operar dia/semana e navegar por mês, filtrar escopos autorizados e agir por teclado/leitor de tela; testes de timezone/DST, permissões e reatribuição passam, e um bloqueio sobre reserva existente mantém o appointment visível até resolução explícita. | `FR-BOOKING-009` a `FR-BOOKING-013`, `NFR-A11Y-001`, `NFR-A11Y-002` |
| `AC-MVP-026` | Cliente recebe lembretes de 24h/1h e profissional o de 1h na caixa interna e por push, conforme preferência; testes cobrem `immediate` único dentro de 1h, deduplicação em retry/replay, cancelamento antes do envio sem transição a `sent`, substituição em reagendamento/reatribuição, horário silencioso por destinatário e descarte após início/estado terminal, sem afetar avisos críticos. | `FR-NOTIFICATION-009` a `FR-NOTIFICATION-015` |
| `AC-MVP-027` | As jornadas centrais da matriz são concluídas em web e mobile com os mesmos contratos e resultados; captura de push e localização do fornecedor ocorre só no mobile no `MVP`, tracking é consultável em ambos, cookies seguros/SecureStore e uploads adaptados são verificados, e nenhuma função administrativa aparece nas superfícies de consumo. | `FR-CLIENT-001`, `FR-CLIENT-002` |
| `AC-MVP-028` | Um cliente abre pedido por categoria sem escolher negócio; o pedido dura 48h e todo elegível correspondente recebe convite. Antes do aceite, testes e inspeções de payload confirmam somente iniciais, bairro, categoria, descrição, urgência e janela, sem nome completo, contato, endereço completo, coordenadas ou fotos; cliente não possui avatar. | `FR-REQUEST-007`, `FR-REQUEST-008`, `FR-REQUEST-010`, `FR-REQUEST-011`, `BR-OPPORTUNITY-003` |
| `AC-MVP-029` | Com `professional_plus` ativo elegível, o convite prioritário ocorre imediatamente e o padrão em `t0+6h` somente se o pedido continuar aberto/sem aceite; sem prioritário, todos recebem em `t0`. Testes cobrem snapshot do plano, concessão manual/promocional, opt-out de categoria, fan-out para todos os elegíveis, replay idempotente e descarte de onda obsoleta. | `FR-REQUEST-009`, `FR-REQUEST-011`, `FR-REQUEST-013`, `FR-SUBSCRIPTION-004`, `FR-SUBSCRIPTION-006`, `BR-OPPORTUNITY-001`/`002` |
| `AC-MVP-030` | Vários negócios enviam orçamentos independentes; apenas um aceite vence sob concorrência e encerra os demais. Somente cliente e escolhido recebem mídia, endereço e contato autorizado após o aceite, com ações WhatsApp/e-mail e sem chat interno. A prioridade paga não altera ordem de propostas, preço, elegibilidade ou decisão do cliente. | `FR-REQUEST-012`, `FR-REQUEST-013`, `FR-CONTACT-005`, `BR-OPPORTUNITY-002` |
| `AC-MVP-031` | Um perfil sem itens pode ser descoberto, declarar categorias de orçamento e receber pedido compatível; também permite WhatsApp comercial direto. Sem item de ação `book` não há booking interno, e sem item de ação `order` não há carrinho interno. Ausência de catálogo não aparece como erro nem cria item fictício. | `FR-CATALOG-006`, `FR-CATALOG-010`, `FR-CONTACT-006`, `BR-CATALOG-001` |
| `AC-MVP-032` | Catálogo e agendamento exibem `fixed`, `from`, `range` e `on_request` corretamente; preço sob consulta não bloqueia submissão/confirmação do appointment e não é convertido em zero. Alterações posteriores não reescrevem snapshots, e a interface deixa claro que preço é referência e o pagamento ocorre diretamente entre as partes. | `FR-CATALOG-011`, `FR-BOOKING-014`, `BR-PRICE-001` |
| `AC-MVP-033` | O carrinho gera mensagem estruturada no WhatsApp com itens/opções/quantidades, preços conhecidos e “a confirmar” para os demais; URL longa tem fallback por cópia. O handoff não cria pedido, reserva, review ou pontos. Pedido interno aparece somente quando todos os itens têm total calculável e então segue estados/snapshots. | `FR-ORDER-009`, `FR-ORDER-010`, `FR-CONTACT-006`, `BR-CART-001` |
| `AC-MVP-034` | Upload direto privado por URL assinada, webp/fallback mobile, Sharp gera variantes e remove EXIF/GPS de toda imagem; mídia privada só sai por URL assinada; derivados públicos Pro são revogados/purgados na expiração; retenção/lifecycle removem objetos e DB; única logo/negócio, sem avatar de cliente ou foto em review. | `FR-MEDIA-001` a `FR-MEDIA-008`, `BR-MEDIA-001`/`002` |
| `AC-MVP-035` | Visitante vê somente Pro ativo e `unclaimed` mínimo; cliente logado vê Pro/gratuito; unclaimed não tem mídia/catálogo/agenda/WhatsApp/peso; página/link/SEO/mídia pública Pro expiram sem apagar dados; booking exige login. | `FR-PROFILE-001` a `FR-PROFILE-005`, `BR-PROFILE-001` |
| `AC-MVP-036` | Busca aplica filtros antes do score, pesos 30/25/15/15/10/5, reviews bayesianas 15% com neutralidade para novos, gamificação só selo/desempate e `professional_plus` multiplica por 1,25 com selo/explicação sem garantir topo. | `FR-SEARCH-001` a `FR-SEARCH-004`, `BR-RANKING-001` |
| `AC-MVP-037` | Booking autenticado nasce `confirmed` com bloqueio transacional sem aprovação; limite 1 por profissional/negócio e 3 global conta só ativos com `ends_at > now`; passado sem baixa não bloqueia e não vira completed; cancelar/rebook, cooldown/rate limit e share WhatsApp sem falsa confirmação. | `FR-BOOKING-015` a `FR-BOOKING-017`, `FR-CONTACT-007`, `BR-BOOKING-001` |
| `AC-MVP-038` | Profissional captura lat/lng por CEP/endereço, GPS opcional ou pin; base de bairros/centroides e Haversine/bbox calculam distância aproximada sem API paga; precisão/fonte neutras, cobertura raio/município válida, coordenadas exatas nunca públicas e `unclaimed` sem mapa. | `FR-LOCATION-001` a `FR-LOCATION-006`, `BR-LOCATION-001` |
| `AC-MVP-039` | Todo usuário tem um saldo único de créditos de ação com teto 5, sem expiração individual: 1 inicial permanente +1 por nível 2–5; qualquer plano pago ativo concede uma única recarga de +3 por mês-calendário UTC, sem somar `customer_pro`+`professional_plus`, e o excedente é descartado. Cada `service_request` direto/aberto ou promoção publicada consome 1 crédito em transação atômica/idempotente/FIFO, sem devolução padrão e sem efeito em ranking; erro técnico não consome; contador/barra único `X/5` é acessível. | `FR-REQUEST-014`/`015`, `FR-SUBSCRIPTION-004`/`005`, `FR-GAMIFICATION-005`, `BR-QUOTA-001` |
| `AC-MVP-040` | Profissional `claimed`/aprovado publica promoção de item ativo ou customizada com categoria, sem aprovação prévia e sem push, consumindo 1 crédito, com duração padrão 7 dias/máx. 30 e limite de 5 ativas por perfil. Home pública mostra promoções ativas de perfis pagos e gratuitos com igual tratamento e posição, por cidade/área, sem “patrocinado”/boost/leilão; `unclaimed`/suspensos/expirados não entram; promoção de perfil gratuito tem card público, mas perfil completo, catálogo e contato exigem login; denúncia/pausa/remoção administrativa são auditadas. | `FR-PROMOTION-001` a `FR-PROMOTION-008`, `FR-PROFILE-002`, `BR-PROMOTION-001`, `FR-ADMIN-011` |

## 20. Rastreabilidade e governança

### 20.1 Matriz resumida

| Jornada ou objetivo | Requisitos | Aceite principal |
|---|---|---|
| Descoberta e catálogo híbrido | `FR-CATALOG-001` a `FR-CATALOG-011` | `AC-MVP-001` a `AC-MVP-004`, `AC-MVP-031`, `AC-MVP-032` |
| Serviço agendado e agenda profissional | `FR-BOOKING-001` a `FR-BOOKING-023`, `FR-CONTACT-007` | `AC-MVP-002`, `AC-MVP-010`, `AC-MVP-025`, `AC-MVP-026`, `AC-MVP-032`, `AC-MVP-037` |
| Mídia e armazenamento | `FR-MEDIA-001` a `FR-MEDIA-008`, `BR-MEDIA-001`/`002` | `AC-MVP-034` |
| Perfil público, visibilidade e busca | `FR-PROFILE-001` a `FR-PROFILE-005`, `FR-SEARCH-001` a `FR-SEARCH-004`, `FR-PROMOTION-005`, `BR-PROFILE-001`, `BR-RANKING-001`, `BR-PROMOTION-001` | `AC-MVP-035`, `AC-MVP-036`, `AC-MVP-040` |
| Promoções profissionais e home pública | `FR-PROMOTION-001` a `FR-PROMOTION-008`, `FR-ADMIN-011`, `BR-PROMOTION-001` | `AC-MVP-040` |
| Localização e distância | `FR-LOCATION-001` a `FR-LOCATION-006`, `BR-LOCATION-001` | `AC-MVP-038` |
| Experiência pública e paridade cliente | `FR-CLIENT-001`, `FR-CLIENT-002`, `FR-SITE-001` a `FR-SITE-006` | `AC-MVP-024`, `AC-MVP-027` |
| Notificações e lembretes | `FR-NOTIFICATION-001` a `FR-NOTIFICATION-015` | `AC-MVP-010`, `AC-MVP-026` |
| Orçamento direto e deslocamento | `FR-REQUEST-001` a `FR-REQUEST-006`, `FR-TRACKING-001` a `FR-TRACKING-009` | `AC-MVP-003`, `AC-MVP-011`, `AC-MVP-012` |
| Pedido aberto por categoria | `FR-REQUEST-007` a `FR-REQUEST-013`, `FR-CONTACT-005`, `BR-OPPORTUNITY-001` a `003` | `AC-MVP-028` a `AC-MVP-030` |
| Produtos, carrinho e encomendas | `FR-ORDER-001` a `FR-ORDER-010` | `AC-MVP-004`, `AC-MVP-033` |
| Reivindicação e direitos | `FR-CLAIM-001` a `FR-CLAIM-010`, `FR-ADMIN-002`, `FR-ADMIN-003`, `FR-ADMIN-010` | `AC-MVP-005` a `AC-MVP-007` |
| Pagamento e coordenação direta | `FR-PAYMENT-001` a `FR-PAYMENT-005`, `FR-CONTACT-001` a `FR-CONTACT-007` | `AC-MVP-008`, `AC-MVP-009`, `AC-MVP-033`, `AC-MVP-037` |
| Reputação | `FR-REVIEW-001` a `FR-REVIEW-008`, `FR-ADMIN-004`, `FR-ADMIN-005` | `AC-MVP-013`, `AC-MVP-017` |
| Recorrência e sustentabilidade | `FR-GAMIFICATION-001` a `FR-GAMIFICATION-009`, `FR-SUBSCRIPTION-001` a `FR-SUBSCRIPTION-008`, `FR-REQUEST-014`/`015`, `BR-QUOTA-001` | `AC-MVP-014`, `AC-MVP-015`, `AC-MVP-039`, `AC-MVP-040` |
| Confiança e operação | `FR-ACCOUNT-001` a `FR-ACCOUNT-004`, `FR-ADMIN-001` a `FR-ADMIN-010`, NFRs | `AC-MVP-016` a `AC-MVP-023` |

### 20.2 Regras de evolução

1. Novos requisitos devem receber ID único, versão, critério de aceite e ligação com jornada ou objetivo; IDs removidos não são reutilizados.
2. Mudanças de estado, privacidade, pagamento, ausência de publicidade ou gratuidade essencial exigem revisão explícita deste PRD, não apenas decisão técnica.
3. [ARCHITECTURE.md](ARCHITECTURE.md) deve demonstrar como os comportamentos serão implementados sem escolher tecnologia por conveniência que viole privacidade ou simplicidade.
4. [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) deve preservar proveniência, instantâneos, autorização, idempotência, consentimento, retenção e livro-razão imutável.
5. [docs/ROADMAP.md](docs/ROADMAP.md) deve separar claramente `MVP` e `R1+`, sem apresentar planejamento como funcionalidade entregue.
6. A abertura pública depende de todos os critérios `AC-MVP-*`; métricas de 90 dias avaliam o piloto, mas não substituem segurança, direitos ou critérios funcionais de entrada.
