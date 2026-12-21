import { formatExpiryCountdown } from '../src/utils/countdown';
import { formatDistance, fuzzLocation, haversineKm } from '../src/utils/geo';
import { scanSignalBeforePublish } from '../src/utils/moderation';
import { analyzePassword, generateStrongPassword } from '../src/utils/password';
import { registerSchema } from '../src/utils/validation';

describe('password analyzer & generator', () => {
  it('flags common weak passwords', () => {
    const res = analyzePassword('password123');
    expect(res.common).toBe(true);
    expect(res.level).toBe(1);
  });

  it('generates a strong password meeting all 4 requirements', () => {
    const pw = generateStrongPassword();
    const res = analyzePassword(pw);
    expect(res.requirements.len).toBe(true);
    expect(res.requirements.cs).toBe(true);
    expect(res.requirements.num).toBe(true);
    expect(res.requirements.sym).toBe(true);
    expect(res.level).toBeGreaterThanOrEqual(4);
  });
});

describe('geo & privacy fuzzing', () => {
  it('fuzzes coordinates by at least 250m', () => {
    const baseLat = 17.4325;
    const baseLng = 78.407;
    const fuzzed = fuzzLocation(baseLat, baseLng, 'neighbor-1');
    const dist = haversineKm(baseLat, baseLng, fuzzed.lat, fuzzed.lng);
    expect(dist).toBeGreaterThanOrEqual(0.25);
  });

  it('formats meters and kilometers cleanly', () => {
    expect(formatDistance(0.45)).toBe('450 m');
    expect(formatDistance(3.24)).toBe('3.2 km');
  });
});

describe('countdown & moderation & validation', () => {
  it('formats live countdown and urgent state', () => {
    const now = 1_000_000;
    expect(formatExpiryCountdown(now + 120_000, now).isUrgent).toBe(true);
    expect(formatExpiryCountdown(now - 100, now).isExpired).toBe(true);
  });

  it('blocks unsafe content and suggests category', () => {
    expect(scanSignalBeforePublish({ title: 'NSFW explicit', body: 'test' }).safe).toBe(false);
    const ok = scanSignalBeforePublish({
      title: 'Fresh Irani Chai in Jubilee Hills',
      body: 'Join us near Road 36',
    });
    expect(ok.safe).toBe(true);
    expect(ok.suggestedCategory).toBe('Food');
  });

  it('validates Indian mobile numbers', () => {
    expect(
      registerSchema.safeParse({
        name: 'Anjali Reddy',
        username: 'anjali.hyd',
        mobile: '9876543210',
        accepted: true,
      }).success,
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        name: 'Anjali Reddy',
        username: 'anjali.hyd',
        mobile: '1234567890',
        accepted: true,
      }).success,
    ).toBe(false);
  });
});
