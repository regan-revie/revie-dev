import fs from 'fs';
import path from 'path';

// Dec 1 design review: no tilt on hover. The arrow still turns pink and a soft shadow lifts the card.
describe('SessionCard hover', () => {
  const css = fs.readFileSync(path.join(__dirname, 'SessionCard.module.css'), 'utf8');

  it('does not tilt or move the card', () => {
    expect(css).not.toMatch(/rotate\(/);
    expect(css).not.toMatch(/--tilt/);
    expect(css).not.toMatch(/translateY\(/);
    expect(css).not.toMatch(/(^|[^-])transform:/m);
  });

  it('lifts it with a shadow and keeps the pink arrow', () => {
    const hover = css.slice(css.indexOf('&:hover'));
    expect(hover).toMatch(/box-shadow:/);
    expect(css).toMatch(/\.card:hover \.go[\s\S]*?background:\s*var\(--reviePink\)/);
  });
});
