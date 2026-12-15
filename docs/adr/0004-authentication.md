# ADR 0004: Better Auth em API, web, admin e Expo

- **Status:** Accepted
- **Data:** 2026-12-11

## Contexto

O Bora Marca precisa de autenticação consistente em duas aplicações Next.js e em um aplicativo Expo, com autorização server-side para `customer`, `provider`, `business_staff` e `admin`. Sessões por cookie no navegador e sessões em dispositivos possuem mecanismos e riscos diferentes. Deep links mobile, CORS, CSRF, rate limiting e propriedade de recursos precisam fazer parte da decisão, e não ser acoplamentos posteriores.

A API-alvo usa NestJS 12 ESM e Drizzle ORM com PostgreSQL. Não se deve adotar uma integração comunitária Nest sem aprovação apenas para acelerar a fundação. Também é necessário definir quem é dono do schema de autenticação para evitar migrations conflitantes.

O repositório permanece em estado `documentation-only`; esta decisão estabelece a arquitetura-alvo, não uma autenticação já funcional. Regras de identidade e acesso devem ser rastreadas ao [PRD](../../PRD.md), a [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), ao [ROADMAP](../ROADMAP.md) e às [tasks](../tasks/).

## Decisão

Adotar **Better Auth** como solução de autenticação em todos os runtimes, com os seguintes limites.

### Servidor

- `apps/api` usará Better Auth com Drizzle adapter e PostgreSQL.
- As rotas de autenticação ficarão em `/api/auth/*`; recursos REST de negócio permanecem em `/api/v1`, e Swagger em `/api/docs`.
- O Better Auth será o dono do schema gerado de autenticação. O resultado gerado e as migrations derivadas serão versionados e revisados; não haverá edição manual paralela nem duplicação das tabelas de auth no domínio.
- O runner controlado de migrations da API aplicará as mudanças. Upgrades exigirão regeneração, revisão de diff e testes em PostgreSQL real.
- A integração concreta entre Better Auth e NestJS 12 será escolhida e fixada na fundação usando APIs oficiais suportadas e uma composição explícita de handler/guards. Nenhum pacote comunitário de integração Nest está aprovado ou presumido por este ADR.
- Segredos, configuração server-only e adapters administrativos ficam exclusivamente em `apps/api`.

### Web e admin

- `apps/web` e `apps/admin` usarão Better Auth client e sessões com cookies.
- Cookies usarão `HttpOnly`, `Secure` fora do HTTP local, escopo mínimo e política `SameSite` compatível com os fluxos.
- Tokens de sessão não serão armazenados em `localStorage`.
- CORS usará allowlists por ambiente, sem wildcard com credenciais.
- Mutações por cookie usarão proteções CSRF suportadas pelo Better Auth e validação de origem.
- Login, recuperação e outras operações sensíveis terão rate limiting por sinais adequados, sem logs de credenciais ou tokens.

### Mobile

- `apps/mobile` usará `@better-auth/expo` com `expo-secure-store` para dados sensíveis de sessão.
- O retorno por deep link usará schemes/domínios registrados e origins explícitas em `trustedOrigins`, separadas por ambiente.
- Redirects arbitrários serão rejeitados; não se reutilizará cookie web como solução genérica de sessão nativa.
- Logout, revogação e expiração limparão o estado local, e tokens nunca serão enviados a logs ou analytics.
- Expo Push terá consentimento e gestão de device tokens separados da autenticação.

### Autorização

- RBAC inicial: `customer`, `provider`, `business_staff` e `admin`.
- Toda operação protegida combina papel, vínculo ativo e **resource ownership** ou escopo autorizado.
- `business_staff` só acessa negócios vinculados; `provider` não recebe acesso irrestrito por possuir esse papel.
- Queries server-side aplicam escopo de proprietário/tenant, e ações `admin` são auditadas.
- A interface pode adaptar a experiência por papel, mas nunca substitui guards e policies da API.
- Claims OTP, tracking e operações privilegiadas terão limites adicionais definidos na arquitetura, sem reutilizar sessão como única prova de elegibilidade.

A especificação completa está em [ARCHITECTURE.md](../../ARCHITECTURE.md#8-autenticação-e-autorização).

## Alternativas consideradas

### Autenticação própria com JWT e endpoints customizados

Daria controle direto sobre implementação, mas exigiria manter emissão, rotação, revogação, cookies, recuperação e proteções conhecidas. O custo e o risco de segurança não se justificam nesta fase.

### Auth.js, provedor gerenciado ou outra plataforma de identidade

São alternativas tecnicamente possíveis, mas introduziriam outro modelo de integração e/ou dependência externa. A decisão do projeto é padronizar Better Auth com Drizzle e seus clientes web/Expo.

### Dependência comunitária de integração NestJS escolhida agora

Poderia reduzir código de composição, mas ainda não foi avaliada nem aprovada para NestJS 12 ESM. A fundação deverá escolher uma integração suportada sem presumir esse pacote.

### localStorage para sessões web

Facilitaria acesso via JavaScript, mas aumentaria exposição a XSS e conflitaria com o modelo escolhido de cookies `HttpOnly`. Foi rejeitado.

### AsyncStorage ou cookies web para sessão mobile

Não atende ao requisito de armazenamento seguro no dispositivo ou ignora diferenças do fluxo nativo. A escolha é `@better-auth/expo` com `expo-secure-store` e deep links confiáveis.

### Autorização apenas por papel ou apenas no frontend

RBAC sem ownership permitiria acesso indevido entre recursos de usuários com o mesmo papel; autorização apenas visual seria contornável. Ambas foram rejeitadas.

## Consequências

### Positivas

- Um modelo de identidade coerente para API, dois apps web e Expo.
- Drizzle adapter mantém os dados de autenticação no PostgreSQL e no processo de migrations controlado.
- Cookies `HttpOnly` reduzem exposição de tokens no navegador; SecureStore atende à fronteira mobile.
- `trustedOrigins` e deep links explícitos reduzem redirects e origins não confiáveis.
- RBAC combinado com ownership protege recursos entre usuários e negócios distintos.
- A ownership do schema gerado reduz conflitos e edições manuais divergentes.

### Negativas, riscos e custos

- A composição com NestJS 12 ainda deve ser implementada e validada, sem atalho por dependência não aprovada.
- Upgrades do Better Auth podem gerar mudanças de schema que exigem revisão e migrations coordenadas.
- Cookies, CORS e CSRF exigem configuração específica por ambiente e testes de navegador.
- Deep links e `trustedOrigins` adicionam requisitos de configuração e testes em dispositivos reais.
- SecureStore não elimina a necessidade de revogação server-side e tratamento de dispositivos perdidos.
- Policies por papel e ownership aumentam complexidade de queries e exigem testes de acesso cruzado.
- A autenticação ainda não existe no estado `documentation-only`; todas as tasks relacionadas permanecem pendentes.

### Impacto na implementação e na operação

A fundação deve fixar a integração Better Auth/NestJS, gerar o schema de auth, configurar CORS/CSRF/rate limits e testar sessões antes de liberar módulos protegidos. As tasks mobile devem validar deep links, revogação e armazenamento seguro em cada ambiente.

Migrations de auth seguem o processo one-shot de staging/produção. Logs e traces devem omitir cookies, tokens, OTPs e segredos. Falhas de configuração de origins ou cookies devem impedir o release, não ser contornadas com allowlists amplas.

## Referências

- [ARCHITECTURE.md](../../ARCHITECTURE.md)
- [PRD.md](../../PRD.md)
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md)
- [ROADMAP.md](../ROADMAP.md)
- [Tasks](../tasks/)
- [ADR 0001: Estrutura do monorepo](0001-monorepo-structure.md)
- [ADR 0002: Infraestrutura local e production-like](0002-local-infrastructure.md)
- [ADR 0003: Formulários e validação](0003-form-validation.md)
