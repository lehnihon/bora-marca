# ADR 0008: Armazenamento de mídia, upload direto e variantes

> O áudio de solicitação previsto aqui saiu do escopo pelo [ADR 0021](0021-no-audio-attachments.md).

> Spaces deixou de ser obrigatório em produção: o início usa disco local ([ADR 0022](0022-local-disk-media-storage-first.md)).

- **Status:** Accepted
- **Data:** 2026-12-14

## Contexto

O Bora Marca terá imagens de perfil, serviços, produtos, anexos de pedido e evidências de reivindicação. Parte é pública somente em perfis Pro; anexos e evidências precisam permanecer privados. O volume cresce com o catálogo e a qualidade da experiência depende de imagens leves, sem EXIF/GPS e com entrega adequada em web, Android e iOS.

O schema anterior já previa `media_assets` e uma abstração de object storage, mas não definia fornecedor, URL direta, worker de processamento, variantes, CDN público restrito ou retenção por classe. Deixar isso aberto permitiria divergência entre API, clientes e operação.

## Decisão

- O storage de produção é **DigitalOcean Spaces**, compatível com S3. Um Space do ambiente contém prefixos lógicos `private/uploads`, `private/media` e `public/profiles`; a separação de acesso não depende de buckets diferentes.
- O master e todo conteúdo privado ficam em `private/*` e só são acessados por URL assinada curta, após autorização de recurso. O CDN público entrega somente derivados de perfil `professional_plus` ativo em `public/profiles`; não existe mídia pública para perfil gratuito, anexo, áudio de pedido ou evidência.
- `media_assets` centraliza ownership, finalidade, tipo, MIME real, tamanho, dimensões/duração, checksum, status, visibilidade e retenção. `media_variants` registra cada derivado, formato, dimensão, checksum e escopo de storage; vínculos tipados associam mídia a negócio, serviço, produto, solicitação ou evidência de claim.
- O upload é **direto do cliente para URL pré-assinada** de curta duração. A API valida finalidade, quota, autorização e limites antes de emitir a URL; `complete` confirma o objeto e enfileira processamento idempotente. Binário recebido não é considerado confiável antes de `ready`.
- Um worker com **Sharp** valida magic bytes/MIME/dimensões, aplica orientação, limita pixels, remove **EXIF/GPS de toda imagem**, normaliza cores e gera variantes WebP sem upscale. A API não processa imagens de forma síncrona e não confia apenas na compressão do cliente.
- Web e mobile usam `expo-image-manipulator` para redimensionar/comprimir antes do upload e `expo-image` para exibição, cache e placeholders. WebP é o formato preferencial; navegadores sem suporte recebem fallback JPEG.
- Há **uma única logo/imagem principal por negócio**, que pode ser foto do profissional ou logo. Não existe avatar de usuário/staff, foto em review ou comprovante de pagamento como mídia.
- Limites iniciais: 5 imagens de perfil no `free`, 30 no `professional_plus`, com bônus temporário máximo de 2; até 5 imagens por serviço/produto; até 3 imagens e 1 áudio de 2 minutos por solicitação. A logo é obrigatória para publicação pública Pro.
- Ao expirar o `professional_plus`, derivados públicos e página são revogados/purgados, mas master, vínculos, histórico e demais dados permanecem. Retenção e lifecycle removem objetos, variantes e metadados conforme a classe; remoção de conta/anonimização segue LGPD e obrigações de auditoria.
- Áudio de solicitação é privado, validado por tipo/duração e nunca vai para CDN público. Formatos não suportados são rejeitados com mensagem acionável.

## Alternativas consideradas

### Armazenar binários no PostgreSQL

Reduziria componentes externos, mas aumenta backup, custo e complexidade operacional e mistura dados de domínio com objetos grandes. Foi rejeitado.

### Bucket público para todo o conteúdo

Simplificaria URLs, porém exporia anexos, evidências e mídia de perfis gratuitos, além de impedir revogação efetiva na expiração do Pro. Foi rejeitado.

### Transformação de imagem síncrona na API

Simplificaria o fluxo local, mas adicionaria latência, consumo de CPU e falhas parciais no request. O processamento assíncrono com idempotência é obrigatório.

### Confiar apenas na compressão do cliente

Economizaria CPU do servidor, mas não garante remoção de metadados, limites reais, formato válido ou segurança. A revalidação server-side é obrigatória.

### CDN público para qualquer perfil

Aumentaria a entrega de perfis gratuitos, mas contradiz a visibilidade pública restrita e a revogação do benefício Pro. O CDN público é exclusivo de Pro ativo.

## Consequências

### Positivas

- Metadados e binários têm uma única fonte de verdade e um pipeline previsível.
- Upload direto reduz carga da API e melhora a experiência em conexões locais.
- Variantes WebP diminuem peso e padronizam a exibição entre plataformas.
- EXIF/GPS é removido antes de qualquer exposição pública.
- A expiração do Pro revoga página, CDN e peso sem apagar o negócio ou seu histórico.

### Negativas, riscos e custos

- Existem custo, lifecycle, CORS e permissões a configurar no Spaces; ambientes devem ser isolados.
- O worker pode falhar ou atrasar; a UI precisa de estados de processamento, retry e erro acionável.
- WebP não é universal em navegadores antigos; o fallback JPEG precisa ser gerado e testado.
- A quota e a retenção exigem jobs de reconciliação para objetos órfãos e metadados sem master.
- CDN e URLs assinadas precisam de testes negativos contra acesso cruzado, cache residual e URL expirada.

### Impacto na implementação e na operação

`TASK-021` implementa o pipeline e o adapter Spaces; `TASK-005`, `TASK-006`, `TASK-009`, `TASK-017` e `TASK-024` consomem vínculos, autorização e publicação. `TASK-014` exige evidências de `AC-MVP-034`. Nenhum adapter ou runtime é implementado por este ADR.

## Referências

- [PRD](../../PRD.md)
- [ARCHITECTURE](../../ARCHITECTURE.md)
- [DATABASE_SCHEMA](../../DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md)
- [ROADMAP](../ROADMAP.md)
- [TASK-021](../tasks/TASK-021-media-pipeline.md)
- [TASK-025](../tasks/TASK-025-media-profile-booking-geography-planning.md)
