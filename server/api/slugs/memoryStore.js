/**
 * The slug store held in memory, with the same functions as store.js.
 *
 * Two uses: tests (no database), and the backfill's dry run, where it sits on top of the real store
 * (`base`): reads see what is really in the database plus what this run has "claimed" so far, writes
 * stay in memory. That way two new coaches called Maya R. in one dry run are shown as maya-r and
 * maya-r-2, exactly as --apply would give them, without anything being written.
 */

const createMemoryStore = (base = null) => {
  const coachRows = []; // {slug, userId, isCurrent}
  const sessionRows = []; // {coachUserId, slug, listingId, isCurrent}

  const coachOf = userId => coachRows.filter(r => r.userId === userId);
  const sessionOf = listingId => sessionRows.filter(r => r.listingId === listingId);

  const store = {
    async getCurrentCoachSlug(userId) {
      const own = coachOf(userId);
      if (own.length > 0) {
        const current = own.find(r => r.isCurrent);
        if (current) return current.slug;
      }
      return base ? base.getCurrentCoachSlug(userId) : null;
    },
    async coachSlugsOfUser(userId) {
      const baseSlugs = base ? await base.coachSlugsOfUser(userId) : [];
      return [...new Set([...baseSlugs, ...coachOf(userId).map(r => r.slug)])];
    },
    async coachSlugOwner(slug) {
      const own = coachRows.find(r => r.slug === slug);
      if (own) return own.userId;
      return base ? base.coachSlugOwner(slug) : null;
    },
    async claimCoachSlug(userId, slug) {
      const owner = await store.coachSlugOwner(slug);
      if (owner && owner !== userId) return false;
      coachRows.forEach(r => {
        if (r.userId === userId) r.isCurrent = false;
      });
      const existing = coachRows.find(r => r.slug === slug);
      if (existing) existing.isCurrent = true;
      else coachRows.push({ slug, userId, isCurrent: true });
      return true;
    },

    async getCurrentSessionSlug(listingId) {
      const current = sessionOf(listingId).find(r => r.isCurrent);
      if (current) return current.slug;
      return base ? base.getCurrentSessionSlug(listingId) : null;
    },
    async sessionSlugsOfListing(listingId) {
      const baseSlugs = base ? await base.sessionSlugsOfListing(listingId) : [];
      return [...new Set([...baseSlugs, ...sessionOf(listingId).map(r => r.slug)])];
    },
    async sessionSlugOwner(coachUserId, slug) {
      const own = sessionRows.find(r => r.coachUserId === coachUserId && r.slug === slug);
      if (own) return own.listingId;
      return base ? base.sessionSlugOwner(coachUserId, slug) : null;
    },
    async claimSessionSlug(coachUserId, listingId, slug) {
      const owner = await store.sessionSlugOwner(coachUserId, slug);
      if (owner && owner !== listingId) return false;
      sessionRows.forEach(r => {
        if (r.listingId === listingId) r.isCurrent = false;
      });
      const existing = sessionRows.find(r => r.coachUserId === coachUserId && r.slug === slug);
      if (existing) existing.isCurrent = true;
      else sessionRows.push({ coachUserId, slug, listingId, isCurrent: true });
      return true;
    },

    // Reading for the pages and the redirects (memory only: not used with a base).
    async findCoachBySlug(slug) {
      const row = coachRows.find(r => r.slug === slug);
      if (!row) return null;
      return { userId: row.userId, currentSlug: coachOf(row.userId).find(r => r.isCurrent)?.slug };
    },
    async findCoachByUserId(userId) {
      const current = coachOf(userId).find(r => r.isCurrent);
      return current ? { userId, currentSlug: current.slug } : null;
    },
    async findSessionBySlugs(coachSlug, sessionSlug) {
      const coach = await store.findCoachBySlug(coachSlug);
      if (!coach) return null;
      const row = sessionRows.find(r => r.coachUserId === coach.userId && r.slug === sessionSlug);
      if (!row) return null;
      const current = sessionOf(row.listingId).find(r => r.isCurrent);
      return {
        userId: coach.userId,
        listingId: row.listingId,
        coachSlug: coach.currentSlug,
        sessionSlug: current.slug,
      };
    },
    async findSessionByListingId(listingId) {
      const current = sessionOf(listingId).find(r => r.isCurrent);
      if (!current) return null;
      const coach = await store.findCoachByUserId(current.coachUserId);
      return coach
        ? {
            userId: current.coachUserId,
            listingId,
            coachSlug: coach.currentSlug,
            sessionSlug: current.slug,
          }
        : null;
    },
  };
  return store;
};

module.exports = { createMemoryStore };
