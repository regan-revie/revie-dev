jest.mock('../../api-util/sdk', () => ({
  createCookieTokenStore: jest.fn(() => ({})),
  getSdk: jest.fn(),
}));

const sdkUtil = require('../../api-util/sdk');
const rootRedirect = require('./rootRedirect');

const { rootDestinationPath } = rootRedirect;

const user = ({ userType, calendar = false, stripe = false, reconnect = false } = {}) => ({
  attributes: {
    stripeConnected: stripe,
    profile: {
      publicData: { userType, ...(calendar ? { calendarConnected: true } : {}) },
      privateData: reconnect ? { calendarStatus: 'reconnect_needed' } : {},
    },
  },
});

describe('rootDestinationPath: where the root sends each kind of person', () => {
  it('sends a visitor and a client to Find a coach', () => {
    expect(rootDestinationPath(null)).toBe('/s');
    expect(rootDestinationPath(user({ userType: 'client' }))).toBe('/s');
    expect(rootDestinationPath(user({ userType: 'client', calendar: true, stripe: true }))).toBe(
      '/s'
    );
  });

  it('sends a finished coach to her sessions', () => {
    expect(rootDestinationPath(user({ userType: 'coach', calendar: true, stripe: true }))).toBe(
      '/listings'
    );
  });

  it('sends a coach with setup unfinished to the step that is missing', () => {
    expect(rootDestinationPath(user({ userType: 'coach' }))).toBe('/account/calendar');
    expect(rootDestinationPath(user({ userType: 'coach', stripe: true }))).toBe(
      '/account/calendar'
    );
    expect(
      rootDestinationPath(
        user({ userType: 'coach', calendar: true, stripe: true, reconnect: true })
      )
    ).toBe('/account/calendar');
    expect(rootDestinationPath(user({ userType: 'coach', calendar: true }))).toBe(
      '/account/payments'
    );
  });
});

describe('the root request', () => {
  const run = async ({ authInfo, currentUser, fail }) => {
    sdkUtil.getSdk.mockReturnValue({
      authInfo: async () => {
        if (fail) throw new Error('down');
        return authInfo;
      },
      currentUser: { show: async () => ({ data: { data: currentUser } }) },
    });
    const res = { set: jest.fn(), redirect: jest.fn() };
    const next = jest.fn();
    await rootRedirect({}, res, next);
    return { res, next };
  };

  it('redirects a visitor to /s', async () => {
    const { res } = await run({ authInfo: { isAnonymous: true } });
    expect(res.redirect).toHaveBeenCalledWith(302, '/s');
  });

  it('redirects a visitor with no session at all to /s', async () => {
    const { res } = await run({ authInfo: undefined });
    expect(res.redirect).toHaveBeenCalledWith(302, '/s');
  });

  it('redirects a logged-in client to /s and a finished coach to /listings', async () => {
    const client = await run({
      authInfo: { isAnonymous: false },
      currentUser: user({ userType: 'client' }),
    });
    expect(client.res.redirect).toHaveBeenCalledWith(302, '/s');
    const coach = await run({
      authInfo: { isAnonymous: false },
      currentUser: user({ userType: 'coach', calendar: true, stripe: true }),
    });
    expect(coach.res.redirect).toHaveBeenCalledWith(302, '/listings');
  });

  it('is never cached: the answer depends on who asks', async () => {
    const { res } = await run({ authInfo: { isAnonymous: true } });
    expect(res.set).toHaveBeenCalledWith('Cache-Control', expect.stringContaining('no-store'));
  });

  it('falls through to normal rendering when Sharetribe cannot be reached', async () => {
    const { res, next } = await run({ fail: true });
    expect(res.redirect).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalled();
  });
});
