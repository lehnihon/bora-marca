import type { ManagedStaff, StaffInput } from '@bora-marca/contracts';
import { z } from 'zod';

export const staffFormSchema = z.object({
  displayName: z.string().trim().min(2, 'Informe o nome.').max(80, 'Use no máximo 80 caracteres.'),
  bio: z.string().trim().max(300, 'Use no máximo 300 caracteres.'),
  isSelf: z.boolean(),
  isActive: z.boolean(),
});

/** Um campo booleano por serviço: `service_<id>`. */
export type StaffFormValues = z.infer<typeof staffFormSchema> & Record<string, unknown>;

export const serviceField = (id: string) => `service_${id}`;

export const staffFormFields = ['displayName', 'bio', 'isSelf', 'isActive'] as const;

export function toStaffFormValues(
  member: ManagedStaff | null,
  serviceIds: readonly string[],
): StaffFormValues {
  return {
    displayName: member?.displayName ?? '',
    bio: member?.bio ?? '',
    isSelf: member?.isSelf ?? false,
    isActive: member?.isActive ?? true,
    ...Object.fromEntries(
      serviceIds.map((id) => [serviceField(id), member?.serviceIds.includes(id) ?? false]),
    ),
  };
}

export function toStaffInput(values: StaffFormValues, serviceIds: readonly string[]): StaffInput {
  return {
    displayName: values.displayName.trim(),
    bio: values.bio.trim() || null,
    isSelf: values.isSelf,
    isActive: values.isActive,
    serviceIds: serviceIds.filter((id) => values[serviceField(id)] === true),
  };
}
