const env = import.meta.env;
export const WEBSITE_URL: string = env.VITE_WEBSITE_URL ?? "";
export const PORTAL_URL: string = env.VITE_PORTAL_URL ?? "";
/** On until a backend address is set, so a build running on sample data always says so. */
export const TEST_MODE = !env.VITE_API_URL;
