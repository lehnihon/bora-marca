import { Inject, Injectable } from '@nestjs/common';
import type { UpdateUserProfileRequest, UserProfile } from '@bora-marca/contracts';
import { and, eq, isNull, sql } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { userProfiles } from '../../database/schema/index.js';

type ProfileRow = typeof userProfiles.$inferSelect;

/** `time` volta como `HH:MM:SS`; o contrato usa `HH:MM`. */
const toLocalTime = (value: string) => value.slice(0, 5);

export function toUserProfile(row: ProfileRow): UserProfile {
  return {
    userId: row.userId,
    displayName: row.displayName,
    phoneE164: row.phoneE164,
    locale: row.locale,
    timezone: row.timezone,
    quietHoursStartLocal: toLocalTime(row.quietHoursStartLocal),
    quietHoursEndLocal: toLocalTime(row.quietHoursEndLocal),
  };
}

@Injectable()
export class UserProfilesRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Cria o perfil se ainda não existir (hook pós-cadastro e fallback em /me). */
  async ensureForUser(userId: string, name: string): Promise<ProfileRow> {
    const displayName = name.trim().slice(0, 80) || 'Cliente';
    await this.db
      .insert(userProfiles)
      .values({ userId, displayName })
      .onConflictDoNothing({ target: userProfiles.userId });
    const row = await this.findRow(userId);
    if (!row) throw new Error('user profile missing after ensure');
    return row;
  }

  async findRow(userId: string): Promise<ProfileRow | undefined> {
    return this.db.query.userProfiles.findFirst({
      where: and(eq(userProfiles.userId, userId), isNull(userProfiles.deletedAt)),
    });
  }

  /** Retorna `undefined` se o perfil não existe ou se o horário silencioso resultante for inválido. */
  async update(
    userId: string,
    patch: UpdateUserProfileRequest,
  ): Promise<ProfileRow | 'invalid_quiet_hours' | undefined> {
    const current = await this.findRow(userId);
    if (!current) return undefined;
    const start = patch.quietHoursStartLocal ?? toLocalTime(current.quietHoursStartLocal);
    const end = patch.quietHoursEndLocal ?? toLocalTime(current.quietHoursEndLocal);
    if (start === end) return 'invalid_quiet_hours';

    const [row] = await this.db
      .update(userProfiles)
      .set({
        ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
        ...(patch.phoneE164 !== undefined ? { phoneE164: patch.phoneE164 } : {}),
        ...(patch.timezone !== undefined ? { timezone: patch.timezone } : {}),
        ...(patch.quietHoursStartLocal !== undefined
          ? { quietHoursStartLocal: patch.quietHoursStartLocal }
          : {}),
        ...(patch.quietHoursEndLocal !== undefined
          ? { quietHoursEndLocal: patch.quietHoursEndLocal }
          : {}),
        updatedAt: sql`now()`,
      })
      .where(and(eq(userProfiles.userId, userId), isNull(userProfiles.deletedAt)))
      .returning();
    return row;
  }
}
