# ADR 0016: Centroide de bairro conta na distância do ranking

- **Status:** Accepted
- **Data:** 2026-12-16

## Contexto

O [ADR 0010](0010-location-and-proximity.md) define `proximity_score` neutro quando a precisão é de bairro ou cidade. O `FR-LOCATION-006` do [PRD](../../PRD.md) pede distância aproximada "por bairro/GPS consentido" no critério de proximidade. Pela regra do ADR 0010, quem escolhe o bairro sem ligar o GPS nunca veria a distância mudar a ordem da busca, que é o caminho padrão do piloto.

## Decisão

- Precisão `neighborhood` (centroide) **conta** no `proximity_score`, assim como `exact` e `street`.
- O valor continua neutro (0,5) quando falta um dos lados ou quando a precisão é só de cidade.
- `proximity_score = max(0, 1 − distância / 20 km)`: 1 no mesmo ponto e 0 a partir de 20 km.
- Esta decisão amplia o ADR 0010 apenas no score. A distância continua exibida em faixas, nunca como valor exato, e nenhuma coordenada é exposta.

## Alternativas consideradas

### Manter neutro para bairro

É mais fiel à incerteza do centroide, mas torna a escolha de bairro sem efeito na ordem.

### Peso reduzido para centroide

Exigiria um segundo coeficiente sem dado real para calibrá-lo. Pode ser revisto quando houver uso medido.

## Consequências

### Positivas

- Escolher o bairro muda a ordem dos resultados sem exigir GPS.

### Negativas, riscos e custos

- Em bairros grandes ou rurais o centroide distorce a distância; a ordem é aproximada.
- A escala de 20 km foi escolhida para o piloto em Socorro-SP e precisa de revisão ao ativar cidades maiores.

### Impacto na implementação e na operação

A busca da `TASK-005` aplica a regra; a `TASK-024` a reutiliza.

## Referências

- [PRD](../../PRD.md)
- [ADR 0010](0010-location-and-proximity.md)
- [TASK-005](../tasks/TASK-005-business-catalog-discovery.md)
- [TASK-022](../tasks/TASK-022-location-capture-and-proximity.md)
