export const siteOrigin = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : undefined;
