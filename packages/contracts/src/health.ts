import { z } from 'zod';

/**
 * Contrato da resposta de liveness/readiness das aplicações.
 * Infraestrutura apenas: não carrega regra de negócio nem dado de usuário.
 */
export const healthStatusSchema = z.enum(['ok', 'degraded', 'down']);

export const healthResponseSchema = z.object({
  status: healthStatusSchema,
  service: z.string().min(1),
  timestamp: z.iso.datetime(),
});

export type HealthStatus = z.infer<typeof healthStatusSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
