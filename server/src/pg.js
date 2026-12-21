const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

let pool = null;
let pgReady = false;

async function initPg() {
  const connStr = process.env.DATABASE_URL || 'postgresql://postgres@localhost:5432/givnpass';
  try {
    pool = new Pool({ connectionString: connStr, connectionTimeoutMillis: 2500 });
    await pool.query('SELECT 1');
    const schemaPath = path.join(__dirname, '..', 'sql', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, 'utf8');
      await pool.query(sql);
    }
    pgReady = true;
    console.log('PostgreSQL connected & GivNpass tables ready for pgAdmin 4');
  } catch (err) {
    pgReady = false;
    console.warn('PostgreSQL not connected (using local db.json):', err.message);
  }
}

async function syncStateToPg(data) {
  if (!pgReady || !pool) return;
  try {
    for (const u of data.users || []) {
      await pool.query(
        `INSERT INTO users (id, name, username, mobile, role, zone, areas, radius_km, interests, bio, wallet_credits, private_account, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9::jsonb,$10,$11,$12,$13,$14)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           zone = EXCLUDED.zone,
           bio = EXCLUDED.bio,
           wallet_credits = EXCLUDED.wallet_credits,
           private_account = EXCLUDED.private_account,
           status = EXCLUDED.status`,
        [
          u.id,
          u.name,
          u.username,
          u.mobile,
          u.role || 'user',
          u.zone || 'Jubilee Hills',
          JSON.stringify(u.areas || []),
          u.radiusKm || 3,
          JSON.stringify(u.interests || []),
          u.bio || '',
          u.walletCredits || 0,
          Boolean(u.privateAccount),
          u.status || 'active',
          u.createdAt || Date.now(),
        ],
      );
    }
    for (const s of data.signals || []) {
      await pool.query(
        `INSERT INTO signals (id, author_id, zone, category, title, body, like_count, moderation_status, expires_at, created_at, image_urls, video_url, media_type, media_items)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title, body = EXCLUDED.body,
           image_urls = EXCLUDED.image_urls, video_url = EXCLUDED.video_url,
           media_items = EXCLUDED.media_items, media_type = EXCLUDED.media_type, created_at = EXCLUDED.created_at,
           like_count = EXCLUDED.like_count,
           moderation_status = EXCLUDED.moderation_status,
           expires_at = EXCLUDED.expires_at`,
        [
          s.id,
          s.authorId,
          s.zone,
          s.category,
          s.title,
          s.body,
          s.likeCount || 0,
          s.moderationStatus || 'approved',
          s.expiresAt,
          s.createdAt,
          JSON.stringify(s.imageUrls || []),
          s.videoUrl || null,
          s.mediaType || 'text',
          JSON.stringify(s.mediaItems || []),
        ],
      );
    }
  } catch (err) {
    console.warn('PostgreSQL sync warning:', err.message);
  }
}

module.exports = { initPg, syncStateToPg };
