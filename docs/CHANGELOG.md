# Bora Marca — Changelog

Este documento é inspirado no [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e registra mudanças significativas de documentação, produto e engenharia. A prosa usa PT-BR; identificadores, caminhos e estados técnicos permanecem em inglês.

O histórico não transforma planejamento em implementação. Enquanto uma task não for concluída com evidências, seus recursos, comandos e componentes continuam planejados.

## Planos, login e propostas (2026-12-31)

- Novo plano Profissional Plus 3 e limite de negócios por plano; cliente passa a receber créditos todo mês ([ADR 0029](adr/0029-plan-tiers-and-monthly-credits.md)). Migration `0052`.
- Web e app: o plano aparece no próprio perfil; entrar e criar conta redesenhados, com Google quando o servidor tiver as credenciais.
- Propostas do profissional abrem em um painel; as categorias recebidas ficam na configuração do negócio.
- API: `GET /auth-options` e `GET /businesses/:id/lead-preferences`.
- Seed de desenvolvimento: preços dos planos e um perfil pago completo.
- Botões soltam um anel ao toque, linhas com seta afundam, e o que desfaz algo fica em vermelho.

## Agenda mais simples (2026-12-31)

- Web e app: o filtro da agenda abre em um painel pelo ícone; as ações do horário ficam em uma lista só; o texto de consentimento aparece ao tocar em compartilhar a posição.
- Concluir o atendimento declara o pagamento recebido (sem verificação). Sai “Declarar pagamento feito” do horário, e a rota `POST /appointments/:id/payment-report` deixa de existir.
- Horário em atendimento não aparece mais como “Aguardando atualização”; a lista recarrega ao voltar.

## Endereço marcado no mapa (2026-12-31)

- Web e app: em “Onde você atende”, o negócio marca o ponto arrastando o mapa sob o pin, ou usa a posição do aparelho; sem ponto, o endereço não é salvo.
- Depois de criar um negócio, a tela do endereço abre em seguida.
- Sem ponto marcado, o mapa abre na posição do aparelho. A rua digitada é a alternativa, e o ponto confirmado preenche rua, CEP e bairro vazios (Nominatim, pela API; `ADDRESS_LOOKUP=off` desliga).
- API: `gps` virou `pin` no `PUT` da localização; a leitura devolve o ponto a quem administra o negócio; bairros informam o centro. Sem migration.
- Mapa: MapLibre com OpenFreeMap, sem chave ([ADR 0028](adr/0028-openfreemap-and-business-map-pin.md)). O app precisa de novo build.

## Telas do profissional (2026-12-31)

- Web e app: quem atende entra direto no Hoje do negócio padrão e troca de negócio tocando no nome; o padrão fica guardado no aparelho (app) ou em cookie (web).
- Menu: Hoje, Promoções, Agenda, Catálogo e Negócio. Propostas passou a abrir pelo Hoje (três mais recentes) e pela tela Negócio.
- Negócio virou listas, com a logo trocada pelo “+” e cada cadastro em sua própria tela.
- Promoções, catálogo e equipe: listagem com botão flutuante; publicar promoção ganhou tela própria.
- Agenda com visões, período e filtros recolhidos; o ajuste de avisos foi para “O que o cliente pode fazer”.
- Web: o menu do profissional não troca mais em Alertas, Pontos e nas outras páginas fora do negócio.
- Seed local com horários e propostas fictícios; a renovação das promoções do seed voltou a funcionar.

## Etapas da marcação (2026-12-30)

- Web e app: quem escolhe o horário em Marcar abre direto na confirmação, sem buscar a grade de horários de novo. Se o horário for ocupado nesse meio tempo, o envio volta à escolha com aviso.
- Pedido de produto com horário vindo de Marcar envia o horário local calculado do próprio horário escolhido.
- Animação ao avançar e voltar entre as etapas.
- Web: o voltar do navegador recua uma etapa da marcação; concluir ou cancelar limpa essas etapas do histórico.
- Web e app: produtos deixam de aparecer com "0 min" na lista de quem está livre e no detalhe.
- Organização: a tela de marcação foi dividida em regras do fluxo, estado e um componente por etapa, em cada superfície.

## Marcação, conta, menu e sino (2026-12-30)

- Web e app: “Cancelar” na última etapa da marcação volta ao começo; o botão final ficou igual aos demais, sem ícones.
- A foto de perfil passou a ser trocada pelo “+” na Conta. Saiu de “Editar dados”, junto com “Remover foto”.
- Web no computador: coluna única centralizada, menu do topo sem o botão âmbar e sem “Negócios”; a área de quem atende não abre para conta de cliente.
- Marcar por horário conta cinco etapas, e o voltar da marcação devolve para onde se veio.
- App: o menu inferior some em toda tela com voltar, e “Cancelar” devolve a marcação para onde começou (web também).
- Animações ao escolher uma aba do menu inferior e quando chega um alerta no sino.

## Erros de envio no toast (2026-12-30)

- Web e app: o card de resumo de erros saiu dos formulários. O erro aparece em toast, o campo errado fica marcado e a tela vai até ele. O admin não mudou.
- A pausa de novas marcações passou a mostrar a data em que termina, com texto mais direto.

## Comemoração ao marcar (2026-12-30)

- Web e app: ao marcar um horário ou fazer um pedido, os nove pontos do símbolo se juntam com o visto, entra "Marcou!" e cai confete, por cima da tela de detalhes, sem botão. Substitui o aviso "Horário reservado" / "Pedido registrado".
- Respeita movimento reduzido. Sem dependência nativa nova.

## Menu inferior flutuante (2026-12-30)

- Barra flutuante no web e no app, com ícones próprios por aba e círculo âmbar na aba atual; botão central metade para fora.
- No app, as telas das abas deixaram de somar a área segura acima da barra (a faixa cinza).
- Nova dependência nativa no app: `react-native-svg` (exige gerar o app de novo).

## Abas, botão central, confirmação, formulários em cartões e voltar após enviar (2026-12-30)

- Abas do perfil e de Propostas passaram ao estilo de “Marcar” (web e app).
- Botão central do menu inferior: os pontos da marca com check, em amarelo e sem rótulo visível; vale para cliente e profissional.
- Passo final de marcar tem botão próprio, maior, com calendário e setas.
- Nova proposta e orçamento direto perderam o contador de créditos; o custo de 1 crédito está no botão de informação e há aviso quando o saldo é zero.
- Formulários de página organizados em cartões (web e app).
- Depois de enviar marcação, pedido de propostas ou reivindicação, “Voltar” leva à lista, não ao formulário.

## Propostas, detalhe, nova proposta, voltar padrão e senha visível (2026-12-30)

- Propostas (web e app): abas “Abertas” (padrão), “Em andamento” e “Encerradas”, um cartão tocável por pedido com o número de propostas e botão redondo “+” para pedir.
- Detalhe do pedido: dados em cartão, uma proposta por cartão com o aceite dentro dele e ações em lista. O aviso das 6 horas saiu do detalhe; a regra continua no botão de informação de “Pedir propostas”.
- Nova proposta e orçamento direto: explicação no botão de informação e campos em dois blocos.
- “Voltar” único: botão redondo com seta à esquerda do título nas telas internas; os links “Voltar ao …” saíram.
- Campos de senha ganharam o botão de mostrar e ocultar (web, admin e app).

## Perfil do web com destaques visuais (2026-12-30)

- Saíram as descrições de Diamante e Profissional Plus; o perfil usa as etiquetas da listagem (“Destaque” e “Diamante”), sem a miniatura da logo nem enfeite na foto. Vale para web e app.

## Banners de promoção com texto sobre a imagem (2026-12-30)

- Início do web: destaque e miniaturas viraram banners, com texto branco sobre a foto e máscara escura; exceção registrada em `BRAND.md` e `DESIGN_SYSTEM.md`. Vale para web e app.

## Home com promoções, ícones de nível e localização no acesso (2026-12-29)

- Home do cliente: promoções logo abaixo do topo (banner e miniaturas), com imagem; sem lista de alertas, seletor de cidade, filtro de bairro nem botão de localização.
- Localização pedida no acesso, com lembrete a cada 3 dias quando negada; ligar e apagar passaram para a Conta.
- Cada nível tem o próprio ícone, igual na web e no app; `/points` mostra as vantagens conforme a conta.
- Seed local com quatro promoções fictícias.

## Medalhas de nível e planos por tipo de conta (2026-12-29)

- Cinco níveis com medalha (Bronze a Diamante), barra de progresso e o que cada um dá (`TASK-050`). Migration `0051`.
- Listagem: medalha a partir de Ouro, destaque maior para Diamante, somado ao do plano; perfil público mostra só Diamante.
- “Planos e assinatura” mostra só o plano do tipo da conta, com a situação.

## App: splash, imagem do topo e carregamento (2026-12-29)

- Splash com a logo da marca (`expo-splash-screen`).
- Perfil, horário e pedido começam com a imagem de ponta a ponta e o “Voltar” sobre ela, como no web.
- O traço das etapas encosta nas bolinhas; ao carregar, a tela mostra só o esqueleto (o texto fica para leitor de tela).

## Faxina e app alinhado ao web (2026-12-29)

- Saiu “Meus pedidos” (a Agenda já lista os pedidos; `/orders` redireciona), duas opções de busca que a API não tinha, endereços antigos e código sem uso.
- App: categoria do Início já filtra a busca; promoções em faixa deslizante; atalho para responder propostas em “Hoje”; “Folgas e extras” na tela de horários.

## Agenda única e pedido sem forma de entrega (2026-12-29)

- A Agenda lista horários e pedidos juntos, por data, com a situação colorida; pedido concluído passa para “Anteriores”.
- Saiu “retirada/entrega” das telas e avisos; pedido e horário têm “Conversar no WhatsApp”.
- Perfil: WhatsApp, compartilhar e favoritar sobre a foto; abas começam em “Sobre”. Detalhe ganhou “Voltar”.

## Um fluxo para qualquer item, perfil e detalhes (2026-12-29)

- Serviço e produto são marcados no mesmo fluxo, com quantidade; só produtos viram pedido de retirada dentro do expediente ([ADR 0027](adr/0027-one-booking-flow-for-any-item.md), `TASK-049`). Migration `0050`. A tela “Montar pedido” saiu.
- Perfil com foto grande, abas, avaliações paginadas com estrelas e carrinho fixo; detalhe de horário e pedido redesenhado.
- Seed local com doceria, marmitaria e padaria fictícias e ilustrações originais.

## Etapas, horários simples e brechas da marcação (2026-12-29)

- Etapas numeradas e centralizadas; horários do profissional com um horário para vários dias, folgas e extras, antecedência mínima e aviso do que falta (`TASK-048`).
- Corrigido: marcação dupla de quem trabalha sozinho, item com equipe fora da agenda, marcação em cima da hora e “Marcar” sem expediente.
- Seed local com serviços, horários e uma profissional nos negócios sintéticos. Migration `0049`.

## Listas de profissionais e distância (2026-12-29)

- Linha do profissional sem botões nem preços, clicável por inteiro, com destaque do plano, cadastro verificado e distância (`TASK-047`).
- “Usar minha localização” guarda só o bairro no aparelho; a API aceita `from`, que mede a distância sem filtrar.
- Login leva ao Início, etapas viram bolinhas, listas com até 3 opções viram rádio e “Quem atende” passa a “Profissionais”.

## Toast, skeleton e clique duplo (2026-12-24)

- Web, app e admin mostram toast de sucesso e de erro do servidor, skeleton no carregamento e não repetem uma gravação em toque duplo (`TASK-046`).
- A explicação das telas abre em modal, cada tela tem skeleton com o próprio formato e o app não abre mais a mesma tela duas vezes (`TASK-046`).

## Contas separadas e avisos (2026-12-23)

- Conta de cliente ou de profissional, escolhida no cadastro ([ADR 0026](adr/0026-separate-customer-and-professional-accounts.md), `TASK-044`); migration `0048_task044_account_type`. Sai a alternância “Usar como cliente”.
- Profissional cria o perfil do zero; o backoffice aprova em “Perfis novos”.
- Lembretes corrigidos (data e texto certos, 1h fora do silêncio, profissional só 1h, alerta mantido sem push) (`TASK-043`).
- Avisos novos: avaliar, dar baixa, agenda do dia, data combinada no orçamento, proposta não escolhida e plano acabando (`TASK-045`).

## Área de alertas e push (2026-12-23)

- Sino com contador no app e na web (no lugar do nome da cidade), últimos não lidos na home e no Hoje, lista com lido e não lido (`TASK-041`); migration `0047_task041_notification_read_at`.
- Push pela Expo ([ADR 0025](adr/0025-expo-push.md), `TASK-042`): falta a conta Expo/EAS e um aparelho; o app precisa de novo build.

## Agendamento em etapas com calendário (2026-12-23)

- App e web: escolher serviço, dia, horário e confirmar em etapas; o calendário risca e desabilita os dias sem horário (`TASK-040`, `FR-BOOKING-019`).
- Novas consultas de dias disponíveis por negócio e por categoria na cidade; um app instalado antes continua reservando.

## Catálogo único de itens (2026-12-23)

- Serviços e produtos viraram um só cadastro de itens, em que o responsável escolhe: marca horário, pede orçamento ou faz um pedido ([ADR 0024](adr/0024-unified-catalog-items.md), `TASK-039`).
- Saíram variações, retirada/entrega por item, preparo, antecedência, encomenda, corte, capacidade e “disponível agora”.
- Migration `0046_task039_unified_items`; a API de itens substitui as de serviços e produtos, então um app instalado antes precisa de novo build.

## App mobile-first com abas (2026-12-22)

- Web e app com as abas Início, Propostas, Marcar, Agenda e Conta (menu no topo no desktop); marcar por horário ou por profissional.
- Favoritos, foto de perfil opcional e privada (ADR 0023) e “Consultar preço” pelo WhatsApp; o pedido direto a um negócio saiu das telas.
- Migration `0044_favorites_and_customer_photo`.
- Modo profissional com as abas Hoje, Propostas, Agenda, Catálogo e Negócio; o dono liga ou desliga marcar, catálogo e WhatsApp (migration `0045_business_tools`).
- Sem barra de topo no celular; telas revisadas contra a prévia aprovada.

## Homepage com busca e sem filtro por bairro (2026-12-22)

- Site: busca no topo (fixa em Socorro, abre o app web), header transparente que ganha fundo ao rolar, fotos ilustrativas e as três funções sem numeração.
- Web e app: filtro por bairro oculto na busca e nas promoções enquanto só Socorro estiver ativa (`lib/features.ts`).

## Nova identidade “Dia escolhido” (2026-12-22)

- Logo novo (nove pontos com o dia marcado) e subtítulo “Agendamento de serviços”, com versão vertical; azul-marinho e âmbar substituem azul e verde (`brand-primary`/`brand-accent`).
- Favicons, imagem de compartilhamento e ícones do app atualizados; substitui a identidade da `TASK-030`.

## Envio de fotos no app (2026-12-22)

- O envio mostra o percentual e repete quando a conexão cai.

## Mídia em disco local (2026-12-22)

- `STORAGE_DRIVER=local` passa a valer em staging e produção, com `STORAGE_LOCAL_DIR` absoluto; a escrita ficou atômica.
- DigitalOcean Spaces fica adiado (ADR 0022).

## Encerramento das tasks de produto (2026-12-22)

- Os critérios de produção, contas reais, aparelhos e decisões do usuário foram reunidos em `TASK-034`.
- Matriz de aceite do MVP em `docs/RELEASE_MATRIX.md`.

## Catálogo, mídia e integridade do aceite (2026-12-22)

- Backoffice: cadastro, renomeação e ativação de cidades e categorias, com auditoria.
- Fotos aceitam texto alternativo; perfis `professional_plus` usam URL de CDN quando `MEDIA_CDN_BASE_URL` está definida.
- Correção: publicar fotos de serviço ou produto de um perfil profissional falhava com erro 500 (migration `0043`).
- O banco passou a recusar aceite apontando para proposta de outro pedido (migration `0042`).

## [Unreleased] — 2026-12-16

### Selos, desempate e avisos de avaliação (2026-12-22)

- Selo “Cadastro verificado” no perfil e na busca, destaque de plano explicado na busca e desempate do ranking por selo da comunidade, proximidade, avaliações e atualização.
- Avisos de avaliação recebida e de moderação.

### Suporte e avisos de localização (2026-12-22)

- API e admin: acesso temporário do suporte à localização de um atendimento, com caso, motivo, prazo e auditoria (migration `0041`); avisos de chegada e de compartilhamento encerrado.

### Recurso de avaliação ocultada (2026-12-22)

- API, app, web e admin: o autor vê o motivo da ocultação e pode recorrer uma vez; a moderação restaura a avaliação ou mantém oculta, com motivo e auditoria (migration `0040`).

### Retenção das fotos de pedido (2026-12-21)

- API: fotos anexadas a pedidos de orçamento encerrados são apagadas após 90 dias; foto ou comprovante enviado e nunca usado, após 1 dia.

### Informar erro em um perfil (2026-12-21)

- Web e app: a página de qualquer negócio permite apontar uma informação errada para a equipe revisar, sem ser o dono.

### Lembretes no app (2026-12-21)

- App: a tela "Avisos" permite escolher os lembretes de 1 dia e 1 hora antes, como já havia na web.

### Fotos na página do negócio (2026-12-21)

- A página do negócio, na web e no app, mostra capa, galeria e fotos de serviço e produto. Perfil gratuito só para quem está autenticado; visitante continua vendo apenas perfil com plano profissional vigente.

### Sem anexos de áudio (2026-12-21)

- [ADR 0021](adr/0021-no-audio-attachments.md): o áudio no pedido de orçamento saiu do escopo; PRD, schema, design system, TASK-009 e o texto do site foram ajustados.

### Fotos no app (2026-12-21)

- App: fotos de serviço e produto (até 5) e do pedido de orçamento (até 3), pelo seletor do sistema, reduzidas e convertidas para JPEG no aparelho antes do envio.
- App: logo, capa e galeria do negócio na tela "Logo e fotos", com a cota do plano.
- App: denunciar promoção e escolher receber os lembretes da equipe na agenda, como já havia na web.
- App: reivindicação com CNPJ e foto do comprovante (PDF continua só na web).
- API: fotos do pedido ganham a variante de 320 px; repetir o envio de uma foto já anexada não falha mais por limite.
- Novas dependências nativas `expo-image-picker` e `expo-image-manipulator`: exigem APK novo.

### Redesenho da interface do app (TASK-035, 2026-12-18)

- App: abas Início, Buscar, Agenda, Pedidos e Conta com ícones; a gestão do negócio virou tela aberta por Início e Conta.
- App: cartões, listas, selos de estado, hierarquia de botões, estados vazios e de carregamento em todas as telas.
- App: data e hora pelo seletor nativo (novas dependências `@react-native-community/datetimepicker` e `@expo/vector-icons`, exigem APK novo); datas passadas são recusadas no cliente.
- Sem mudança de API, contratos ou regras de negócio.
- 2026-12-21, após as jornadas no emulador Android: o teclado deixou de cobrir o campo em foco, a aba "Pedidos" não é mais cortada com fonte ampliada, o checkbox mostra o próprio rótulo e a proposta aceita continua visível para o cliente.

### Encerramento das tasks 006, 007, 013, 021, 023 e 024

- App: perfil e gestão do negócio, resposta a pedidos pelo profissional e reivindicação por código.
- App: pontos, nível, extrato e liberação de fornecedor.
- App: avaliações (avaliar contratação concluída, ler e denunciar).
- App: pedido de orçamento a um negócio específico a partir da busca; “Ver produtos” só aparece quando há produto.
- Decisão do usuário (2026-12-17): concluir as tasks antigas e reunir o que depende de contas, infraestrutura ou aparelhos reais na nova [TASK-034](tasks/TASK-034-go-live-real-accounts-and-e2e.md) (Brevo, Meta, push, Redis e worker, Spaces/CDN, AbacatePay, hospedagem, aparelhos, conteúdo legal). Os critérios movidos mantêm o texto original e aparecem como “Movido para a TASK-034” nas tasks de origem.
- Relatórios de 30 dias e 12 meses do plano profissional saíram do PRD (`FR-SUBSCRIPTION-004`); nenhum código os implementava.
- Pausa de novas reservas por cancelamentos e ausências (migration `0035`, `booking_restriction_rules`): padrão de 3 cancelamentos em 7 dias ou 2 ausências em 30 dias pausa por 7 dias; regra editável pelo `admin` na tela “Regras de reserva”; erro estável `booking_restricted` com a data de volta; bloqueio na auditoria.
- [ADR 0019](adr/0019-minimal-product-events.md): `app_events` e `POST /api/v1/events` registram, no máximo uma vez por pessoa e contratação, `whatsapp_shortcut_opened`, sem mutar nada. Web e mobile disparam o evento ao abrir o atalho.
- `entitlement_grants` (fotos extras de 1 a 2 por até 7 dias, só `admin`) e evento `subscription.entitlement_changed` pela outbox (ativação, renovação, cancelamento, vencimento por varredura), com aviso `plan_update` ao titular.
- Mídia: `catalog_media` (migration `0036`, até 5 fotos por serviço ou produto, vínculo cruzado bloqueado), `PublicMediaPublisher` publica e retira derivados públicos Pro conforme o plano e pede purge pelo `CdnPurgePort` (adapter real fica na TASK-034).
- Perfil público Pro: `GET /api/v1/profiles` para o sitemap, `sitemap.xml` e `robots` no web (indexáveis só em produção, `WEB_PUBLIC_URL`), dados estruturados `LocalBusiness` sem contato, horários e indicação de reserva na página.
- Reivindicação e privacidade: `PublicDataSuppressionGuard` (consulta obrigatória, só por hash) e auditoria de cada leitura da evidência de vínculo.
- Notificações: catálogo versionado de eventos em `packages/contracts` com teste de cobertura dos modelos e `GET /api/v1/admin/notification-deliveries/summary` (contagens, idade da fila, eventos presos, sem conteúdo).

### Complementos da rodada de encerramento

- `TASK-033` encerrada: o teste com pagamento e webhook reais da AbacatePay foi movido para a `GOLIVE-06` da TASK-034, pois exige URL pública e um pagamento de teste feito pelo responsável.
- `TASK-027` encerrada: tela “Créditos” no admin (compensar ou revogar saldo, com motivo e idempotência), testes de acessibilidade da barra de créditos na web e teste estrutural de que a descoberta e o ranking não leem créditos.
- Web: fotos de serviço e produto (até 5, com texto alternativo e remoção) nos formulários de serviço e produto; admin: formulário de fotos extras temporárias (1 a 2 fotos por até 7 dias, com motivo). O campo de envio de arquivo passou a ter rótulo acessível.

- Promoções (TASK-029): gestão no app, seletor de cidade na vitrine web e testes dos modos serviço e produto; o filtro por área segue pendente.

- `TASK-018` encerrada (ondas de convite): testes de aceite antes da onda, plano vencido, equidade estrutural e transparência no app. `TASK-017` segue aberta só no fan-out em lotes por worker e na fila real.

- `TASK-011`: liberação temporária de fornecedor do nível 3 (`provider_unlocks`, migration `0037`): 2 fotos extras por 7 dias, ativação pela página de pontos.

- `TASK-008`: app do profissional com bloqueios/folgas e troca de profissional no horário; testes da fila atualizados para avisos só por push.

- `TASK-029`: filtro de promoções por bairro na API, web e app.

- `TASK-011`: estorno manual de pontos no admin, com motivo e auditoria.

- `TASK-014`: stack production-like (`make prod`) com Dockerfiles e `compose.prod.yaml`.
- `TASK-017`: convites do pedido aberto passam a sair no worker, em lotes.
- `TASK-012`: API de rastreamento consentido (sessão, envio, leitura, revogação e retenção) e telas de consentimento e acompanhamento no app e na web.
- `TASK-010`: carrinho, WhatsApp e pedidos de produto no app.

### Avisos só por push e alerta no app (ADR 0020)

- Decisão do usuário (2026-12-17): notificações passam a ser **push e alerta dentro do app ou painel**. O e-mail fica só transacional (verificação de conta, recuperação de senha e, opcional, código de reivindicação) e o WhatsApp só no código da reivindicação. Atualiza o [ADR 0017](adr/0017-brevo-and-whatsapp-cloud-api-without-sms.md); `FR-NOTIFICATION-001` e `009` e `AC-MVP-010` e `026` reescritos.
- API: nenhuma entrega nova por e-mail; lembretes e avisos sempre na caixa interna, push quando há aparelho; preferências de lembrete só com push. O valor `email` do enum permanece para o histórico.
- Equipe: `GET /api/v1/admin/alerts` (só contagens por fila e papel), contador no menu do admin e na visão geral. App móvel ganhou a tela “Avisos” (caixa interna).
- Teste do WhatsApp com o número de teste da Meta continua em `GOLIVE-02`; o token nunca entra no repositório.

### Cobrança dos planos (TASK-033)

- [ADR 0018](adr/0018-recurring-plan-billing-with-abacatepay.md): `professional_plus` e `customer_pro` passam a ser cobrados por assinatura mensal recorrente da AbacatePay (checkout hospedado, cartão ou PIX Automático), com preço editável pelo admin que vale só para novas assinaturas. PRD e AGENTS deixam de vetar a mensalidade; gateway, split, custódia e taxa sobre a contratação continuam vetados. Migration `0034`, módulo `billing`, webhook `POST /api/webhooks/abacatepay`, telas admin de preços e de planos no web e no app. **Ainda não exercitado com a conta real**: falta cadastrar o webhook em URL pública e confirmar o payload dos eventos.

### Contestação de conclusão (TASK-009)

- Migration `0033` e `GET /api/v1/admin/disputes` + `POST /api/v1/admin/disputes/:sourceType/:sourceId/resolution`: o suporte decide contestações de horário, pedido de orçamento e pedido de produto, rejeitando-as ou revertendo a conclusão (`completion_reversed_at`), com motivo e auditoria; a decisão não altera pagamento, nota nem histórico. Tela admin "Conclusões contestadas".

### Localização (TASK-022)

- Busca por bairro com a posição do aparelho a pedido: `POST /api/v1/cities/:citySlug/neighborhoods/nearest` devolve só o bairro mais próximo, sem gravar nem registrar a posição; botão no web e no app, com fluxo manual quando a posição é negada, imprecisa ou a API falha.

### Mídia (TASK-021/005/017)

- Adapter `SpacesObjectStorage` (SigV4 sem SDK) atrás do `ObjectStoragePort`, escolhido por `STORAGE_DRIVER=spaces`; fora do ambiente local a API agora sobe com ele em vez de recusar.
- Capa e galeria do negócio dentro da cota `profile_photo_limit` do plano (migration `0031`, índice único de capa) e fotos privadas do pedido, até 3 (migration `0032`), com telas na web.


### Antecedência do plano profissional — `TASK-018` (em andamento)

- Havendo elegível com Profissional Plus, os demais recebem o convite 6 horas depois, se o pedido seguir aberto. A ordem das propostas não muda.

### Pedido aberto por categoria — `TASK-017` (em andamento)

- O cliente pede orçamentos a todos os elegíveis; cada negócio propõe sem ver os outros e só o escolhido recebe endereço e contato.

### Página do negócio e ranking — `TASK-024` (em andamento)

- Visitante vê a página de quem tem Profissional Plus vigente; perfil gratuito exige login. Avaliações entram no ranking por média bayesiana.

### Planos sem cobrança — `TASK-013` (em andamento)

- Concessão manual/promocional e encerramento no admin, selo “Cliente Pro”, limite de itens publicados (20 no gratuito, 100 no Profissional Plus) e peso `1,25` na busca após os filtros.

### Avaliações — `TASK-011` (em andamento)

- Só quem concluiu uma contratação avalia, uma vez, com edição por 7 dias; contestação tira a nota da média.
- Denúncia com moderação auditada no admin, que oculta sem alterar nota ou texto.
- Promoções profissionais: publicação com 1 crédito, até 5 no ar, vitrine na página inicial igual para pagos e gratuitos, denúncia e moderação no admin.
- Créditos de ação: 1 inicial, +1 por nível, +3 por mês com plano, teto 5; cada pedido de orçamento direto ou aberto passa a consumir 1.
- Pontos e níveis: extrato com estorno automático, quatro regras com limite mensal e página “Pontos e nível”. Selos ainda não existem.

### Reserva imediata — `TASK-023` (em andamento)

- O horário reservado nasce confirmado, sem aprovação do profissional.
- Limite de 1 horário por profissional e 3 futuros por cliente; atendimentos já encerrados não contam e cancelar libera na hora.
- Compartilhamento do horário no WhatsApp, sem mudar o estado.

### Pedidos de produtos — `TASK-010` (em andamento)

- Carrinho por negócio na web, com mensagem pronta para WhatsApp ou cópia; abrir o WhatsApp não cria pedido.
- Pedido para retirada registrado na plataforma quando todos os itens têm preço fixo, com total recalculado no servidor, antecedência e capacidade diária (migration `0023`). Entrega segue só pelo WhatsApp.

### Orçamentos sob demanda — `TASK-009` (em andamento)

- Cliente pede orçamento a um negócio; o negócio propõe em versões, e o cliente aceita uma só.
- O negócio vê apenas o bairro até o aceite; rua, número e telefone ficam liberados depois.
- Migration `0022`; pedidos sem contratação vencem em 14 dias. Anexos e telas móveis ainda não existem.

### Logo do negócio — `TASK-021` (em andamento)

- Envio da logo ou foto na edição web e exibição na busca (web e app); migration `0021`.

### Localização do negócio — `TASK-022` (em andamento)

- `owner`/`manager` informa bairro, endereço e, se quiser, a posição do aparelho (API e web), sem serviço pago.
- Web: `Permissions-Policy` passa a permitir geolocalização na própria origem.

### App móvel — `TASK-005`/`TASK-008`

- Busca de profissionais, marcação de horário, “Meus horários” e detalhe com as ações do cliente.
- Correção: no Android o teclado cobria o campo em edição.
- Upload de mídia vencido e não concluído passa a ser apagado pela varredura de retenção (`TASK-021`).

### Envio de e-mail e WhatsApp — `TASK-006`/`TASK-007`

- [ADR 0017](adr/0017-brevo-and-whatsapp-cloud-api-without-sms.md): e-mail pela Brevo e código de verificação pela Cloud API da Meta, ainda sem contas reais.
- SMS removido do produto; migration `0017`.
- Correção: entregas criadas numa rodada passam a ser enviadas na mesma rodada.
- Variação de produto (grupos de opções) e filtros de tipo e preço na busca.
- Limite de códigos também por aparelho; preferência de aviso relida no envio; purga por prazo de códigos, comprovantes, avisos, tokens e outbox ([runbook](runbooks/notifications.md)).
- Agenda com filtro por serviço e unidade; `owner`/`manager` pode receber os lembretes da equipe (migration `0018`).
- O cliente é avisado quando o profissional sai para o atendimento e quando o inicia (`TASK-008`).

### Negócios e descoberta — `TASK-005` (em andamento)

- Catálogo de serviços com preço de referência (API, web e busca); migrations `0006`/`0007`.
- Gestão do próprio negócio por `owner`/`manager` (API e web): apresentação, telefone comercial e categorias de orçamento, com controle de versão e auditoria.
- Web: tela de busca `/search` por cidade, serviço e bairro, com atribuição ao OpenStreetMap; cabeçalho com “Buscar” e início com acesso à busca.
- API: `GET /api/v1/cities` e `GET /api/v1/categories` públicos.
- Migrations `0004`/`0005`: categorias, negócios, unidades, membros, capabilities, categorias de orçamento e áreas de atendimento; FK de `media_assets.business_id`.
- `GET /api/v1/cities/:citySlug/businesses` (autenticado) com filtros obrigatórios, categoria, bairro, score orgânico e faixa de distância.
- [ADR 0016](adr/0016-neighborhood-proximity-in-ranking.md): o centroide de bairro conta na distância do ranking.
- `make db-seed` cria uma segunda cidade, categorias e três negócios fictícios.
- Catálogo de produtos: pronta entrega ou encomenda, retirada ou entrega, preço de referência e disponibilidade, com até três produtos na busca.
- Busca por texto, sem acento, no nome, serviços, produtos, categorias e descrição.
- Equipe, expediente semanal e bloqueios de agenda (API e web); migrations `0010`/`0011`.
- Proveniência dos perfis e página mínima pública de perfil não reivindicado; migration `0012`.
- Reivindicação de perfil (código ou CNPJ com revisão), pedidos de correção e remoção e filas no backoffice; migration `0013` (TASK-006).
- Outbox, avisos por push e e-mail (adapters locais), preferências de lembrete e atalho de WhatsApp; migration `0014` (TASK-007).
- Fila BullMQ/Redis fora do ambiente local, com worker consumidor, `make test-queue` e job `queue` no CI.
- Agendamentos com confirmação do profissional: horários livres, proteção contra reserva dupla, remarcação, agenda e lembretes (API e web); migrations `0015`/`0016` (TASK-008).

### Localização — `TASK-022` (em andamento, núcleo)

- Migration `0003_task022_geography`: `cities` e `neighborhoods`, com a FK de `audit_logs.city_id`.
- `GET /api/v1/cities/:citySlug/neighborhoods` público, sem coordenadas; `packages/contracts` ganha `location.ts`.
- `GeocodingPort` com adapter local por bairro, Haversine, bounding box, cobertura raio/município e distância em faixas.
- `make db-seed` cria Socorro com 14 bairros do OpenStreetMap (© Contribuidores do OpenStreetMap, ODbL); ainda falta atribuição nas telas e carga para produção.

### Mídia — `TASK-021` (em andamento, núcleo com armazenamento local)

- Migration `0002_task021_media`: `media_assets` e `media_variants` com enums, checks de coerência (finalidade, tipo, escopo, `ready`, exclusão) e índices. `business_id` fica sem FK até `businesses` (`TASK-005`).
- `ObjectStoragePort` com driver `local` (`STORAGE_DRIVER=local`, pasta `.dev-storage/` fora do Git): URLs assinadas por HMAC servidas pela API em `/local-storage/*`, com `content-type` e tamanho máximo assinados. O driver local é recusado fora de development/test/ci; o adapter DigitalOcean Spaces vem quando houver um Space.
- `/api/v1/media`: intenção de upload direto, `complete` idempotente e leitura com URLs assinadas curtas. A autorização vem de resolvedores registrados pelas tasks donas de cada contexto; sem resolvedor, a finalidade responde `422` com o erro de campo `purpose_unavailable`.
- Processamento com Sharp 0.35.6 por fila inline: formato real conferido, limite de pixels antes de decodificar, orientação aplicada, EXIF/GPS e demais metadados removidos, master e variantes WebP sem upscale com SHA-256, PDF de evidência validado pelos magic bytes e expiração de uploads abandonados.

### Marca, site institucional, web app e backoffice — `TASK-004` (em andamento)

- `packages/brand`: tokens de `BRAND.md`/`DESIGN_SYSTEM.md` em TypeScript (px numéricos, consumíveis por web e React Native) e `theme.css` gerado para Tailwind CSS v4, com as paletas padrão desativadas; masters SVG de logo distribuídos sem alteração. Sem componentes, hooks ou dependências de runtime.
- `apps/site`: Next.js 16 independente com homepage institucional static-first em `/` (`app/page.tsx` → `screens/MarketingHomeScreen.tsx`), sem JavaScript de aplicação no cliente, metadata/canonical/Open Graph gerado no build, `sitemap`, `robots` indexável só em produção e cabeçalhos de segurança. Conteúdo derivado do PRD, sem métricas, depoimentos, parceiros, anúncios ou badges de loja sem link real.
- `apps/web`: Next.js 16 com shell acessível e rotas `/`, `/business`, `/sign-in`, `/sign-up` e `/account`. A sessão usa o Better Auth client com cookie HttpOnly via proxy same-origin para a API, e há guard server-side em `/account`. Inclui o cliente HTTP único (`lib/api`, envelope ADR 0015, `ApiRequestError` por `error.code`, `Idempotency-Key`), o mapper `422 → Bit Form` e o kit `components/form/` sobre Base UI + `@lehnihon/bit-form` 2.2.35, com máscaras do Bit Form e DTO canônico. Formulários de login, cadastro e perfil. O lint bloqueia outras bibliotecas de formulário/máscara.
- `apps/admin`: backoffice Next.js 16 separado, nunca indexado e sem cadastro público. Tem guard server-side por papel (a API continua sendo a fronteira), shell de estação operacional com ambiente visível e módulos por papel, e visão geral sem KPIs inventados. A gestão de papéis administrativos lista por cursor, concede e revoga com motivo obrigatório, confirmação e mensagens por `error.code`. Kit de formulários, cliente HTTP e mapper `422` são próprios do admin.
- `apps/mobile`: Expo SDK 58 (React Native 0.88, Expo Router) com abas Início/Negócios/Conta e telas de login, cadastro e conta. A sessão usa `@better-auth/expo` com `expo-secure-store` (sem AsyncStorage nem cookie jar nativo); destino pós-login de deep link passa por lista fechada de rotas; logout e `401` limpam o SecureStore pelo `sign-out` do plugin. Inclui cliente HTTP próprio (`Cookie` + `expo-origin`, `Idempotency-Key` via `expo-crypto`), kit nativo Bit Form em `components/form/` e fontes Sora/Manrope só nos pesos usados. Smoke no emulador Android contra a API local; o iOS segue pendente.
- QA de `CLIENT-09` nas superfícies web, contra a API local: axe-core 4.14 (WCAG 2.2 AA + boas práticas) sem violações nas rotas de site, web e admin em 320–1440 px, além de teclado, foco, reflow e zoom. Correções: o valor do select dos kits web/admin quebra linha em vez de truncar (o fuso horário longo alargava `/account` para 399 px em 320 px); as grades de coluna única usam `grid-cols-1`; os contêineres com rolagem horizontal do admin são `relative` (o `sr-only` da tabela alargava `/access` para 641 px); o `theme.css` passa a emitir texto, espaçamento e breakpoints em `rem`, para respeitar a fonte do navegador. No app Android, com fonte do sistema em até 2,0: as opções do select viram coluna (a marca "Selecionado" era cortada ao lado de rótulos longos) e os botões ganham folga vertical.
- Web e admin testam o build: os chunks de cliente não podem trazer banco, adapters do servidor, endereço interno da API nem segredos, e os cabeçalhos de segurança precisam estar aplicados. O web também não pode chamar a API administrativa.
- `apps/api`: `TRUSTED_ORIGINS` aceita o scheme exato do app (`boramarca://`); os origin checks de `/api/auth` e `/api/v1` usam o header `expo-origin` quando não há `Origin`, aceitando o scheme do app como o Better Auth, e o repassam como `Origin` ao Better Auth.


### Envelope de respostas da API — `TASK-032`

- [ADR 0015](adr/0015-api-response-envelope.md): todo sucesso de `/api/v1` sai como `{ data, meta: { requestId } }`; listas como `{ data: [], meta: { requestId, page: { limit, nextCursor, hasMore } } }`; erro continua `{ error }`. Sem `message` de sucesso e sem `total`/número de página.
- `packages/contracts`: `dataEnvelopeSchema`, `pageEnvelopeSchema`, `responseMetaSchema`, `pageMetaSchema`; `cursorPageSchema`/`CursorPage` removidos.
- `apps/api`: `ResponseEnvelopeInterceptor` global, `PageResult`/`toPage()`, `ApiJsonResponse` documentando o envelope e `ApiPageResponse`; `/api/auth/*` inalterado.

### Camadas da API e erros de domínio — `TASK-031`

- [ADR 0014](adr/0014-api-layering-and-domain-errors.md): controller só valida e delega; service aplica regras e lança `DomainError` (sem dependência de HTTP, utilizável pelo worker); repository só persiste e nunca devolve string de status como erro. Motivado por `UserProfilesRepository.update` retornar `'invalid_quiet_hours'` para o controller interpretar.
- `apps/api`: novo `UsersService`, regras puras em `user-profile.rules.ts`, erros por módulo (`users.errors.ts`, `admin-roles.errors.ts`), `AllExceptionsFilter` com mapa exaustivo `code → status`, helpers `@IdempotencyKey()`, `@RequestId()`, cursor genérico, `definedFields()` e `DatabaseHealth`; `AuditService` renomeado para `AuditLogRepository`; lint impede repository de importar erros e controller de acessar banco.
- Contrato: novo código `service_unavailable`; `/api/v1/ready` com banco fora responde `503 service_unavailable` (antes `internal_error`).
- Convenções de cliente HTTP/erros para web, admin e mobile em ARCHITECTURE §9.3 e `TASK-004` (`CLIENT-08a`, `AC-07c`).

### Fundação de API, banco e autenticação — `TASK-003`

- `apps/api` em NestJS 12 ESM com entrypoints HTTP e worker separados, PostgreSQL/Drizzle com migrations versionadas e runner com advisory lock (sem migration no startup), Better Auth 1.7.30 com e-mail e senha montado por API oficial (`toNodeHandler` + guard global), Swagger em `/api/docs` e envelope de erros com `requestId`/`fieldErrors`.
- Tabelas de aplicação `user_profiles`, `user_consents` (idempotente por `Idempotency-Key`), `admin_role_assignments` e `audit_logs`; consentimentos e auditoria são append-only também no banco, por triggers.
- Segurança: verificação de e-mail antes do login, reset que revoga sessões, CSRF por origem em `/api/v1` e `/api/auth/*`, CORS por allowlist, rate limits persistidos e imunes a `X-Forwarded-For` forjado, sessão recente para funções administrativas e proteção do último admin, inclusive sob concorrência.
- `make db-seed` passa a criar usuários sintéticos de desenvolvimento; `make validate` e o CI ganham PostgreSQL real e as checagens `auth:check`/`db:check`. CI real verde; `TASK-003` concluída e `TASK-004`, `TASK-021` e `TASK-022` liberadas para `ready`.

### Máscaras e validação sempre pelo Bit Form

- Todo formulário de web, admin e mobile aplica máscaras somente com `@lehnihon/bit-form/mask` e valida somente com o resolver Zod do bit-form; outras bibliotecas de máscara, formatação manual e validação ad hoc em componentes ficam proibidas. Máscara é apresentação: o DTO segue o formato canônico (E.164, CEP só dígitos, minor units, ISO). AGENTS, [ADR 0003](adr/0003-form-validation.md) (esclarecimento, sem substituir a decisão), arquitetura, design system e `TASK-004` (`CLIENT-08`, `AC-07a`) foram atualizados. Nenhum formulário existe ainda.
- Cada superfície (web, admin, mobile) terá um kit reutilizável de campos bit-form em `components/form/` (texto, textarea, número/valor, telefone, CEP, data, hora, select, combobox, radio group, checkbox, switch e resumo de erros); sem kit compartilhado entre superfícies sem ADR. Registrado em AGENTS, arquitetura, design system e `TASK-004` (`AC-07b`).

### Fundação do monorepo — `TASK-002`

- Workspace pnpm/Turborepo, presets TypeScript `strict`/ESM, `packages/config`, `packages/contracts`, fronteiras de dependência, varredura de segredos, Makefile, `compose.yaml` só com PostgreSQL, guards de `db-reset`/`db-seed` e CI no GitHub Actions. Todos os targets locais e o CI foram executados com sucesso; `TASK-002` foi concluída e `TASK-003` foi liberada para `ready`.
- Corrigidos antes do primeiro uso: `make db-reset` ignorava `APP_ENV` do ambiente por causa do `include .env`; a varredura de segredos não rodava em caminhos com espaço/symlink; `pnpm/action-setup@v4` não instalava pnpm 12.

### Identidade visual Opção 04 — `TASK-030`

- A logo foi trocada pelo balão-agenda (opção 01 de 5 propostas, em `brand/opcoes/`): balão de conversa azul com argolas de calendário verdes e check, em lockup horizontal com `Bora Marca?` e a tagline. `logo.svg`, `logo-mark.svg` e `logo-monochrome.svg` foram substituídos, e `BRAND.md` e `brand/README.md` foram atualizados. A troca foi pedida pelo usuário.
- A assinatura tipográfica vertical de `TASK-016` foi substituída pela Opção 04: símbolo circular com arcos azul e verde, check, aperto de mãos, wordmark `Bora Marca?` em uma linha e tagline `AGENDAMENTO DE SERVIÇOS`. A troca foi aprovada explicitamente pelo usuário.
- [`logo.svg`](brand/logo.svg) (480×400), [`logo-mark.svg`](brand/logo-mark.svg) (280×280) e [`logo-monochrome.svg`](brand/logo-monochrome.svg) (480×400) são os novos masters; todos usam paths/formas sem `<text>`, scripts, raster ou recursos externos, e o monochrome usa somente `currentColor`.
- A paleta de marca passa a `color.brand.blue` `#2B5CE6` e `color.brand.green` `#24B46A`; a tagline usa `color.text.secondary` `#58645F`. O verde fica restrito a acento/símbolo/superfície com texto `ink`, pois tem contraste aproximado de `2.53:1` sobre `warm background`.
- `docs/BRAND.md`, `docs/DESIGN_SYSTEM.md`, `docs/brand/README.md`, `README.md`, índice, roadmap e tasks dependentes foram reconciliados. `TASK-030` foi concluída como documentação; `TASK-004`/`TASK-014` passam a consumir os novos masters, sem runtime implementado.

### Créditos unificados e promoções profissionais — `TASK-028`

- Cotações e promoções passam a compartilhar **um saldo único de créditos de ação por usuário**, com teto total de **5** e sem expiração individual enquanto a conta estiver ativa. `free` recebe 1 crédito inicial permanente, sem cota mensal, e +1 permanente por nível 2–4, uma única vez e sem substituição. Qualquer plano pago ativo (`customer_pro` ou `professional_plus`) concede uma **única recarga de +3 por mês-calendário UTC**, sem somar os dois planos, limitada ao teto 5; o excedente é descartado, sem crédito pendente. Créditos do `professional_plus` ficam no `user_id` titular da concessão e podem ser usados em qualquer negócio onde ele tenha membership autorizado.
- Cada `service_request` direto/aberto ou promoção publicada consome 1 crédito, em transação atômica/idempotente e FIFO entre lotes ativos; rascunho/erro técnico/validação não consome e não há devolução padrão após envio/publicação/pausa/encerramento. O contador/barra único exibe `X/5`, próxima recarga e motivo de bloqueio; créditos não alteram ranking, propostas ou agenda.
- Profissional `claimed`/aprovado pode publicar promoção de serviço ativo, produto ativo ou oferta customizada com categoria, sem aprovação prévia e sem push. Consome 1 crédito, dura 7 dias por padrão (máximo 30), sem renovação automática, com até 5 promoções ativas por perfil; pausar/encerrar/expirar/remover não devolve crédito.
- Home pública de clientes (`apps/web`/app) ganha seção própria “Promoção” filtrada por cidade/área, com o mesmo tratamento, ordenação orgânica/rotativa e posição para perfis pagos e gratuitos, sem “patrocinado”, leilão ou boost pago. `unclaimed`, suspensos, inativos e expirados não entram; card/detalhe de promoção de perfil gratuito é público e limitado, mas perfil completo, catálogo e contato exigem login. Denúncia e moderação posterior podem pausar/remover com auditoria; não há push.
- [ADR 0013](adr/0013-unified-credits-and-professional-promotions.md) substitui o modelo de créditos do [ADR 0012](adr/0012-customer-pro-plan-and-quote-credits.md), que passa a `Superseded`. PRD, schema (`credit_grants`/`credit_consumptions`, `promotion_posts`/`promotion_reports`), arquitetura, design system, marca, README/AGENTS, roadmap e tasks 011/013/014/026/027/029 foram reconciliados; `TASK-028` foi concluída como documentação e `TASK-029` implementa promoções/home. Nenhum runtime foi implementado.

### Plano Cliente Pro, créditos de cotação e remoção de cupons/benefícios — `TASK-026`

- `customer_club` foi renomeado para **`customer_pro`** (“Cliente Pro”). Todo cliente começa em `free`; o `customer_pro` é concedido manual/promocionalmente no MVP, sem cobrança automática, e adiciona **5 cotações mensais por período renovado**, não acumuláveis, com teto de 5 e expiração no fim do período.
- Créditos de cotação: `free` recebe 1 crédito inicial permanente, sem cota mensal; cada novo nível (2, 3 e 4) concede +1 crédito permanente, uma única vez e sem substituição, preservado em queda de nível salvo fraude/ajuste auditado. Cada `service_request` direto ou aberto consome 1 crédito, primeiro dos mensais e depois dos permanentes, na mesma transação/idempotência; erro técnico não consome e cancelamento/expiração não devolve por padrão. O contador e a barra acessível `5/5` exibem saldo mensal, permanente separado e renovação, sem efeito em ranking.
- O selo “Cliente Pro” aparece somente no perfil do cliente, derivado de assinatura ativa; não é “Verificado”, não garante pagamento, não aparece a profissionais antes do aceite e não altera busca, propostas ou ranking.
- Foram removidos do MVP: cupons, `partner_coupon`, `benefit_campaigns`, `benefit_redemptions`, resgates de parceiros, eventos `gamification.benefit_unlocked`/`benefit_redeemed`, alertas de novas vagas, acesso antecipado de agenda e a parte de `temporary_unlock` que antecipava ao cliente. A liberação temporária de 2 fotos de fornecedor permanece.
- [ADR 0012](adr/0012-customer-pro-plan-and-quote-credits.md), PRD, schema, arquitetura, design system, marca, README/AGENTS, roadmap, índice e tasks 009/011/013/014/017 foram reconciliados. `TASK-026` foi concluída como documentação; `TASK-027` implementa créditos, consumo e contador; `TASK-014` passa a exigir `AC-MVP-039`. Nenhum runtime foi implementado e a validação final passou sem erros.

### Mídia, perfil público, booking instantâneo e geodados — `TASK-025`

- DigitalOcean Spaces privado foi escolhido para mídia, com upload direto por URL pré-assinada, Sharp/WebP no worker, variantes em `media_variants`, remoção de EXIF/GPS de toda imagem, retenção/lifecycle e CDN público restrito a derivados de perfil `professional_plus` ativo. Existe uma única logo/imagem por negócio (foto ou logo); não há avatar de usuário/staff, foto em review ou comprovante de pagamento.
- A visibilidade pública passa a ser explícita: visitante sem login vê apenas página Pro completa e página mínima de `unclaimed`; cliente autenticado vê também perfis gratuitos aprovados. `unclaimed` não recebe mídia, catálogo, agenda, WhatsApp, reviews ou peso. A busca aplica filtros obrigatórios antes do score orgânico 30/25/15/15/10/5; `professional_plus` vinculado ao `business_id` multiplica o score por `1,25` após filtros, sem garantia de topo, leilão ou bônus oculto de gamificação. Reviews são 15% bayesianos e somente texto. Na expiração, página/link/SEO, peso e derivados CDN são revogados sem apagar dados.
- O booking online padrão nasce `confirmed` em transação atômica, sem aprovação do profissional. Limites: 1 ativo por cliente/staff (ou negócio sem staff) e 3 futuros globais, contando somente `confirmed`/`on_the_way`/`in_progress` com `ends_at > now()`; passado sem baixa não bloqueia nem vira `completed`, e cancelar libera para rebook. Share pós-confirmação no WhatsApp não altera estado.
- Localização ganha `neighborhoods`/centroides, metadados de precisão/fonte/visibilidade, captura por CEP/endereço, GPS consentido ou pin manual, cobertura por raio/município, bounding box + Haversine e score neutro para dados ausentes; endereço/coordenadas exatas permanecem privados e API paga de mapas não é requisito.
- [ADR 0008](adr/0008-media-storage-and-upload.md), [ADR 0009](adr/0009-professional-public-profile-and-visibility.md), [ADR 0010](adr/0010-location-and-proximity.md) e [ADR 0011](adr/0011-instant-booking-and-anti-abuse.md), PRD, schema, arquitetura, design system, marca, README/AGENTS e roadmap foram atualizados. `TASK-021`–`TASK-024` implementam as frentes; `TASK-013`/`TASK-008`/`TASK-014` foram reconciliadas. `TASK-025` foi concluída como documentação, com `implementation_status: completed`; nenhum runtime foi implementado.

### Redesign da assinatura visual — `TASK-016`

- A assinatura inicial com símbolo B/check foi substituída por um lockup tipográfico vertical com `Bora` sobre `Marca!`, iniciais maiúsculas, Sora `650`/`800` e exclamação coral inclinada em `12°`. A composição é mais editorial e não reutiliza o emblema anterior.
- [`logo.svg`](brand/logo.svg) e [`logo-monochrome.svg`](brand/logo-monochrome.svg) contêm o lockup vertical; [`logo-mark.svg`](brand/logo-mark.svg) passa a ser o monograma `B!` para avatar, favicon e app icon. Todos os caracteres estão convertidos em paths, sem dependência de fonte ou recursos externos.
- `docs/BRAND.md` e `docs/brand/README.md` foram atualizados com caixa, disposição, contraste, safe area, tamanhos mínimos, incorporação e licença SIL OFL 1.1 da Sora. O lockup foi inspecionado em `64px` e o monograma em `24px`.
- `TASK-004` e `TASK-014` passam a depender também de `TASK-016` para consumir e validar os assets vigentes. `TASK-016` foi concluída com `implementation_status: completed` após validação de XML, ARIA, links, whitespace, dependências e diff; nenhum runtime foi implementado.

### Pedido aberto por categoria e ondas de prioridade — `TASK-019`

- `FR-REQUEST-007` foi promovido ao `MVP`: além do modo direto, o cliente pode abrir pedido por categoria, sem negócio inicial, com 48 horas de vigência e orçamentos independentes.
- O matching considera negócios reivindicados/aprovados, cidade/área, serviço ativo na categoria ou descendente e predefinição por categoria; todos os elegíveis recebem invitation durável, sem limite arbitrário.
- `professional_plus` ativo na criação recebe a oportunidade em `t0`; demais recebem em `t0+6h` se houver prioritário elegível e o pedido seguir aberto/sem aceite, ou imediatamente se nenhum prioritário for elegível. Concessões manuais/promocionais contam no MVP.
- A prioridade é somente temporal: não altera elegibilidade, ordem/preço das quotes, distância ou decisão do cliente. O schema ganhou `quote_lead_early_access_minutes`, invitations/waves e preferências por categoria.
- Antes do aceite, o pedido expõe apenas iniciais e bairro, categoria, descrição, urgência e janela; mídia, endereço completo, coordenadas e contato permanecem privados. Após o aceite, somente cliente e negócio escolhido recebem dados completos e ações de WhatsApp/e-mail; não há chat.
- [ADR 0006](adr/0006-open-category-quote-distribution.md), PRD, schema, arquitetura, design system e tasks foram atualizados. `TASK-017` implementa pedido aberto/conversão e `TASK-018` as ondas; `TASK-014` passa a exigir evidências de `AC-MVP-028`–`030`. `TASK-019` foi concluída com `implementation_status: completed` após validação de links, IDs, passos, dependências, XML e whitespace; nenhum runtime foi implementado.

### Catálogo opcional, preços flexíveis e carrinho WhatsApp — `TASK-020`

- Perfis `claimed`/aprovados podem existir sem catálogo, declarar `business_quote_categories` e receber orçamentos; WhatsApp comercial direto permanece disponível sem pedido. Booking/carrinho internos continuam exigindo serviço/produto compatível.
- `price_type` passa a `fixed`, `from`, `range` e `on_request`, com mínimo/máximo/nota. Preço é referência pública, não cobrança; `on_request` é “sob consulta”, permanece nulo e não bloqueia agendamento.
- O carrinho tem WhatsApp como finalização principal, com mensagem de itens/opções/quantidades, preços conhecidos ou “a confirmar” e fallback de cópia para URL longa. `cart_handoff` não cria order, reserva, review ou pontos.
- Pedido interno é ação secundária apenas quando todos os itens têm total calculável; nesse caminho permanecem estados, snapshots, confirmação e elegibilidade de review.
- [ADR 0007](adr/0007-optional-catalog-and-whatsapp-commerce.md), PRD, schema, arquitetura, design system e tasks 005/008/010/017/014 foram atualizados. `TASK-020` foi concluída com `implementation_status: completed` após validação de links, IDs, etapas, dependências e diff; nenhum runtime foi implementado.

## [Unreleased] — 2026-12-11

### Ampliação de experiência, marca e operação — `TASK-015`

- O [ADR 0005](adr/0005-client-surfaces-and-experience.md) estende as decisões existentes com `apps/site`, um Next.js público, institucional, independente e static-first na rota `/`, sem misturar marketing, aplicação operacional e backoffice. As quatro superfícies voltadas a usuários passam a ser site, web, mobile e admin; web é a versão responsiva das jornadas centrais mobile, com paridade funcional e exceções de plataforma explícitas, enquanto admin permanece separado e restrito.
- [docs/BRAND.md](BRAND.md) e [docs/DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) definem identidade, tokens, conteúdo, componentes, blueprints por superfície, acessibilidade WCAG 2.2 AA, reduced motion, anti-padrões visuais genéricos e QA responsivo. [docs/brand/README.md](brand/README.md) indexa os três masters vetoriais [`logo.svg`](brand/logo.svg), [`logo-mark.svg`](brand/logo-mark.svg) e [`logo-monochrome.svg`](brand/logo-monochrome.svg), com regras de uso e exports futuros.
- O futuro `packages/brand` compartilhará somente tokens e assets estáticos de marca, sem componentes, telas ou pacote UI universal. As tasks futuras foram atualizadas para incorporar o site, a identidade, a paridade web/mobile, os quality gates visuais e os novos limites de implementação e release.
- A agenda profissional ganha os requisitos `FR-BOOKING-009`–`013`: visões operacionais de dia/semana e navegação mensal, escopos autorizados, filtros, conflitos e bloqueios visíveis, gestão de disponibilidade, reatribuição com prevenção transacional de conflito, timezone IANA e alternativas acessíveis por plataforma.
- Os lembretes ganham os requisitos `FR-NOTIFICATION-009`–`015`: padrões de 24h/1h e caso `immediate`, canais e destinatários com fallback, preferências, cancelamento e substituição em mudanças, revalidação no worker, deduplicação, horário silencioso e descarte de envios obsoletos, separados dos avisos críticos.
- Foram acrescentados os critérios `AC-MVP-024`–`027`, cobrindo respectivamente site institucional, agenda profissional, lembretes e paridade web/mobile. Nenhum deles está declarado como atendido.
- `TASK-015` foi concluída com `implementation_status: completed` após validação de links, SVGs, requisitos, dependências, passos e contrastes; suas evidências estão no arquivo da task. `TASK-002` continua `ready`, sem implementação iniciada. Esta ampliação é documental: nenhum runtime de aplicação, pacote executável, integração, container ou comando de automação foi implementado.

### Documentação fundacional

- `PRD.md` registra visão, piloto em Socorro-SP, catálogo híbrido, jornadas, requisitos `FR-*`/`NFR-*`, máquinas de estado, políticas, riscos e critérios `AC-MVP-*` da futura primeira versão utilizável.
- `ARCHITECTURE.md` registra a arquitetura-alvo de monolito modular, monorepo, clientes, autenticação, formulários, filas, ambientes, testes e limites de deployment, sem afirmar que esses componentes existam.
- `DATABASE_SCHEMA.md` registra o modelo conceitual/lógico planejado, ownership do schema Better Auth, invariantes, índices, transações, idempotência, retenção e rastreabilidade.
- `docs/adr/0001-monorepo-structure.md` registra pnpm workspaces, Turborepo, TypeScript `strict`, ESM e a separação entre `apps/web` e `apps/admin`.
- `docs/adr/0002-local-infrastructure.md` registra PostgreSQL como único serviço Docker local, adapter `inline` apenas local e Redis/BullMQ real em CI/staging/produção, além da futura stack production-like.
- `docs/adr/0003-form-validation.md` registra o uso oficial de `@lehnihon/bit-form` com Zod em web/admin/mobile e o mapeamento padronizado de erros `422`.
- `docs/adr/0004-authentication.md` registra Better Auth na API e nos clientes, ownership do schema gerado, sessões, deep links e autorização com resource ownership.
- `docs/adr/README.md` define numeração, status e manutenção dos registros de decisão.
- `docs/ROADMAP.md` estabelece as 14 fases/tasks originais, dependências, guardrails, Definition of Ready, Definition of Done, governança e rastreabilidade; `TASK-015` foi adicionada posteriormente como ampliação documental.
- `docs/tasks/README.md` e `docs/tasks/TEMPLATE.md` estabelecem o índice e o padrão operacional das tasks.
- `docs/tasks/TASK-001-documentation-foundation.md` foi concluída após revisões de consistência e registra as evidências da entrega documental.
- `docs/tasks/TASK-002-monorepo-foundation.md` foi liberada como `ready`, sem implementação iniciada; `TASK-003` a `TASK-014` permanecem em `backlog` com `implementation_status: not_started`.

### Documentos raiz

- `README.md` e `AGENTS.md` foram criados na raiz. O `README.md` apresenta o produto, seu estado de planejamento, a stack-alvo e links para a documentação fundacional; o `AGENTS.md` consolida instruções obrigatórias de leitura, nomenclatura, guardrails, arquitetura, dados, ambientes e fluxo de tasks. A existência e os links de ambos foram verificados durante o fechamento de `TASK-001`.

### Políticas centrais registradas

- Não haverá publicidade em nenhuma área, plano, cidade ou formato; destaque orgânico limitado, badges e campanhas não patrocinadas de benefícios de parceiros não são inventário publicitário nem incluem posicionamento pago.
- Pagamentos entre clientes e fornecedores são diretos no `MVP`; não haverá gateway, split, custódia, repasse, taxa transacional ou armazenamento de dados sensíveis de cartão. A reconciliação documental fixa `direct_payment_method` com `pix`, `cash`, `provider_card_machine` e `other_direct` em todas as migrations e contracts de engajamento.
- O primeiro `MVP` não terá cobrança automática de assinatura; planos adicionais serão concedidos manual ou promocionalmente, com vigência e auditoria.
- O `MVP` não terá chat interno complexo. Estados estruturados, quotes versionadas e atalho `wa.me` não implicam conversa, envio, entrega ou leitura.
- Reviews dependem de contratação real `completed` e elegível; pontos são idempotentes, independentes de nota positiva e revertidos por lançamentos compensatórios.
- Benefícios de parceiros do `MVP` usam `benefit_campaigns` e `benefit_redemptions`, com no máximo um `redeemed` por usuário/campanha, retry controlado após `cancelled`/`expired` na mesma linha, `total_quantity` positiva, capacidade atômica e idempotência; `entitlement_grants` fica restrito a capacidades temporárias da plataforma. A implementação dessas tabelas pertence a `TASK-013`, após a fundação de planos e gamificação.
- Tracking exige `on_the_way`, consentimento por sessão, autorização por recurso e polling autenticado; revogação encerra imediatamente a ingestão, e pontos precisos e metadados possuem retenção limitada.
- O ambiente local usará adapter `inline` somente para comportamento local visível. Redis/BullMQ real, com retries, isolamento de falhas, idempotência e inspeção operacional, é obrigatório no `MVP` para release de produção e será validado em CI/staging.
- Seeds e resets são restritos ao desenvolvimento; produção usa migrations controladas e nunca executa seed/reset automático.

### Estado de implementação

- Nenhuma aplicação, runtime, API, migration física, seed executável, integração externa, fila, pipeline, container, pagamento ou funcionalidade de produto foi implementado por esta entrega.
- Todos os targets `make` e comandos de pacote mencionados na documentação permanecem planejados até suas respectivas tasks serem concluídas.
- Nenhum critério `AC-MVP-*` é declarado como atendido.
- Deploy remoto e um eventual `make deploy` permanecem indecisos até a escolha de provedor, registry, rede, secrets e estratégia de rollback.

## Política para próximas entradas

Novas entradas devem registrar apenas mudanças significativas, por exemplo:

- criação ou revisão relevante de requisitos, arquitetura, schema, ADRs, roadmap ou políticas;
- conclusão de uma task com evidências e impacto perceptível na engenharia ou no produto;
- introdução ou alteração comprovada de comandos, ambientes, integrações e quality gates;
- mudança de status de release, riscos relevantes ou decisões de go/no-go;
- correções que alterem comportamento documentado ou expectativas de operação.

Não criar uma entrada para cada checkbox, edição tipográfica, pequeno ajuste de redação ou atualização rotineira de progress log. Esses detalhes permanecem na task correspondente. Ao promover uma mudança para uma futura release, preservar o histórico em `Unreleased` conforme o processo de release adotado, sem retroativamente declarar entregas anteriores.
