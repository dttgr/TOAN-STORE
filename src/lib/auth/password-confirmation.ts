import { getRedisConnection } from '../redis/redis';

const PASSWORD_CONFIRMATION_TTL_SECONDS = 5 * 60;

function getPasswordConfirmationKey(userId: number, tokenVersion: number) {
  return `account_password_confirmed:${userId}:${tokenVersion}`;
}

export async function markPasswordConfirmed(userId: number, tokenVersion: number) {
  const redis = getRedisConnection();
  await redis.set(
    getPasswordConfirmationKey(userId, tokenVersion),
    '1',
    'EX',
    PASSWORD_CONFIRMATION_TTL_SECONDS
  );
}

export async function consumePasswordConfirmation(userId: number, tokenVersion: number) {
  try {
    const redis = getRedisConnection();
    const key = getPasswordConfirmationKey(userId, tokenVersion);
    const confirmed = await redis.get(key);

    if (!confirmed) {
      return false;
    }

    await redis.del(key);
    return true;
  } catch (error) {
    console.error('[Auth] Failed to verify password confirmation:', error);
    return false;
  }
}
