# Bora Marca — Guia de marca

- **Estado do documento:** `foundation`
- **Estado do produto:** `not_implemented`
- **Escopo:** identidade verbal, visual e assets vetoriais de referência. Não representa telas, aplicações ou exports finais de produção já implementados.

Os arquivos vetoriais e as instruções de distribuição estão no [índice de assets](brand/README.md). As regras de interface estão em [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## 1. Nome e assinatura verbal

- Nome do produto em prosa, títulos e metadados: **Bora Marca**, sem interrogação obrigatória.
- Assinatura visual: **Bora Marca?**, com `B` e `M` maiúsculos e interrogação integrante do desenho.
- No lockup horizontal, o símbolo fica à esquerda de `Bora Marca?`, com o subtítulo `Agendamento de serviços` logo abaixo do nome. No vertical, o símbolo fica acima de `Bora` e `Marca?` em duas linhas, com o subtítulo centralizado.
- Não usar `BoraMarca`, `BoraMarca?` ou `bora-marca` como nome exibido. Em referências técnicas, manter identificadores como `bora-marca`, `apps/web` e `logo-mark.svg`.
- A cidade inicial é **Socorro-SP**. A marca é local sem limitar o nome do produto a um bairro ou cidade.
- A frase de apoio prioritária é **“Seu bairro tem talento. Bora marcar?”**. Ela é uma headline, não um slogan obrigatório junto ao logo.

## 2. Personalidade

| Traço | Como aparece | O que evitar |
|---|---|---|
| Próxima | Linguagem direta, escuta e informação útil sobre pessoas e negócios locais | Intimidade forçada, gírias em excesso ou tom infantil |
| Local | Contexto real de Socorro-SP, trabalho e rotina da cidade | Estereótipos regionais, mapas decorativos genéricos ou claims sem evidência |
| Energética | Convites claros à ação, ritmo editorial e âmbar usado com intenção | Urgência artificial, excesso de sinais, animações constantes ou competição |
| Organizada | Estados explícitos, hierarquia previsível, preço, horário e próximos passos visíveis | Interfaces densas sem prioridade, promessas vagas ou excesso de selos |

A personalidade vem da combinação de conteúdo, tipografia, fotografia e composição. Não depende de efeitos visuais.

## 3. Logo

### Conceito

A identidade “Dia escolhido” ([TASK-036](tasks/TASK-036-brand-identity-chosen-day.md)) é um calendário reduzido a nove pontos, com o dia marcado em destaque: um círculo âmbar com visto. O wordmark é `Bora Marca?` em Manrope ExtraBold `800`, com a interrogação em âmbar, e o subtítulo `Agendamento de serviços` em Manrope SemiBold `600`, em caixa normal. O visto é elemento de identidade: não substitui texto, selo de verificação, confirmação de agendamento, comprovação de pagamento ou estado de interface.

A marca não cita cidade: a cidade ativa é informação de conteúdo, nunca parte do logo.

### Variantes

| Asset | Uso principal | Fundo |
|---|---|---|
| [`logo.svg`](brand/logo.svg) | Lockup horizontal com símbolo, `Bora Marca?` e subtítulo | Transparente; `color.surface.canvas` ou branco |
| [`logo-vertical.svg`](brand/logo-vertical.svg) | Lockup vertical, para espaços altos ou centralizados | Transparente; `color.surface.canvas` ou branco |
| [`logo-mark.svg`](brand/logo-mark.svg) | Símbolo sobre placa azul-marinho, para favicon, ícone de app e espaços compactos | A própria placa |
| [`logo-monochrome.svg`](brand/logo-monochrome.svg) | Lockup horizontal a uma cor, com o visto recortado | Transparente, com cor única configurável |

Todos os masters contêm **somente paths e formas vetoriais**, sem elementos `<text>`, fontes embutidas, scripts ou recursos externos; wordmark e subtítulo são contornos da Manrope. Exports de loja continuam planejados.

### Logo do produto e imagem do negócio

Os assets acima são a identidade do **Bora Marca** e não substituem a identidade de um negócio cadastrado. Cada negócio tem uma única imagem principal em `business_media` (`media_purpose = business_logo`), que pode ser uma foto do profissional ou um logo próprio, com recorte e contraste adequados ao formato exibido. Essa imagem é fornecida pelo profissional e moderada; não é um asset oficial do produto e não deve ser confundida com o símbolo do Bora Marca.

Não existe avatar de membro da equipe. A foto de perfil do usuário é opcional e privada (ADR 0023). Clientes sem foto e profissionais sem imagem de negócio são representados por iniciais derivadas do nome, em componente neutro e acessível. Reviews são somente texto e não recebem foto. A imagem do negócio só aparece em página pública completa quando o perfil `professional_plus` está ativo; ao expirar, o fallback tipográfico assume sem apagar o arquivo original.

## 4. Cores

### Paleta principal

| Token | Valor | Papel exato |
|---|---|---|
| `color.brand.primary` | `#1E2A5A` | Azul-marinho: ação primária, logo, navegação, links e foco |
| `color.brand.accent` | `#F2A900` | Âmbar: dia escolhido, interrogação e superfície de destaque com texto `ink` |
| `color.surface.canvas` | `#FAFAF7` | Fundo editorial e de produto |
| `color.text.primary` | `#171C2E` | Texto principal e conteúdo sobre âmbar |
| `color.surface.subtle` | `#ECEEF6` | Seleção suave, agrupamento e diferenciação de seções sem sombra |

Neutros funcionais complementares:

| Token | Valor | Papel |
|---|---|---|
| `color.surface.raised` | `#FFFFFF` | Formulários e superfícies que precisam se separar do canvas |
| `color.text.secondary` | `#555B70` | Metadados e ajuda; não usar para texto desabilitado sobre qualquer fundo |
| `color.border.subtle` | `#CED1DD` | Divisores decorativos e agrupamento que não seja o único indicador de controle |
| `color.border.strong` | `#737991` | Limites essenciais de inputs e controles sobre o canvas |

No ícone, sobre a placa azul-marinho, o âmbar usa o tom `#FFC233`; é cor do asset, não token de interface.

Cores de sucesso, erro, aviso e informação são tokens funcionais do [sistema de design](DESIGN_SYSTEM.md#31-cor), não cores do logo.

### Contraste e acessibilidade

Valores aproximados, calculados sobre fundos sólidos:

| Combinação | Contraste | Uso |
|---|---:|---|
| `ink` sobre `canvas` | `16.2:1` | Texto normal e pequeno |
| `primary` sobre `canvas` | `13.2:1` | Texto, links, ícones e foco |
| `canvas` sobre `primary` | `13.2:1` | Texto reverso |
| `ink` sobre `accent` | `8.4:1` | Texto e ícones em superfície âmbar |
| `accent` sobre `canvas` | `1.9:1` | Insuficiente para texto e para detalhes essenciais |

**Âmbar não é cor de texto pequeno, erro ou link** em fundo claro, nem único limite de controle. No logo, ele aparece apenas em formas grandes (o dia escolhido e a interrogação). Para links e destaque pequeno, usar `primary` com sublinhado.

Não usar gradientes, transparências para “corrigir” contraste ou fotografia sob texto sem uma placa sólida que preserve as combinações acima. **Única exceção:** nos banners de promoção do início, o texto branco fica sobre a foto com máscara sólida e uniforme de `color.ink` a 65% (mínimo de 4,5:1 mesmo sobre foto branca).

## 5. Tipografia

| Papel | Família e fallbacks | Peso e uso |
|---|---|---|
| Headings | `Sora`, `Manrope`, `Avenir Next`, `Segoe UI`, sans-serif | Sora `600`; `700` só em destaque editorial curto |
| UI e corpo | `Manrope`, `Avenir Next`, `Segoe UI`, `Roboto`, sans-serif | Manrope `400`, `500`, `600` e `700` |

- O logo usa Manrope `800` e `600` já convertidas em contornos; Sora fica reservada a títulos e chamadas curtas, e Manrope conduz leitura, formulários, tabelas e ações.
- Corpo padrão: `16px/24px`. Texto auxiliar: `14px/20px`; não reduzir conteúdo essencial a `12px`.
- Evitar blocos longos em caixa alta, itálicos artificiais e tracking excessivo.
- Carregar somente pesos usados, com métricas de fallback para limitar mudança de layout. Nenhum SVG importa fontes externas.

## 6. Área de proteção e tamanhos

A unidade `x` corresponde ao diâmetro de um ponto do símbolo.

- Reservar ao menos `1x` livre em todos os lados externos do asset.
- Não invadir essa área com texto, bordas, fotos, outros logos ou recortes de container.
- A área de proteção é adicional ao espaço já existente dentro do `viewBox`.
- Preservar o alinhamento entre símbolo, wordmark e subtítulo de cada lockup; não deslocar partes para ganhar espaço.

| Variante | Digital | Impresso |
|---|---:|---:|
| Lockup completo | Largura mínima `160px`; altura proporcional | Largura mínima `40mm` |
| Símbolo | Lado mínimo `24px` | Lado mínimo `8mm` |
| Favicon, exceção óptica | `16px`, somente em export específico e testado | Não se aplica |

Se o subtítulo ou o wordmark perderem definição, aumentar o logo ou usar o símbolo; não redesenhar paths de uma instância isolada. O favicon de `16px` exige inspeção em pixels reais e não autoriza reduzir o lockup completo ao mesmo tamanho.

## 7. Fundos, monocromia e uso reverso

- A versão colorida usa `primary` e `accent` sobre `canvas` ou branco. Não usar sobre `subtle`, fotografia ou cores escuras.
- Para uma cor, usar `logo-monochrome.svg`: toda a geometria herda `currentColor` e o visto é recortado.
- Sobre fundo claro, aplicar `primary` ou `ink`. Sobre `primary` ou fotografia escura coberta por placa sólida, aplicar `canvas`.
- Sobre `accent`, usar somente a versão monocromática em `ink`.
- Em `<img>`, o monocromático abre em `primary`; para outra cor, usar SVG inline ou gerar um export de cor fixa a partir do master.
- Não criar “reverso” invertendo cores automaticamente.

## 8. Fotografia e direção de arte

- Mostrar trabalho real: mãos, ferramentas, atendimento, preparo, fachada e detalhes do cotidiano local.
- Preferir luz natural, enquadramentos próximos e composições com espaço negativo útil. A pessoa e sua atividade são o foco, não poses corporativas.
- Fotografar Socorro-SP somente quando houver registro real, autorização de uso e contexto correto. Não apresentar imagem genérica como se fosse da cidade.
- Obter consentimento para pessoas identificáveis e remover metadados de localização antes da publicação. O pipeline de mídia deve remover EXIF/GPS de toda imagem, inclusive quando o arquivo for enviado pelo cliente.
- Texto alternativo descreve a informação relevante; imagem decorativa recebe alternativa vazia na implementação.
- Não usar stock corporativo genérico, ilustrações 3D, pessoas sintéticas apresentadas como clientes, antes/depois enganoso ou mockups que simulem produto disponível.
- Não aplicar gradiente sobre fotos. Quando houver texto, usar bloco editorial separado ou placa sólida com contraste validado. A exceção dos banners de promoção do início usa máscara sólida de `color.ink` a 65%, sem gradiente.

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

- Usar somente o símbolo de `logo-mark.svg`, nunca o lockup reduzido. A placa azul-marinho garante leitura em abas claras e escuras.
- Exports PNG/ICO adicionais de favicon continuam planejados. O app Expo usa `apps/mobile/assets/` (ícone opaco, camada adaptativa e monocromática), sem texto, brilho, sombra ou gradiente.
- Gerar máscaras e tamanhos nativos a partir do master, respeitando safe areas de adaptive icons e requisitos das lojas. Não fornecer transparência onde a plataforma exigir fundo opaco.
- Exports pequenos podem receber ajuste óptico documentado no pipeline; não alterar manualmente a geometria de uma única saída sem atualizar o master correspondente.

## 12. Usos proibidos

- Distorcer, girar ou alterar a proporção, o alinhamento e o espaçamento entre símbolo, `Bora Marca?` e o subtítulo; não remover a interrogação nem trocá-la por exclamação.
- Trocar cores por fora dos tokens, adicionar gradiente, glow, bevel, sombra ou contorno decorativo.
- Transformar o símbolo em pino, foguete, relógio ou adicionar sparkles; não remover pontos, mudar o dia escolhido de lugar ou retirar o visto.
- Aplicar a versão colorida em fundo de baixo contraste ou usar âmbar para texto pequeno ou como único limite de controle.
- Recompor o lockup com outra fonte, tudo em minúsculas ou espaçamento arbitrário.
- Colocar o logo sobre fotografia sem placa sólida, ou usar o check do símbolo como certificação isolada.
- Associar a marca a anúncios, espaço patrocinado, comissão transacional ou garantia de pagamento inexistente.
- Exibir números de usuários, avaliações, depoimentos, parceiros ou prêmios sem origem real, verificação e autorização.

A produção e a incorporação dos assets seguem o [README de marca](brand/README.md).
