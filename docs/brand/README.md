# Assets da marca Bora Marca

- **Estado:** masters vetoriais de referência disponíveis; exports raster e de lojas `planned`.
- **Produto:** `not_implemented`.
- **Direção de uso:** [BRAND.md](../BRAND.md).

## Prévia

![Bora Marca? — Agendamento de serviços](logo.svg)

![Versão vertical](logo-vertical.svg)

![Símbolo Bora Marca?](logo-mark.svg)

## Índice de assets

| Arquivo | Conteúdo | Cores e fundo | `viewBox` | Uso recomendado |
|---|---|---|---|---|
| [`logo.svg`](logo.svg) | Lockup horizontal com subtítulo | `#1E2A5A` + `#F2A900`, transparente | `0 0 600 126` | Cabeçalhos, documentos e apresentações; largura mínima `160px` |
| [`logo-vertical.svg`](logo-vertical.svg) | Lockup vertical com subtítulo | `#1E2A5A` + `#F2A900`, transparente | `0 0 360 426` | Telas de entrada, materiais centralizados; largura mínima `96px` |
| [`logo-mark.svg`](logo-mark.svg) | Nove pontos com o dia escolhido sobre placa | Placa `#1E2A5A`, branco e `#FFC233` | `0 0 280 280` | Favicon, ícone e espaços compactos; lado mínimo `24px` |
| [`logo-monochrome.svg`](logo-monochrome.svg) | Lockup horizontal a uma cor | `currentColor`, inicializado em `#1E2A5A` | `0 0 600 126` | Impressão, gravação e uso reverso |

Nenhum master depende de fonte. Todos têm `viewBox`, `<title>` e `<desc>`, sem `<text>`, scripts, raster ou recursos externos.

## Como incorporar

### Documentação e páginas

Em Markdown, usar caminho relativo ao documento e texto alternativo:

```markdown
![Bora Marca? — Agendamento de serviços](logo.svg)
```

Em HTML, usar o asset publicado pela futura pipeline, com dimensões para evitar layout shift:

```html
<img src="/brand/logo.svg" alt="Bora Marca? — Agendamento de serviços" width="600" height="126">
```

O caminho `/brand/` acima é um exemplo de integração, não uma rota atualmente disponível. `<title>` e `<desc>` internos não substituem `alt` quando o SVG é carregado por `<img>`.

- Se a imagem comunica a marca, usar `alt="Bora Marca? — Agendamento de serviços"`; para o símbolo com finalidade equivalente, usar `alt="Bora Marca?"`.
- Se o nome já aparece imediatamente ao lado e o logo é decorativo, usar `alt=""` para evitar repetição.
- Não embutir o SVG como base64 nem transformar paths em imagem raster no markup.

### SVG inline

SVG inline permite controlar `currentColor`, especialmente no monochrome. Preservar `<title>`, `<desc>`, `role="img"` e `aria-labelledby`. Ao inserir mais de uma cópia na mesma página, tornar únicos os IDs de título/descrição e atualizar suas referências ARIA.

No monochrome:

- fundo claro: aplicar `color: #1E2A5A` ou `#171C2E`;
- fundo azul-marinho: aplicar `color: #FAFAF7`;
- fundo âmbar: aplicar `color: #171C2E`.

Em `<img>`, CSS da página não altera o `currentColor` interno. O arquivo abre em azul-marinho; para reversed ou outra cor fixa, usar inline ou gerar um export específico a partir do master. Não aplicar filtros CSS para simular recoloração.

### Escolha entre lockup e símbolo

- Usar o lockup horizontal quando houver ao menos `160px` de largura; o vertical quando o espaço for alto ou centralizado.
- Usar `logo-mark.svg` quando o lockup ficaria ilegível ou o espaço for quadrado. O símbolo é da marca Bora Marca, não avatar de usuário nem logo de negócio.
- Negócios cadastrados têm uma única imagem principal (foto do profissional ou logo próprio); clientes sem imagem usam iniciais, sem asset de stock.
- Não cortar `logo.svg` para obter o símbolo: usar o master próprio.
- Manter área livre mínima equivalente a um ponto do símbolo em todos os lados.
- Não montar outras quebras de linha, mudar a ordem símbolo/wordmark/subtítulo ou trocar a interrogação por exclamação.
- Sobre fotografia ou fundo escuro, usar placa sólida e a variante monocromática adequada; não aplicar a versão colorida diretamente.

## Requisitos para export de produção

1. **Preservar os contornos:** os masters já não dependem de fonte. Não substituir os paths por `<text>` durante otimização ou exportação.
2. **Preservar geometria e acessibilidade:** manter `viewBox`, proporção, `<title>`, `<desc>` e paths editáveis no master. O otimizador não pode remover metadados acessíveis, alterar o alinhamento ou a geometria dos pontos e do visto.
3. **Validar cada saída:** parsear como XML, renderizar nos tamanhos-alvo e revisar visualmente em `160px` no lockup, `24px` no símbolo e `16px` na exceção de favicon.
4. **Gerar formatos por necessidade real:** SVG vetorial para web; PNG em escalas inteiras para ambientes sem suporte adequado; ICO/PNG para favicon; PNG e recursos específicos de adaptive icon para apps.
5. **Controlar fundo:** exports coloridos usam fundo transparente ou placa `warm background`/`#FAF8F3`. App icons seguem opacidade, máscara e safe area exigidas por cada loja.
6. **Controlar cor:** exports monocromáticos devem conter uma única cor sólida, sem gradiente, transparência parcial ou tonalidades simuladas.
7. **Evitar mutações locais:** qualquer ajuste óptico para tamanhos pequenos deve ser documentado e reproduzível no pipeline, sem redesenhar uma instância isolada.
8. **Revisar publicação:** não declarar badges de loja, rotas públicas ou ícones como disponíveis antes de seus assets e destinos estarem efetivamente publicados.

## Propriedade e licença

Estes arquivos são **ativos do projeto Bora Marca**. Este documento não declara uma licença externa nem concede automaticamente uso fora do projeto; permissões e publicação seguem a governança do repositório e dos responsáveis pela marca.

Os contornos do wordmark e do subtítulo foram criados a partir da **Manrope**, distribuída sob **SIL Open Font License 1.1**; o arquivo da fonte não é redistribuído nestes assets. Sora segue como referência de títulos na interface e também é OFL-1.1.

Fotografias, marcas de parceiros e materiais de terceiros exigem autorização própria e não fazem parte destes assets.
