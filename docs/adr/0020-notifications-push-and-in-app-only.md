# ADR 0020: Avisos só por push e alerta no app; e-mail só transacional

- **Status:** Accepted
- **Data:** 2026-12-17
- **Atualiza:** [ADR 0017](0017-brevo-and-whatsapp-cloud-api-without-sms.md)

## Contexto

O ADR 0017 previa e-mail (Brevo) também como canal de avisos e lembretes. A decisão do produto é simplificar: avisos chegam por **push** e por um **alerta dentro do app ou painel**, para cliente, profissional e equipe. E-mail e WhatsApp ficam para o que não tem alternativa dentro do produto.

## Decisão

- **Avisos e lembretes** (cliente e profissional): toda notificação é gravada na caixa interna (`/me/notifications`, web e app); o push é a entrega extra quando há aparelho registrado. Sem aparelho, o aviso vale só na caixa. **Nenhum aviso é enviado por e-mail ou WhatsApp.**
- **Equipe (admin, moderação, suporte):** alerta no painel com a contagem de pendências por fila (`GET /api/v1/admin/alerts`), no menu e na visão geral. Só contagens, filtradas pelo papel; o conteúdo continua nas telas de cada módulo.
- **E-mail transacional** (Brevo, `MailerPort`) permanece para: verificação de conta, recuperação de senha e, como opção, o código da reivindicação.
- **WhatsApp** (Cloud API da Meta) permanece só para o código da reivindicação, com modelo `authentication`. Receber webhook da Meta (status de entrega) não é necessário para enviar e não faz parte desta decisão.
- No banco, o valor `email` do enum `notification_channel` continua existindo para o histórico, sem migration destrutiva; nenhuma entrega nova usa esse canal. As preferências de lembrete passam a ter só o canal `push` (antecedências de 1 dia e 1 hora).

## Consequências

- O fallback "sem aparelho, o lembrete vai por e-mail" deixa de existir; a caixa interna cobre.
- Avisos críticos de segurança dependem do app ou da caixa; quem não abre o app só os vê ao entrar. Aceito para o piloto.
- `FR-NOTIFICATION-001`, `009` e `AC-MVP-010`, `AC-MVP-026` foram reescritos nesse sentido. O estado atual de qualquer registro continua consultável sem notificação.
- A conta do Brevo continua necessária para os e-mails transacionais (`GOLIVE-01` da TASK-034); o push real (Firebase/APNs) segue opcional no lançamento.
