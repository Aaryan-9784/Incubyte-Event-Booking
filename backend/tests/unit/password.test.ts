import { BcryptPasswordHasher } from '../../src/utils/password';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher(4);

  it('hashes a plaintext password into a non-plaintext bcrypt digest', async () => {
    const plaintext = 'StrongPassword123!';
    const hashed = await hasher.hash(plaintext);

    expect(hashed).not.toBe(plaintext);
    expect(hashed.startsWith('$2')).toBe(true);
  });

  it('verifies a matching password and rejects a wrong password', async () => {
    const plaintext = 'StrongPassword123!';
    const hashed = await hasher.hash(plaintext);

    await expect(hasher.compare(plaintext, hashed)).resolves.toBe(true);
    await expect(hasher.compare('WrongPassword999!', hashed)).resolves.toBe(false);
  });
});
