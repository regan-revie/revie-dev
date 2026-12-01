const {
  toAscii,
  coachSlugBase,
  sessionSlugBase,
  isVariantOf,
  firstFreeSlug,
  MAX_SESSION_SLUG_LENGTH,
} = require('./slugify');

describe('coachSlugBase: first name and last initial', () => {
  it('makes maya-r from Maya R. and from Maya Roberts', () => {
    expect(coachSlugBase('Maya', 'R.')).toBe('maya-r');
    expect(coachSlugBase('Maya', 'Roberts')).toBe('maya-r');
  });

  it('is lowercase with accents taken off', () => {
    expect(coachSlugBase('Zoë', 'Élan')).toBe('zoe-e');
    expect(coachSlugBase('Åsa', 'Öberg')).toBe('asa-o');
    expect(coachSlugBase('José', 'Ñandú')).toBe('jose-n');
    expect(coachSlugBase('Søren', 'Łukasz')).toBe('soren-l');
    expect(coachSlugBase('Straße', 'Weiß')).toBe('strasse-w');
  });

  it('turns apostrophes, hyphens and spaces in the first name into one hyphen, and uses only its first word', () => {
    expect(coachSlugBase("D'Angelo", 'Price')).toBe('d-angelo-p');
    expect(coachSlugBase('Anne-Marie', 'Cole')).toBe('anne-marie-c');
    expect(coachSlugBase('Mary Jane', 'Cole')).toBe('mary-c');
  });

  it('is the first name alone with no last name', () => {
    expect(coachSlugBase('Maya', '')).toBe('maya');
    expect(coachSlugBase('Maya', undefined)).toBe('maya');
    expect(coachSlugBase('Maya', '   ')).toBe('maya');
  });

  it('is empty when there is nothing usable, so the caller can fall back', () => {
    expect(coachSlugBase('', '')).toBe('');
    expect(coachSlugBase('李', '雷')).toBe('');
    expect(coachSlugBase('😀', null)).toBe('');
  });

  it('never puts anything but a-z, 0-9 and hyphens in a slug', () => {
    expect(coachSlugBase("O'Neil <script>", 'x/y')).toMatch(/^[a-z0-9-]+$/);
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
