import { PrismaClient } from '@prisma/client';
import { PasswordResetTokenRecord } from '../types/auth.types';

export interface CreatePasswordResetTokenInput {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface ConsumePasswordResetInput {
  tokenHash: string;
  newPasswordHash: string;
  now: Date;
}

export interface IPasswordResetRepository {
  createToken(input: CreatePasswordResetTokenInput): Promise<PasswordResetTokenRecord>;
  consumeAndUpdatePassword(input: ConsumePasswordResetInput): Promise<boolean>;
}

export class PrismaPasswordResetRepository implements IPasswordResetRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async createToken(input: CreatePasswordResetTokenInput): Promise<PasswordResetTokenRecord> {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: {
          userId: input.userId,
          usedAt: null,
        },
        data: {
          usedAt: now,
        },
      });

      return tx.passwordResetToken.create({
        data: {
          userId: input.userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        },
      });
    });
  }

  async consumeAndUpdatePassword(input: ConsumePasswordResetInput): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // Atomic conditional single-use claim prevents replay under concurrent requests
      const updated = await tx.passwordResetToken.updateMany({
        where: {
          tokenHash: input.tokenHash,
          usedAt: null,
          expiresAt: {
            gt: input.now,
          },
        },
        data: {
          usedAt: input.now,
        },
      });

      if (updated.count !== 1) {
        return false;
      }

      const tokenRecord = await tx.passwordResetToken.findUnique({
        where: { tokenHash: input.tokenHash },
        select: { userId: true },
      });

      if (!tokenRecord) {
        return false;
      }

      await tx.user.update({
        where: { id: tokenRecord.userId },
        data: { passwordHash: input.newPasswordHash },
      });

      return true;
    });
  }
}
