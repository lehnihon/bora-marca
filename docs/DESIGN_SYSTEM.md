# Bora Marca — Sistema de design

- **Estado do documento:** `planned`
- **Estado das aplicações e tokens executáveis:** `not_implemented`
- **Escopo:** direção-alvo para `apps/site`, `apps/web`, `apps/mobile`, `apps/admin` e o futuro `packages/brand`. Nenhum caminho de aplicação ou pacote citado deve ser lido como já existente.

Esta especificação aplica a [marca](BRAND.md) às jornadas do [PRD](../PRD.md), dentro dos limites da [arquitetura](../ARCHITECTURE.md). Os assets disponíveis estão em [docs/brand](brand/README.md). Em caso de conflito, requisitos de produto, privacidade e acessibilidade prevalecem sobre preferência estética.

## 1. Princípios

1. **Local e específico:** cidade, categoria, horário, preço e estado real orientam a composição; decoração não substitui informação.
2. **Editorial no marketing, operacional no produto:** o site cria descoberta e contexto; as aplicações reduzem trabalho e incerteza.
3. **Uma hierarquia por tela:** uma ação principal, títulos com medida controlada e agrupamento por espaço e borda antes de sombras.
4. **Moderno por intenção, não por efeito:** assimetria útil, tipografia cuidadosa, ritmo e conteúdo real criam identidade.
5. **Confiança verificável:** origem do perfil, confirmação, avaliação elegível e pagamento direto são explicados sem promessas inventadas.
6. **Paridade de jornada, não de pixels:** web e mobile entregam as mesmas capacidades essenciais com navegação própria de cada plataforma.
7. **Acessível por padrão:** teclado, leitor de tela, zoom, contraste, toque e reduced motion entram no desenho inicial.

## 2. Anti-padrões: não parecer gerado por IA

A assinatura visual do Bora Marca é **quente, precisa e local**. Os padrões abaixo são proibidos como solução padrão, mesmo quando aparecem em referências populares.

| Evitar | Fazer no lugar |
|---|---|
| Gradientes, especialmente roxos | Fundos sólidos `warm background`, `blue`, `soft sage` e `green` em acentos delimitados |
| Glow, neon e halos coloridos | Foco visível sólido, contraste e espaço; luz pertence à fotografia real |
| Glassmorphism e painéis translúcidos | Superfícies opacas com borda clara e hierarquia de conteúdo |
| Sparkles, raios mágicos e brilho de “IA” | Check funcional, ícones outline consistentes e linguagem específica |
| Bento grids genéricos com células sem relação | Seções editoriais assimétricas ou listas operacionais organizadas pela tarefa |
| Card dentro de card | Uma única superfície por grupo; usar linhas, espaço e headings internos |
| Pills e cantos arredondados em tudo | Radii limitados; reservar formas totalmente arredondadas a avatar e controle circular |
| Sombras fortes em todos os blocos | Bordas de `1px`; sombra principalmente em dialog, drawer, menu e toast |
| Emoji como ícone funcional | Ícone outline com label, ou somente texto quando for mais claro |
| Ilustração 3D, stock corporativo ou pessoas sintéticas | Fotografia real autorizada e mockups fiéis das telas do produto |
| Prova social fabricada | Fatos verificáveis, origem do dado e ausência honesta de métricas antes da operação |
| Prosa redundante e adjetivos grandiosos | Uma ideia por bloco, detalhes concretos e CTA com verbo específico |
| Grade gigante de KPIs sem ação | Poucos indicadores com período, fonte e ação operacional; priorizar filas e exceções |
| Hero centralizado com três badges e mockup flutuante genérico | Headline editorial, composição assimétrica e uma tela real em contexto |

Cards, badges e KPIs não são proibidos em si. Eles precisam ter função, conteúdo e hierarquia. A repetição automática desses elementos não substitui direção de arte.

## 3. Tokens de fundação

Os nomes abaixo são contratos semânticos planejados. A implementação pode serializá-los para CSS, Tailwind e React Native, mas não deve criar valores visuais concorrentes.

### 3.1 Cor

#### Marca e neutros

| Token | Valor | Uso |
|---|---|---|
| `color.brand.primary` | `#1E2A5A` | Ação primária, links, logo e foco |
| `color.brand.accent` | `#F2A900` | Destaque de marca e superfície pontual com texto `ink` |
| `color.surface.canvas` | `#FAFAF7` | Fundo principal |
| `color.surface.raised` | `#FFFFFF` | Inputs e superfície opaca elevada |
| `color.surface.subtle` | `#ECEEF6` | Seleção, agrupamento e seção alternada |
| `color.text.primary` | `#171C2E` | Texto principal |
| `color.text.secondary` | `#555B70` | Texto secundário sobre fundos claros |
| `color.text.inverse` | `#FAFAF7` | Texto sobre `primary` |
| `color.border.subtle` | `#CED1DD` | Divisores e agrupamento não essencial |
| `color.border.strong` | `#737991` | Contorno essencial de controles |
| `color.action.primary` | `#1E2A5A` | Fundo do botão primário |
| `color.action.accent` | `#F2A900` | Fundo de ação editorial secundária com texto `ink` |
| `color.focus.ring` | `#1E2A5A` | Foco sobre fundo claro; sobre `primary`, usar `color.text.inverse` |

`ink` sobre `canvas` tem contraste aproximado de `16.2:1`; `primary` sobre `canvas`, `13.2:1`; `ink` sobre `accent`, `8.4:1`. `accent` sobre `canvas` fica em `1.9:1`: não atende texto nem deve ser usado como único limite de componente. Sobre superfície âmbar, usar texto `ink`.

#### Estados

| Papel | Foreground | Background | Regra |
|---|---|---|---|
| `color.state.success.*` | `#216E4E` | `#E5F2E9` | Acompanhar texto como “Confirmado” e ícone ou forma |
| `color.state.error.*` | `#A4342A` | `#FBE9E5` | Não usar âmbar da marca como erro; associar mensagem ao campo |
| `color.state.warning.*` | `#7A4B00` | `#FFF1D6` | Explicar prazo ou pendência; nunca depender só do amarelo |
| `color.level.*` | bronze `#8A4B22`, silver `#55607A`, gold `#7A4B00`, platinum `#23666A`, diamond `#1F56A8` | `#F7E9DF`, `#ECEEF6`, `#FFF1D6`, `#E3F1F2`, `#E4EEFB` | Medalhas de nível: sempre com o nome; um ícone por nível (medalha, escudo, troféu, coroa, diamante), do mesmo traço em `packages/brand` na web e no app |
| `color.state.info.*` | `#285F87` | `#E7F0F7` | Informação complementar, não ação primária |

Os foregrounds acima excedem `4.5:1` tanto sobre seus backgrounds quanto sobre `color.surface.canvas`. Estados continuam exigindo label, ícone ou padrão visual adicional; cor nunca é o único código.

### 3.2 Tipografia

| Token | Família | Tamanho/linha | Uso |
|---|---|---|---|
| `font.family.brand` | `Sora`, `Manrope`, `Avenir Next`, `Segoe UI`, sans-serif | — | Headings |
| `font.family.body` | `Manrope`, `Avenir Next`, `Segoe UI`, `Roboto`, sans-serif | — | UI e leitura |
| `font.size.xs` | Manrope | `12/16px` | Metadado não essencial; nunca condição contratual |
| `font.size.sm` | Manrope | `14/20px` | Admin denso e ajuda secundária |
| `font.size.md` | Manrope | `16/24px` | Corpo, inputs e botões |
| `font.size.lg` | Manrope | `18/28px` | Ênfase e subtítulo |
| `font.size.xl` | Sora | `20/28px` | Título de seção compacta |
| `font.size.2xl` | Sora | `24/32px` | Título de página |
| `font.size.3xl` | Sora | `32/40px` | Heading editorial |
| `font.size.4xl` | Sora | `40/48px` | Hero em telas menores |
| `font.size.5xl` | Sora | `48/56px` | Hero desktop |
| `font.size.display` | Sora | Até `64/68px` | Somente headline curta do site |

Sora usa preferencialmente peso `600`; Manrope usa `400`, `500`, `600` e `700`. Limitar headings a uma medida de aproximadamente `12ch–18ch` e corpo a `60ch–70ch`. Números de agenda, preços e tabelas usam algarismos tabulares quando a fonte oferecer o recurso. Inputs mobile mantêm ao menos `16px` para evitar zoom automático indesejado. Os tokens são definidos em `px`. No CSS web, `packages/brand` emite texto, entrelinha, espaçamento, breakpoints, contêiner e alvo mínimo em `rem` (base 16, idêntico no padrão), para acompanhar o tamanho de fonte escolhido no navegador; bordas e raios ficam em `px`. No React Native, o texto segue a escala de fonte do sistema.

**Escala compacta no celular** (app e `apps/web` abaixo de `48rem`), com os mesmos tokens um degrau abaixo: título de página `xl`, título de seção e de cartão `md`, corpo e apoio `sm`. Campos de digitação e botões seguem em `16px`. Do tablet para cima vale a tabela acima.

**Retorno e espera:** sucesso usa toast (some sozinho); erro usa toast que fica até fechar, sem card de resumo no formulário (no admin o resumo continua). Carregamento usa skeleton com o formato do conteúdo, parado com redução de movimento: no app cada `ResourceView` declara o `shape` e na web cada rota tem o seu `loading.tsx`. Remoções, cancelamentos e mudanças de situação também avisam por toast; quando o próprio conteúdo da tela já confirma o envio, não há toast. Textos de toast não levam ponto final. No app, `useRouter` vem de `lib/router`, que ignora o segundo toque no mesmo destino. Toda ação que grava trava enquanto roda (`successMessage` no kit, `ActionButton` na web e no admin, `Button` no app).

**Promoções na home:** logo abaixo do topo, de ponta a ponta e sem título visível (o título fica só para leitor de tela): a primeira em banner grande com etiqueta, título, descrição, negócio e validade sobre a imagem; as demais em banners menores colados, que deslizam, só com o título. Todos usam máscara sólida de `color.ink` a 65% e texto `color.text.inverse`. Sem promoção, o bloco não aparece. O aviso `info` (lembrete de localização) tem ação, fica até ser fechado e não depende só de cor.

**Cabeçalho das telas:** título à esquerda, ícone “Sobre esta tela” para a explicação e, nas abas, o sino à direita. Dado (data, nome, situação) fica visível sob o título; explicação abre pelo ícone, num modal com “Entendi” (`InfoModal` no app, `InfoDialog` na web).

### 3.3 Espaço e grade

Escala baseada em `4px`, com ritmo predominante de `8px`:

| Token | Valor | Token | Valor |
|---|---:|---|---:|
| `space.1` | `4px` | `space.8` | `32px` |
| `space.2` | `8px` | `space.10` | `40px` |
| `space.3` | `12px` | `space.12` | `48px` |
| `space.4` | `16px` | `space.16` | `64px` |
| `space.5` | `20px` | `space.20` | `80px` |
| `space.6` | `24px` | `space.24` | `96px` |

Usar `space.1` e `space.3` apenas para ajustes internos. Separar seções com `space.12` ou maior. Não introduzir valores arbitrários para resolver cada tela. Site usa container máximo de `1200px`; web trabalha com conteúdo fluido e medida de leitura limitada; admin usa a largura disponível sem esticar texto.

### 3.4 Radii, bordas e sombras

| Token | Valor | Uso |
|---|---|---|
| `radius.sm` | `8px` | Inputs, botões e badges |
| `radius.md` | `12px` | Cards e painéis independentes |
| `radius.lg` | `20px` | Dialogs e sheets; no mobile, pode afetar só os cantos superiores |
| `radius.full` | `9999px` | Avatar, indicador pontual e botão circular |
| `border.width.default` | `1px` | Divisores e superfícies |
| `border.width.emphasis` | `2px` | Seleção e foco quando aplicável |
| `shadow.none` | `none` | Padrão para cards e seções |
| `shadow.lift` | `0 4px 12px rgb(23 32 29 / 8%)` | Elemento arrastado ou barra contextual, com moderação |
| `shadow.overlay` | `0 12px 32px rgb(23 32 29 / 14%)` | Dialog, drawer, menu e toast |

Não aninhar superfícies com radii e sombras concorrentes. Se uma borda resolve o agrupamento, não adicionar sombra.

### 3.5 Movimento

Botões soltam um anel ao toque; linhas com seta afundam (escala 0,97). Cancelar um registro, recusar, remover, encerrar, apagar e sair usam o botão vermelho; “Cancelar” que só fecha um painel é neutro. Com “reduzir movimento”, nada disso anima.

- `motion.duration.fast`: `120ms` para hover e press.
- `motion.duration.base`: `160ms` para menus, tabs e feedback local.
- `motion.duration.slow`: `200ms` para entrada e saída de overlays.
- `motion.easing.standard`: curva suave, sem bounce elástico ou overshoot decorativo.
- Animar preferencialmente `opacity` e `transform`; não animar dimensões de grandes áreas nem atrasar a leitura.
- Com `prefers-reduced-motion: reduce` ou configuração nativa equivalente, remover deslocamentos, parallax, shimmer e transições não essenciais; mudança de estado permanece imediata e compreensível.

**Comemoração "Marcou!"** (exceção à duração curta e à ausência de efeito decorativo): ao marcar um horário ou fazer um pedido, por cima da tela de detalhes, o fundo escurece em azul-marinho, os nove pontos do símbolo se juntam, o dia escolhido ganha o visto, entra o título "Marcou!" e cai confete (cerca de 3s), com a instrução embaixo, sem botão. Fecha num toque, com Esc ou voltar, ou sozinha em cerca de 5s; aparece só no envio e substitui o aviso rápido. Só cores dos tokens. Com movimento reduzido mostra o quadro final, sem voo nem confete, e fecha no mesmo tempo. A grade do símbolo é `markGrid`, em `packages/brand`. Não usar esse efeito em outras ações sem decisão de produto.

**Menu inferior e sino** (exceções aprovadas à duração e ao overshoot): ao escolher uma aba, o ícone amassa e estica (500ms) e a bola âmbar cresce a partir de 150ms; o botão central só amassa e estica; abrir o app não anima. Quando o número de alertas aparece ou sobe, o sino balança (1s) e o número estoura em seguida, uma vez. Só `transform`; com movimento reduzido ficam parados.

**Etapas da marcação** (exceção aprovada à duração e ao overshoot): ao avançar, o traço preenche até o número seguinte, o número estoura e o conteúdo entra da direita; ao voltar, o conteúdo entra da esquerda (até 500ms no app e 700ms na web, somando os atrasos). Abrir a tela não anima, salvo a confirmação de quem chega de Marcar com o horário. Só `transform` e `opacity`; com movimento reduzido a etapa troca na hora.

**Menu e voltar no app:** telas com botão de voltar não mostram o menu inferior, inclusive as etapas 2 em diante da aba Marcar; as etapas de marcação sempre têm voltar. Quem chega de Marcar com o horário escolhido volta da confirmação direto para a lista de quem está livre. “Cancelar” volta à etapa 1 de onde a marcação começou (aba Marcar ou negócio); cancelar ou concluir zera a aba Marcar. Na web o menu continua fixo.

**Web no computador:** todas as telas ficam numa coluna única centralizada (768px); o menu do topo usa a largura do site e tem todos os itens iguais, com a aba atual em fundo suave. “Negócios” não aparece no menu, e a conta de cliente que abre `/business` vai para o Início.

**Contagem de etapas e voltar:** marcar por horário tem cinco etapas (categoria, dia, horário, quem está livre e confirmação); a partir do perfil ou por profissional são quatro. O voltar da primeira etapa devolve para a tela de onde se veio.

### 3.6 Alvos, breakpoints e densidade

- `target.size.min`: `44x44px` para ações de toque. Manter ao menos `8px` entre alvos adjacentes quando possível.
- Foco não pode ficar escondido sob header, bottom tabs, teclado ou sheet.
- Breakpoints são pontos de adaptação de conteúdo, não detecção de aparelho:

| Token | Largura | Comportamento esperado |
|---|---:|---|
| Base | `< 640px` | Uma coluna, navegação compacta e ações principais visíveis |
| `breakpoint.sm` | `640px` | Duas colunas quando o conteúdo couber, sem reduzir fonte |
| `breakpoint.md` | `768px` | Tablet, filtros laterais opcionais e sheets mais largos |
| `breakpoint.lg` | `1024px` | Navegação desktop e workspace com painel contextual |
| `breakpoint.xl` | `1280px` | Grade ampla sem esticar linhas nem criar vazio artificial |

Densidade `comfortable` é o padrão de site, web e mobile. `compact` é permitida no admin e na agenda desktop, com linhas de `44px`, headers estáveis e ações de alta frequência próximas. Em pointer coarse, a área interativa mínima continua `44px`, mesmo que o ícone visual seja menor.

## 4. Conteúdo de interface

- Escrever em PT-BR real e específico. Não usar lorem ipsum, “texto aqui”, adjetivos vazios ou labels técnicos como `pending_provider` na interface.
- Mapear estados técnicos para linguagem clara: `pending_provider` vira “Aguardando confirmação do fornecedor”; `reported_paid` vira “Pagamento informado”, com declarante e ausência de verificação financeira.
- Usar “Agendar”, “Pedir orçamento” e “Fazer pedido” conforme o fluxo; não chamar toda contratação de “compra”.
- Exibir cidade e timezone quando houver ambiguidade. Socorro-SP usa `America/Sao_Paulo`; instantes persistidos continuam em UTC.
- Formatar moeda em BRL e horários no padrão local. Não apresentar abertura de WhatsApp como envio, entrega ou leitura.
- Dados e negócios fictícios em protótipos devem estar identificados como demonstração, sem nota agregada, contagem de clientes ou selo de parceiro.
- Não criar anúncios, espaços patrocinados, testimonials, números de operação ou logos de parceiros para preencher layout.

Exemplo de conteúdo de demonstração, sem representar oferta publicada: **“Corte · 45 min · R$ 45”**, seguido de **“Escolher horário”**. A interface deve explicar “Solicitação enviada” até que exista confirmação real.

## 5. Regras de componentes

### 5.1 Botões e links

- Uma ação primária por contexto: fundo `blue`, texto `warm background`, altura mínima `44px` e label verbal.
- Ação `green` é pontual e usa texto `ink`; não competir com o botão primário na mesma região.
- Secondary usa fundo transparente ou claro, borda `strong` e texto `blue`. Tertiary parece link ou ação textual, sem pill desnecessária.
- Danger usa `color.state.error.*` e verbo explícito, como “Cancelar agendamento”; ação destrutiva exige confirmação proporcional.
- Loading preserva a largura, informa “Enviando…” e impede submit duplicado sem apagar o contexto. Disabled não substitui explicar o requisito pendente.
- Links de conteúdo usam `blue` e sublinhado. Navegação pode omitir sublinhado somente quando posição, forma e foco deixam a affordance evidente.
- Botões icon-only exigem nome acessível; emoji e caracteres tipográficos improvisados não são ícones.

**Voltar.** Telas internas têm um só formato: botão redondo com seta, de 44px, à esquerda do título, com o nome “Voltar” para leitor de tela. Sobre imagem, o mesmo botão fica no canto superior esquerdo. Abas não têm voltar e não se cria link “Voltar ao …”.

**Botão flutuante.** Somente para a ação principal de criar em uma lista (pedir propostas, nova promoção, adicionar item ou profissional): redondo, 56px, azul, no canto inferior direito acima da barra de abas, com nome acessível. A lista reserva espaço no fim para ele não cobrir o último item.

**Menu inferior.** Barra flutuante com cantos de 28px, borda e sombra discretas, 16px acima do fim da tela (além da área segura) e 12px de cada lado; o conteúdo passa por trás. Ícones em `tabIconPaths` (`packages/brand`): pino, avião de papel, bandeira e rosto no cliente; bússola, megafone, grade e chave no profissional. A aba atual tem círculo âmbar atrás do ícone, nome em azul e nome sempre visível.

**Botão central do menu.** Os pontos da marca com o check, em círculo âmbar, metade para fora da barra e sem rótulo visível; o nome continua para leitor de tela. A aba atual ganha anel azul e leve aumento, não só cor.

**Confirmação de marcação.** O passo final (“Reservar este horário”, “Fazer pedido”) usa o mesmo botão de envio dos outros formulários, sem ícones. Abaixo dele, “Cancelar” (secundário) desiste: volta à primeira etapa sem nada escolhido nem gravado.

**Abas.** Um estilo só: trilho suave com a escolhida em branco.

**Depois de enviar.** O “Voltar” da tela criada leva à lista; nunca se volta a um formulário já enviado.

### 5.2 Formulários, inputs e erros

Formulários de página agrupam campos em cartões com título e deixam o botão de envio fora deles. Busca, filtros e formulários curtos já dentro de um cartão ou linha de ação ficam como estão; nunca há cartão dentro de cartão.

- Usar `@lehnihon/bit-form` com Zod em web, admin e mobile, conforme o [ADR 0003](adr/0003-form-validation.md). Schemas visuais ficam no app; contratos realmente compartilhados ficam em `packages/contracts`.
- Validar no cliente para feedback e novamente no backend para autorização, formato e invariantes. Máscara nunca altera o formato canônico enviado.
- Formulários usam o kit de campos da própria superfície (`components/form/`: texto, textarea, número/valor, telefone, CEP, data, hora, select, combobox, radio group, checkbox e switch; no admin, também o resumo de erros), que já aplica label visível, descrição, máscara, estado de erro, foco e alvos de toque; telas não recriam esses padrões.
- Máscaras e validação de cliente vêm sempre do Bit Form (`@lehnihon/bit-form/mask` e o resolver Zod), nunca de outra biblioteca ou de formatação manual no componente. Campos com formato conhecido (telefone, CEP, valor em reais, data, hora) sempre têm máscara, e o formato esperado aparece antes do erro.
- Labels permanecem visíveis; placeholder é exemplo, nunca label. Indicar “opcional” e explicar formato antes do erro.
- Inputs têm fundo opaco, borda `strong`, foco de `2px` com offset e erro por texto mais ícone ou estrutura. Não apagar valores após falha.
- Agrupar campos relacionados com `fieldset` e heading semântico. Em desktop, colocar na mesma linha somente campos curtos realmente relacionados; no mobile, uma coluna.
- Envio com erro (validação local ou `422`): associar `fieldErrors` aos paths do Bit Form, marcar o campo, levar ao primeiro (rolagem e foco) e avisar por um toast “Revise os campos marcados”. Paths desconhecidos, erros globais e erros de valor sem campo na tela vão escritos no toast. No app, seletores recebem só a rolagem e o foco do leitor de tela, sem abrir sozinhos. No admin continua o resumo com links.
- `401`, `403`, `409` e `429` seguem fluxos próprios; não os transformar em erro genérico de campo. Não exibir stack trace ou detalhe interno.
- Erro útil: “Informe um horário dentro do expediente, entre 08h e 18h.” Evitar: “Dados inválidos”.
- Date/time pickers aceitam entrada equivalente por teclado e leitor de tela. Uploader de fotos nunca substitui a descrição textual obrigatória.

### 5.3 Cards e badges

- Card agrupa um objeto ou decisão, com heading, metadados essenciais e uma ação principal. Usar borda e espaço; não inserir outro card para cada metadado.
- Não aninhar links e botões dentro de um card inteiro clicável. A área clicável principal precisa ser única e previsível.
- Badge usa `radius.sm`, texto curto e, quando útil, ícone outline. Não transformar cada categoria, preço e horário em pill.
- `verified_badge` informa verificação cadastral; `highlight_badge` informa destaque elegível. Têm ícone, texto e significado distintos e nunca dependem só de cor.
- Perfil `unclaimed` apresenta origem e ausência de verificação em texto, antes da ação de contratação.

### 5.4 Dialogs, drawers e bottom sheets

- Dialog é para decisão curta e focada; drawer para detalhe contextual sem perder a lista; bottom sheet para seleção ou ação nativa no mobile.
- Todo overlay tem título, close visível, foco contido, retorno de foco ao gatilho e suporte a Escape quando aplicável. Não depender só de clicar fora ou arrastar.
- Bottom sheets respeitam safe area, teclado e leitor de tela; oferecem botão para fechar e alternativa a gestos.
- Não empilhar dialog sobre sheet. Mover a decisão para um único fluxo.
- Destruição e ações privilegiadas descrevem consequência e, no admin, motivo obrigatório.

### 5.5 Toasts

- Usar somente para confirmação ou falha não crítica que também possa ser recuperada no contexto. Erro de contratação e autorização fica inline.
- Toast tem texto específico, `role` adequado, pausa em hover/foco e tempo suficiente de leitura. Não esconder a única ação necessária em mensagem temporária.
- “Rascunho salvo” é adequado; “Reserva confirmada” só pode aparecer após resposta persistida e deve permanecer visível na contratação.

### 5.6 Tabelas

- Usar headers semânticos, caption ou título acessível, ordenação anunciada, filtros visíveis e paginação estável.
- Ação de linha é um botão identificado; clique na linha inteira não pode ser o único caminho. Seleção em massa mostra quantidade e escopo.
- Em telas pequenas, transformar em lista com os mesmos campos prioritários e ações. Permitir scroll horizontal apenas quando comparação tabular for indispensável e anunciar a região.
- Admin pode usar densidade `compact`; preço, datas e IDs longos não devem truncar sem modo de consultar o valor completo.
- Estado vazio de filtro preserva os filtros e oferece “Limpar filtros”, em vez de sugerir que não existe nenhum registro.

### 5.7 Skeletons e estados de sistema

- Skeleton reproduz a estrutura final sem cards decorativos extras. Marcar a região como ocupada e fornecer texto “Carregando agendamentos” para tecnologia assistiva.
- Shimmer é opcional, sutil e desativado em reduced motion; não usar glow.
- Empty state explica o que existe e oferece próximo passo real: “Você ainda não tem agendamentos. Buscar profissionais.”
- Error state informa o que falhou e permite tentar novamente sem perder filtros ou dados preenchidos.
- Offline state diferencia indisponibilidade de ausência de dados. Se houver cache, mostrar “Dados atualizados às 14h30” e impedir ações que exigem confirmação atual.
- Nunca transformar loading, erro ou offline em lista vazia nem usar zero como valor presumido.

## 6. Blueprints por superfície

### 6.1 `apps/site` — marketing editorial público

**Planejado:** site público independente, com homepage em `/`, linguagem editorial e descoberta sem misturar a área autenticada ou o admin.

#### Homepage

1. **Header:** assinatura completa à esquerda quando houver largura para a tagline; em espaço compacto, usar o símbolo com nome acessível, poucos links (“Como funciona”, “Para negócios”, “Perguntas frequentes”) e CTA “Encontrar profissionais”. Menu mobile é simples e não ocupa a tela com decoração.
2. **Topo com busca primeiro** (escolha do usuário em `2026-12-22`, `TASK-037`): bloco azul sólido com H1 **“Ache quem faz, perto de você.”**, apoio **“Seu bairro tem talento. Bora marcar?”**, busca que envia um `GET` para `/search` do app web (avisando que os resultados pedem conta) e atalhos de busca. O header é transparente no topo e fica branco ao rolar, só com CSS; sem suporte do navegador, permanece branco.
3. **Categorias:** quatro atalhos com foto sobrepostos ao topo.
4. **Como funciona:** agendar, pedir orçamento e encomendar são funções independentes, lado a lado com foto, **sem numeração** que sugira etapas.
5. **Para profissionais e negócios:** composição dividida entre copy curta e mockup da agenda/catálogo. Explicar perfil reivindicável, gestão essencial gratuita e ausência de comissão transacional sem prometer volume de clientes.
6. **Confiança:** origem de perfis, avaliação somente após contratação concluída, privacidade e estados consultáveis. Cada afirmação precisa corresponder ao comportamento publicado.
7. **Pagamento direto:** bloco textual claro, com exemplos de métodos diretos e a nota de que o Bora Marca não processa, custodia ou divide valores. Não exibir checkout nem pedir cartão.
8. **Aplicativo:** screenshots reais das jornadas mobile e benefícios concretos de uso. Badges de App Store/Google Play só quando houver listing e link válidos; antes disso, não simular disponibilidade.
9. **FAQ:** accordions acessíveis com respostas sobre confirmação, cancelamento, pagamento, perfil não reivindicado, avaliações e cidade atendida.

Mockups devem nascer dos mesmos tokens e componentes das telas, com conteúdo de demonstração identificado. Não usar uma composição visual que prometa recurso inexistente.

#### SEO e distribuição

- Um `h1`, headings hierárquicos, title e description únicos, URLs canônicas configuradas quando o domínio for escolhido, `sitemap` e `robots` coerentes com o ambiente.
- Open Graph com asset exportado e texto real. Não usar dados estruturados de ratings, reviews ou parceiros inexistentes.
- Renderizar conteúdo essencial no servidor, otimizar imagens, definir dimensões e preservar os objetivos de desempenho do PRD.
- Não inserir anúncios, espaços patrocinados, ad trackers ou leilão de posição. Links de categoria e negócio seguem relevância e regras orgânicas.

### 6.2 `apps/web` — jornadas responsivas e workspace

**Planejado:** versão web responsiva das jornadas essenciais mobile, não um telefone esticado no desktop.

- Cliente desktop: header com cidade, busca e navegação; filtros em coluna lateral quando houver espaço; resultados em lista com medida legível e painel de detalhe contextual. No mobile, filtros vão para drawer e a ação principal permanece próxima do conteúdo.
- Descoberta, perfil, agendamento, orçamento, carrinho, pedidos, avaliações e conta compartilham conteúdo e estados com mobile, mas usam navegação e densidade web.
- Provider workspace: sidebar de contexto, topbar com negócio/cidade e ações, área central para agenda ou catálogo e drawer de detalhes. Não transformar cada operação em dashboard de cards.
- Formulários desktop podem usar duas colunas para dados relacionados; revisão e condições continuam em fluxo linear. Teclado e zoom não podem criar travamento de largura.
- Bottom navigation não é copiada para desktop. Em viewport estreito, a navegação pode ser compacta, mas preserva destinos e labels essenciais.

### 6.3 `apps/mobile` — fluxos nativos

- O botão central das abas, na própria rota, cresce 10%, troca o âmbar pelo azul-marinho e ganha anel âmbar (app e web no celular). A web faz a transição, sem ela com movimento reduzido; no app a troca é direta.
- Alertas: sino com número de não lidos nas telas das abas (cliente e profissional), no lugar do nome da cidade, e no topo do desktop, onde abre os últimos. Não lido tem ponto, borda e a palavra “Não lido”. A home e o Hoje mostram até três não lidos.

**Planejado:** React Native com Expo, hierarquia e componentes nativos, sem renderizar a página de marketing dentro do app.

- Bottom tabs fixos: **Início**, **Buscar**, **Agenda**, **Pedidos**, **Conta**, sempre com ícone outline e label. A gestão do negócio fica fora das abas, aberta por Início e Conta.
- `Agenda` reúne agendamentos e, conforme o contexto, solicitações de orçamento; `Pedidos` cobre produtos e encomendas. Nenhuma jornada essencial fica disponível apenas em menu oculto.
- Headers, back, safe areas e transições seguem a plataforma. Ações frequentes ficam ao alcance do polegar sem encobrir conteúdo.
- Seleção de data, filtros e ações contextuais usam native sheets com botão de fechar e alternativa a swipe. Não criar sheets aninhados.
- Teclado não cobre input nem CTA; conteúdo faz scroll e mantém foco. Todos os alvos têm ao menos `44x44px`.
- Offline, permissão negada e dado de localização desatualizado têm texto específico e ação manual equivalente.
- Deep links abrem a contratação autorizada e oferecem retorno compreensível, sem sequência de telas mortas.

### 6.4 `apps/admin` — estação operacional

**Planejado:** aplicação densa e separada para suporte e operação, sem hero de marketing.

- Sidebar com módulos e topbar com escopo de cidade, busca, ambiente e usuário. O conteúdo prioriza filas, filtros, tabela e detalhe.
- Claims, moderação, notificações e privacidade usam filas com idade, prioridade, responsável e próximo prazo. Abrir um item mantém o contexto da fila.
- Detalhe em split view ou drawer mostra evidências mínimas, histórico e ações permitidas. Evidência sensível não aparece em listagem nem em card público.
- Auditoria usa tabela cronológica com ator, ação, motivo, recurso e correlação. Não há edição visual de histórico append-only.
- Ações privilegiadas exigem permissão no servidor, justificativa e confirmação. Acesso excepcional a localização exige caso ativo e escopo temporal.
- KPIs só entram se tiverem fonte, período e ação. Uma pequena faixa de exceções acionáveis é preferível a uma parede de números.

### 6.5 Pedido aberto e oportunidades

**Planejado:** experiência para pedido de orçamento por categoria, ondas de prioridade e escolha de um profissional.

#### Cliente

- O formulário escolhe categoria/serviço, bairro, urgência, janela e descrição; nunca pede endereço completo, telefone ou e-mail no texto público. O aviso explica que esses dados só serão liberados ao profissional escolhido.
- Fotos podem ser anexadas com a indicação “Privado até você escolher um profissional”; não aparecem em prévia pública.
- Antes do envio, a revisão informa: “Este pedido fica aberto por 48 horas. Profissionais com Professional Plus recebem primeiro; os demais recebem após 6 horas se o pedido continuar aberto.”
- A lista de orçamentos é organizada pelo critério explícito escolhido pelo cliente (por exemplo, menor preço ou disponibilidade), nunca por plano. Cada orçamento mostra premissas, valor, validade, prazo e profissional.
- Somente após escolher um orçamento aparecem endereço completo, mídia, nome/contato autorizado e botões “Abrir WhatsApp” e “Enviar e-mail”. O texto não afirma que a mensagem foi enviada.
- Se não houver prioritário elegível, o pedido segue imediatamente sem mencionar uma espera que não existirá.

#### Profissional

- A caixa `Oportunidades` mostra apenas pedidos elegíveis da categoria/área, com iniciais do cliente, bairro, urgência, janela e status da onda.
- O convite prioritário e o padrão usam rótulos claros: “Disponível agora” e “Liberado em 6 horas”. Nenhum rótulo afirma que o profissional pago é melhor ou que terá prioridade na escolha.
- Antes de enviar a cotação, o profissional vê descrição e premissas; fotos, endereço completo e contato permanecem bloqueados. Se precisar de mais informação, registra premissas na própria cotação, sem chat.
- Cada negócio vê apenas as próprias propostas. Não existe ranking público, comparação de concorrentes ou destaque patrocinado.
- Após a seleção, o profissional escolhido vê dados completos, mídia e contato autorizado; os demais recebem “Pedido encerrado” e perdem o acesso.

#### Transparência, notificações e administração

- A tela de plano explica que a prioridade de 6h é uma vantagem temporal, não uma posição privilegiada na escolha do cliente.
- Notificações de oportunidade trazem apenas categoria e uma chamada para abrir a caixa; não expõem nome, contato, descrição, endereço ou mídia na tela bloqueada.
- A oportunidade permanece na caixa mesmo se push/e-mail forem agrupados ou falharem. O estado vazio explica filtros/categoria sem sugerir que não existem profissionais.
- O admin pode inspecionar fan-out por lote, onda, elegibilidade e falhas, além de pausar uma categoria/fonte de spam com auditoria.
- Em todas as plataformas, os estados de onda, privacidade e expiração têm texto, não apenas cor; ações de contato pós-aceite são botões com nome acessível.

### 6.6 Catálogo opcional, preços e carrinho WhatsApp

**Planejado:** perfil sem catálogo, preços de referência e carrinho de fornecedor único com handoff externo.

#### Perfil e catálogo opcional

- Um perfil aprovado sem itens não aparece como página vazia ou erro. Mostrar descrição, categorias atendidas, área, horários, avaliações elegíveis e CTAs:
  - **Pedir orçamento** em categoria compatível;
  - **Falar no WhatsApp** usando o telefone comercial autorizado.
- Não inventar serviços, preços ou fotos para preencher o layout. O estado explica: “Este profissional atende por orçamento e contato direto.”
- Quando houver catálogo, agrupar por categorias com preço/estado e ação adequada: agendar, pedir orçamento, adicionar ao carrinho.
- Um item sem preço não some do catálogo; mostra “Sob consulta” e a ação permitida.

#### Preços de referência

| Modelo | Exibição | Regra visual |
|---|---|---|
| `fixed` | “R$ 120” | Valor exato de referência; não dizer que a plataforma processa pagamento |
| `from` | “A partir de R$ 80” | Exige mínimo; não sugerir teto |
| `range` | “R$ 80–150” | Deixar claro que é faixa estimada e pode variar |
| `on_request` | “Sob consulta” | Nunca exibir R$ 0, “grátis” ou valor inventado |

- Exibir a nota do profissional quando existir, por exemplo “material não incluso”.
- O texto deve esclarecer que o valor é referência e o pagamento é combinado diretamente com o profissional.
- Em filtros, “sob consulta” deve ter opção própria e não ser descartado silenciosamente.
- Alterações de catálogo não mudam o preço já registrado em agendamento/pedido.

#### Carrinho e WhatsApp

- Carrinho visível com fornecedor único, itens, quantidades, opções, observações e preços conhecidos.
- CTA principal: **Enviar pedido no WhatsApp**.
- Antes de abrir, mostrar a prévia textual da mensagem e o aviso: “O WhatsApp será aberto. Isso não confirma o pedido.”
- Itens sem preço aparecem como “valor a confirmar”; não inventar subtotal final. Se houver preço conhecido, rotular como estimativa.
- Quando a URL exceder o limite, trocar/complementar com **Copiar pedido** e compartilhamento nativo.
- CTA secundário **Registrar pedido na plataforma** aparece somente quando todos os itens têm total calculável; nesse caso o fluxo segue revisão, confirmação, estados e snapshot.
- O handoff não exibe “Pedido confirmado”, “Reserva feita”, “Vendedor notificado”, review ou pontos. Após abrir WhatsApp, o estado máximo é “Atalho aberto” e as ações estruturadas continuam disponíveis.
- Não incluir telefone/e-mail do cliente no carrinho por padrão; endereço completo só é combinado com o negócio escolhido em contexto autorizado.
- Em mobile, usar bottom sheet para resumo; no desktop, painel lateral do carrinho. Teclado, leitor de tela e foco retornam ao carrinho após copiar.

### 6.7 Mídia, upload e logo do negócio

**Planejado:** pipeline central com upload direto, preview WebP, estados de processamento e única logo por negócio.

- Perfil do negócio tem **uma logo/imagem principal**, escolhida entre logo enviada ou foto do profissional. Não existe avatar de staff nem foto em review (a foto do usuário é opcional e privada, ADR 0023; é trocada pelo “+” sobre ela na Conta, que já salva, sem tela de edição nem remoção); clientes usam iniciais derivadas em círculo discreto, nunca placeholder de stock.
- Upload oferece seleção/câmera, recorte quando necessário, preview e opção de remover antes de salvar. A UI informa limites de quantidade/tamanho e formato aceito; redução no cliente é transparente, sem prometer qualidade de original.
- Durante upload direto, mostrar progresso por arquivo com ação de cancelar/retry. Após enviar, o card entra em “Processando” e só habilita salvar/publicar quando o servidor marcar `ready`; falha de validação tem mensagem específica, não “erro inesperado”.
- Imagens usam proporções definidas por finalidade (logo quadrada/1:1, capa ampla, galeria/catálogo 4:3 ou 1:1 conforme contexto) com recorte previsível e foco visível. Não esticar, cortar rosto ou aplicar texto sobre imagem (exceção: banners de promoção do início, com máscara sólida).
- Placeholders e fallback têm proporção reservada para evitar layout shift; skeletons não imitam foto real. Toda imagem informativa tem alt; falha de CDN mostra fallback textual/neutro, não ícone quebrado.
- Logo/galeria de negócio `professional_plus` ativo pode aparecer em página pública com CDN; perfil gratuito, anexo e evidência de claim nunca exibem URL pública. Expiração do Pro substitui por fallback e remove a página pública, sem tela de erro.
- Admin de claims vê evidência privada em visualizador restrito com metadados de origem, sem link público copiável; download exige autorização revalidada.
- Status de processamento, rejeição, quota e expiração são textuais e acessíveis; arrastar para reordenar galeria tem alternativa por botões “Mover para antes/depois”.

### 6.8 Perfil público, visibilidade e ranking

**Planejado:** página pública Pro, página mínima `unclaimed`, perfil gratuito autenticado e busca com score explicável.

#### Página pública Pro

- Cabeçalho com logo, nome do negócio, categoria, cidade/bairro, selo textual `professional_plus` e ações **Chamar no WhatsApp** e **Agendar**. A disponibilidade aparece em bloco próprio; confirmar horário exige login e leva ao fluxo com retorno ao perfil.
- Corpo editorial: bio, categorias, catálogo opcional com preços de referência, área de atendimento aproximada, horários, reviews verificadas e informações de pagamento direto. Sem catálogo, mostrar categorias/CTAs reais, nunca seções vazias.
- Compartilhamento/SEO usa título, descrição e OG derivados de dados verdadeiros; nenhuma imagem de stock, nota fabricada ou promessa de pagamento. Link copiado confirma “Link copiado”, não “perfil verificado”.
- Selo Pro e posição explicam “destaque do plano” quando aplicável; não usar “melhor da cidade”, “top” ou linguagem que prometa contratação.

#### `unclaimed` e perfil gratuito

- Página `unclaimed` é mínima: nome, categoria, cidade/bairro, origem/data, aviso “Perfil não reivindicado” e CTA **Reivindicar este perfil**. Não mostrar logo, galeria, catálogo, preços, agenda, reviews, WhatsApp ou score; não parecer página completa quebrada.
- Visitante que tenta abrir perfil gratuito completo vê explicação clara de que o perfil está disponível para clientes autenticados, com login/continuar navegando; não simular conteúdo borrado com dados reais.
- Cliente autenticado vê perfil gratuito com menos destaque que Pro, mas com as mesmas informações verdadeiras de negócio, catálogo, reviews e CTAs permitidos. Não esconder contato comercial ou disponibilidade por padrão.

#### Busca e ranking

- Linha de profissional: foto, nome, cadastro verificado e distância; favorito à direita. A linha inteira abre o perfil, sem botões nem preços; o favorito é um controle separado, por cima, e não navega. Plano vigente usa barra lateral e a etiqueta “Destaque”, explicada uma vez por lista (`TASK-047`).
- Filtros essenciais (cidade, categoria/serviço, área, disponibilidade) aparecem antes do resultado e nunca são substituídos por destaque pago. A ordenação pode ser explicada em texto curto: relevância, distância aproximada, disponibilidade, avaliações, confiabilidade e completude, com destaque de plano quando presente.
- Distância aparece em faixa aproximada (“cerca de 2 km”, “no seu bairro”) e nunca como coordenada/endereço exato. Se não houver dado, a linha e o perfil omitem a distância, nunca mostram zero. A origem vem de “Usar minha localização”, opcional e apagável (`TASK-047`).
- Reviews mostram quantidade e contexto de contratação concluída; perfil sem avaliações diz “Ainda sem avaliações” e não recebe nota zero visual. Empates não são apresentados como posição absoluta.
- Estado vazio de busca sugere ampliar bairro/raio ou remover filtros, sem inventar negócios. Estado offline preserva último resultado com aviso de desatualização.
- Anúncio, “patrocinado”, leilão de posição e espaço pago não existem no layout; planos e badges aparecem como selos de benefício do produto, não como publicidade de terceiros.

#### Perfil, itens e detalhes (`TASK-049`)

- Perfil: imagem grande (capa, logo ou iniciais), nome, estrelas, categoria, bairro, distância e quando atende; abas sublinhadas Sobre (aberta ao entrar), Itens e Avaliações; com carrinho começado, abre nos Itens.
- Item é uma linha com foto, preço, duração e contador `− n +`; serviço e produto têm a mesma aparência. Resumo e botão ficam fixos embaixo.
- Estrelas sempre com texto (“4 de 5 estrelas”); denunciar é discreto.
- Detalhe de horário e pedido: imagem do negócio, situação, data em destaque, itens e total, uma ação principal e as demais em lista, com cancelar por último.

### 6.9 Booking instantâneo e localização

**Planejado:** confirmação imediata, limites temporais, cancelar/rebook, share WhatsApp e captura de localização com privacidade.

#### Booking

- Etapas em números ligados por traço (feitas e atual preenchidas, atual com anel), centralizadas; o voltar etapa é uma seta à esquerda, com nome acessível (`TASK-048`).
- Expediente: dias marcados e um horário para todos; ajuste dia a dia só quando pedido (`TASK-048`).
- Selecionar horário livre abre revisão com serviço, profissional, data/hora no timezone do negócio, duração, preço de referência/“sob consulta” e política de cancelamento. CTA diz **Confirmar agendamento**; ao concluir, o estado é `confirmed` e a UI mostra “Agendamento confirmado”, não “Aguardando aprovação”.
- Visitante sem login pode consultar a disponibilidade; ao confirmar, autentica e retorna ao mesmo serviço/horário, com revalidação de slot antes de concluir. Se o horário tiver sido tomado, mostrar alternativa e não confirmar duplicado.
- Limite excedido (1 ativo por profissional/negócio ou 3 futuros) abre mensagem explicando a regra, lista o agendamento ativo que bloqueia e oferece **Cancelar e escolher outro horário** quando aplicável. Não sugerir burlar com outra conta/telefone; não cobrar por limite.
- Passado sem baixa aparece como “Aguardando atualização do profissional”, com texto de que não bloqueia nova reserva e que não foi concluído automaticamente. Não exibir CTA de avaliar nem pontos.
- Botão **Compartilhar no WhatsApp** aparece somente após confirmação e abre o app com resumo; aviso discreto: “O WhatsApp será aberto; isso não altera o agendamento.” Não mostrar “enviado”, “lido” ou check de entrega. Cancelar exige motivo quando configurado e confirmação; estados terminais têm texto e cor.
- Profissional pode desligar booking online, bloquear cliente e registrar no-show/cancelamento com motivo; usa-se diálogo destrutivo apenas com confirmação clara, não bottom sheet em desktop. Cooldown/rate limit explicam quando será possível tentar novamente.

#### Localização

- Consentimento de GPS é solicitado em contexto, com finalidade clara (“para mostrar profissionais próximos”), opção de usar bairro/cidade manualmente e possibilidade de negar sem bloquear a busca. Não pedir localização em background nem em estado terminal.
- Cadastro profissional oferece CEP/endereço, usar localização atual ou ajustar pin no mapa. Mostrar precisão (“aproximada”, “ponto no mapa”) e permitir revisar antes de salvar; endereço exato permanece privado quando a visibilidade é `neighborhood_only`.
- Distância de busca é aproximada e arredondada; o mapa público mostra bairro/área, nunca pin exato residencial. `unclaimed` não mostra mapa.
- Fallback para bairro/cidade quando geocoding/CEP falhar ou área for rural; mensagem explica limitação e não inventa coordenada. Erros de permissão de GPS oferecem entrada manual sem loop de prompts.
- Metadados de precisão/origem e estado de localização são textuais para leitor de tela e não dependem apenas da cor do pin. Localização de pedido permanece protegida até o aceite.

#### Etapas e calendário

- O agendamento mostra uma etapa por vez, com “Etapa X de N”, o que já foi escolhido e “Etapa anterior” no topo; no Android, o voltar do aparelho volta uma etapa. Escolher dia ou horário avança sozinho.
- O dia é escolhido num calendário mensal, dentro dos 90 dias. Dia sem horário fica desabilitado e riscado (nunca só pela cor), com legenda e rótulo “sem horários” para leitor de tela.
- Mês sem nenhum horário diz isso e oferece o próximo.

### 6.10 Créditos unificados e Cliente Pro

**Planejado:** saldo único de créditos de ação para cotações e promoções, selo “Cliente Pro” no perfil do cliente e barra única `X/5`.

- **Selo:** exibir “Cliente Pro” apenas no perfil do cliente, próximo ao nome/avatar de iniciais, com texto auxiliar acessível “Plano Cliente Pro ativo; não é verificação nem garantia de pagamento”. Não usar “Verificado”, check de verificação ou linguagem de segurança financeira; não exibir o selo a profissionais antes do aceite, em pedido aberto, busca ou proposta. O selo desaparece quando o plano expira e não altera ranking.
- **Saldo único:** mostrar o crédito disponível no início e na revisão de uma cotação, no formulário de publicação de promoção e no extrato da conta. O mesmo saldo serve para as duas ações; não criar dois contadores visuais separados.
- **Free:** não há barra de recarga mensal. Exibir “Créditos disponíveis: X” (limite 5) e explicar que o saldo começa em 1, que cada nível 2–4 adiciona +1 permanente e que a recarga mensal de +3 existe apenas com plano pago ativo. Quando `X = 5`, mostrar “Limite de 5 créditos atingido” além do número.
- **Barra `X/5` com plano pago:** usar barra de progresso horizontal com texto explícito **“X de 5 créditos disponíveis”**, onde X é o saldo restante e o preenchimento diminui a cada consumo. Informar a próxima recarga disponível (“+3 no início do próximo mês”; a recarga só completa até 5). Não separar “mensal” e “permanente” na barra; o plano só altera a recarga.
- **Acessibilidade da barra:** usar `role="progressbar"` (ou primitiva nativa equivalente), `aria-valuemin="0"`, `aria-valuemax="5"`, `aria-valuenow` igual ao saldo restante e `aria-valuetext` com o texto completo em PT-BR; mudanças de saldo após enviar cotação ou publicar promoção são anunciadas por live region discreta. Nunca depender só de cor, preenchimento ou animação; mostrar também “0/5”, “1/5” etc. em texto.
- **Estados do saldo:** normal (3–5/5), baixo (1–2/5, aviso textual “Restam X créditos”), esgotado (0/5 com plano pago: “Você usou seus 5 créditos. Próxima recarga de até +3 no início do próximo mês”; sem plano: “Você usou seus créditos; novos créditos são conquistados ao subir de nível ou com plano pago”) e bloqueado. O botão de enviar/publicar fica desabilitado com motivo visível e ação para entender níveis/planos; não usar paywall para esconder funções essenciais.
- **Consumo na ação:** na revisão da cotação e no resumo de publicação da promoção, informar “Esta ação consome 1 crédito; restarão X/5”. Após erro de validação/técnico, o saldo não muda; após sucesso, atualizar o contador sem duplicar por retry. Cancelar/expirar request ou pausar/encerrar/expirar promoção não devolve crédito; não prometer reembolso na UI.
- **Sem cupons ou vagas antecipadas:** não há tela, banner, cupom, carteira de benefícios de parceiros, resgate de pontos ou “nova vaga antecipada” para cliente. O plano e os créditos aparecem como recursos do produto, nunca como anúncio, leilão ou vantagem sobre reservas existentes.
- **Privacidade e conteúdo:** saldo, plano e selo são privados do titular; não expor em página pública de negócio, notificações de oportunidade ou DTO de pedido aberto. O selo não substitui verificação de contato nem autoriza promessa de pagamento.

### 6.11 Promoções profissionais e home pública

**Planejado:** home pública de clientes com seção “Promoções perto de você”, publicação pelo profissional sem aprovação prévia e sem push.

#### Home pública

- Exibir seção própria de promoções ativas, identificada como “Promoções perto de você”, com filtro por cidade. O filtro por bairro, na busca e nas promoções, fica desligado enquanto só Socorro estiver ativa (`2026-12-22`, `TASK-037`) e volta na expansão. O `apps/site` institucional não recebe promoções.
- Cada card mostra rótulo textual “Promoção”, imagem opcional com fallback neutro, título, nome do negócio, categoria e cidade/área. Nunca usar “Patrocinado”, “Destaque pago” ou posição privilegiada por plano; perfis pagos e gratuitos têm o mesmo critério de ordenação orgânica/cronológica/rotativa.
- `unclaimed`, negócios suspensos/inativos, itens inativos e promoções expiradas ou removidas não aparecem. Estados de carregamento usam skeleton com proporção estável; vazio explica que ainda não há promoções na cidade; erro permite tentar novamente e não exibe conteúdo antigo como atual.
- **Perfil gratuito:** o card/detalhe pode mostrar nome do negócio, oferta, imagem, categoria e cidade, mas a ação “Ver perfil e contato” exige login e indica isso claramente. Não exibir catálogo completo, WhatsApp ou contato do perfil gratuito a visitante. Perfil Pro ativo segue a regra pública própria.
- **Detalhe da promoção:** título, descrição, imagem, termos, nome do negócio, categoria/cidade, data de término e ação principal adequada ao vínculo (serviço/produto/custom). Sem cupom, código, checkout, carrinho obrigatório ou promessa de pagamento pela plataforma; deixar claro que a contratação/pagamento ocorre diretamente com o profissional.
- **Denúncia:** ação acessível “Denunciar promoção” com motivo e confirmação; não remover automaticamente pelo clique, mas encaminhar à moderação. Não há fila de aprovação prévia nem push de promoção.
- **Acessibilidade:** carrossel/shelf tem alternativa em lista, navegação por teclado, foco visível e texto alternativo; animação automática respeita reduced motion e nunca impede leitura ou ação.

#### Publicação pelo profissional

- Formulário em `apps/web`/mobile com seleção do tipo: **serviço ativo**, **produto ativo** ou **promoção customizada**. Serviço/produto mostram itens ativos do próprio negócio e derivam categoria; custom exige categoria, título, descrição e termos opcionais.
- Campos: título, descrição, termos/oferta opcional, imagem opcional escolhida do acervo aprovado do negócio/item, duração (padrão 7 dias; máximo 30). Mostrar “Serão consumidos 1 crédito e restarão X/5” antes de confirmar; se não houver crédito ou já existirem 5 promoções ativas, bloquear com explicação e ação de gestão.
- Publicação é imediata após validação, sem aprovação prévia; mostrar “Promoção publicada” e o estado ativo/pausado/encerrado. Não enviar push nem afirmar notificação em massa.
- Profissional pode pausar, retomar, encerrar ou excluir rascunho; pausar/encerrar/expirar não devolve crédito. Estado expirado/removido não aparece na home. Denúncia e decisão administrativa podem remover com motivo; auditoria no admin.


## 7. Agenda profissional

A agenda é uma ferramenta operacional, não um calendário decorativo.

### 7.1 Visões e navegação

- **Dia:** grade horária detalhada para operação e padrão em telas pequenas.
- **Semana:** visão principal no desktop, com colunas legíveis e sobreposição de conflitos sem esconder informação.
- **Mês:** navegação e mudança de período; mostra quantidade e indicadores resumidos, não tenta compactar todos os detalhes em células minúsculas.
- Selecionar um dia no mês abre o dia correspondente. Hoje, anterior, próximo e seletor de data têm labels e funcionam por teclado.
- Em phone, oferecer alternância **Dia/Lista** e month navigation simples; nunca espremer sete colunas na largura do aparelho.
- Exibir o timezone do negócio. Datas e horários seguem o timezone configurado, incluindo mudanças de offset, enquanto a persistência usa UTC.

### 7.2 Filtros e conteúdo

- Filtros por `staff`, `location`, `service` e `status`, com seleção clara, contagem de resultados e ação “Limpar filtros”.
- No desktop, filtros frequentes ficam na toolbar ou rail; demais filtros em popover acessível. No mobile, ficam em sheet, sem uma nuvem de pills.
- Cada compromisso mostra horário, duração, serviço, participante autorizado e status textual. Nome, contato e endereço respeitam ownership e menor privilégio.
- No fluxo online padrão, reservas nascem `confirmed` e não têm etapa de aprovação; “Agendamento confirmado” aparece imediatamente. `pending_provider` existe apenas em fluxo manual opcional/legado e usa label “Pendente” com borda/tracejado além da cor.
- Reservas passadas sem baixa mostram “Aguardando atualização do profissional”, sem bloquear a cota do cliente e sem virar `completed` automaticamente; o profissional pode encerrar/corrigir conforme regras, e o cliente não recebe CTA de review/pontos antes de conclusão real.
- Proposta de reagendamento mostra “Reagendamento proposto” e permite comparar original e novo horário. Cancelar libera a cota imediatamente; para outro horário no mesmo profissional, a UI orienta “Cancelar e escolher outro horário”.
- Limite de reservas (1 por profissional/negócio e 3 futuros) é explicado em sheet/dialog com lista do agendamento ativo e ação de cancelar, nunca com erro genérico ou sugestão de duplicar conta.
- Expiração, recusa, cancelamento e `no_show` aparecem em histórico ou filtro adequado, sem parecer horário disponível. Share pós-confirmação usa `wa.me` com aviso de que não altera estado.

### 7.3 Conflitos, fechamentos e detalhes

- Conflitos aparecem lado a lado ou em lista, com aviso explícito e caminho de resolução. A prevenção atômica no servidor continua obrigatória; a UI não promete resolver concorrência sozinha.
- Expediente encerrado, exceção e bloqueio usam placa com texto “Fechado” ou “Bloqueado” e padrão visual sutil, não apenas cinza. Não são clicáveis como horário livre.
- Details drawer apresenta snapshot de serviço, duração, equipe, preço, política, endereço autorizado, pagamento direto declarativo e histórico de estados.
- Ações disponíveis variam por permissão e estado: confirmar, recusar, propor reagendamento, cancelar, iniciar e concluir. Motivo e ciência das partes aparecem quando exigidos.
- Drag-and-drop pode ser atalho, nunca o único mecanismo. Toda mudança por arraste tem formulário equivalente e nova verificação de conflito.

### 7.4 Teclado e leitor de tela

- A grade tem navegação previsível por setas, Tab para ações e nomes completos anunciados com dia, hora, serviço e estado.
- Uma visão em lista semanticamente equivalente oferece todos os dados e ações, sem drag e sem exigir interpretação visual da grade.
- Mudanças de período e filtros atualizam heading e anunciam resumo conciso via live region, sem ler toda a agenda.
- Foco não desaparece após confirmar ou fechar drawer. Conflito, fechamento e pendência possuem equivalentes textuais e não dependem de cor, posição ou som.

## 8. Acessibilidade — WCAG 2.2 AA

- Texto normal atinge `4.5:1`; texto grande, `3:1`; limites e ícones essenciais, `3:1` contra cores adjacentes. Contrastes novos são medidos, não presumidos.
- Todas as funções operam por teclado, com ordem lógica, foco visível e sem armadilhas. Sticky headers e overlays não obscurecem o foco.
- Headings, landmarks, lists, tables, names e roles são semânticos. Mudanças dinâmicas usam anúncios somente quando úteis.
- Zoom de texto a `200%` e reflow a `400%` em viewport de `1280px` — equivalente a `320 CSS px` — preservam conteúdo e ações sem scroll bidimensional, exceto conteúdo essencialmente bidimensional.
- Orientação não é bloqueada. Safe areas, teclado e aumento de fonte nativo não cortam ações.
- Alvos de toque usam `44x44px`; gestos de arraste têm alternativa por um único ponteiro e por controles.
- Ajuda é consistente, erros não exigem memória e dados já informados não são pedidos novamente sem necessidade.
- Autenticação acessível não depende exclusivamente de quebra-cabeça cognitivo ou transcrição de imagem. OTP tem alternativa de colar e gerenciadores de senha são permitidos.
- Reduced motion remove animações não essenciais. Nenhum conteúdo pisca acima dos limites de segurança.
- Imagens informativas têm alt; status e selos sempre têm texto.

## 9. Checklist de QA visual e funcional

Testar no mínimo `320`, `360` e `390px` em phone; `768` e `834px` em tablet; `1024`, `1280` e `1440px` em desktop, incluindo orientação landscape quando aplicável.

- [ ] Header, tabs, sheets, drawers e CTA não cobrem foco, conteúdo ou safe areas.
- [ ] Não há overflow horizontal acidental, texto cortado, truncamento de preço ou ação inacessível.
- [ ] Zoom `200%`, reflow `400%`, fonte nativa ampliada e reduced motion preservam todas as tarefas.
- [ ] Teclado e leitor de tela percorrem navegação, formulários, agenda, overlays e tabelas em ordem lógica.
- [ ] Contraste foi medido em default, hover, focus, selected, error e disabled, sem depender só de cor.
- [ ] Loading, empty, error, offline, dados desatualizados e resposta lenta têm estados distintos e recuperação clara.
- [ ] Textos longos, nomes compostos, ausência de foto e valores extremos não quebram a composição.
- [ ] Agenda cobre dia, semana, mês, lista mobile, conflito, bloqueio, pendência e reagendamento com equivalentes acessíveis.
- [ ] Site, web, mobile e admin mantêm estruturas próprias; nenhum desktop parece mobile esticado e nenhum admin parece landing page.
- [ ] Não há gradiente, glow, glassmorphism, sparkles, bento genérico, card aninhado, excesso de pills ou sombra decorativa.
- [ ] Mockups e fotografias correspondem ao produto e ao contexto; não existem métricas, reviews, depoimentos ou parceiros fabricados.
- [ ] CTAs têm destino e resultado reais; WhatsApp, pagamento informado e confirmação não recebem claims indevidos.
- [ ] Perfil sem catálogo exibe categorias/CTAs sem estado vazio; preços fixo/from/range/on_request têm rótulos corretos e “sob consulta” nunca aparece como zero.
- [ ] Carrinho mostra prévia e itens sem preço como “a confirmar”; URL longa oferece cópia; abrir WhatsApp não altera estado para pedido confirmado.
- [ ] Upload mostra progresso/processamento/erro/retry; única logo do negócio e iniciais do cliente; nenhuma URL pública de mídia privada, avatar de staff ou foto em review.
- [ ] Visitante vê só Pro/unclaimed mínimo; perfil gratuito autenticado não simula conteúdo bloqueado; página Pro distingue selo de plano de publicidade e exibe disponibilidade sem confirmar reserva anônima.
- [ ] Booking confirma imediatamente, explica limite com cancelar/rebook, não avalia passado sem baixa e não afirma envio/leitura no share WhatsApp.
- [ ] Localização pede consentimento em contexto, oferece bairro/endereço/pin como alternativa, mostra distância aproximada e não expõe coordenada/endereço exato em página, DTO, log ou mapa público.
- [ ] Cliente Pro exibe selo apenas no perfil do cliente, sem “Verificado” ou garantia de pagamento; saldo único mostra barra `X/5` com texto/ARIA, próxima recarga de até +3, estados baixo/esgotado/bloqueado e ausência de cupons/vagas antecipadas.
- [ ] Home pública exibe promoções ativas de perfis pagos e gratuitos com o mesmo tratamento, sem “patrocinado”/boost, sem push; card de perfil gratuito limita-se ao conteúdo da promoção e exige login para perfil/catálogo/contato; publicação sem aprovação prévia consome crédito e respeita 5 ativas/duração 7–30 dias.

## 10. Exemplos concretos de composição

| Contexto | Bom | Evitar |
|---|---|---|
| Hero do site | Texto `7/5`, headline específica, dois CTAs e mockup de busca com horário e estado reais | Hero roxo centralizado, sparkles, três badges, mockup 3D e “10 mil clientes” sem fonte |
| Descoberta web | Rail de filtros, lista com disponibilidade e preço, detalhe aberto no contexto | Bento de cards sem relação e card dentro de card para cada metadado |
| Agendamento mobile | Serviço, profissional, data e horário em passos curtos; preço de referência ou “sob consulta”; revisão mostra cancelamento, pagamento direto e confirmação imediata | Calendário desktop espremido, valor inventado para serviço sob consulta, fila de aprovação desnecessária ou CTA que promete envio/leitura no WhatsApp |
| Perfil público Pro | Logo, bio, categorias, catálogo opcional, reviews verificadas, disponibilidade e CTAs de agendar/WhatsApp | Página de perfil gratuito completa para visitante, selo “top da cidade” ou dados privados de endereço/telefone pessoal |
| Página `unclaimed` | Nome, categoria, cidade/bairro, origem e CTA “Reivindicar este perfil” | Galeria vazia, mapa, WhatsApp ou catálogo inventado para parecer perfil completo |
| Upload de mídia | Escolher logo/foto, recorte, progresso, estado “Processando” e fallback acessível | Aceitar qualquer arquivo sem preview, exibir imagem antes de `ready` ou placeholder de banco de imagens |
| Limite de agendamento | Explicar 1 por profissional/3 futuros, listar reserva ativa e oferecer cancelar/rebook | Erro genérico ou sugestão de criar outra conta para contornar limite |
| Localização do profissional | CEP/endereço ou pin com precisão e privacidade explícitas; bairro exibido no público | Pin exato da residência no perfil, distância “0 km” inventada ou prompt de GPS sem contexto |
| Créditos de ação | “3 de 5 créditos disponíveis”, barra acessível, “+3 no início do próximo mês” e consumo de 1 na revisão | Barrinha sem label, dois contadores separados de cotação/promoção, “Verificado” para assinante ou promessa de reembolso |
| Créditos esgotados | “Você usou seus 5 créditos. Próxima recarga de até +3 no início do próximo mês” com CTA de ajuda | Bloquear função essencial sem explicação, cobrar por crédito avulso ou sugerir nova conta |
| Home pública de promoções | Seção “Promoções perto de você”, card “Promoção” com negócio, oferta e cidade; mesma ordem para pago/gratuito; CTA de login no card gratuito | “Patrocinado”, promoção paga no topo, contato/catálogo de perfil gratuito aberto ao visitante ou push em massa |
| Perfil sem catálogo | Categorias atendidas, descrição, CTA “Pedir orçamento” e “Falar no WhatsApp”, sem seções vazias | Grade vazia, item fictício ou mensagem de erro por não haver catálogo |
| Carrinho WhatsApp | Prévia dos itens, preços conhecidos/“a confirmar” e CTA “Enviar pedido no WhatsApp”; aviso de que não confirma pedido | Checkout fictício, total zero para itens sem preço ou “Pedido enviado” após abrir o atalho |
| Agenda profissional | Semana legível, filtros de equipe e serviço, pendente com texto e drawer de detalhes | Mês com células multicoloridas sem label, drag como única ação e conflitos sobrepostos |
| Pedido sem conexão | “Sem conexão. O pedido ainda não foi enviado.” com dados preservados e retry | Ilustração genérica, “Algo deu errado” e carrinho zerado |
| Fila de claims | Tabela densa com idade e prioridade, evidência restrita no detalhe e decisão com motivo | Hero de boas-vindas, KPIs gigantes e aprovação sem contexto ou auditoria |
| Confiança no site | Explicação sobre origem de perfil e review após conclusão | Estrelas fictícias, logos de parceiros imaginários e testimonials de stock |

## 11. Limites de implementação

- O futuro `packages/brand` contém somente tokens, assets e serializações de tema. Não contém componentes universais, regras de negócio, cliente de API ou dependências server-only.
- Não criar um pacote UI obrigatório entre web e native. Web e admin podem usar Tailwind CSS v4 e shadcn/ui com Base UI conforme a arquitetura; mobile usa primitivas nativas e os mesmos tokens semânticos.
- Componentes só são compartilhados quando houver repetição real e compatibilidade comprovada. Cada superfície mantém sua navegação e densidade.
- `app/` em aplicações Next.js fica restrito a rotas; telas completas ficam em `screens/`. Nenhuma regra extensa de negócio pertence ao arquivo de rota.
- Formulários seguem Bit Form + Zod, com validação independente no backend. Tokens visuais nunca substituem autorização, estado persistido ou contrato de API.
