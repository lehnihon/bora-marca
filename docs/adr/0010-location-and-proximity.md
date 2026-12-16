# ADR 0010: Localização, geocoding e distância aproximada

- **Status:** Accepted
- **Data:** 2026-12-14

## Contexto

O piloto é hiperlocal em Socorro-SP. Busca, cobertura, pedidos e matching precisam considerar bairro, área de atendimento e distância sem exigir que o profissional exponha o endereço exato nem que a operação contrate uma API paga de mapas desde o primeiro dia.

O schema já possuía latitude/longitude em locais, áreas e solicitações, mas faltavam fonte, precisão, política de exibição, centroides de bairro e tratamento para dados ausentes. CEP e endereço podem ser geocodificados, mas GPS e pin manual também são necessários para imóveis sem CEP preciso ou áreas rurais.

## Decisão

- `neighborhoods` mantém nome, slug por cidade, centroide, fonte, referência e estado ativo. A busca por bairro usa o centroide e não depende de chamada externa em runtime.
- `business_locations` registra `location_precision` (`exact`, `street`, `neighborhood`, `city`), `coordinates_source` (`device_gps`, `manual_pin`, `geocoded_address`, `neighborhood_centroid`, `city_centroid`), `accuracy_m`, `geocoded_at`, `geocoding_provider` e `location_visibility` (`exact`, `neighborhood_only`).
- O onboarding profissional aceita CEP/endereço com geocoding em cache, GPS opcional com consentimento e pin manual confirmável. A origem e a precisão são persistidas; a coordenada exata é privada quando a visibilidade é `neighborhood_only`.
- O cliente escolhe cidade/bairro ou usa GPS efêmero com consentimento. A localização do cliente não é coletada antes do consentimento nem mantida após estado terminal; a solicitação pode guardar endereço/coordenadas protegidos para cobertura e liberação após aceite.
- A cobertura é validada por município/área e raio. O cálculo usa bounding box para candidatos e Haversine para distância; a aplicação não presume que um índice B-tree execute busca geográfica. PostGIS é otimização futura, não requisito do MVP.
- `proximity_score` é neutro quando não há dado suficiente ou quando a precisão é de bairro/cidade; dados aproximados nunca são apresentados como distância exata. A distância exata só é usada internamente e não é exibida antes do aceite.
- `GeocodingPort` permite adapter local/base pública com cache e self-host futuro. Nominatim/OSM pode ser usado de forma controlada; API paga de autocomplete/mapa é opcional e nunca requisito para busca, matching ou booking.
- Endereço completo, coordenadas e metadados de GPS de pedido aberto permanecem protegidos; convidados não escolhidos recebem somente bairro e distância aproximada quando aplicável.

> Clarificação: o [ADR 0016](0016-neighborhood-proximity-in-ranking.md) faz o centroide de bairro contar no `proximity_score`; o valor neutro fica para dado ausente ou precisão de cidade.

## Alternativas consideradas

### Exigir API paga de mapas desde o MVP

Melhoraria autocomplete e visualização, mas adicionaria custo e dependência externa a um piloto de uma cidade. Centroides e Haversine atendem ao matching inicial.

### Adicionar PostGIS imediatamente

Simplificaria consultas geoespaciais, mas aumenta migrations, operação e complexidade sem volume que justifique. A abstração permite evolução posterior.

### Expor endereço/coordenada exata no perfil

Ajudaria o cliente a localizar o profissional, porém expõe residência e permite contato fora da plataforma. A exibição pública é aproximada; o endereço completo é liberado após contratação.

### Usar somente GPS

Seria rápido em mobile, mas excluiria desktop, locais sem sinal e usuários que negam permissão. CEP, endereço e pin manual precisam existir como alternativas.

### Usar coordenadas de cidade para todos

Evitaria cadastro, mas tornaria a distância pouco útil e poderia selecionar negócios fora da área. O centroide de bairro é o fallback mínimo.

## Consequências

### Positivas

- Busca e matching funcionam localmente sem custo obrigatório de mapas.
- O profissional controla a precisão pública e mantém o endereço exato privado.
- Dados de origem/precisão tornam a distância explicável e evitam falsa exatidão.
- O modelo suporta evolução para geocoding self-host e PostGIS sem alterar contratos.

### Negativas, riscos e custos

- Centroides de bairro podem ser imprecisos, especialmente em áreas rurais; a UI e o score precisam refletir a incerteza.
- Geocoding externo pode falhar, mudar ou ter limites de uso; cache e fallback manual são obrigatórios.
- Consentimento e retenção de GPS exigem testes de privacidade e revogação.
- Coordenadas privadas ainda exigem autorização rigorosa em logs, APIs e exportações.
- Endereços sem CEP confiável podem exigir revisão administrativa.

### Impacto na implementação e na operação

`TASK-022` implementa captura, centroides, geocoding e distância; `TASK-005` consome cobertura e busca; `TASK-009`/`TASK-017` protegem endereço de solicitações; `TASK-024` usa proximidade no ranking; `TASK-014` exige evidências de `AC-MVP-038`. Nenhum cálculo ou adapter é implementado por este ADR.

## Referências

- [PRD](../../PRD.md)
- [ARCHITECTURE](../../ARCHITECTURE.md)
- [DATABASE_SCHEMA](../../DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md)
- [ROADMAP](../ROADMAP.md)
- [TASK-022](../tasks/TASK-022-location-capture-and-proximity.md)
- [TASK-025](../tasks/TASK-025-media-profile-booking-geography-planning.md)
