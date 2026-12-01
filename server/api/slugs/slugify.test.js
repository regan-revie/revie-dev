const {
  toAscii,
  coachSlugBase,
  sessionSlugBase,
  isVariantOf,
  firstFreeSlug,
  MAX_SESSION_SLUG_LENGTH,
  MAX_COACH_SLUG_LENGTH,
} = require('./slugify');

describe('coachSlugBase: first name and last initial (no display name)', () => {
  it('makes maya-r from Maya R. and from Maya Roberts', () => {
    expect(coachSlugBase({ firstName: 'Maya', lastName: 'R.' })).toBe('maya-r');
    expect(coachSlugBase({ firstName: 'Maya', lastName: 'Roberts' })).toBe('maya-r');
  });

  it('is lowercase with accents taken off', () => {
    expect(coachSlugBase({ firstName: 'Zoë', lastName: 'Élan' })).toBe('zoe-e');
    expect(coachSlugBase({ firstName: 'Åsa', lastName: 'Öberg' })).toBe('asa-o');
    expect(coachSlugBase({ firstName: 'José', lastName: 'Ñandú' })).toBe('jose-n');
    expect(coachSlugBase({ firstName: 'Søren', lastName: 'Łukasz' })).toBe('soren-l');
    expect(coachSlugBase({ firstName: 'Straße', lastName: 'Weiß' })).toBe('strasse-w');
  });

  it('turns apostrophes, hyphens and spaces in the first name into one hyphen, and uses only its first word', () => {
    expect(coachSlugBase({ firstName: "D'Angelo", lastName: 'Price' })).toBe('d-angelo-p');
    expect(coachSlugBase({ firstName: 'Anne-Marie', lastName: 'Cole' })).toBe('anne-marie-c');
    expect(coachSlugBase({ firstName: 'Mary Jane', lastName: 'Cole' })).toBe('mary-c');
  });

  it('is the first name alone with no last name', () => {
    expect(coachSlugBase({ firstName: 'Maya', lastName: '' })).toBe('maya');
    expect(coachSlugBase({ firstName: 'Maya', lastName: undefined })).toBe('maya');
    expect(coachSlugBase({ firstName: 'Maya', lastName: '   ' })).toBe('maya');
  });

  it('is empty when there is nothing usable, so the caller can fall back', () => {
    expect(coachSlugBase({ firstName: '', lastName: '' })).toBe('');
    expect(coachSlugBase({ firstName: '李', lastName: '雷' })).toBe('');
    expect(coachSlugBase({ firstName: '😀', lastName: null })).toBe('');
  });

  it('never puts anything but a-z, 0-9 and hyphens in a slug', () => {
    expect(coachSlugBase({ firstName: "O'Neil <script>", lastName: 'x/y' })).toMatch(
      /^[a-z0-9-]+$/
    );
  });
});

describe('coachSlugBase: the public display name comes first', () => {
  it('uses the display name as written', () => {
    expect(coachSlugBase({ displayName: 'Dev', firstName: 'Devika', lastName: 'Bose' })).toBe(
      'dev'
    );
    expect(coachSlugBase({ displayName: 'Julia S.' })).toBe('julia-s');
    expect(coachSlugBase({ displayName: 'Maya R.', firstName: 'Maya', lastName: 'Roberts' })).toBe(
      'maya-r'
    );
  });

  it('strips accents and punctuation from it', () => {
    expect(coachSlugBase({ displayName: 'Zoë Élan' })).toBe('zoe-elan');
    expect(coachSlugBase({ displayName: "  D'Angelo  Price! " })).toBe('d-angelo-price');
  });

  it('falls back to first name + last initial when there is no display name or no usable letter in it', () => {
    expect(coachSlugBase({ firstName: 'Maya', lastName: 'Roberts' })).toBe('maya-r');
    expect(coachSlugBase({ displayName: '', firstName: 'Maya', lastName: 'Roberts' })).toBe(
      'maya-r'
    );
    expect(coachSlugBase({ displayName: null, firstName: 'Maya', lastName: 'Roberts' })).toBe(
      'maya-r'
    );
    expect(coachSlugBase({ displayName: '李 ☆', firstName: 'Maya', lastName: 'Roberts' })).toBe(
      'maya-r'
    );
  });

  it('is empty when nothing is usable, and never longer than the limit', () => {
    expect(coachSlugBase({})).toBe('');
    expect(coachSlugBase()).toBe('');
    const long = coachSlugBase({ displayName: 'Word '.repeat(40) });
    expect(long.length).toBeLessThanOrEqual(MAX_COACH_SLUG_LENGTH);
    expect(long).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe('sessionSlugBase: from the title', () => {
  it('lowercases, strips accents and punctuation', () => {
    expect(sessionSlugBase('Get clear on your next career move, then make it.')).toBe(
      'get-clear-on-your-next-career-move-then-make-it'
    );
    expect(sessionSlugBase('Café résumé: ¿qué sigue?')).toBe('cafe-resume-que-sigue');
  });

  it('collapses runs of separators and trims them', () => {
    expect(sessionSlugBase('  --Hello   ,,  world!! ')).toBe('hello-world');
  });

  it('is cut at a word boundary, never over the limit', () => {
    const slug = sessionSlugBase('word '.repeat(40));
    expect(slug.length).toBeLessThanOrEqual(MAX_SESSION_SLUG_LENGTH);
    expect(slug).toMatch(/^(word-)*word$/);
  });

  it('is empty for a title with no letters or digits', () => {
    expect(sessionSlugBase('!!!')).toBe('');
    expect(sessionSlugBase(undefined)).toBe('');
  });
});

describe('toAscii', () => {
  it('handles a missing value', () => {
    expect(toAscii(undefined)).toBe('');
  });
});

describe('isVariantOf: still the right slug after a clash pushed it to a number', () => {
  it('matches the base and base-N, nothing else', () => {
    expect(isVariantOf('maya-r', 'maya-r')).toBe(true);
    expect(isVariantOf('maya-r-2', 'maya-r')).toBe(true);
    expect(isVariantOf('maya-r-12', 'maya-r')).toBe(true);
    expect(isVariantOf('maya-r-two', 'maya-r')).toBe(false);
    expect(isVariantOf('maya-rs', 'maya-r')).toBe(false);
    expect(isVariantOf('maya', 'maya-r')).toBe(false);
    expect(isVariantOf('', 'maya-r')).toBe(false);
  });
});

describe('firstFreeSlug: clashes get -2, -3', () => {
  it('is the base when free', async () => {
    expect(await firstFreeSlug('maya-r', async () => false)).toBe('maya-r');
  });
  it('counts up from 2 past the ones taken', async () => {
    const taken = new Set(['maya-r', 'maya-r-2']);
    expect(await firstFreeSlug('maya-r', async s => taken.has(s))).toBe('maya-r-3');
  });
});
