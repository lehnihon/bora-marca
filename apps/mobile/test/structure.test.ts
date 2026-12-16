import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..');

function filesIn(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    return statSync(join(root, path)).isDirectory() ? filesIn(path) : [path];
  });
}

const source = ['app', 'screens', 'components', 'lib', 'hooks']
  .flatMap((dir) => filesIn(dir))
  .filter((file) => /\.tsx?$/.test(file));

describe('estrutura do app (AGENTS §6 adaptado ao Expo Router)', () => {
  it('rotas em app/ são finas: só layouts, guards e telas importadas de screens/', () => {
    for (const file of filesIn('app')) {
      const text = readFileSync(join(root, file), 'utf8');
      expect({ file, lines: text.split('\n').length < 60 }).toEqual({ file, lines: true });
      expect({ file, fetch: /\bfetch\(/.test(text) }).toEqual({ file, fetch: false });
    }
  });

  it('sessão nunca vai para AsyncStorage nem para cookie jar genérico', () => {
    for (const file of source) {
      const text = readFileSync(join(root, file), 'utf8');
      expect({
        file,
        insecure: /async-storage|react-native-mmkv|react-native-cookies/.test(text),
      }).toEqual({
        file,
        insecure: false,
      });
    }
    const auth = readFileSync(join(root, 'lib/auth/client.ts'), 'utf8');
    expect(auth).toMatch(/storage: SecureStore/);
    expect(auth).toMatch(/scheme: APP_SCHEME/);
    expect(auth).toMatch(/cookiePrefix: AUTH_COOKIE_PREFIX/);
  });

  it('prefixo de cookie do app é o mesmo configurado no Better Auth da API', () => {
    const factory = readFileSync(join(root, '../api/src/modules/auth/auth.factory.ts'), 'utf8');
    const env = readFileSync(join(root, 'lib/env.ts'), 'utf8');
    const apiPrefix = /cookiePrefix: '([^']+)'/.exec(factory)?.[1];
    const appPrefix = /AUTH_COOKIE_PREFIX = '([^']+)'/.exec(env)?.[1];
    expect(apiPrefix).toBeDefined();
    expect(appPrefix).toBe(apiPrefix);
  });

  it('scheme registrado no app.json é o mesmo da origem confiável', () => {
    const config = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')) as {
      expo: { scheme: string };
    };
    expect(config.expo.scheme).toBe('boramarca');
  });

  it('nenhum segredo de servidor no bundle: só variáveis EXPO_PUBLIC_', () => {
    for (const file of source) {
      const text = readFileSync(join(root, file), 'utf8');
      const envs = [...text.matchAll(/process\.env\.([A-Z0-9_]+)/g)].map((match) => match[1]);
      for (const name of envs) expect(`${file}: ${name ?? ''}`).toMatch(/: EXPO_PUBLIC_/);
    }
  });
});
