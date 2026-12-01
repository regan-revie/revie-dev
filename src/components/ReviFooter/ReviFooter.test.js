import React from 'react';
import '@testing-library/jest-dom';

import {
  renderWithProviders as render,
  testingLibrary,
  getRouteConfiguration,
  getHostedConfiguration,
} from '../../util/testHelpers';

import enMessages from '../../translations/en.json';
import ReviFooter, { FOOTER_LINKS, SOCIAL_LINKS, CONTACT_EMAIL } from './ReviFooter';
import FooterContainer from '../../containers/FooterContainer/FooterContainer';

const { screen, within } = testingLibrary;

const hostedConfig = getHostedConfiguration();
const routeConfiguration = getRouteConfiguration(hostedConfig.layout);
const renderIt = ui =>
  render(ui, { config: hostedConfig, routeConfiguration, messages: enMessages });

describe('ReviFooter', () => {
  it('has the links, the contact line, the social icons and the legal line', () => {
    renderIt(<ReviFooter />);
    const footer = screen.getByTestId('revie-footer');

    expect(within(footer).getByRole('link', { name: 'Find a coach' })).toHaveAttribute(
      'href',
      '/s'
    );
    expect(within(footer).getByRole('link', { name: 'About' })).toHaveAttribute(
      'href',
      FOOTER_LINKS.about
    );
    expect(within(footer).getByRole('link', { name: 'Blog' })).toHaveAttribute(
      'href',
      FOOTER_LINKS.blog
    );
    expect(within(footer).getByRole('link', { name: 'For coaches' })).toHaveAttribute(
      'href',
      FOOTER_LINKS.coaches
    );

    expect(within(footer).getByText('Questions?')).toBeInTheDocument();
    expect(within(footer).getByRole('link', { name: CONTACT_EMAIL })).toHaveAttribute(
      'href',
      `mailto:${CONTACT_EMAIL}`
    );

    expect(within(footer).getByRole('link', { name: 'Revie on Instagram' })).toHaveAttribute(
      'href',
      SOCIAL_LINKS.instagram
    );
    expect(within(footer).getByRole('link', { name: 'Revie on LinkedIn' })).toHaveAttribute(
      'href',
      SOCIAL_LINKS.linkedin
    );

    expect(within(footer).getByRole('link', { name: 'Terms' })).toHaveAttribute(
      'href',
      '/terms-of-service'
    );
    expect(within(footer).getByRole('link', { name: 'Privacy' })).toHaveAttribute(
      'href',
      '/privacy-policy'
    );
    expect(within(footer).getByText(`© ${new Date().getFullYear()} Revie`)).toBeInTheDocument();
  });

  it('is what the footer container shows on every page', () => {
    renderIt(<FooterContainer />);
    expect(screen.getByTestId('revie-footer')).toBeInTheDocument();
  });

  it('uses the maroon background token and no hard-coded brand colours of its own', () => {
    const css = require('fs').readFileSync(`${__dirname}/ReviFooter.module.css`, 'utf8');
    expect(css).toMatch(/background-color: var\(--revieMaroon\)/);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
  });
});
