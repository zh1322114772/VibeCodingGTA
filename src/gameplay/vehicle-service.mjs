export function getVehicleServicePrice(condition) {
  if (!Number.isFinite(condition)) return null;
  const health = Math.max(0, Math.min(100, condition));
  return health >= 100 ? 0 : Math.ceil((100 - health) * 1.25);
}

export function purchaseVehicleService(cash, condition) {
  const price = getVehicleServicePrice(condition);
  if (!Number.isFinite(cash) || price == null) return { ok: false, reason: 'invalid', cash, price };
  const balance = Math.max(0, Math.min(99_999_999, Math.floor(cash)));
  if (price === 0) return { ok: false, reason: 'healthy', cash: balance, price };
  if (balance < price) return { ok: false, reason: 'funds', cash: balance, price };
  return { ok: true, reason: null, cash: balance - price, price };
}
