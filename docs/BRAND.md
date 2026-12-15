# Bora Marca — Guia de marca

- **Estado do documento:** `foundation`
- **Estado do produto:** `not_implemented`
- **Escopo:** identidade verbal, visual e assets vetoriais de referência. Não representa telas, aplicações ou exports finais de produção já implementados.

Os arquivos vetoriais e as instruções de distribuição estão no [índice de assets](brand/README.md). As regras de interface estão em [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## 1. Nome e assinatura verbal

- Nome do produto em prosa, títulos e metadados: **Bora Marca**, sem interrogação obrigatória.
- Assinatura visual: **Bora Marca?**, com `B` e `M` maiúsculos e interrogação integrante do desenho.
- No lockup principal, o símbolo fica à esquerda de `Bora Marca?`, em uma única linha, com a tagline `AGENDAMENTO DE SERVIÇOS` logo abaixo; não usar `bora marca` em minúsculas.
- Não usar `BoraMarca`, `BoraMarca?` ou `bora-marca` como nome exibido. Em referências técnicas, manter identificadores como `bora-marca`, `apps/web` e `logo-mark.svg`.
- A cidade inicial é **Socorro-SP**. A marca é local sem limitar o nome do produto a um bairro ou cidade.
- A frase de apoio prioritária é **“Seu bairro tem talento. Bora marcar?”**. Ela é uma headline, não um slogan obrigatório junto ao logo.

## 2. Personalidade

| Traço | Como aparece | O que evitar |
|---|---|---|
| Próxima | Linguagem direta, escuta e informação útil sobre pessoas e negócios locais | Intimidade forçada, gírias em excesso ou tom infantil |
| Local | Contexto real de Socorro-SP, trabalho e rotina da cidade | Estereótipos regionais, mapas decorativos genéricos ou claims sem evidência |
| Energética | Convites claros à ação, ritmo editorial e verde usado com intenção | Urgência artificial, excesso de sinais, animações constantes ou competição |
| Organizada | Estados explícitos, hierarquia previsível, preço, horário e próximos passos visíveis | Interfaces densas sem prioridade, promessas vagas ou excesso de selos |

A personalidade vem da combinação de conteúdo, tipografia, fotografia e composição. Não depende de efeitos visuais.

## 3. Logo

### Conceito

A assinatura combina o **símbolo balão-agenda** ao wordmark `Bora Marca?` e à tagline `AGENDAMENTO DE SERVIÇOS`, em lockup horizontal. O símbolo é um balão de conversa azul com duas argolas de calendário verdes e um check claro: o balão representa a conversa entre cliente e profissional, as argolas representam a agenda e o check representa o horário marcado. A interrogação integra o wordmark e reforça o convite à ação.

O wordmark usa Sora ExtraBold `800`, em uma única linha, e a tagline usa Sora SemiBold `600` em caixa alta com tracking óptico. O check e as argolas de calendário são elementos de identidade visual: não substituem texto, selo de verificação, confirmação de agendamento, comprovação de pagamento ou estado de interface.

### Variantes

| Asset | Uso principal | Fundo |
|---|---|---|
| [`logo.svg`](brand/logo.svg) | Lockup completo com símbolo, `Bora Marca?` e tagline em azul, verde e texto secundário | Transparente; preferir `color.surface.canvas` ou branco |
| [`logo-mark.svg`](brand/logo-mark.svg) | Símbolo balão-agenda com check para avatar, favicon, app icon e espaços compactos | Transparente ou placa sólida definida neste guia |
| [`logo-monochrome.svg`](brand/logo-monochrome.svg) | Lockup completo a uma cor para impressão, gravação e uso reverso | Transparente, com cor única configurável |

Todos os masters contêm **somente paths e formas vetoriais**, sem elementos `<text>`, fontes embutidas, scripts ou recursos externos. O wordmark e a tagline foram gerados como contornos a partir da Sora; portanto, não há dependência de fonte no navegador, no app ou na impressão. Esses SVGs são os masters vetoriais de referência; exports raster e de lojas continuam planejados.

### Logo do produto e imagem do negócio

Os assets acima são a identidade do **Bora Marca** e não substituem a identidade de um negócio cadastrado. Cada negócio tem uma única imagem principal em `business_media` (`media_purpose = business_logo`), que pode ser uma foto do profissional ou um logo próprio, com recorte e contraste adequados ao formato exibido. Essa imagem é fornecida pelo profissional e moderada; não é um asset oficial do produto e não deve ser confundida com o símbolo do Bora Marca.

Não existe avatar de usuário ou de membro da equipe. Clientes e profissionais sem imagem de negócio são representados por iniciais derivadas do nome, em componente neutro e acessível. Reviews são somente texto e não recebem foto. A imagem do negócio só aparece em página pública completa quando o perfil `professional_plus` está ativo; ao expirar, o fallback tipográfico assume sem apagar o arquivo original.

## 4. Cores

### Paleta principal

| Token | Valor | Papel exato |
|---|---|---|
| `color.brand.blue` | `#2B5CE6` | Ação primária, wordmark, navegação importante, links e foco |
| `color.brand.green` | `#24B46A` | Acento do símbolo, destaques pontuais e superfície de ação secundária com texto `ink` |
| `color.surface.canvas` | `#FAF8F3` | Fundo editorial e de produto, áreas de respiro e placas do logo |
| `color.text.primary` | `#17201D` | Texto principal, títulos longos e conteúdo sobre `green` |
| `color.surface.subtle` | `#E4EEE8` | Seleção suave, agrupamento e diferenciação de seções sem sombra |

Neutros funcionais complementares:

| Token | Valor | Papel |
|---|---|---|
| `color.surface.raised` | `#FFFFFF` | Formulários e superfícies que precisam se separar do canvas |
| `color.text.secondary` | `#58645F` | Metadados e ajuda; não usar para texto desabilitado sobre qualquer fundo |
| `color.border.subtle` | `#CBD4CF` | Divisores decorativos e agrupamento que não seja o único indicador de controle |
| `color.border.strong` | `#738078` | Limites essenciais de inputs e controles sobre o canvas |

Cores de sucesso, erro, aviso e informação são tokens funcionais do [sistema de design](DESIGN_SYSTEM.md#31-cor), não cores do logo.

### Contraste e acessibilidade

Valores aproximados, calculados sobre fundos sólidos:

| Combinação | Contraste | Uso |
|---|---:|---|
| `ink` sobre `warm background` | `15.69:1` | Texto normal e pequeno |
| `blue` sobre `warm background` | `5.24:1` | Texto, links, ícones e foco |
| `blue` sobre `soft sage` | `4.69:1` | Texto e controles |
| `warm background` ou branco sobre `blue` | `5.24:1` ou `5.56:1` | Texto reverso |
| `ink` sobre `green` | `6.20:1` | Texto normal e ícones em botões `green` |
| `green` sobre `warm background` | `2.53:1` | Insuficiente para texto normal e abaixo de `3:1` para detalhes essenciais finos |
| `green` sobre branco | `2.69:1` | Não usar para texto pequeno nem como único limite de controle |
| `blue` sobre `green` | `2.07:1` | Insuficiente para texto e detalhes essenciais; não usar essa combinação em conteúdo |

**Verde não é cor de texto pequeno, erro ou link.** Não usar verde como único limite fino de componente ou indicador sobre fundos claros; usar `blue`, `ink` ou borda `strong` com texto. Texto branco ou `warm background` sobre `green` fica em cerca de `2.53:1`: não usar em botões; para superfície de ação `green`, usar texto `ink`. Para links e destaque pequeno, usar `blue` com sublinhado. O check verde é identidade visual, não substituto de um status textual.

Não usar gradientes, transparências para “corrigir” contraste ou fotografia sob texto sem uma placa sólida que preserve as combinações acima.

## 5. Tipografia

| Papel | Família e fallbacks | Peso e uso |
|---|---|---|
| Marca e headings | `Sora`, `Manrope`, `Avenir Next`, `Segoe UI`, sans-serif | Sora `600`; `700` só em destaque editorial curto |
| UI e corpo | `Manrope`, `Avenir Next`, `Segoe UI`, `Roboto`, sans-serif | Manrope `400`, `500`, `600` e `700` |

- O lockup usa Sora `800` em `Bora Marca?`, com iniciais maiúsculas, interrogação desenhada e tracking óptico já convertido em contornos. A tagline usa Sora `600` em caixa alta com tracking óptico.
- Sora fica reservada a títulos, chamadas curtas e marca; Manrope conduz leitura, formulários, tabelas e ações.
- Corpo padrão: `16px/24px`. Texto auxiliar: `14px/20px`; não reduzir conteúdo essencial a `12px`.
- Evitar blocos longos em caixa alta, itálicos artificiais e tracking excessivo.
- Carregar somente pesos usados, com métricas de fallback para limitar mudança de layout. Nenhum SVG importa fontes externas.

## 6. Área de proteção e tamanhos

A unidade `x` corresponde à largura do traço principal do símbolo: **30 unidades na grade de 280 do `logo-mark.svg`**.

- Reservar ao menos `1x` livre em todos os lados externos do asset.
- Não invadir essa área com texto, bordas, fotos, outros logos ou recortes de container.
- A área de proteção é adicional ao espaço já existente dentro do `viewBox`.
- No lockup completo, preservar o alinhamento vertical entre símbolo e bloco de texto e o alinhamento à esquerda entre wordmark e tagline; não mover a tagline nem deslocar o símbolo para ganhar espaço.

| Variante | Digital | Impresso |
|---|---:|---:|
| Lockup completo | Largura mínima `160px`; altura proporcional | Largura mínima `40mm` |
| Símbolo | Lado mínimo `24px` | Lado mínimo `8mm` |
| Favicon, exceção óptica | `16px`, somente em export específico e testado | Não se aplica |

Se a tagline ou o wordmark perderem definição, aumentar o logo ou usar o símbolo; não redesenhar paths de uma instância isolada. O favicon de `16px` exige inspeção em pixels reais e não autoriza reduzir o lockup completo ao mesmo tamanho.

## 7. Fundos, monocromia e uso reverso

- A versão colorida usa `blue` e `green`, com tagline em `color.text.secondary`, sobre `warm background` ou branco. Não usar a versão colorida sobre `soft sage`, fotografia ou cores escuras.
- Para uma cor, usar `logo-monochrome.svg`: toda a geometria, o wordmark e a tagline herdam `currentColor`.
- Sobre fundo claro, aplicar `blue` ou `ink`. Sobre `blue` ou fotografia escura devidamente coberta por placa sólida, aplicar `warm background`.
- Sobre `green`, usar somente a versão monocromática em `ink`.
- Em `<img>`, o monochrome fornecido abre em `blue`; para outra cor, usar SVG inline com `color` ou gerar um export de cor fixa a partir do master.
- Não criar “reverso” apenas invertendo cores automaticamente. O símbolo bicolor e a tagline deixam de ter cores separadas na versão a uma cor, sem mudar a geometria do check, das argolas ou o alinhamento do lockup (no monochrome o check é recortado, não pintado).

## 8. Fotografia e direção de arte

- Mostrar trabalho real: mãos, ferramentas, atendimento, preparo, fachada e detalhes do cotidiano local.
- Preferir luz natural, enquadramentos próximos e composições com espaço negativo útil. A pessoa e sua atividade são o foco, não poses corporativas.
- Fotografar Socorro-SP somente quando houver registro real, autorização de uso e contexto correto. Não apresentar imagem genérica como se fosse da cidade.
- Obter consentimento para pessoas identificáveis e remover metadados de localização antes da publicação. O pipeline de mídia deve remover EXIF/GPS de toda imagem, inclusive quando o arquivo for enviado pelo cliente.
- Texto alternativo descreve a informação relevante; imagem decorativa recebe alternativa vazia na implementação.
- Não usar stock corporativo genérico, ilustrações 3D, pessoas sintéticas apresentadas como clientes, antes/depois enganoso ou mockups que simulem produto disponível.
- Não aplicar gradiente sobre fotos. Quando houver texto, usar bloco editorial separado ou placa sólida com contraste validado.

## 9. Iconografia

- Adotar um único conjunto outline por superfície, com grade de `24px`, traço consistente entre `1.75px` e `2px`, cantos e terminais arredondados.
- Ícones funcionais acompanham rótulo sempre que o significado não for inequívoco. Ícone sozinho exige nome acessível e tooltip quando couber.
- Não misturar estilos filled, duotone, hand-drawn e outline na mesma ação.
- Emoji nunca é ícone funcional, status, categoria ou substituto de ilustração.
- Não usar sparkles para indicar novidade, IA ou destaque. Não transformar pino, foguete ou relógio em assinatura visual da marca.
- Status, `professional_plus`, `verified_badge` e selos de gamificação têm texto e forma próprios; não dependem só de cor ou do check do símbolo. Selo de plano não é anúncio nem promessa de posição no topo.
- O selo “Cliente Pro” identifica apenas o plano ativo no perfil do cliente; não é `verified_badge`, não usa check de verificação, não garante pagamento e não aparece a profissionais antes do aceite. O selo do Cliente Pro não altera busca, propostas ou ranking.
- Promoções de profissionais são conteúdo identificado com o rótulo “Promoção”, nome do negócio e oferta real; nunca usar “Patrocinado”, “Destaque pago” ou posicionamento privilegiado por plano. Perfis pagos e gratuitos têm o mesmo tratamento visual e de ordenação; o selo de plano não substitui o rótulo de promoção nem cria prova social fabricada.

## 10. Voz e tom

### Princípios

1. **Convidar, não pressionar:** “Encontrar profissionais”, não “Corra antes que acabe”.
2. **Explicar o próximo passo:** “Pedido enviado. O fornecedor ainda precisa confirmar.”
3. **Ser local sem caricatura:** falar de bairro, rotina e deslocamento com naturalidade.
4. **Ser preciso:** separar solicitação, confirmação, pagamento informado e conclusão.
5. **Ser breve sem omitir condições:** preço, cancelamento e pagamento direto aparecem antes da contratação.

### Exemplos

| Contexto | Preferir | Evitar |
|---|---|---|
| Busca | “Encontre serviços e produtos em Socorro-SP.” | “A revolução digital da sua cidade chegou.” |
| Agendamento | “Escolha um horário para solicitar a reserva.” | “Horário garantido!” antes da confirmação |
| Confirmação | “Reserva confirmada para sexta-feira, às 14h.” | “Tudo certo!!!” sem detalhes |
| Pagamento | “O pagamento é combinado e feito diretamente com o fornecedor.” | “Pagamento seguro pela plataforma.” |
| WhatsApp | “Abrir WhatsApp. O Bora Marca não confirma o envio da mensagem.” | “Mensagem enviada” ao abrir o atalho |
| Falha de rede | “Sem conexão. Os dados preenchidos continuam nesta tela. Tente novamente.” | “Ops! Algo deu errado.” sem ação |

Não inventar avaliações, depoimentos, métricas, parceiros, carimbos de confiança ou disponibilidade. Conteúdo demonstrativo deve ser identificado como tal e não publicado como prova social.

## 11. Favicon e app icon

- Usar somente o símbolo de `logo-mark.svg`, nunca o lockup completo reduzido.
- Para favicon, planejar exports SVG, PNG `16x16`, `32x32`, `48x48` e ICO conforme os navegadores-alvo. Testar em abas claras e escuras; usar placa `warm background` quando a transparência prejudicar a leitura.
- Para app icon, usar placa sólida `warm background`, símbolo central e margem interna mínima de `20%`. Não adicionar texto, brilho, sombra ou gradiente.
- Gerar máscaras e tamanhos nativos a partir do master, respeitando safe areas de adaptive icons e requisitos das lojas. Não fornecer transparência onde a plataforma exigir fundo opaco.
- Exports pequenos podem receber ajuste óptico documentado no pipeline; não alterar manualmente a geometria de uma única saída sem atualizar o master correspondente.

## 12. Usos proibidos

- Distorcer, girar ou alterar a proporção, o alinhamento central e o espaçamento entre símbolo, `Bora Marca?` e a tagline; não remover a interrogação nem trocá-la por exclamação.
- Trocar cores por fora dos tokens, adicionar gradiente, glow, bevel, sombra ou contorno decorativo.
- Transformar o símbolo em pino, foguete, relógio ou adicionar sparkles; não remover o check ou as argolas do símbolo.
- Aplicar a versão colorida em fundo de baixo contraste ou usar verde para texto pequeno ou como único limite de controle.
- Recompor o lockup com outra fonte, tudo em minúsculas ou espaçamento arbitrário.
- Colocar o logo sobre fotografia sem placa sólida, ou usar o check do símbolo como certificação isolada.
- Associar a marca a anúncios, espaço patrocinado, comissão transacional ou garantia de pagamento inexistente.
- Exibir números de usuários, avaliações, depoimentos, parceiros ou prêmios sem origem real, verificação e autorização.

A produção e a incorporação dos assets seguem o [README de marca](brand/README.md).
