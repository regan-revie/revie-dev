import React from 'react';

import ReviFooter from '../../components/ReviFooter/ReviFooter';

/**
 * The footer every page shows (checkout has its own one-line footer and does not use this).
 *
 * Revie: this used to render the footer from Console's hosted assets through the SectionBuilder,
 * which gave the template's footer. It is now Revie's own (components/ReviFooter), the same on every
 * page, so there is nothing to fetch and nothing in Console to keep in step.
 */
const FooterComponent = () => <ReviFooter />;

export default FooterComponent;
