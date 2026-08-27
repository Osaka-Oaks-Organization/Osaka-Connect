export function money(n: number, opts?: { signed?: boolean }): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (opts?.signed) {
    if (n > 0) return `+$${abs}`;
    if (n < 0) return `−$${abs}`;
  }
  return `$${abs}`;
}

export function monthKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
