import { describe, expect, it } from 'vitest';

import {
  type BusinessMembership,
  businessCapabilities,
  canActOnBusiness,
} from './business-policies.js';

const A = 'business-a';
const B = 'business-b';

describe('canActOnBusiness', () => {
  it('owner/manager administram o próprio negócio; staff só opera', () => {
    for (const role of ['owner', 'manager'] as const) {
      const m: BusinessMembership[] = [{ businessId: A, role, status: 'active' }];
      expect(canActOnBusiness(m, A, 'manage_business')).toBe(true);
      expect(canActOnBusiness(m, A, 'respond_quotes')).toBe(true);
    }
    const staff: BusinessMembership[] = [{ businessId: A, role: 'staff', status: 'active' }];
    expect(canActOnBusiness(staff, A, 'view_operations')).toBe(true);
    for (const action of [
      'manage_business',
      'manage_team',
      'manage_catalog',
      'respond_quotes',
    ] as const) {
      expect(canActOnBusiness(staff, A, action)).toBe(false);
    }
  });

  it('papel em um negócio não dá acesso a outro do mesmo papel', () => {
    const owner: BusinessMembership[] = [{ businessId: A, role: 'owner', status: 'active' }];
    expect(canActOnBusiness(owner, B, 'view_operations')).toBe(false);
  });

  it('convite pendente ou vínculo suspenso não autorizam nada', () => {
    for (const status of ['invited', 'suspended'] as const) {
      expect(
        canActOnBusiness([{ businessId: A, role: 'owner', status }], A, 'view_operations'),
      ).toBe(false);
    }
  });

  it('cliente sem vínculo não acessa negócio', () => {
    expect(canActOnBusiness([], A, 'view_operations')).toBe(false);
  });
});

describe('businessCapabilities', () => {
  it('mapeia owner/manager para provider e staff para business_staff, só com vínculo ativo', () => {
    expect(
      businessCapabilities([
        { businessId: A, role: 'manager', status: 'active' },
        { businessId: B, role: 'staff', status: 'suspended' },
      ]),
    ).toEqual({ provider: true, businessStaff: false });
    expect(businessCapabilities([{ businessId: B, role: 'staff', status: 'active' }])).toEqual({
      provider: false,
      businessStaff: true,
    });
  });
});
