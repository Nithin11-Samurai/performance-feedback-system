export const ROLES = {
  EMPLOYEE: 'employee',
  MANAGER: 'manager',
  ADMIN: 'admin',
};

export function roleLabel(role) {
  return { employee: 'Employee', manager: 'Manager', admin: 'HR / Admin' }[role] || role;
}
