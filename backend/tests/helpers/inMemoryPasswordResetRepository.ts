import { randomUUID } from 'node:crypto';
import {
  ConsumePasswordResetInput,
  CreatePasswordResetTokenInput,
  IPasswordResetRepository,
} from '../../src/repositories/passwordReset.repository';
import { PasswordResetTokenRecord } from '../../src/types/auth.types';
import { InMemoryUserRepository } from './inMemoryUserRepository';

export class InMemoryPasswordResetRepository implements IPasswordResetRepository {
  private tokens: PasswordResetTokenRecord[] = [];
  private readonly userRepository: InMemoryUserRepository;

  constructor(userRepository: InMemoryUserRepository) {
    this.userRepository = userRepository;
  }

  createToken(input: CreatePasswordResetTokenInput): Promise<PasswordResetTokenRecord> {
    const now = new Date();
    this.tokens = this.tokens.map((item) =>
      item.userId === input.userId && item.usedAt === null ? { ...item, usedAt: now } : item,
    );

    const record: PasswordResetTokenRecord = {
      id: randomUUID(),
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      usedAt: null,
      createdAt: now,
    };
    this.tokens.push(record);
    return Promise.resolve({ ...record });
  }

  async consumeAndUpdatePassword(input: ConsumePasswordResetInput): Promise<boolean> {
    const idx = this.tokens.findIndex(
      (item) =>
        item.tokenHash === input.tokenHash &&
        item.usedAt === null &&
        item.expiresAt.getTime() > input.now.getTime(),
    );

    if (idx === -1) {
      return false;
    }

    const token = this.tokens[idx];
    this.tokens[idx] = { ...token, usedAt: input.now };
    await this.userRepository.updatePasswordHash(token.userId, input.newPasswordHash);
    return true;
  }

  findAll(): PasswordResetTokenRecord[] {
    return this.tokens.map((item) => ({ ...item }));
  }
}
