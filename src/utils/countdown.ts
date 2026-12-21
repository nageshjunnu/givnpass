export function formatExpiryCountdown(expiresAt: number, now = Date.now()): {
  label: string;
  isUrgent: boolean;
  isExpired: boolean;
} {
  const diff = Math.max(0, expiresAt - now);
  if (diff <= 0) {
    return { label: 'Expired', isUrgent: false, isExpired: true };
  }
  const totalSeconds = Math.ceil(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return {
    label: days > 0 ? `⏱ ${days}d ${clock}` : `⏱ ${clock}`,
    isUrgent: diff <= 5 * 60 * 1000,
    isExpired: false,
  };
}
