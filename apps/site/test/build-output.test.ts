import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { listFiles, nextDir, readBuild, visibleText } from './helpers.js';

// Os testes rodam após `next build` (turbo: test dependsOn build) com APP_ENV de development/ci.
const html = readBuild('server/app/index.html');
const text = visibleText(html);

function meta(attr: 'name' | 'property', key: string): string | undefined {
  const re = new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`);
  return re.exec(html)?.[1];
}

describe('static-first', () => {
  it('pré-renderiza /, sitemap, robots e Open Graph no build', () => {
    const manifest = JSON.parse(readBuild('prerender-manifest.json')) as {
      routes: Record<string, unknown>;
    };
    for (const route of ['/', '/sitemap.xml', '/robots.txt', '/opengraph-image', '/icon.svg']) {
      expect(Object.keys(manifest.routes)).toContain(route);
    }
  });

  it('não há rotas dinâmicas nem middleware/proxy', () => {
    const manifest = JSON.parse(readBuild('prerender-manifest.json')) as {
      dynamicRoutes: Record<string, unknown>;
    };
    expect(manifest.dynamicRoutes).toEqual({});
    const middleware = JSON.parse(readBuild('server/middleware-manifest.json')) as {
      middleware: Record<string, unknown>;
    };
    expect(middleware.middleware).toEqual({});
  });
});

describe('homepage institucional (FR-SITE-002/004)', () => {
  it('tem um único h1 e a chamada da marca', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(text).toContain('Ache quem faz, perto de você.');
    expect(text).toContain('Seu bairro tem talento. Bora marcar?');
  });

  it.each([
    'Como funciona',
    'Para profissionais e negócios',
    'Confiança que dá para conferir',
    'Pagamento direto com quem faz',
    'No celular ou no computador',
    'Perguntas frequentes',
  ])('inclui a seção "%s" como h2', (title) => {
    expect(html).toMatch(new RegExp(`<h2[^>]*>${title}</h2>`));
  });

  it('tem CTAs para o web app (descobrir e negócios) e nenhum link de loja sem URL configurada', () => {
    expect(html).toContain('href="http://localhost:3002/"');
    expect(html).toContain('href="http://localhost:3002/business"');
    expect(text).not.toMatch(/Baixar para (Android|iPhone)|App Store|Google Play/);
  });

  it('a busca é um GET para o app web, sem JavaScript', () => {
    expect(html.match(/<form[\s>]/g)).toHaveLength(1);
    expect(html).toMatch(/<form[^>]*action="http:\/\/localhost:3002\/search"[^>]*method="get"/);
    expect(html.match(/<input[\s>]/g)).toHaveLength(2);
    expect(html).toMatch(/<input type="hidden" name="city" value="socorro"/);
    expect(html).toMatch(/<input[^>]*name="q"/);
    expect(html).not.toMatch(/name="neighborhood"/);
  });

  it('explica pagamento direto sem checkout nem pedido de cartão', () => {
    expect(text).toContain('não processa, não guarda e não divide pagamentos');
    expect(html).not.toMatch(/checkout/i);
  });

  it('não contém publicidade, prova social fabricada ou métricas', () => {
    // A única menção permitida é a negação explícita da seção de confiança.
    const withoutDisclaimer = text.replace('Não há anúncios nem espaços patrocinados.', '');
    expect(text).toContain('Não há anúncios nem espaços patrocinados.');
    expect(withoutDisclaimer).not.toMatch(
      /patrocinad|an[uú]ncio|depoimento|parceiro|\bestrelas?\b|★|mil clientes|\d+\s*(mil|k)\+?\s*(usu|client|profiss)|nota \d|avalia[cç][aã]o m[eé]dia|melhor da cidade|top \d/i,
    );
    expect(html).not.toMatch(/"@type":\s*"(AggregateRating|Review)"/);
  });

  it('não expõe autenticação, backoffice ou campos de credencial', () => {
    expect(html).not.toMatch(/\/api\/auth|\/admin|password|senha|type="email"/i);
  });
});

describe('SEO e metadata (FR-SITE-003)', () => {
  it('define idioma, título, descrição e canonical', () => {
    expect(html).toMatch(/<html lang="pt-BR"/);
    expect(html).toContain('<title>Bora Marca — Serviços e produtos locais em Socorro-SP</title>');
    expect(meta('name', 'description')).toMatch(/Socorro-SP/);
    expect(html).toContain('<link rel="canonical" href="http://localhost:3001"/>');
  });

  it('publica Open Graph com imagem gerada no build', () => {
    expect(meta('property', 'og:title')).toBe('Seu bairro tem talento. Bora marcar?');
    expect(meta('property', 'og:locale')).toBe('pt_BR');
    expect(meta('property', 'og:image')).toMatch(/^http:\/\/localhost:3001\/opengraph-image/);
    expect(meta('name', 'twitter:card')).toBe('summary_large_image');
  });

  it('bloqueia indexação fora de produção (meta robots e robots.txt)', () => {
    expect(meta('name', 'robots')).toBe('noindex, nofollow');
    const robots = readBuild('server/app/robots.txt.body');
    expect(robots).toMatch(/User-Agent: \*\s+Disallow: \//);
  });

  it('o sitemap lista a home com a URL canônica', () => {
    const sitemap = readBuild('server/app/sitemap.xml.body');
    expect(sitemap).toContain('<loc>http://localhost:3001/</loc>');
  });
});

describe('acessibilidade estrutural (FR-SITE-005)', () => {
  it('tem landmarks, skip link e idioma', () => {
    expect(html).toMatch(/<header[\s>]/);
    expect(html).toMatch(/<main id="conteudo"/);
    expect(html).toMatch(/<footer[\s>]/);
    expect(html).toContain('href="#conteudo"');
  });

  it('toda imagem tem alt e dimensões', () => {
    const images = html.match(/<img [^>]*>/g) ?? [];
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) {
      expect(img).toMatch(/ alt="[^"]+"/);
      expect(img).toMatch(/ width="\d+"/);
      expect(img).toMatch(/ height="\d+"/);
    }
  });

  it('headings não pulam níveis', () => {
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    for (let i = 1; i < levels.length; i += 1) {
      expect((levels[i] ?? 0) - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1);
    }
  });
});

describe('segurança do bundle público (FR-SITE-006)', () => {
  const chunks = listFiles(join(nextDir, 'static')).filter((file) => file.endsWith('.js'));

  it('nenhum chunk de cliente contém auth, banco ou segredos', () => {
    expect(chunks.length).toBeGreaterThan(0);
    for (const chunk of chunks) {
      const source = readFileSync(chunk, 'utf8');
      expect(source, chunk).not.toMatch(
        /better-auth|drizzle|DATABASE_URL|BETTER_AUTH_SECRET|postgres:\/\/|\/api\/auth/,
      );
    }
  });
});
