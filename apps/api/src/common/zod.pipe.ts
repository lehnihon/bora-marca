import type { PipeTransform } from '@nestjs/common';
import { toFieldErrors } from '@bora-marca/contracts';
import type { z } from 'zod';

import { validationFailed } from './http-errors.js';

/** Validação independente no servidor (ADR 0003): falha vira `422` com `fieldErrors` endereçáveis. */
export class ZodPipe<T extends z.ZodType> implements PipeTransform<unknown, z.infer<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.infer<T> {
    const result = this.schema.safeParse(value);
    if (!result.success) throw validationFailed(toFieldErrors(result.error.issues));
    return result.data;
  }
}
