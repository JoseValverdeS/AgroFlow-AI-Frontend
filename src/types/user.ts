export type UserRole = 'owner' | 'agronomist' | 'operator' | 'viewer';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  farmIds: string[];
  createdAt: string;
}
