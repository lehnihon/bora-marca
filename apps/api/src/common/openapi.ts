import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiHeader, ApiResponse, type SchemaObject } from '@nestjs/swagger';
import { apiErrorSchema, dataEnvelopeSchema, pageEnvelopeSchema } from '@bora-marca/contracts';
import { z } from 'zod';

/**
 * Converte o schema Zod do contrato em JSON Schema para o Swagger. Swagger e validação vêm da mesma fonte
 * (ARCHITECTURE §11.3): não há DTO paralelo com decorators.
 */
export function openApiSchema(schema: z.ZodType, io: 'input' | 'output' = 'output'): SchemaObject {
  const json = z.toJSONSchema(schema, {
    io,
    unrepresentable: 'any',
    target: 'openapi-3.0',
  }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

export const ApiJsonBody = (schema: z.ZodType) =>
  ApiBody({ schema: openApiSchema(schema, 'input') });

/** Resposta de sucesso: documenta `schema` dentro do envelope `{ data, meta }` (ADR 0015). */
export const ApiJsonResponse = (status: number, schema: z.ZodType, description?: string) =>
  ApiResponse({
    status,
    schema: openApiSchema(dataEnvelopeSchema(schema)),
    ...(description ? { description } : {}),
  });

/** Lista paginada por cursor: `{ data: item[], meta: { requestId, page } }`. */
export const ApiPageResponse = (itemSchema: z.ZodType, status = 200) =>
  ApiResponse({ status, schema: openApiSchema(pageEnvelopeSchema(itemSchema)) });

/** Erros comuns documentados com o envelope padrão. */
export const ApiErrors = (...statuses: number[]) =>
  applyDecorators(
    ...statuses.map((status) => ApiResponse({ status, schema: openApiSchema(apiErrorSchema) })),
  );

/** Documenta o header exigido por `@IdempotencyKey()`. */
export const ApiIdempotencyKey = () =>
  ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'Chave única por intenção (8–128 caracteres).',
  });
