# Assets da marca Bora Marca

- **Estado:** masters vetoriais de referência disponíveis; exports raster e de lojas `planned`.
- **Produto:** `not_implemented`.
- **Direção de uso:** [BRAND.md](../BRAND.md).

## Prévia

![Assinatura Bora Marca? com tagline](logo.svg)

![Símbolo Bora Marca?](logo-mark.svg)

## Índice de assets

| Arquivo | Conteúdo | Cores e fundo | Dependência de fonte | Uso recomendado |
|---|---|---|---|---|
| [`logo.svg`](logo.svg) | Lockup completo com símbolo, `Bora Marca?` e tagline `AGENDAMENTO DE SERVIÇOS` | `blue` + `green` + `text.secondary`, fundo transparente | Não; letras convertidas em paths | Site, apresentações, documentos e superfícies com ao menos `160px` de largura |
| [`logo-mark.svg`](logo-mark.svg) | Símbolo balão-agenda com check, sem lockup completo | `blue` + `green`, fundo transparente | Não; somente paths e formas | Avatar, favicon, app icon e espaço compacto; lado mínimo `24px` |
| [`logo-monochrome.svg`](logo-monochrome.svg) | Lockup completo a uma cor | `currentColor`, inicializado em `blue`; fundo transparente | Não; letras convertidas em paths | Impressão, gravação e uso reverso; largura mínima `160px` |

`logo.svg` e `logo-monochrome.svg` têm `viewBox="0 0 601 166"`; `logo-mark.svg` tem `viewBox="0 0 280 280"`. Todos os SVGs têm `viewBox`, `<title>` e `<desc>`, não contêm elementos `<text>`, scripts, raster base64 ou recursos externos. A transparência permite composição sobre os fundos sólidos autorizados; não significa que qualquer fundo tenha contraste adequado.

## Como incorporar

### Documentação e páginas

Em Markdown, usar caminho relativo ao documento e texto alternativo:

```markdown
![Bora Marca? — Agendamento de Serviços](logo.svg)
```

Em HTML, usar o asset publicado pela futura pipeline, com dimensões para evitar layout shift:

```html
<img src="/brand/logo.svg" alt="Bora Marca? — Agendamento de Serviços" width="601" height="166">
```

O caminho `/brand/` acima é um exemplo de integração, não uma rota atualmente disponível. `<title>` e `<desc>` internos não substituem `alt` quando o SVG é carregado por `<img>`.

- Se a imagem comunica a marca, usar `alt="Bora Marca? — Agendamento de Serviços"`; para o símbolo com finalidade equivalente, usar `alt="Bora Marca?"`.
- Se o nome já aparece imediatamente ao lado e o logo é decorativo, usar `alt=""` para evitar repetição.
- Não embutir o SVG como base64 nem transformar paths em imagem raster no markup.

### SVG inline

SVG inline permite controlar `currentColor`, especialmente no monochrome. Preservar `<title>`, `<desc>`, `role="img"` e `aria-labelledby`. Ao inserir mais de uma cópia na mesma página, tornar únicos os IDs de título/descrição e atualizar suas referências ARIA.

No monochrome:

- fundo claro: aplicar `color: #2B5CE6` ou `#17201D`;
- fundo `blue`: aplicar `color: #FAF8F3`;
- fundo `green`: aplicar `color: #17201D`.

Em `<img>`, CSS da página não altera o `currentColor` interno. O arquivo abre em `blue`; para reversed ou outra cor fixa, usar inline ou gerar um export específico a partir do master. Não aplicar filtros CSS para simular recoloração.

### Escolha entre lockup e símbolo

- Usar o lockup completo quando houver ao menos `160px` de largura útil e altura proporcional disponível; abaixo disso, a tagline perde legibilidade.
- Usar `logo-mark.svg` quando o lockup ficaria ilegível ou o espaço for quadrado, como favicon e app icon. O símbolo é da marca Bora Marca, não avatar de usuário nem logo de negócio.
- Negócios cadastrados têm uma única imagem principal (foto do profissional ou logo próprio); clientes sem imagem usam iniciais, sem asset de stock.
- Não cortar `logo.svg` para obter o símbolo: usar o master próprio.
- Manter área livre mínima equivalente a `30` unidades da grade de `280` do símbolo em todos os lados, além do espaço interno do `viewBox`.
- Não quebrar o wordmark em duas linhas, alterar a ordem símbolo/wordmark/tagline, trocar a interrogação por exclamação ou remover a tagline do lockup principal.
- Sobre fotografia ou fundo escuro, usar placa sólida e a variante monocromática adequada; não aplicar a versão colorida diretamente.

## Requisitos para export de produção

1. **Preservar os contornos:** os masters já não dependem de fonte. Não substituir os paths por `<text>` durante otimização ou exportação.
2. **Preservar geometria e acessibilidade:** manter `viewBox`, proporção, `<title>`, `<desc>` e paths editáveis no master. O otimizador não pode remover metadados acessíveis, alterar o alinhamento, a geometria do check e das argolas ou mover a tagline.
3. **Validar cada saída:** parsear como XML, renderizar nos tamanhos-alvo e revisar visualmente em `160px` no lockup, `24px` no símbolo e `16px` na exceção de favicon.
4. **Gerar formatos por necessidade real:** SVG vetorial para web; PNG em escalas inteiras para ambientes sem suporte adequado; ICO/PNG para favicon; PNG e recursos específicos de adaptive icon para apps.
5. **Controlar fundo:** exports coloridos usam fundo transparente ou placa `warm background`/`#FAF8F3`. App icons seguem opacidade, máscara e safe area exigidas por cada loja.
6. **Controlar cor:** exports monocromáticos devem conter uma única cor sólida, sem gradiente, transparência parcial ou tonalidades simuladas.
7. **Evitar mutações locais:** qualquer ajuste óptico para tamanhos pequenos deve ser documentado e reproduzível no pipeline, sem redesenhar uma instância isolada.
8. **Revisar publicação:** não declarar badges de loja, rotas públicas ou ícones como disponíveis antes de seus assets e destinos estarem efetivamente publicados.

## Propriedade e licença

Estes arquivos são **ativos do projeto Bora Marca**. Este documento não declara uma licença externa nem concede automaticamente uso fora do projeto; permissões e publicação seguem a governança do repositório e dos responsáveis pela marca.

Os contornos do wordmark e da tagline foram criados a partir de **Sora**, por The Sora Project Authors, distribuída sob **SIL Open Font License 1.1**. Referência: <https://github.com/sora-xor/sora-font>. A licença foi revisada em `2026-12-14`; o arquivo da fonte não é redistribuído nestes assets. Manrope continua sendo referência tipográfica de interface e também exige verificação de licença antes de bundling ou redistribuição.

Fotografias, marcas de parceiros e materiais de terceiros exigem autorização própria e não fazem parte destes assets.
