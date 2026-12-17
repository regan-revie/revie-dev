import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import useCoachDetails, { requestsFor, IDS_PER_REQUEST } from './useCoachDetails';

jest.mock('../../util/api', () => ({ findACoachDetails: jest.fn() }));
const { findACoachDetails } = require('../../util/api');

const ids = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

describe('requestsFor()', () => {
  it('is one request when everything fits', () => {
    expect(requestsFor(ids('s', 81), ids('c', 60))).toEqual([
      { sessionIds: ids('s', 81), coachIds: ids('c', 60) },
    ]);
  });

  it('splits past 100 sessions, so none are dropped, and keeps every coach once', () => {
    const requests = requestsFor(ids('s', 230), ids('c', 130));
    expect(requests).toHaveLength(3);
    requests.forEach(r => {
      expect(r.sessionIds.length).toBeLessThanOrEqual(IDS_PER_REQUEST);
      expect(r.coachIds.length).toBeLessThanOrEqual(IDS_PER_REQUEST);
    });
    expect(requests.flatMap(r => r.sessionIds)).toEqual(ids('s', 230));
    expect(requests.flatMap(r => r.coachIds)).toEqual(ids('c', 130));
  });

  it('is nothing for nothing', () => {
    expect(requestsFor([], [])).toEqual([]);
  });
});

describe('useCoachDetails()', () => {
  const Probe = ({ sessions, coaches }) => {
    const details = useCoachDetails(sessions, coaches);
    return <output data-testid="out">{JSON.stringify(details)}</output>;
  };

  beforeEach(() => {
    findACoachDetails.mockImplementation(async ({ sessionIds, coachIds }) => ({
      nextAvailable: Object.fromEntries(sessionIds.map(id => [id, 1])),
      ratings: Object.fromEntries(coachIds.map(id => [id, [5]])),
    }));
  });

  it('merges the answers of several requests', async () => {
    render(<Probe sessions={ids('s', 150)} coaches={ids('c', 20)} />);
    await waitFor(() => expect(screen.getByTestId('out').textContent).not.toBe('null'));
    const details = JSON.parse(screen.getByTestId('out').textContent);
    expect(findACoachDetails).toHaveBeenCalledTimes(2);
    expect(Object.keys(details.nextAvailable)).toHaveLength(150);
    expect(Object.keys(details.ratings)).toHaveLength(20);
  });

  it('counts as failed, with nothing guessed, when one request fails', async () => {
    findACoachDetails.mockImplementationOnce(async () => {
      throw new Error('network');
    });
    render(<Probe sessions={ids('s', 150)} coaches={ids('c', 20)} />);
    await waitFor(() => expect(screen.getByTestId('out').textContent).not.toBe('null'));
    expect(JSON.parse(screen.getByTestId('out').textContent)).toMatchObject({
      nextAvailable: {},
      ratings: {},
      failed: true,
    });
  });
});
