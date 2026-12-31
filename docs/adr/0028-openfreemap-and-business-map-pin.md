# ADR 0028 — Mapa do OpenFreeMap e pin obrigatório do negócio

- **Status:** Accepted
- **Data:** 2026-12-31

## Contexto

O negócio gravava a posição do aparelho, se a pessoa pedisse, ou o centro do bairro. A distância na busca ficava aproximada demais, e não havia como conferir o ponto. O pedido foi mostrar um mapa e marcar o local com um pin, de forma fácil e sem custo, no Android, no iOS e no web.

## Decisão

- MapLibre com os mapas do OpenFreeMap: código aberto, sem chave, cadastro ou cobrança. App: `@maplibre/maplibre-react-native`. Web: `maplibre-gl`, carregado só quando há mapa na tela. O endereço do estilo fica em um só lugar de cada superfície (no app, `EXPO_PUBLIC_MAP_STYLE_URL` substitui).
- Atribuição visível na tela de marcação: “OpenFreeMap © OpenMapTiles · dados do OpenStreetMap”.
- Salvar o endereço exige o ponto (`pin` no `PUT /businesses/:id/location`). Sem pin novo, vale o ponto preciso já salvo enquanto rua e bairro não mudam. Continuam os limites de 500 m de imprecisão do GPS e de 15 km do centro do bairro.
- A leitura da localização devolve o ponto salvo somente a quem administra o negócio. Perfil público, busca, logs e auditoria continuam sem coordenadas.
- A lista de bairros passa a informar o centro de cada um (dado público), usado para abrir o mapa.
- O endereço do cliente fica de fora.
- Sem ponto marcado, o mapa abre na posição do aparelho (precisão de até 500 m e a até 15 km do bairro); sem ela, na rua digitada; sem ela, no bairro. A posição na cidade pode ser confirmada sem arrastar, com aviso para conferir a entrada; rua e bairro exigem arrastar.
- Endereço ↔ ponto pelo Nominatim (OpenStreetMap), sempre por meio da API, em `POST /businesses/:id/location/search` e `/reverse`, só para quem administra o negócio: identificação do app, no máximo 1 consulta por segundo, cache em memória, sem autocompletar. `ADDRESS_LOOKUP=off` desliga sem atualizar o app. Só valem resultados a até 15 km de um bairro da cidade. O ponto preenche apenas campos vazios; rua diferente da digitada vira sugestão.

## Consequências

- Negócios já cadastrados seguem válidos até o endereço ser editado.
- O Nominatim recebe do nosso servidor a rua digitada e o ponto marcado, sem o IP nem a conta da pessoa; nada disso é gravado ou registrado em log. A política de privacidade precisa citar isso.
- Em teste de 2026-12-31 com 20 formas de escrever endereços de Socorro, incluindo nomes comuns em outras cidades, a busca por texto achou um ponto na cidade em 10; número de casa quase nunca existe. A busca só aproxima: quem confirma o ponto é a pessoa.
- O Nominatim pode bloquear o IP do servidor. Por isso: fila de 1 consulta por segundo na memória da API, sem Redis; desistência de quem esperaria mais de 4 s; pausa de 10 minutos após 429 ou 403, com aviso no log; e até 10 consultas por minuto por conta. Em todos esses casos a resposta vem vazia, sem erro. Se bloquear, só o preenchimento automático para.
- A fila vale por processo da API; com mais de uma cópia rodando, precisa de um limite compartilhado.
- O fornecedor do mapa vê o IP e a região consultada de quem abre o mapa; a política de privacidade precisa citar isso.
- O serviço gratuito não garante disponibilidade. Sem mapa, o endereço de quem ainda não tem ponto não pode ser salvo pelo mapa arrastado; “Usar minha posição” continua funcionando.
- O app precisa de um novo build nativo. No web, o worker do MapLibre é copiado para `public/maplibre/` antes de `dev` e `build`.

Complementa o [ADR 0010](0010-location-and-proximity.md).
