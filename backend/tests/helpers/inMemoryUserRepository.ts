import { randomUUID } from 'node:crypto';
import { IUserRepository, CreateUserData } from '../../src/repositories/user.repository';
import { UserRecord } from '../../src/types/auth.types';

export class InMemoryUserRepository implements IUserRepository {
  private users: UserRecord[] = [];

  findByEmail(email: string): Promise<UserRecord | null> {
    const found = this.users.find((user) => user.email === email);
    return Promise.resolve(found ? { ...found } : null);
  }

  findById(id: string): Promise<UserRecord | null> {
    const found = this.users.find((user) => user.id === id);
    return Promise.resolve(found ? { ...found } : null);
  }

  create(data: CreateUserData): Promise<UserRecord> {
    const now = new Date();
    const record: UserRecord = {
      id: randomUUID(),
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role,
      createdAt: now,
      updatedAt: now,
    };
    this.users.push(record);
    return Promise.resolve({ ...record });
  }

  updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    const idx = this.users.findIndex((user) => user.id === userId);
    if (idx !== -1) {
      this.users[idx] = { ...this.users[idx], passwordHash, updatedAt: new Date() };
    }
    return Promise.resolve();
  }

  seed(user: UserRecord): void {
    this.users.push({ ...user });
  }

  clear(): void {
    this.users = [];
  }
}
