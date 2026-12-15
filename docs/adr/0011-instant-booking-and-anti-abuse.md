# ADR 0011: Agendamento instantâneo e limites antiabuso

- **Status:** Accepted
- **Data:** 2026-12-14

## Contexto

A agenda pública precisa converter intenção em horário reservado sem uma fila de aprovação que reduza a confiança e permita que o profissional segure indefinidamente um cliente. Ao mesmo tempo, uma conta pode tentar monopolizar horários ou criar reservas em série contra o mesmo profissional.

O fluxo anterior nascia em `pending_provider` e expirava em 24h. Isso é útil apenas como exceção manual, não como jornada padrão. Também faltava um limite explícito para reservas futuras e uma regra clara para agendamentos passados que o profissional não encerrou.

## Decisão

- O agendamento online padrão nasce **`confirmed`** na mesma transação que valida disponibilidade e bloqueia o intervalo. Não existe aprovação do profissional no fluxo instantâneo.
- `booking_mode = instant` é o padrão; `manual_optional`/`pending_provider` permanece uma exceção opcional/legada, com expiração no menor entre 24 horas e o início.
- A confirmação exige autenticação do cliente. Visitante pode consultar disponibilidade em página Pro, mas não concluir reserva sem login.
- Limites de reservas ativas por cliente:
  - **1** por profissional/staff escolhido, ou por negócio quando não há staff atribuído;
  - **3** futuras globalmente.
- “Ativa” significa `confirmed`, `on_the_way` ou `in_progress` com `ends_at > now()` em UTC. `ends_at <= now()` não bloqueia nova reserva, mesmo que o profissional não tenha dado baixa.
- Agendamento passado sem baixa permanece visível como “Aguardando atualização do profissional”. Não é convertido automaticamente em `completed`, não gera review/pontos e não conta para o limite.
- Para escolher outro horário com o mesmo profissional, o cliente cancela a reserva ativa e reserva novamente. O cancelamento libera a cota imediatamente; exceções de reagendamento assistido continuam preservadas quando existirem.
- O profissional pode configurar disponibilidade e desligar booking online, cancelar com motivo, bloquear clientes e registrar no-show. Verificação de conta/contato, rate limits e cooldown por cancelamentos/no-show reduzem abuso, sempre com auditoria.
- Após a confirmação, um botão de compartilhamento no WhatsApp envia um resumo do agendamento. O clique é apenas handoff externo: não altera estado, não confirma envio/leitura e não substitui notificações da plataforma.
- Pagamento, depósito, multa financeira e cobrança permanecem fora do fluxo. Conclusão exige execução registrada/confirmada conforme as regras existentes.

## Alternativas consideradas

### Manter aprovação do profissional como padrão

Daria controle ao fornecedor, mas cria espera, expiração e incerteza para o cliente. O booking instantâneo é a jornada principal; aprovação fica como opção.

### Sem limite de reservas ativas

Simplificaria a implementação, porém permitiria monopolização de horários e abuso por contas novas. Os limites por profissional e global são explícitos.

### Contar reservas passadas não encerradas

Puniria o cliente por falha operacional do profissional. O critério temporal `ends_at > now()` evita bloqueio indevido; a pendência continua visível para resolução.

### Concluir automaticamente após o horário

Criaria histórico falso, crédito indevido de pontos/review e disputas sem confirmação de execução. O sistema apenas sinaliza que o atendimento aguarda atualização.

### Compartilhar no WhatsApp como confirmação da reserva

Confundiria handoff externo com evento transacional. A reserva é confirmada no servidor; o share é conveniência.

## Consequências

### Positivas

- O cliente obtém confirmação imediata e o horário fica bloqueado de forma atômica.
- Limites reduzem monopolização sem sacrificar a agenda normal.
- Reservas passadas não bloqueiam clientes por omissão do profissional.
- O cancelar-e-reservar tem comportamento previsível e auditável.
- WhatsApp permanece um atalho útil sem criar estados falsos.

### Negativas, riscos e custos

- A criação concorrente precisa de lock/exclusion constraint e testes de corrida.
- O limite global e por profissional exige consulta indexada e transação consistente; regras mal implementadas podem gerar falsos positivos.
- Cooldown/rate limit deve evitar punir clientes legítimos e precisa de revisão administrativa.
- Profissionais ainda precisam atualizar estados após o horário; a UI deve tornar a pendência visível sem bloquear novas reservas indevidamente.
- A exceção de aprovação manual adiciona complexidade e deve permanecer desligada por padrão.

### Impacto na implementação e na operação

`TASK-008` mantém a agenda base; `TASK-023` implementa booking instantâneo, limites, cancelamento/rebook e share; `TASK-004` fornece autenticação e clientes; `TASK-024` integra booking na página pública; `TASK-014` exige evidências de `AC-MVP-037`. Nenhum fluxo é implementado por este ADR.

## Referências

- [PRD](../../PRD.md)
- [ARCHITECTURE](../../ARCHITECTURE.md)
- [DATABASE_SCHEMA](../../DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md)
- [ROADMAP](../ROADMAP.md)
- [TASK-008](../tasks/TASK-008-scheduled-bookings.md)
- [TASK-023](../tasks/TASK-023-instant-booking-and-limits.md)
- [TASK-025](../tasks/TASK-025-media-profile-booking-geography-planning.md)
