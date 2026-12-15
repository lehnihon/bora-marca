# ADR 0003: Bit Form e Zod na validação de formulários

- **Status:** Accepted
- **Data:** 2026-12-11

## Contexto

Web, admin e mobile precisam de formulários tipados, validação consistente e tratamento previsível de erros da API. Há dois tipos de regras: contratos de operações compartilhados com o backend e estados exclusivamente visuais, como confirmação de campos ou etapas de um wizard. Misturá-los geraria payloads incorretos e acoplamento desnecessário.

A validação no navegador ou dispositivo melhora feedback, mas não estabelece confiança. O backend precisa validar entradas, autorização e invariantes independentemente. Também é necessário mapear respostas HTTP `422` para campos sem ocultar erros globais ou transformar falhas de autorização em problemas de formulário.

Na data desta decisão, não há aplicações nem dependências instaladas. A escolha descreve a arquitetura-alvo e será implementada conforme o [ROADMAP](../ROADMAP.md) e as [tasks](../tasks/).

## Decisão

Adotar o **Bit Form oficial** como biblioteca de formulários em `apps/web`, `apps/admin` e `apps/mobile`:

- repositório oficial: [https://gitlab.com/kenji.ccp-group/bit-form](https://gitlab.com/kenji.ccp-group/bit-form);
- pacote npm: [`@lehnihon/bit-form`](https://www.npmjs.com/package/@lehnihon/bit-form);
- uso com React, Next.js, React Native e Zod;
- versão fixada no momento da implementação, nos manifests e na `pnpm-lock.yaml`, após validação de compatibilidade com Next.js 16 e o Expo SDK escolhido.

A divisão de schemas será a seguinte:

1. **Contratos compartilhados:** schemas Zod que representam requests/responses da API e não possuem dependências específicas de plataforma ficam em `packages/contracts`.
2. **Regras locais de formulário:** confirmação de senha, aceite de termos, campos condicionais, máscaras e estado de wizards ficam em schemas locais do app.
3. **Submissão:** o formulário transforma seu estado no DTO definido pelo contrato e não envia campos exclusivamente visuais.
4. **Backend:** `apps/api` valida toda entrada independentemente com Zod e aplica regras de domínio, autorização, transações e constraints, mesmo quando utiliza o mesmo contrato compartilhado.

Para erros de validação da API:

- HTTP `422` usa o envelope padronizado e `fieldErrors` endereçáveis pelo path do campo;
- um adapter compartilha convenções de parsing, mas cada app conecta os erros ao seu formulário Bit Form;
- erros conhecidos aparecem no campo correspondente; paths desconhecidos e erros globais aparecem no resumo, sem serem descartados;
- `401`, `403`, `409` e `429` seguem seus próprios fluxos e não são convertidos em `422`;
- mensagens e detalhes internos não expõem stack traces, segredos ou dados sensíveis.

### Máscaras e validação sempre pelo Bit Form

_Esclarecimento de 2026-12-14, pedido pelo usuário; não substitui a decisão acima._

- Todo formulário de `apps/web`, `apps/admin` e `apps/mobile` usa Bit Form para estado, máscaras e validação, inclusive formulários de um único campo.
- Máscaras usam somente o módulo de máscaras do Bit Form (`@lehnihon/bit-form/mask`, com presets como `maskPhone`, `maskCEP`, `maskBRL`, `maskDate`, `maskTime`, `maskCPF`/`maskCNPJ` e fábricas `createPatternMask`/`createCurrencyMask`). Outras bibliotecas de máscara e formatação manual em handlers ou componentes não são permitidas.
- Validação de cliente usa o resolver Zod do Bit Form (`@lehnihon/bit-form/resolvers/zod`) com os schemas descritos acima; erros `422` entram pelos erros de servidor do Bit Form. Validação ad hoc em componentes, hooks ou handlers não é permitida.
- Máscara é apresentação. O DTO enviado usa o formato canônico do contrato (telefone E.164, CEP só dígitos, dinheiro em minor units com moeda explícita, datas e horários em ISO), e o backend valida esse formato independentemente.
- Os nomes de módulos e presets acima foram conferidos na versão `2.2.35`; a task que fixar a versão confirma a API e cria máscaras próprias com as fábricas do Bit Form quando faltar um preset.

Nenhum schema de contrato poderá importar Better Auth server, Drizzle, NestJS ou segredos. A especificação completa está em [ARCHITECTURE.md](../../ARCHITECTURE.md#9-formulários-e-validação).

## Alternativas consideradas

### Bibliotecas diferentes em cada cliente

Permitiriam otimização isolada por plataforma, mas multiplicariam padrões de estado, erros, testes e onboarding. Foi rejeitada em favor de uma convenção única com Bit Form.

### React Hook Form ou Formik como padrão

São alternativas possíveis para React, mas a decisão do projeto é usar o repositório oficial Bit Form e o pacote `@lehnihon/bit-form` nos formulários de web, admin e mobile. O site institucional estático não exige essa dependência. Adicionar outra biblioteca de formulários sem nova decisão criaria padrões concorrentes.

### Formulários e validação implementados manualmente

Evitariam uma dependência, mas aumentariam código repetitivo para estado, touched fields, submit, erros e integração Zod, especialmente em três plataformas.

### Somente schemas compartilhados

Reduziriam repetição aparente, mas levariam regras visuais para `packages/contracts` e poderiam enviar campos inválidos à API. Schemas locais continuam necessários para preocupações exclusivamente de interface.

### Confiar na validação do cliente

Reduziria código no backend, mas permitiria bypass por requests diretos, clientes antigos ou bugs de UI. É incompatível com os requisitos de segurança e integridade.

## Consequências

### Positivas

- Um padrão de formulários para React, Next.js e React Native reduz divergência operacional.
- Zod oferece validação e inferência de tipos alinhada ao TypeScript `strict`.
- `packages/contracts` reduz drift sem misturar regras visuais com DTOs.
- O mapeamento padronizado de `422` melhora feedback e preserva erros globais.
- A validação independente no backend protege contra clientes alterados ou desatualizados.
- Schemas locais permitem wizards e confirmações sem poluir o contrato público.

### Negativas, riscos e custos

- A compatibilidade real com Next.js 16 e o Expo SDK deve ser comprovada na implementação; suporte presumido não substitui testes.
- Fixar a versão na lockfile reduz surpresas, mas exige processo explícito para atualizações e correções de segurança.
- Haverá adapters e testes para normalizar paths e mapear erros entre API e Bit Form.
- Alguma duplicação intencional entre schemas locais e contratos permanecerá; eliminá-la a qualquer custo geraria acoplamento pior.
- A validação duplicada entre cliente e servidor adiciona trabalho, mas é uma fronteira de segurança deliberada.
- Três aplicativos ainda não implementados precisam receber a dependência somente quando sua fundação estiver pronta.

### Impacto na implementação e na operação

A task que introduzir formulários deve fixar `@lehnihon/bit-form`, registrar a versão escolhida e testar fluxos representativos em web, admin e mobile. Testes de contrato devem cobrir erros por campo, erros globais, payload transformado e rejeição independente pela API.

O backend continua sendo a autoridade mesmo se uma versão antiga do cliente usar outro schema. Mudanças incompatíveis de contrato seguem o versionamento da API e o suporte a clientes mobile ainda ativos.

## Referências

- [ARCHITECTURE.md](../../ARCHITECTURE.md)
- [PRD.md](../../PRD.md)
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md)
- [ROADMAP.md](../ROADMAP.md)
- [Tasks](../tasks/)
- [Repositório oficial do Bit Form](https://gitlab.com/kenji.ccp-group/bit-form)
- [Pacote npm `@lehnihon/bit-form`](https://www.npmjs.com/package/@lehnihon/bit-form)
- [ADR 0001: Estrutura do monorepo](0001-monorepo-structure.md)
- [ADR 0004: Autenticação](0004-authentication.md)
