// Set at build time: the version comes from package.json (see .env), the build time and commit from the npm scripts.
// On Vercel the commit comes from REACT_APP_VERCEL_GIT_COMMIT_SHA, which Vercel sets for Create React App builds
export const APP_VERSION = process.env.REACT_APP_VERSION || '';

export const COMMIT_SHA = (process.env.REACT_APP_VERCEL_GIT_COMMIT_SHA || process.env.REACT_APP_COMMIT || '').slice(0, 7);

const buildTime = process.env.REACT_APP_BUILD_TIME;
// null in the dev server, which is not a deployed build
export const BUILD_TIME: Date | null = buildTime && !Number.isNaN(Date.parse(buildTime)) ? new Date(buildTime) : null;
