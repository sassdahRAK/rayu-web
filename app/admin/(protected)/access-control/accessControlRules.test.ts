import {
  canAssignPermission,
  canKickActiveSession,
  canManageRole,
  getStaffActionPolicy,
} from './accessControlRules'

describe('accessControlRules', () => {
  const superCan = () => true
  const subCan = (held: string[]) => (perm: string) => held.includes(perm)

  describe('canAssignPermission', () => {
    it('allows Super Admin to assign every permission in the catalog', () => {
      expect(
        canAssignPermission({ key: 'credits.manage', superAdminOnly: false }, true, superCan),
      ).toBe(true)
      expect(
        canAssignPermission({ key: 'admin_staff.manage', superAdminOnly: false }, true, superCan),
      ).toBe(true)
      expect(
        canAssignPermission({ key: 'provider_keys.manage', superAdminOnly: false }, true, superCan),
      ).toBe(true)
    })

    it('restricts delegated admins to assigning only permissions they themselves hold', () => {
      const can = subCan(['admin_staff.manage', 'users.view', 'credits.manage'])
      expect(
        canAssignPermission({ key: 'credits.manage', superAdminOnly: false }, false, can),
      ).toBe(true)
      expect(
        canAssignPermission({ key: 'provider_keys.manage', superAdminOnly: false }, false, can),
      ).toBe(false)
    })

    it('respects superAdminOnly if any future permission is explicitly locked', () => {
      expect(
        canAssignPermission({ key: 'future.lock', superAdminOnly: true }, true, superCan),
      ).toBe(false)
      expect(
        canAssignPermission({ key: 'future.lock', superAdminOnly: true }, false, superCan),
      ).toBe(false)
    })
  })

  describe('canManageRole', () => {
    it('allows Super Admin to manage any role', () => {
      expect(
        canManageRole(
          { permissions: ['credits.manage', 'provider_keys.manage', 'admin_staff.manage'] },
          true,
          superCan,
        ),
      ).toBe(true)
    })

    it('prevents a delegated admin from managing roles with permissions they do not hold', () => {
      const can = subCan(['admin_staff.manage', 'users.view'])
      expect(canManageRole({ permissions: ['users.view'] }, false, can)).toBe(true)
      expect(
        canManageRole({ permissions: ['users.view', 'credits.manage'] }, false, can),
      ).toBe(false)
    })
  })

  describe('getStaffActionPolicy', () => {
    it('lets Super Admin edit themselves (display/password/2FA) and fully manage all sub-admins', () => {
      expect(
        getStaffActionPolicy(
          { id: 1, isSuperAdmin: true, effectivePermissions: ['admin_staff.manage'] },
          1,
          true,
          superCan,
        ),
      ).toEqual({
        canEdit: true,
        canKick: false,
        canResetTwoFactor: false,
        canRemove: false,
      })

      expect(
        getStaffActionPolicy(
          { id: 2, isSuperAdmin: false, effectivePermissions: ['credits.manage'] },
          1,
          true,
          superCan,
        ),
      ).toEqual({
        canEdit: true,
        canKick: true,
        canResetTwoFactor: true,
        canRemove: true,
      })
    })

    it('blocks a delegated admin from editing or controlling the Super Admin, themselves, or higher-privileged peers', () => {
      const can = subCan(['admin_staff.manage', 'users.view'])

      // Super Admin row: fully protected
      expect(
        getStaffActionPolicy(
          { id: 1, isSuperAdmin: true, effectivePermissions: ['admin_staff.manage', 'users.view'] },
          20,
          false,
          can,
        ),
      ).toEqual({
        canEdit: false,
        canKick: false,
        canResetTwoFactor: false,
        canRemove: false,
      })

      // Own row: cannot self-edit permissions or self-kick/remove
      expect(
        getStaffActionPolicy(
          { id: 20, isSuperAdmin: false, effectivePermissions: ['admin_staff.manage', 'users.view'] },
          20,
          false,
          can,
        ),
      ).toEqual({
        canEdit: false,
        canKick: false,
        canResetTwoFactor: false,
        canRemove: false,
      })

      // Higher-privileged peer: protected
      expect(
        getStaffActionPolicy(
          { id: 30, isSuperAdmin: false, effectivePermissions: ['users.view', 'credits.manage'] },
          20,
          false,
          can,
        ),
      ).toEqual({
        canEdit: false,
        canKick: false,
        canResetTwoFactor: false,
        canRemove: false,
      })

      // Peer within permission ceiling: manageable
      expect(
        getStaffActionPolicy(
          { id: 31, isSuperAdmin: false, effectivePermissions: ['users.view'] },
          20,
          false,
          can,
        ),
      ).toEqual({
        canEdit: true,
        canKick: true,
        canResetTwoFactor: true,
        canRemove: true,
      })
    })
  })

  describe('canKickActiveSession', () => {
    it('prevents kicking current session or Super Admin session by delegated admin', () => {
      expect(
        canKickActiveSession(
          { userId: 1, isSuperAdmin: true, isCurrentSession: false },
          false,
          true,
        ),
      ).toBe(false)
      expect(
        canKickActiveSession(
          { userId: 20, isSuperAdmin: false, isCurrentSession: true },
          false,
          true,
        ),
      ).toBe(false)
      expect(
        canKickActiveSession(
          { userId: 30, isSuperAdmin: false, isCurrentSession: false },
          false,
          false,
        ),
      ).toBe(false)
      expect(
        canKickActiveSession(
          { userId: 31, isSuperAdmin: false, isCurrentSession: false },
          false,
          true,
        ),
      ).toBe(true)
      expect(
        canKickActiveSession(
          { userId: 31, isSuperAdmin: false, isCurrentSession: false },
          true,
          false,
        ),
      ).toBe(true)
    })
  })
})
