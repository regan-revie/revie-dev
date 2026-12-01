const { URL } = require('node:url');
const log = require('./log');
const { getRootURL } = require('./api-util/rootURL');

const PREVENT_DATA_LOADING_IN_SSR = process.env.PREVENT_DATA_LOADING_IN_SSR === 'true';

const extractHostedConfig = configAssets => {
  const configEntries = Object.entries(configAssets);
  return configEntries.reduce((collectedData, [name, content]) => {
    return { ...collectedData, [name]: content?.data || {} };
  }, {});
};

// Looks up a readable address (`slugKind` 'coach' or 'session') and puts the answer in the store,
// where the route's loader finds it. Without a database the lookup is skipped, and the browser asks
// the API once it takes over.
const resolveSlugForRoute = async (slugKind, params, store) => {
  // eslint-disable-next-line global-require
  const slugStore = require('./api/slugs/store');
  if (!slugStore.isAvailable()) return;
  const coachSlug = String(params.coachSlug || '').toLowerCase();
  if (slugKind === 'coach') {
    const found = await slugStore.findCoachBySlug(coachSlug);
    store.dispatch({
      type: 'slugs/resolved',
      payload: {
        coach: {
          [params.coachSlug]: found ? { userId: found.userId, coachSlug: found.currentSlug } : null,
        },
      },
    });
  } else {
    const found = await slugStore.findSessionBySlugs(
      coachSlug,
      String(params.sessionSlug || '').toLowerCase()
    );
    store.dispatch({
      type: 'slugs/resolved',
      payload: { session: { [`${params.coachSlug}/${params.sessionSlug}`]: found || null } },
    });
  }
};

exports.loadData = function(requestUrl, sdk, appInfo) {
  const {
    matchPathname,
    configureStore,
    routeConfiguration,
    defaultConfig,
    mergeConfig,
    fetchAppAssets,
  } = appInfo;
  const { pathname, search } = new URL(`${getRootURL()}${requestUrl}`);

  let translations = {};
  let hostedConfig = {};

  const store = configureStore({ initialState: {}, sdk });

  if (PREVENT_DATA_LOADING_IN_SSR) {
    // This might help certain temporary scenarios, where DDOS attack adds load to server.
    // Note: This is not a meaningful mitigation against DDOS attacks.
    //       Consider adding some kind of edge protection and rate limiter.
    return Promise.resolve({
      preloadedState: store.getState(),
      translations: {},
      hostedConfig: {},
    });
  }

  const dataLoadingCalls = hostedConfigAsset => {
    const config = mergeConfig(hostedConfigAsset, defaultConfig);
    const matchedRoutes = matchPathname(pathname, routeConfiguration(config.layout));
    return matchedRoutes.reduce((calls, match) => {
      const { route, params } = match;
      if (typeof route.loadData === 'function' && !route.auth) {
        // Readable addresses (/coach/maya-r): turn the slug into an id from our own database first,
        // then load the page as usual. See server/api/slugs/ and src/containers/SlugRoutes/.
        const load = route.slugKind
          ? resolveSlugForRoute(route.slugKind, params, store).then(() =>
              store.dispatch(route.loadData(params, search, config))
            )
          : store.dispatch(route.loadData(params, search, config));
        calls.push(load);
      }
      return calls;
    }, []);
  };

  // First fetch app-wide assets
  // Then make loadData calls
  // And return object containing preloaded state and translations
  // This order supports other asset (in the future) that should be fetched before data calls.
  return store
    .dispatch(fetchAppAssets(defaultConfig.appCdnAssets))
    .then(fetchedAppAssets => {
      const { translations: translationsRaw, ...rest } = fetchedAppAssets || {};

      // We'll handle translations as a separate data.
      // It's given to React Intl instead of pushing to config Context
      translations = translationsRaw?.data || {};

      // Rest of the assets are considered as hosted configs
      // This structure just gives possibilities to add initial config data
      hostedConfig = { ...hostedConfig, ...extractHostedConfig(rest) };
      return Promise.all(dataLoadingCalls(hostedConfig));
    })
    .then(() => {
      return { preloadedState: store.getState(), translations, hostedConfig };
    })
    .catch(e => {
      // Listing entity pages often fail for missing/closed listings; skip Sentry noise.
      const matchedRoutes = matchPathname(pathname, routeConfiguration(defaultConfig.layout));
      const isListingPage = matchedRoutes.some(
        ({ route }) => route.name === 'ListingPage' || route.name === 'ListingPageCanonical'
      );

      log.error(e, 'server-side-data-load-failed', { pathname }, { skipSentry: isListingPage });

      // Call to loadData failed, let client handle the data loading errors.
      // (It might be recoverable error like lost connection.)
      // Return "empty" store.
      return { preloadedState: store.getState(), translations, hostedConfig };
    });
};
