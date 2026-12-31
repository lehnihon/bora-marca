/**
 * Seed de desenvolvimento: `make db-seed` (o guard da raiz já exigiu APP_ENV=development e banco local).
 * Repete a checagem aqui, para o script não ser usado fora do Make por engano. Idempotente por e-mail.
 */
import 'reflect-metadata';

import { eq } from 'drizzle-orm';

import { loadConfig } from '../config/env.js';
import { AdminRolesRepository } from '../modules/admin/admin-roles.repository.js';
import { AuditLogRepository } from '../modules/audit/audit-log.repository.js';
import { createAuth } from '../modules/auth/auth.factory.js';
import { MemoryMailer } from '../modules/mail/memory-mailer.js';
import { UserProfilesRepository } from '../modules/users/user-profiles.repository.js';
import { createDatabase, createPool } from './client.js';
import { businessMembers, user, userProfiles } from './schema/index.js';
import { seedActivity } from './seed-activity.js';
import { SEED_OWNER_EMAIL, SEED_USERS } from './seed-data.js';
import { seedDirectory, seedFood, seedPhones, seedSchedules } from './seed-directory.js';
import { seedLevels } from './seed-levels.js';
import { seedImages } from './seed-media.js';
import { seedShowcase } from './seed-showcase.js';
import { seedPlanPrices } from './seed-prices.js';
import { seedPromotions } from './seed-promotions.js';

const config = loadConfig();
const host = new URL(config.databaseUrl).hostname;
if (
  config.appEnv !== 'development' ||
  !['localhost', '127.0.0.1', '::1', 'postgres'].includes(host)
) {
  console.error('ERRO: seed só roda com APP_ENV=development e banco local.');
  process.exit(1);
}
const password = process.env.SEED_USER_PASSWORD;
if (!password || password.length < 10) {
  console.error('ERRO: defina SEED_USER_PASSWORD (mínimo 10 caracteres) no .env.');
  process.exit(1);
}

const pool = createPool({
  connectionString: config.databaseUrl,
  max: 2,
  applicationName: 'bora-marca-seed',
});
const db = createDatabase(pool);
const profiles = new UserProfilesRepository(db);
const roles = new AdminRolesRepository(db);
const audit = new AuditLogRepository(db);
// E-mails do seed não são enviados: os usuários já nascem verificados.
const auth = createAuth({ config, db, mailer: new MemoryMailer(), profiles });

let created = 0;

/** Cria (uma vez) o usuário já verificado, com perfil e tipo de conta. */
async function ensureUser(email: string, name: string, accountType: 'customer' | 'professional') {
  let [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (!row) {
    await auth.api.signUpEmail({ body: { email, password: password ?? '', name } });
    [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
    if (!row) throw new Error(`seed user ${email} not created`);
    created += 1;
  }
  await db.update(user).set({ emailVerified: true }).where(eq(user.id, row.id));
  await profiles.ensureForUser(row.id, name);
  // Uma base antiga pode ter estes usuários com outro tipo.
  await db.update(userProfiles).set({ accountType }).where(eq(userProfiles.userId, row.id));
  return row.id;
}

try {
  for (const seed of SEED_USERS) {
    const userId = await ensureUser(
      seed.email,
      seed.name,
      seed.email === SEED_OWNER_EMAIL ? 'professional' : 'customer',
    );
    for (const role of seed.adminRoles) {
      await db.transaction(async (tx) => {
        const current = await roles.findByUserRoleForUpdate(tx, userId, role);
        if (current && current.revokedAt === null) return;
        const assignment = await roles.upsertActive(tx, userId, role, null);
        await audit.record(
          {
            actorUserId: null,
            actorType: 'system',
            action: 'admin_role_granted',
            targetType: 'admin_role_assignment',
            targetId: assignment.id,
            reason: 'seed de desenvolvimento',
          },
          tx,
        );
      });
    }
  }
  const [owner] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, SEED_OWNER_EMAIL));
  if (!owner) throw new Error('seed owner not created');
  // Base criada antes das contas separadas: os negócios do seed saem da conta de cliente.
  const [former] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, 'cliente@bora-marca.test'));
  if (former) {
    await db
      .update(businessMembers)
      .set({ userId: owner.id })
      .where(eq(businessMembers.userId, former.id));
  }
  await seedPlanPrices(db);
  await seedDirectory(db, owner.id);
  await seedSchedules(db);
  await seedFood(db, owner.id);
  await seedPhones(db);
  await seedPromotions(db, owner.id);
  await seedActivity(db, owner.id, (email, name) => ensureUser(email, name, 'customer'));
  const [admin] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, 'admin@bora-marca.test'));
  if (!admin) throw new Error('seed admin not created');
  await seedLevels(db, (email, name) => ensureUser(email, name, 'professional'), admin.id);
  await seedShowcase(db);
  await seedImages(db, config, owner.id);

  console.log(
    `Seed concluído: usuários sintéticos prontos (${String(created)} novos). Senha: SEED_USER_PASSWORD do .env.`,
  );
} catch (error) {
  console.error(`ERRO no seed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
