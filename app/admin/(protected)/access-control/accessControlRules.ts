export interface PermissionRuleInput {
  key: string
  superAdminOnly?: boolean
}

export interface RoleRuleInput {
  permissions: readonly string[]
}

export interface StaffRuleInput {
  id: number
  isSuperAdmin: boolean
  effectivePermissions: readonly string[]
}

export interface SessionRuleInput {
  userId: number
  isSuperAdmin: boolean
  isCurrentSession?: boolean
}

export interface StaffActionPolicy {
  canEdit: boolean
  canKick: boolean
  canResetTwoFactor: boolean
  canRemove: boolean
}

/**
 * Whether the current signed-in admin may assign `def` to a role or staff member.
 * Super Admin can assign every non-locked permission; delegated admins with
 * `admin_staff.manage` can only delegate permissions they themselves hold.
 */
export function canAssignPermission(
  def: PermissionRuleInput,
  isSuperAdmin: boolean,
  can: (perm: string) => boolean,
): boolean {
  if (def.superAdminOnly) return false
  if (isSuperAdmin) return true
  return can(def.key)
}

/**
 * Whether the current signed-in admin may edit, delete, or assign `role`.
 */
export function canManageRole(
  role: RoleRuleInput,
  isSuperAdmin: boolean,
  can: (perm: string) => boolean,
): boolean {
  if (isSuperAdmin) return true
  return role.permissions.every((p) => can(p))
}

/**
 * Mirrors backend `AdminAccessService` protection rules for staff row controls:
 *  - Super Admin can edit their own profile/credentials and manage all sub-admins.
 *  - Delegated admins cannot touch the Super Admin, their own account, or any peer
 *    admin holding permissions beyond the caller's own ceiling.
 */
export function getStaffActionPolicy(
  member: StaffRuleInput,
  viewerId: number | null | undefined,
  isSuperAdmin: boolean,
  can: (perm: string) => boolean,
): StaffActionPolicy {
  if (isSuperAdmin) {
    if (member.isSuperAdmin) {
      return {
        canEdit: true,
        canKick: false,
        canResetTwoFactor: false,
        canRemove: false,
      }
    }
    return {
      canEdit: true,
      canKick: true,
      canResetTwoFactor: true,
      canRemove: true,
    }
  }

  if (
    member.isSuperAdmin ||
    (viewerId != null && member.id === viewerId) ||
    !member.effectivePermissions.every((p) => can(p))
  ) {
    return {
      canEdit: false,
      canKick: false,
      canResetTwoFactor: false,
      canRemove: false,
    }
  }

  return {
    canEdit: true,
    canKick: true,
    canResetTwoFactor: true,
    canRemove: true,
  }
}

/**
 * Whether the current signed-in admin may kick a specific live admin session.
 */
export function canKickActiveSession(
  session: SessionRuleInput,
  isSuperAdmin: boolean,
  canManageTargetUser: boolean,
): boolean {
  if (session.isCurrentSession) return false
  if (isSuperAdmin) return true
  if (session.isSuperAdmin) return false
  return canManageTargetUser
}
