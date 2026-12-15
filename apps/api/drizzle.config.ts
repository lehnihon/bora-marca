import { defineConfig } from 'drizzle-kit';

// Só gera migrations (`db:generate`); a aplicação usa o runner controlado em src/database/migrate.ts.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema/index.ts',
  out: './drizzle',
  strict: true,
  verbose: true,
});
