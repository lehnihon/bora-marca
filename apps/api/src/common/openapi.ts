import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiResponse, type SchemaObject } from '@nestjs/swagger';
import { apiErrorSchema } from '@bora-marca/contracts';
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

export const ApiJsonResponse = (status: number, schema: z.ZodType, description?: string) =>
  ApiResponse({ status, schema: openApiSchema(schema), ...(description ? { description } : {}) });

/** Erros comuns documentados com o envelope padrão. */
export const ApiErrors = (...statuses: number[]) =>
  applyDecorators(
    ...statuses.map((status) => ApiResponse({ status, schema: openApiSchema(apiErrorSchema) })),
  );
