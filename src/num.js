// 大数显示：支持 Number 与 BigInt，按万/亿/兆/京/垓/秭/穰 输出
const UNITS = [
  [10n ** 28n, '穰'],
  [10n ** 24n, '秭'],
  [10n ** 20n, '垓'],
  [10n ** 16n, '京'],
  [10n ** 12n, '兆'],
  [10n ** 8n, '亿'],
  [10n ** 4n, '万'],
];

export function toBig(v) {
  if (typeof v === 'bigint') return v;
  if (!Number.isFinite(v)) return 0n;
  return BigInt(Math.floor(v));
}

/** 1.23京 / 9.80兆 / 12.35万；小于 1 万直接整数 */
export function fmtNum(v) {
  const b = toBig(v);
  const neg = b < 0n;
  const a = neg ? -b : b;
  if (a < 10000n) return (neg ? '-' : '') + a.toString();
  if (a >= 10n ** 28n) {
    const ds = a.toString();
    const frac = ds.slice(1, 3).padEnd(2, '0');
    return (neg ? '-' : '') + ds[0] + '.' + frac + 'e+' + (ds.length - 1);
  }
  for (const [u, name] of UNITS) {
    if (a >= u) {
      const whole = a / u;
      const frac = (a % u) * 100n / u;
      return (neg ? '-' : '') + whole.toString() + '.' + frac.toString().padStart(2, '0') + name;
    }
  }
  return (neg ? '-' : '') + a.toString();
}

/** 安全上限：Number 能精确表示的整数 */
export const SAFE_INT = 9007199254740991;
