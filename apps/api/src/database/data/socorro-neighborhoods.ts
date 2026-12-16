/**
 * Bairros de Socorro-SP extraídos do OpenStreetMap (dados de 2026-12-16, via Overpass: nós e vias `place` dentro do
 * município). © Contribuidores do OpenStreetMap, sob a Open Database License (ODbL): https://www.openstreetmap.org/copyright.
 * Quem exibir estes nomes ou distâncias precisa mostrar a atribuição. A lista pode estar incompleta, sobretudo na
 * zona rural, e ainda não passou por revisão local.
 */
export const SOCORRO_NEIGHBORHOODS = (
  [
    ['Bela Vista', 'bela-vista', -22.585339, -46.516977, 'node/10787670989'],
    ['Bozzer - Montini', 'bozzer-montini', -22.580521, -46.516804, 'node/10787670987'],
    ['Centro', 'centro', -22.591436, -46.529088, 'node/6388420629'],
    ['Jardim Araújo', 'jardim-araujo', -22.590087, -46.521666, 'node/6388353364'],
    ['Jardim Barbosa', 'jardim-barbosa', -22.588576, -46.525287, 'node/10787670990'],
    ['Jardim Carvalho', 'jardim-carvalho', -22.593143, -46.522893, 'node/10787670991'],
    ['Jardim Teixeira', 'jardim-teixeira', -22.590405, -46.518663, 'node/10787670983'],
    ['Lavras de Baixo', 'lavras-de-baixo', -22.544386, -46.506723, 'node/10787670994'],
    ['Lavras de Cima', 'lavras-de-cima', -22.531999, -46.473476, 'node/10787670993'],
    ['Lino - Cubas', 'lino-cubas', -22.584606, -46.515259, 'node/10787670986'],
    ['San Remo', 'san-remo', -22.592432, -46.517485, 'node/10787670984'],
    ['Santa Helena', 'santa-helena', -22.594517, -46.517232, 'node/10787670992'],
    ['Santa Rosa', 'santa-rosa', -22.587752, -46.51549, 'node/10787670985'],
    ['Vila Nova', 'vila-nova', -22.585659, -46.522094, 'node/10787670988'],
  ] as const
).map(([name, slug, centroidLatitude, centroidLongitude, sourceReference]) => ({
  name,
  slug,
  centroidLatitude,
  centroidLongitude,
  source: 'openstreetmap',
  sourceReference,
}));
