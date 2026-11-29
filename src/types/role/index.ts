export type UserRole = "anggota" | "teknisi" | "moderator" | "super_admin";

export type StaffRole = "moderator" | "super_admin";
export type UserProfileRole = "anggota" | "teknisi";

export interface RoleAccess {
  userRole: UserRole;
  staffRole?: StaffRole;
  canAccessProfile: boolean;
  canAccessModerator: boolean;
  canAccessAdmin: boolean;
  canViewTechnicianHistory: boolean;
}
