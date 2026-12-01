import {
  profileRoute,
  sessionRoute,
  hasReadableProfileLink,
  hasReadableSessionLink,
} from './slugLinks';

const user = (id, publicData) => ({ id: { uuid: id }, attributes: { profile: { publicData } } });
const listing = (id, title, publicData) => ({
  id: { uuid: id },
  attributes: { title, publicData },
});

describe('profileRoute', () => {
  it('is the readable address when the coach has a slug', () => {
    expect(profileRoute(user('u1', { coachSlug: 'maya-r' }))).toEqual({
      name: 'CoachProfilePage',
      params: { coachSlug: 'maya-r' },
    });
  });
  it('falls back to the id address without one', () => {
    expect(profileRoute(user('u1', {}))).toEqual({ name: 'ProfilePage', params: { id: 'u1' } });
    expect(profileRoute(user('u1', undefined))).toEqual({
      name: 'ProfilePage',
      params: { id: 'u1' },
    });
  });
});

describe('sessionRoute', () => {
  it('is the readable address when the session has both slugs', () => {
    expect(
      sessionRoute(
        listing('l1', 'Career clarity', { coachSlug: 'maya-r', sessionSlug: 'career-clarity' })
      )
    ).toEqual({
      name: 'CoachSessionPage',
      params: { coachSlug: 'maya-r', sessionSlug: 'career-clarity' },
    });
  });
  it('falls back to the id address when either is missing', () => {
    const expected = { name: 'ListingPage', params: { id: 'l1', slug: 'career-clarity' } };
    expect(sessionRoute(listing('l1', 'Career clarity', {}))).toEqual(expected);
    expect(
      sessionRoute(listing('l1', 'Career clarity', { sessionSlug: 'career-clarity' }))
    ).toEqual(expected);
  });
  it('knows whether the readable address exists', () => {
    expect(hasReadableProfileLink(user('u1', { coachSlug: 'x' }))).toBe(true);
    expect(hasReadableProfileLink(user('u1', {}))).toBe(false);
    expect(hasReadableSessionLink(listing('l1', 't', { coachSlug: 'a', sessionSlug: 'b' }))).toBe(
      true
    );
    expect(hasReadableSessionLink(listing('l1', 't', { coachSlug: 'a' }))).toBe(false);
  });
});
