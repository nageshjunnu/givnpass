import { useEffect, useState } from 'react';
import { formatExpiryCountdown } from '../utils/countdown';

export function useCountdown(expiresAt: number) {
  const [info, setInfo] = useState(() => formatExpiryCountdown(expiresAt));

  useEffect(() => {
    setInfo(formatExpiryCountdown(expiresAt));
    const id = setInterval(() => {
      setInfo(formatExpiryCountdown(expiresAt));
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  return info;
}
