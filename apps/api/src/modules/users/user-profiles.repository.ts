import type { AccountType } from '@bora-marca/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type { UpdateUserProfileRequest, UserProfile } from '@bora-marca/contracts';
import { and, eq, isNull, sql } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { definedFields } from '../../database/patch.js';
import { userProfiles } from '../../database/schema/index.js';

type ProfileRow = typeof userProfiles.$inferSelect;

/** `time` volta como `HH:MM:SS`; o contrato usa `HH:MM`. */
const toLocalTime = (value: string) => value.slice(0, 5);

export function toUserProfile(row: ProfileRow, photoUrl: string | null = null): UserProfile {
  return {
    id: row.id,
    userId: row.userId,
    displayName: row.displayName,
    phoneE164: row.phoneE164,
    locale: row.locale,
    timezone: row.timezone,
    quietHoursStartLocal: toLocalTime(row.quietHoursStartLocal),
    quietHoursEndLocal: toLocalTime(row.quietHoursEndLocal),
    photoUrl,
  };
}

export async function accountTypeOf(db: Database, userId: string): Promise<AccountType> {
  const [row] = await db
    .select({ accountType: userProfiles.accountType })
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId));
  return row?.accountType ?? 'customer';
}

@Injectable()
export class UserProfilesRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Cria o perfil se ainda não existir (hook pós-cadastro e fallback em /me). */
  async ensureForUser(
    userId: string,
    name: string,
    accountType: AccountType = 'customer',
  ): Promise<ProfileRow> {
    const displayName = name.trim().slice(0, 80) || 'Cliente';
    await this.db
      .insert(userProfiles)
      .values({ userId, displayName, accountType })
      .onConflictDoNothing({ target: userProfiles.userId });
    const row = await this.findRow(userId);
    if (!row) throw new Error('user profile missing after ensure');
    return row;
  }

  accountType(userId: string): Promise<AccountType> {
    return accountTypeOf(this.db, userId);
  }

  async findRow(userId: string): Promise<ProfileRow | undefined> {
    return this.db.query.userProfiles.findFirst({
      where: and(eq(userProfiles.userId, userId), isNull(userProfiles.deletedAt)),
    });
  }

  async setPhoto(userId: string, mediaId: string | null): Promise<void> {
    await this.db
      .update(userProfiles)
      .set({ photoMediaId: mediaId, updatedAt: sql`now()` })
      .where(and(eq(userProfiles.userId, userId), isNull(userProfiles.deletedAt)));
  }

  /** Atualização parcial; `undefined` se o perfil não existe. Regras de negócio ficam no `UsersService`. */
  async update(userId: string, patch: UpdateUserProfileRequest): Promise<ProfileRow | undefined> {
    const [row] = await this.db
      .update(userProfiles)
      .set({ ...definedFields(patch), updatedAt: sql`now()` })
      .where(and(eq(userProfiles.userId, userId), isNull(userProfiles.deletedAt)))
      .returning();
    return row;
  }
}
