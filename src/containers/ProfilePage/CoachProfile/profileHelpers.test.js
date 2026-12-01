import {
  bookableSessions,
  firstSentence,
  isCoachProfile,
  newestFirst,
  pronounForms,
  reviewsOfCoach,
  splitBio,
} from './profileHelpers';

const listing = (attributes, id = 'l') => ({ id: { uuid: id }, attributes });

describe('pronounForms', () => {
  it('she/her and he/him as set, "they" for everything else or nothing', () => {
    expect(pronounForms('she-her')).toEqual({ select: 'she', possessive: 'her', object: 'her' });
    expect(pronounForms('he-him')).toEqual({ select: 'he', possessive: 'his', object: 'him' });
    ['they-them', 'she-they', 'he-they', 'other', undefined, null, ''].forEach(key =>
      expect(pronounForms(key)).toEqual({ select: 'they', possessive: 'their', object: 'them' })
    );
  });
});

describe('firstSentence', () => {
  it('is the first sentence of the first paragraph', () => {
    expect(
      firstSentence(
        'Twelve years in HR taught me who gets promoted. Now I help you.\n\nSecond paragraph.'
      )
    ).toBe('Twelve years in HR taught me who gets promoted.');
  });
  it('keeps a question or exclamation as the sentence end', () => {
    expect(firstSentence('Ready? Let us begin.')).toBe('Ready?');
  });
  it('uses a bio with no full stop as it is, when short', () => {
    expect(firstSentence('I coach people through career changes')).toBe(
      'I coach people through career changes'
    );
  });
  it('cuts a very long unpunctuated line at a word with an ellipsis', () => {
    const long = 'word '.repeat(100).trim();
    const out = firstSentence(long);
    expect(out.length).toBeLessThanOrEqual(221);
    expect(out.endsWith('…')).toBe(true);
    expect(out).not.toMatch(/wor…$/);
  });
  it('is null with no bio', () => {
    expect(firstSentence('')).toBeNull();
    expect(firstSentence(undefined)).toBeNull();
    expect(firstSentence('   \n\n  ')).toBeNull();
  });
});

describe('splitBio', () => {
  it('shows the first two paragraphs and keeps the rest back', () => {
    expect(splitBio('a\n\nb\n\nc\n\nd')).toEqual({ shown: ['a', 'b'], rest: ['c', 'd'] });
  });
  it('has nothing behind the toggle for a short bio', () => {
    expect(splitBio('a\n\nb')).toEqual({ shown: ['a', 'b'], rest: [] });
    expect(splitBio('')).toEqual({ shown: [], rest: [] });
  });
});

describe('bookableSessions: only a session you can book gets a card', () => {
  it('keeps published, calendar-enabled sessions only', () => {
    const ok = listing({ state: 'published', publicData: { calendarBookingEnabled: true } }, 'ok');
    const noCalendar = listing({ state: 'published', publicData: {} }, 'no-cal');
    const closed = listing(
      { state: 'closed', publicData: { calendarBookingEnabled: true } },
      'closed'
    );
    const draft = listing(
      { state: 'draft', publicData: { calendarBookingEnabled: true } },
      'draft'
    );
    const deleted = listing(
      { state: 'published', deleted: true, publicData: { calendarBookingEnabled: true } },
      'deleted'
    );
    expect(bookableSessions([ok, noCalendar, closed, draft, deleted]).map(l => l.id.uuid)).toEqual([
      'ok',
    ]);
  });
  it('is empty with none', () => {
    expect(bookableSessions([])).toEqual([]);
    expect(bookableSessions(undefined)).toEqual([]);
  });
});

describe('reviews', () => {
  const review = (type, createdAt) => ({ attributes: { type, createdAt } });
  it("keeps only clients' reviews of the coach", () => {
    const reviews = [review('ofProvider', '2026-10-01'), review('ofCustomer', '2026-10-02')];
    expect(reviewsOfCoach(reviews)).toHaveLength(1);
    expect(reviewsOfCoach(reviews)[0].attributes.type).toBe('ofProvider');
  });
  it('orders newest first', () => {
    const sorted = newestFirst([review('x', '2026-08-01'), review('x', '2026-10-01')]);
    expect(sorted.map(r => r.attributes.createdAt)).toEqual(['2026-10-01', '2026-08-01']);
  });
});

describe('isCoachProfile', () => {
  it('is true for the coach user type only', () => {
    const user = userType => ({ attributes: { profile: { publicData: { userType } } } });
    expect(isCoachProfile(user('coach'))).toBe(true);
    expect(isCoachProfile(user('client'))).toBe(false);
    expect(isCoachProfile(null)).toBe(false);
  });
});
