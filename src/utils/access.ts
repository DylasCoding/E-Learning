type Role = 'student' | 'lecturer';
export function canEnter(role?: Role, required?: Role) {
  return !!role && (!required || role === required);
}
