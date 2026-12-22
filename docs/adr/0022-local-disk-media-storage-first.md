# ADR 0022: Mídia em disco local no desenvolvimento e no início da produção

- **Status:** Accepted
- **Data:** 2026-12-22

## Contexto

O [ADR 0008](0008-media-storage-and-upload.md) escolheu o DigitalOcean Spaces como storage de produção, e a API recusava o driver local fora de development/test/ci. Ainda não há Space, e o volume inicial não justifica um serviço externo. O responsável decidiu gravar os arquivos localmente enquanto o produto está em desenvolvimento e no começo da produção.

## Decisão

- `STORAGE_DRIVER=local` é o padrão e é aceito em qualquer ambiente.
- Fora de development/test/ci, `STORAGE_LOCAL_DIR` precisa ser um caminho absoluto, num volume persistente, compartilhado por API e worker.
- O acesso continua pelo `ObjectStoragePort` e por URLs assinadas curtas, servidas pela API em `/local-storage/*`. Nada fica exposto como pasta pública.
- O adapter `SpacesObjectStorage` permanece no código, coberto só por testes de assinatura. Homologação com Space real, CDN e purge ficam adiados.

Substitui, no ADR 0008, a escolha do Spaces como storage obrigatório de produção. Pipeline, visibilidade, remoção de EXIF/GPS e regras de derivados públicos não mudam.

## Consequências

- Não há custo nem conta externa para começar.
- O volume precisa entrar no backup junto com o PostgreSQL: perder o disco perde as imagens.
- Uma instância só, ou disco compartilhado: não dá para escalar a API em máquinas separadas sem trocar de driver.
- Todo o tráfego de imagem passa pela API, sem CDN (`MEDIA_CDN_BASE_URL` fica vazio).
- Migrar para o Spaces exige copiar os objetos com as mesmas chaves antes de trocar o driver; a cópia ainda não tem ferramenta.

## Quando revisar

Ao precisar de mais de um servidor de API, quando o tráfego de imagem pesar na API ou antes de o backup do volume ficar impraticável.
