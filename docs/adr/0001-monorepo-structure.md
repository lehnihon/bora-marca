# ADR 0001: Estrutura do monorepo e separação dos aplicativos web

- **Status:** Accepted
- **Data:** 2026-12-11

## Contexto

O produto prevê uma API, experiências web distintas para usuários e administração, um aplicativo mobile e contratos compartilhados. É necessário coordenar builds, lint, typecheck e testes sem duplicar configuração nem acoplar indevidamente clientes e servidor.

Na data desta decisão, o repositório está em estado `documentation-only`: não existem apps, packages, manifests ou pipeline executável. Esta decisão define a arquitetura-alvo da fundação; não registra uma estrutura já implementada.

Os requisitos de jornadas e permissões vêm do [PRD](../../PRD.md), enquanto a sequência de entrega pertence ao [ROADMAP](../ROADMAP.md) e às [tasks](../tasks/).

## Decisão

Adotar **pnpm workspaces + Turborepo** em um monorepo com TypeScript `strict`, ESM e uma única `pnpm-lock.yaml`.

- O Node.js usará uma release LTS fixada durante a fundação, junto com as versões de pnpm e tooling. Este ADR não inventa um número exato de Node.js.
- `apps/api` usará NestJS 12 ESM e terá entrypoints separados para HTTP e BullMQ worker, compartilhando módulos de domínio.
- `apps/web` e `apps/admin` serão **duas aplicações Next.js 16 App Router independentes**, e não duas áreas de rotas no mesmo app.
- `apps/mobile` usará React Native com Expo e Expo Router, com SDK fixado na fundação mobile.
- `packages/contracts` conterá schemas Zod e tipos DTO isomórficos.
- `packages/config` conterá tooling compartilhado, sem credenciais ou configuração server-only distribuída a clientes.
- Não haverá pacote UI compartilhado obrigatório entre web e native. Compartilhamento futuro depende de necessidade comprovada.

> **Clarificação posterior, sem substituição:** os dois apps Next.js acima descrevem a separação original entre experiência web e backoffice. O [ADR 0005](0005-client-surfaces-and-experience.md) estende esta base com `apps/site`, o terceiro app Next.js, e com `packages/brand`. O ADR 0001 permanece `Accepted` como fundação do monorepo; não deve ser lido como limite de somente dois apps Next.js nem marcado como `Superseded` por essa ampliação.

Em **cada** aplicação Next.js:

- `app/` contém apenas arquivos de rota reconhecidos pelo App Router, como `page`, `layout`, `loading`, `error` e `not-found`;
- telas completas ficam em `screens/` na raiz do app e são importadas pelas rotas;
- `components/`, `hooks/` e `lib/` permanecem separados;
- Server Components são o padrão, e `'use client'` é aplicado somente em fronteiras interativas, nunca à árvore inteira por conveniência.

Os limites de dependência impedem que clientes importem Drizzle, Better Auth server, segredos, repositories ou qualquer código server-only. Web e admin possuem builds, variáveis públicas e deployments separados; autorização permanece no backend.

A especificação completa está na [arquitetura do monorepo e das aplicações](../../ARCHITECTURE.md#3-estrutura-do-monorepo).

## Alternativas consideradas

### Repositórios separados por aplicação

Reduziriam o acoplamento físico, mas aumentariam o custo de versionar contratos, coordenar mudanças e manter tooling consistente nesta fase. Foram rejeitados como ponto de partida.

### npm ou Yarn workspaces sem Turborepo

Atenderiam ao agrupamento de pacotes, mas exigiriam mais automação própria para orquestração e cache de tasks. A combinação pnpm/Turborepo foi escolhida para eficiência de instalação e execução por grafo de dependências.

### Nx ou outra plataforma de monorepo mais abrangente

Ofereceria recursos adicionais, porém adicionaria conceitos e configuração além da necessidade atual. Turborepo mantém a fundação menor; migração futura exigiria nova decisão se necessidades mudarem.

### Um único Next.js com rotas públicas e administrativas

Reduziria algum código operacional, mas misturaria superfícies de acesso, configuração e deploy de públicos distintos. A separação de `apps/web` e `apps/admin` reduz blast radius e deixa explícito que esconder rotas não constitui autorização.

### Telas completas dentro de `app/`

Centralizaria imports relativos, mas misturaria o protocolo do App Router com implementação de telas e incentivaria client components extensos. A convenção `app/` para rotas e `screens/` para telas torna a fronteira explícita.

### Pacote UI universal desde o início

Compartilharia aparência à custa de acoplar DOM, Base UI, Tailwind e React Native antes de haver padrões reais. Foi rejeitado; contratos e tooling são o compartilhamento inicial útil.

## Consequências

### Positivas

- Uma lockfile e um grafo de tasks permitem mudanças coordenadas e reproduzíveis.
- `packages/contracts` reduz divergência de DTOs sem liberar código de servidor para clientes.
- Turborepo permite cache e execução apenas dos projetos afetados.
- Web e admin podem evoluir e ser publicados separadamente.
- A separação entre rotas e telas simplifica navegação, testes e uso deliberado de Server Components.
- HTTP e worker reutilizam domínio sem duplicar regras ou exigir chamadas HTTP internas.

### Negativas, riscos e custos

- Será necessário configurar boundaries para impedir imports proibidos entre apps e packages.
- TypeScript `strict`, ESM e múltiplos runtimes exigem ajustes explícitos de `tsconfig` e tooling.
- Duas aplicações Next.js aumentam o número de builds e variáveis não secretas a administrar.
- Uma mudança de contrato pode afetar vários clientes e requer testes coordenados, ainda que o deploy seja independente.
- Componentes visualmente semelhantes poderão permanecer duplicados até que um compartilhamento útil seja comprovado.
- Versões de Node.js e Expo ainda precisam ser fixadas na fundação; esta decisão não elimina esse trabalho.

### Impacto na implementação e na operação

A fundação deve criar os workspaces e o pipeline antes das funcionalidades, fixar a toolchain e configurar `build`, `lint`, `typecheck` e `test`. Esses comandos e os targets `make` associados são atualmente `PLANNED`, não executáveis.

CI deve validar limites de dependência e bundles dos clientes para detectar segredos ou imports server-only. As tasks derivadas devem manter a estrutura documentada e atualizar este ADR somente se uma nova decisão arquitetural a substituir.

## Referências

- [ARCHITECTURE.md](../../ARCHITECTURE.md)
- [PRD.md](../../PRD.md)
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md)
- [ROADMAP.md](../ROADMAP.md)
- [Tasks](../tasks/)
- [ADR 0002: Infraestrutura local e production-like](0002-local-infrastructure.md)
- [ADR 0003: Formulários e validação](0003-form-validation.md)
- [ADR 0004: Autenticação](0004-authentication.md)
- [ADR 0005: Superfícies de cliente e experiência](0005-client-surfaces-and-experience.md) — extensão desta base, sem substituição.
