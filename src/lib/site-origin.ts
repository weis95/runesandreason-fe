// Static metadata and runtime routes must agree even before deployment is configured.
export const siteOrigin = new URL(process.env.SITE_URL || 'https://runeandreason.com').origin;
