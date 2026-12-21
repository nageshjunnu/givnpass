export interface PasswordAnalysis {
  requirements: {
    len: boolean;
    cs: boolean;
    num: boolean;
    sym: boolean;
  };
  level: 0 | 1 | 2 | 3 | 4 | 5;
  label: string;
  common: boolean;
  crackSeconds: number;
  crackEstimate: string;
}

const COMMON_PASSWORDS = [
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  'qwerty',
  'qwerty123',
  'letmein',
  'welcome1',
  'iloveyou',
  'admin123',
  'abc12345',
  'hello123',
];

const COMMON_BASES = [
  'password',
  'hello',
  'qwerty',
  'welcome',
  'letmein',
  'iloveyou',
  'admin',
  'hyderabad',
  'givnpass',
  'india',
];

const LEVEL_LABELS: Record<0 | 1 | 2 | 3 | 4 | 5, string> = {
  0: '—',
  1: 'Too weak',
  2: 'Weak',
  3: 'Fair',
  4: 'Good',
  5: 'Strong',
};

export function formatCrackTime(seconds: number): string {
  if (seconds < 1) return 'instantly';
  const plural = (n: number, unit: string) => {
    const rounded = Math.max(1, Math.round(n));
    return `${rounded} ${unit}${rounded === 1 ? '' : 's'}`;
  };
  if (seconds < 60) return `about ${plural(seconds, 'second')}`;
  if (seconds < 3600) return `about ${plural(seconds / 60, 'minute')}`;
  if (seconds < 86400) return `about ${plural(seconds / 3600, 'hour')}`;
  if (seconds < 2592000) return `about ${plural(seconds / 86400, 'day')}`;
  if (seconds < 31536000) return `about ${plural(seconds / 2592000, 'month')}`;
  if (seconds < 3153600000) return `about ${plural(seconds / 31536000, 'year')}`;
  return 'centuries';
}

export function analyzePassword(pw: string): PasswordAnalysis {
  const requirements = {
    len: pw.length >= 12,
    cs: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
    num: /\d/.test(pw),
    sym: /[^A-Za-z0-9]/.test(pw),
  };

  if (!pw) {
    return {
      requirements,
      level: 0,
      label: LEVEL_LABELS[0],
      common: false,
      crackSeconds: 0,
      crackEstimate: '—',
    };
  }

  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 33;

  let bits = pw.length * (Math.log(Math.max(1, pool)) / Math.LN2);
  const uniqueChars = new Set(pw.toLowerCase().split(''));
  if (uniqueChars.size <= Math.max(2, pw.length / 4)) bits *= 0.5;

  const lower = pw.toLowerCase();
  const baseStripped = lower.replace(/[\d\W_]+$/, '');
  const common =
    COMMON_PASSWORDS.includes(lower) ||
    (pw.length <= 10 && COMMON_BASES.includes(baseStripped)) ||
    /^(.)\1+$/.test(pw) ||
    /^(01234|12345|23456)/.test(pw);

  const allMet = requirements.len && requirements.cs && requirements.num && requirements.sym;
  let level: 1 | 2 | 3 | 4 | 5;
  if (common || bits < 30) level = 1;
  else if (bits < 40) level = 2;
  else if (bits < 55) level = 3;
  else if (bits < 75 || !allMet) level = 4;
  else level = 5;

  const crackSeconds = Math.pow(2, bits) / 2e8;
  return {
    requirements,
    level,
    label: LEVEL_LABELS[level],
    common,
    crackSeconds,
    crackEstimate: formatCrackTime(crackSeconds),
  };
}

export function generateStrongPassword(): string {
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all = lower + upper + digits;
  const pick = (src: string) => src[Math.floor(Math.random() * src.length)];
  const chars = [pick(upper), pick(lower), pick(digits)];
  while (chars.length < 15) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return `${chars.slice(0, 5).join('')}-${chars.slice(5, 10).join('')}-${chars.slice(10).join('')}`;
}
