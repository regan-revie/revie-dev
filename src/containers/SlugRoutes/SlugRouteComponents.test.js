import React from 'react';
import '@testing-library/jest-dom';

import {
  renderWithProviders as render,
  getRouteConfiguration,
  getHostedConfiguration,
  testingLibrary,
} from '../../util/testHelpers';

import { CoachProfileRoute, CoachSessionRoute } from './SlugRouteComponents';

const { screen } = testingLibrary;
const routeConfiguration = getRouteConfiguration(getHostedConfiguration().layout);

const Page = ({ params }) => <div data-testid="page">{JSON.stringify(params)}</div>;

describe('CoachProfileRoute', () => {
  it('renders the profile page with the coach id the slug stands for', () => {
    render(<CoachProfileRoute Page={Page} params={{ coachSlug: 'maya-r' }} />, {
      routeConfiguration,
      initialState: {
        slugs: { coach: { 'maya-r': { userId: 'u1', coachSlug: 'maya-r' } }, session: {} },
      },
    });
    expect(JSON.parse(screen.getByTestId('page').textContent)).toEqual({
      coachSlug: 'maya-r',
      id: 'u1',
    });
  });

  it('renders nothing while the slug is being looked up', () => {
    render(<CoachProfileRoute Page={Page} params={{ coachSlug: 'maya-r' }} />, {
      routeConfiguration,
    });
    expect(screen.queryByTestId('page')).not.toBeInTheDocument();
  });

  it('shows the not-found page for a slug nobody has (and tells the server to answer 404)', () => {
    const staticContext = {};
    render(
      <CoachProfileRoute
        Page={Page}
        params={{ coachSlug: 'nobody' }}
        staticContext={staticContext}
      />,
      {
        routeConfiguration,
        initialState: { slugs: { coach: { nobody: null }, session: {} } },
      }
    );
    expect(screen.queryByTestId('page')).not.toBeInTheDocument();
    expect(staticContext.notfound).toBe(true);
  });
});

describe('CoachSessionRoute', () => {
  it('renders the session page with the listing id and the slug the page expects', () => {
    render(
      <CoachSessionRoute Page={Page} params={{ coachSlug: 'maya-r', sessionSlug: 'career' }} />,
      {
        routeConfiguration,
        initialState: {
          slugs: {
            coach: {},
            session: {
              'maya-r/career': {
                userId: 'u1',
                listingId: 'l1',
                coachSlug: 'maya-r',
                sessionSlug: 'career',
              },
            },
          },
        },
      }
    );
    expect(JSON.parse(screen.getByTestId('page').textContent)).toEqual({
      coachSlug: 'maya-r',
      sessionSlug: 'career',
      id: 'l1',
      slug: 'career',
    });
  });
});
