/**
 * Where coach and session slugs are kept: the same Postgres as the Nylas bookings and the promo codes.
 *
 *   coach_slugs    one row per slug a coach has ever had, one of them current (a rename adds a row,
 *                  never replaces one: an old link keeps working, as a redirect, for good)
 *   session_slugs  the same for each session (listing), unique per coach
 *
 * Why a database and not only the `coachSlug` / `sessionSlug` the server also writes onto the coach
 * and the listing: those are for building links on the page. The database is what answers "whose is
 * /coach/maya-r?" and "what did this used to be called?", and it is the only thing that can refuse
 * two coaches the same slug. A coach cannot edit a slug: nothing here is reachable from the browser
 * except reading.
 *
 * The same interface is implemented in memory (memoryStore.js) so the logic is tested without a
 * database, and so the backfill's dry run can plan against the real data without writing to it.
 */

const db = require('../nylas/db');

const initSchema = async () => {
  if (!db.isAvailable()) return false;
  await db.query(`
    CREATE TABLE IF NOT EXISTS coach_slugs (
      slug        text PRIMARY KEY,
      user_id     text NOT NULL,
      is_current  boolean NOT NULL DEFAULT false,
      created_at  timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS coach_slugs_one_current ON coach_slugs (user_id) WHERE is_current`
  );
  await db.query(`CREATE INDEX IF NOT EXISTS coach_slugs_user_idx ON coach_slugs (user_id)`);
  await db.query(`
    CREATE TABLE IF NOT EXISTS session_slugs (
      coach_user_id text NOT NULL,
      slug          text NOT NULL,
      listing_id    text NOT NULL,
      is_current    boolean NOT NULL DEFAULT false,
      created_at    timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (coach_user_id, slug)
    )
  `);
  await db.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS session_slugs_one_current ON session_slugs (listing_id) WHERE is_current`
  );
  await db.query(
    `CREATE INDEX IF NOT EXISTS session_slugs_listing_idx ON session_slugs (listing_id)`
  );
  return true;
};

const isAvailable = () => db.isAvailable();

// ---------- coaches ----------

/** The slug a coach goes by now, or null. */
const getCurrentCoachSlug = async userId => {
  const { rows } = await db.query(
    `SELECT slug FROM coach_slugs WHERE user_id = $1 AND is_current`,
    [userId]
  );
  return rows[0] ? rows[0].slug : null;
};

/** Every slug a coach has had, current or not. */
const coachSlugsOfUser = async userId => {
  const { rows } = await db.query(`SELECT slug FROM coach_slugs WHERE user_id = $1`, [userId]);
  return rows.map(r => r.slug);
};

/** The user who owns a slug (current or old), or null. */
const coachSlugOwner = async slug => {
  const { rows } = await db.query(`SELECT user_id FROM coach_slugs WHERE slug = $1`, [slug]);
  return rows[0] ? rows[0].user_id : null;
};

/**
 * Give `slug` to `userId` and make it their current one. Returns false when someone else got the slug
 * first (two coaches saved at the same moment), so the caller picks the next free one.
 */
const claimCoachSlug = async (userId, slug) => {
  const client = await db.getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO coach_slugs (slug, user_id) VALUES ($1, $2) ON CONFLICT (slug) DO NOTHING`,
      [slug, userId]
    );
    const { rows } = await client.query(`SELECT user_id FROM coach_slugs WHERE slug = $1`, [slug]);
    if (!rows[0] || rows[0].user_id !== userId) {
      await client.query('ROLLBACK');
      return false;
    }
    await client.query(
      `UPDATE coach_slugs SET is_current = false WHERE user_id = $1 AND is_current AND slug <> $2`,
      [userId, slug]
    );
    await client.query(`UPDATE coach_slugs SET is_current = true WHERE slug = $1`, [slug]);
    await client.query('COMMIT');
    return true;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => null);
    throw e;
  } finally {
    client.release();
  }
};

// ---------- sessions ----------

const getCurrentSessionSlug = async listingId => {
  const { rows } = await db.query(
    `SELECT slug FROM session_slugs WHERE listing_id = $1 AND is_current`,
    [listingId]
  );
  return rows[0] ? rows[0].slug : null;
};

const sessionSlugsOfListing = async listingId => {
  const { rows } = await db.query(`SELECT slug FROM session_slugs WHERE listing_id = $1`, [
    listingId,
  ]);
  return rows.map(r => r.slug);
};

/** The listing that owns a coach's session slug (current or old), or null. */
const sessionSlugOwner = async (coachUserId, slug) => {
  const { rows } = await db.query(
    `SELECT listing_id FROM session_slugs WHERE coach_user_id = $1 AND slug = $2`,
    [coachUserId, slug]
  );
  return rows[0] ? rows[0].listing_id : null;
};

const claimSessionSlug = async (coachUserId, listingId, slug) => {
  const client = await db.getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO session_slugs (coach_user_id, slug, listing_id) VALUES ($1, $2, $3)
         ON CONFLICT (coach_user_id, slug) DO NOTHING`,
      [coachUserId, slug, listingId]
    );
    const { rows } = await client.query(
      `SELECT listing_id FROM session_slugs WHERE coach_user_id = $1 AND slug = $2`,
      [coachUserId, slug]
    );
    if (!rows[0] || rows[0].listing_id !== listingId) {
      await client.query('ROLLBACK');
      return false;
    }
    await client.query(
      `UPDATE session_slugs SET is_current = false
         WHERE listing_id = $1 AND is_current AND NOT (coach_user_id = $2 AND slug = $3)`,
      [listingId, coachUserId, slug]
    );
    await client.query(
      `UPDATE session_slugs SET is_current = true WHERE coach_user_id = $1 AND slug = $2`,
      [coachUserId, slug]
    );
    await client.query('COMMIT');
    return true;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => null);
    throw e;
  } finally {
    client.release();
  }
};

// ---------- reading, for the pages and the redirects ----------

/** `{userId, slug}` for the coach a slug (current or old) belongs to, with their current slug. */
const findCoachBySlug = async slug => {
  const { rows } = await db.query(
    `SELECT o.user_id, c.slug AS current_slug
       FROM coach_slugs o JOIN coach_slugs c ON c.user_id = o.user_id AND c.is_current
      WHERE o.slug = $1`,
    [slug]
  );
  return rows[0] ? { userId: rows[0].user_id, currentSlug: rows[0].current_slug } : null;
};

const findCoachByUserId = async userId => {
  const slug = await getCurrentCoachSlug(userId);
  return slug ? { userId, currentSlug: slug } : null;
};

/** The session a coach slug (current or old) and session slug (current or old) point at. */
const findSessionBySlugs = async (coachSlug, sessionSlug) => {
  const coach = await findCoachBySlug(coachSlug);
  if (!coach) return null;
  const { rows } = await db.query(
    `SELECT o.listing_id, c.slug AS current_slug
       FROM session_slugs o JOIN session_slugs c ON c.listing_id = o.listing_id AND c.is_current
      WHERE o.coach_user_id = $1 AND o.slug = $2`,
    [coach.userId, sessionSlug]
  );
  return rows[0]
    ? {
        userId: coach.userId,
        listingId: rows[0].listing_id,
        coachSlug: coach.currentSlug,
        sessionSlug: rows[0].current_slug,
      }
    : null;
};

const findSessionByListingId = async listingId => {
  const { rows } = await db.query(
    `SELECT s.coach_user_id, s.slug AS session_slug, c.slug AS coach_slug
       FROM session_slugs s JOIN coach_slugs c ON c.user_id = s.coach_user_id AND c.is_current
      WHERE s.listing_id = $1 AND s.is_current`,
    [listingId]
  );
  return rows[0]
    ? {
        userId: rows[0].coach_user_id,
        listingId,
        coachSlug: rows[0].coach_slug,
        sessionSlug: rows[0].session_slug,
      }
    : null;
};

module.exports = {
  initSchema,
  isAvailable,
  getCurrentCoachSlug,
  coachSlugsOfUser,
  coachSlugOwner,
  claimCoachSlug,
  getCurrentSessionSlug,
  sessionSlugsOfListing,
  sessionSlugOwner,
  claimSessionSlug,
  findCoachBySlug,
  findCoachByUserId,
  findSessionBySlugs,
  findSessionByListingId,
};
