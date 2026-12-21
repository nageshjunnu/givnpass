# GivNpass — module 1: foundation and account verification

## Run (Node LTS; Windows: use Git Bash)
1. `bash setup.sh` (creates ../givnpass-app)
2. In `givnpass-app/.env`, set your computer's LAN IP (Android emulator: 10.0.2.2)
3. Terminal 1: `node mock-server/server.js`
4. Terminal 2: `npx expo start`, then open with Expo Go (same Wi-Fi) or press `a` / `i`

Test OTP: 123456. Username `admin` shows the "taken" state.

## API the real backend must provide
- GET /auth/username/:u → { available, suggestion? }
- POST /auth/otp/request { name, username, mobile, accepted }
- POST /auth/otp/verify { mobile, code } → { accessToken, refreshToken }
Server side: DLT-registered SMS, OTP expiry and rate limits, consent log, HTTPS.

## Not built yet
Welcome screen, password, resend timer, profile/area/interest steps, login, token refresh,
feed, signals, radar, Explore, profile, notifications, moderation, tests.
# givnpass
