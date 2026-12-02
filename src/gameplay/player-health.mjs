export const MAX_PLAYER_HEALTH = 100;
export const HEALTH_KIT_PRICE = 60;

export function normalizePlayerHealth(value) {
  return Number.isFinite(value) ? Math.round(Math.max(0, Math.min(MAX_PLAYER_HEALTH, value))) : MAX_PLAYER_HEALTH;
}

export function damagePlayerHealth(health, amount) {
  if (!Number.isFinite(amount) || amount <= 0) return normalizePlayerHealth(health);
  return Math.max(0, normalizePlayerHealth(health) - Math.round(amount));
}

export function playerImpactDamage(speedMetersPerSecond) {
  if (!Number.isFinite(speedMetersPerSecond) || Math.abs(speedMetersPerSecond) <= 8) return 0;
  return Math.min(35, Math.round((Math.abs(speedMetersPerSecond) - 6) * 1.8));
}

export function purchaseHealthKit(cash, health) {
  const balance = Number.isFinite(cash) ? Math.max(0, Math.floor(cash)) : 0;
  const currentHealth = normalizePlayerHealth(health);
  if (currentHealth >= MAX_PLAYER_HEALTH) return { ok: false, reason: 'healthy', cash: balance, health: currentHealth, price: 0 };
  if (balance < HEALTH_KIT_PRICE) return { ok: false, reason: 'funds', cash: balance, health: currentHealth, price: HEALTH_KIT_PRICE };
  return { ok: true, reason: null, cash: balance - HEALTH_KIT_PRICE, health: MAX_PLAYER_HEALTH, price: HEALTH_KIT_PRICE };
}
