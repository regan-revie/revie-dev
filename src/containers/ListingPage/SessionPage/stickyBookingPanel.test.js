import fs from 'fs';
import path from 'path';

/**
 * The booking panel stays fully on screen as the session page scrolls. The template's topbar wrapper
 * is sticky, so the panel has to stick BELOW it: stuck at a bare 24px its top (the "Book with" title
 * and step 1) slid under the topbar. These tests hold the three places that must agree on the
 * topbar's height to the one shared variable; the real scrolling was checked in a browser (see the
 * HANDOFF in docs/changelog.md).
 */

const read = (...parts) => fs.readFileSync(path.join(__dirname, ...parts), 'utf8');
const tokens = read('..', '..', '..', 'styles', 'revieTokens.css');
const topbarCss = read('SessionTopbar.module.css');
const pageCss = read('SessionPage.module.css');
const panelCss = read('..', '..', '..', 'components', 'OrderPanel', 'BookingPanelParts.module.css');

const rule = (css, selector) =>
  css.match(new RegExp(`\\n${selector.replace('.', '\\.')}\\s*\\{([\\s\\S]*?)\\n\\}\\n`))[1];

describe('the one topbar-height variable', () => {
  it('is defined once, 130px from 1024px up (32px around the 66px logo) and 80px below', () => {
    expect(tokens.match(/--sessionTopbarHeight:/g)).toHaveLength(2);
    expect(tokens).toMatch(/:root\s*\{\s*--sessionTopbarHeight:\s*80px;\s*\}/);
    expect(tokens).toMatch(
      /@media \(min-width: 1024px\)\s*\{\s*:root\s*\{\s*--sessionTopbarHeight:\s*130px;/
    );
  });

  it('sets the topbar bar its height on a desktop, so the bar cannot grow past what the panel assumes', () => {
    const bar = rule(topbarCss, '.bar');
    expect(bar).toMatch(/height:\s*var\(--sessionTopbarHeight\)/);
    expect(bar).toMatch(/flex-wrap:\s*nowrap/);
  });

  it('is not repeated as a number anywhere else', () => {
    [pageCss, panelCss].forEach(css => expect(css).not.toMatch(/\b130px\b/));
  });
});

describe('the sticky booking panel on a desktop', () => {
  const column = rule(pageCss, '.bookColumn');

  it('sticks 24px below the topbar, not 24px from the top of the window', () => {
    expect(column).toMatch(/--bookingPanelTop:\s*calc\(var\(--sessionTopbarHeight\) \+ 24px\)/);
    expect(column).toMatch(/position:\s*sticky/);
    expect(column).toMatch(/top:\s*var\(--bookingPanelTop\)/);
    expect(column).not.toMatch(/top:\s*24px/);
  });

  it('rests 24px clear of the end of its grid row, which is the end of the content column', () => {
    expect(column).toMatch(/margin-bottom:\s*24px/);
    const main = rule(pageCss, '.main');
    // A grid row as long as the column ("hero" to the end of "Good to know"), the panel aligned to
    // its start: that row is the panel's sticky range, and the footer is outside it.
    expect(main).toMatch(/display:\s*grid/);
    expect(main).toMatch(/align-items:\s*start/);
  });

  it('keeps the card no taller than the window less that offset, so only its inside scrolls', () => {
    const inner = rule(panelCss, '.cardInner');
    expect(inner).toMatch(/calc\(100vh - var\(--bookingPanelTop, 24px\) - 24px - 2px\)/);
  });
});
