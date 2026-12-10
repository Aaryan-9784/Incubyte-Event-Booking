import { RegisterInput, UserRole } from '../../src/types/auth.types';

export const VALID_USER_INPUT: RegisterInput = {
  name: 'Aryan Patel',
  email: 'Aryan.Patel@Example.COM',
  password: 'StrongPassword123!',
};

export const SECOND_USER_INPUT: RegisterInput = {
  name: 'Priya Sharma',
  email: 'priya@example.com',
  password: 'AnotherStrongPassword456!',
};

export interface SeedUserFixture {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export const ADMIN_USER_FIXTURE: SeedUserFixture = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'System Admin',
  email: 'admin@incubyte.dev',
  password: 'AdminPassword123!',
  role: 'ADMIN',
};

export const REGULAR_USER_FIXTURE: SeedUserFixture = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Standard User',
  email: 'user@incubyte.dev',
  password: 'UserPassword123!',
  role: 'USER',
};
