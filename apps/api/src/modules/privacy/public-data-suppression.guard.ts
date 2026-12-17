import { Inject, Injectable } from '@nestjs/common';

import { conflict } from '../../common/errors.js';
import { FieldCrypto } from '../../common/field-crypto.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { PrivacyRepository } from './privacy.repository.js';

/**
 * Consulta obrigatória antes de criar ou republicar qualquer perfil vindo de fonte pública (FR-CATALOG-008,
 * `CLAIM-07`). Compara só o hash do registro: o perfil removido não é guardado nem copiado. Todo importador
 * ou rotina de republicação passa por aqui; não há outro caminho para recriar um perfil suprimido.
 */
@Injectable()
export class PublicDataSuppressionGuard {
  private readonly crypto: FieldCrypto;

  constructor(
    @Inject(PrivacyRepository) private readonly repo: PrivacyRepository,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    this.crypto = new FieldCrypto(config.authSecret);
  }

  async isSuppressed(sourceName: string, recordKey: string): Promise<boolean> {
    return this.repo.isSuppressed(sourceName, this.crypto.hash('record', recordKey));
  }

  async assertNotSuppressed(sourceName: string, recordKey: string): Promise<void> {
    if (await this.isSuppressed(sourceName, recordKey)) {
      throw conflict('Este registro foi removido a pedido do titular e não pode ser reimportado.');
    }
  }
}
