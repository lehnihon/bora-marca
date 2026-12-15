/**
 * Políticas-base de negócio (ARCHITECTURE §8.4, FR-ACCOUNT-003). A tabela `business_members` chega com a TASK-005;
 * aqui fica só a regra pura, para que todo módulo futuro autorize por vínculo com o `business_id` do recurso.
 *
 * Mapeamento de papéis entre documentos:
 * - membership `owner`/`manager` ativo  -> capacidade `provider` (PRD: `provider_owner`);
 * - membership `staff` ativo            -> capacidade `business_staff` (PRD: `provider_staff`);
 * - papéis administrativos (`admin_role_assignments`) não dão acesso implícito a negócio algum.
 */
export type BusinessMemberRole = 'owner' | 'manager' | 'staff';
export type BusinessMembershipStatus = 'invited' | 'active' | 'suspended';

export interface BusinessMembership {
  businessId: string;
  role: BusinessMemberRole;
  status: BusinessMembershipStatus;
}

export type BusinessAction =
  'view_operations' | 'manage_business' | 'manage_team' | 'manage_catalog' | 'respond_quotes';

const ACTION_ROLES: Readonly<Record<BusinessAction, readonly BusinessMemberRole[]>> = {
  view_operations: ['owner', 'manager', 'staff'],
  manage_business: ['owner', 'manager'],
  manage_team: ['owner', 'manager'],
  manage_catalog: ['owner', 'manager'],
  respond_quotes: ['owner', 'manager'],
};

/**
 * Autoriza uma ação num negócio específico. O `businessId` vem do recurso carregado no servidor, nunca só do
 * cliente; ter papel em outro negócio não conta.
 */
export function canActOnBusiness(
  memberships: readonly BusinessMembership[],
  businessId: string,
  action: BusinessAction,
): boolean {
  return memberships.some(
    (m) =>
      m.businessId === businessId && m.status === 'active' && ACTION_ROLES[action].includes(m.role),
  );
}

/** Capacidades derivadas para a UI; nunca substituem `canActOnBusiness` no recurso. */
export function businessCapabilities(memberships: readonly BusinessMembership[]): {
  provider: boolean;
  businessStaff: boolean;
} {
  const active = memberships.filter((m) => m.status === 'active');
  return {
    provider: active.some((m) => m.role === 'owner' || m.role === 'manager'),
    businessStaff: active.some((m) => m.role === 'staff'),
  };
}
