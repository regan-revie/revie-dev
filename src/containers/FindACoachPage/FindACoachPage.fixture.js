import { types as sdkTypes } from '../../util/sdkLoader';
import { createListing, createUser } from '../../util/testData';

const { Money } = sdkTypes;

/**
 * Made-up coaches and sessions for the styleguide examples and the tests: the shapes the page gets
 * from the real listings query (a listing with its `author` attached), and what the server's details
 * call would say about them. No real person or price.
 */

const DAY = 24 * 60 * 60 * 1000;

const option = (key, label) => ({ option: key, label });

/** The slice of the marketplace configuration the page reads (field labels, categories). */
export const fixtureConfig = {
  marketplaceName: 'Revie',
  listing: {
    listingFields: [
      {
        key: 'identity',
        enumOptions: [
          option('parent', 'Parent'),
          option('single-parent', 'Single parent'),
          option('adhd', 'ADHD'),
          option('neurdivergent', 'Neurodivergent'),
          option('first-gen', 'First generation'),
          option('caregiver', 'Caregiver'),
          option('queer', 'LGBTQIA+'),
          option('chronically-ill', 'Chronic illness'),
          option('perimenopause', 'Perimenopause / menopause'),
          option('disabled', 'Disabled'),
          option('introvert', 'Introvert'),
        ],
      },
      {
        key: 'language',
        enumOptions: [
          option('english', 'English'),
          option('spanish', 'Spanish'),
          option('french', 'French'),
          option('portuguese', 'Portuguese'),
        ],
      },
      {
        key: 'coachlocation',
        enumOptions: [
          option('us', 'US'),
          option('uk', 'UK'),
          option('europe', 'Europe'),
          option('canada', 'Canada'),
          option('australia-nz', 'Australia & New Zealand'),
        ],
      },
      {
        key: 'communication_style',
        enumOptions: [
          option('direct', 'Direct'),
          option('empathetic', 'Empathetic'),
          option('analytical', 'Analytical'),
          option('motivational', 'Motivational'),
        ],
      },
    ],
  },
  user: {
    userFields: [
      {
        key: 'certifications',
        enumOptions: [
          option('pcc', 'ICF PCC'),
          option('acc', 'ICF ACC'),
          option('emcc', 'EMCC accredited'),
          option('cpcc', 'Co-Active coach (CPCC)'),
        ],
      },
    ],
  },
  categoryConfiguration: {
    key: 'categoryLevel1',
    categories: [
      { id: 'career', name: 'Career growth' },
      { id: 'wlb', name: 'Better work life balance' },
      { id: 'confidence', name: 'Speaking up / confidence' },
      { id: 'relationships', name: 'Improving relationships' },
      { id: 'parenthood', name: 'Parenthood' },
      { id: 'neurodivergence', name: 'Understanding neurodivergence' },
    ],
  },
};

const coachUser = (id, displayName, publicData, profileImage) => ({
  ...createUser(id, {
    profile: {
      displayName,
      abbreviatedName: displayName
        .split(' ')
        .map(p => p[0])
        .join(''),
      publicData: { userType: 'coach', coachSlug: id, ...publicData },
    },
  }),
  ...(profileImage ? { profileImage } : {}),
});

const variant = (minutes, dollars) => ({
  name: `${minutes} minutes`,
  bookingLengthInMinutes: minutes,
  priceInSubunits: dollars * 100,
});

const sessionOf = (id, author, title, category, variants, publicData = {}) => ({
  ...createListing(id, {
    title,
    state: 'published',
    price: new Money(variants[0].priceInSubunits, 'USD'),
    publicData: {
      calendarBookingEnabled: true,
      categoryLevel1: category,
      coachSlug: author.attributes.profile.publicData.coachSlug,
      sessionSlug: id,
      priceVariants: variants,
      ...publicData,
    },
  }),
  author,
});

/**
 * Four coaches in the order the design shows them. `photo` is an optional profile image entity (the
 * styleguide passes the drawn portrait). Sessions' traits are copied from the coach, as the server
 * does for real listings.
 */
export const buildFixture = ({ photo, now = Date.now() } = {}) => {
  const traitsOf = keys => ({ identity: keys });

  const maya = coachUser(
    'maya-r',
    'Maya R.',
    {
      coach_title: 'Career coach for women stepping into their next role.',
      certifications: ['pcc'],
    },
    photo
  );
  const leah = coachUser('leah-m', 'Leah M.', {
    coach_title: 'Helps people build work that fits a non-linear brain.',
    certifications: ['emcc'],
  });
  const dana = coachUser('dana-k', 'Dana K.', {
    coach_title: 'Ex-recruiter. Straight answers on what to do next.',
    certifications: ['acc'],
  });
  const priya = coachUser('priya-s', 'Priya S.', {
    coach_title: 'Coaches first-time managers through their first year.',
    certifications: ['cpcc'],
  });
  const sam = coachUser('sam-t', 'Sam T.', {
    coach_title: 'Relationship coach for the long haul.',
    certifications: ['acc'],
  });

  const mayaTraits = traitsOf([
    'single-parent',
    'parent',
    'adhd',
    'first-gen',
    'caregiver',
    'introvert',
  ]);
  const listings = [
    sessionOf(
      'maya-career-move',
      maya,
      'Get clear on your next career move, then make it.',
      'career',
      [variant(30, 60), variant(60, 110)],
      {
        ...mayaTraits,
        language: ['english', 'spanish'],
        coachlocation: 'uk',
        communication_style: ['direct'],
      }
    ),
    sessionOf(
      'maya-raise',
      maya,
      'Ask for the raise, and actually get it.',
      'career',
      [variant(60, 110)],
      {
        ...mayaTraits,
        language: ['english', 'spanish'],
        coachlocation: 'uk',
        communication_style: ['direct'],
      }
    ),
    sessionOf(
      'maya-say-no',
      maya,
      'Say no at work, without the guilt.',
      'confidence',
      [variant(60, 90)],
      {
        ...mayaTraits,
        language: ['english', 'spanish'],
        coachlocation: 'uk',
        communication_style: ['direct'],
      }
    ),
    sessionOf(
      'leah-portfolio',
      leah,
      'Build a portfolio career, without burning out.',
      'career',
      [variant(60, 100)],
      {
        ...traitsOf(['adhd', 'first-gen']),
        language: ['english'],
        coachlocation: 'us',
        communication_style: ['empathetic'],
      }
    ),
    sessionOf(
      'dana-job-or-industry',
      dana,
      'Work out if it’s the job or the industry.',
      'career',
      [variant(45, 55)],
      {
        ...traitsOf(['neurdivergent', 'adhd', 'queer']),
        language: ['english', 'french'],
        coachlocation: 'canada',
        communication_style: ['analytical'],
      }
    ),
    sessionOf(
      'dana-interviews',
      dana,
      'Walk into the interview, and own the room.',
      'confidence',
      [variant(60, 80)],
      {
        ...traitsOf(['neurdivergent', 'adhd', 'queer']),
        language: ['english', 'french'],
        coachlocation: 'canada',
        communication_style: ['analytical'],
      }
    ),
    sessionOf(
      'priya-90-days',
      priya,
      'Walk into your first 90 days as a manager, with a plan.',
      'career',
      [variant(60, 120)],
      {
        ...traitsOf(['adhd', 'caregiver']),
        language: ['english'],
        coachlocation: 'us',
        communication_style: ['motivational'],
      }
    ),
    sessionOf(
      'sam-repair',
      sam,
      'Repair the conversation, and the trust.',
      'relationships',
      [variant(60, 130)],
      {
        ...traitsOf(['perimenopause']),
        language: ['english'],
        coachlocation: 'europe',
        communication_style: ['empathetic'],
      }
    ),
  ];

  // What the server's details call says: dates are in the future, relative to `now`.
  const nextAvailable = {
    'maya-career-move': now + 3 * DAY,
    'maya-raise': now + 6 * DAY,
    'maya-say-no': now + 2 * DAY,
    'leah-portfolio': now + 9 * DAY,
    'dana-job-or-industry': now + 4 * DAY,
    'dana-interviews': null,
    'priya-90-days': now + 1 * DAY,
    'sam-repair': now + 12 * DAY,
  };
  const ratings = {
    'maya-r': [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4], // 12 reviews, 4.9
    'leah-m': [], // new to Revie
    'dana-k': [5, 5, 5, 5], // 4 reviews, 5.0
    'priya-s': [5, 4], // 2 reviews: a count, no score
    'sam-t': [4, 5, 5],
  };

  return { listings, nextAvailable, ratings, details: { nextAvailable, ratings }, now };
};
