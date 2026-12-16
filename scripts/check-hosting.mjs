// A missing backend origin would bake a loopback rewrite into the deployed app.
for (const key of ['SITE_URL', 'BE_URL']) {
  const url = URL.parse(process.env[key] ?? '');
  if (
    !url ||
    url.protocol !== 'https:' ||
    url.origin !== process.env[key] ||
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  )
    throw new Error(key + ' must be a public HTTPS origin without a trailing slash.');
}
if (process.env.NEXT_PUBLIC_GRAPHQL_URL !== process.env.BE_URL + '/graphql')
  throw new Error('NEXT_PUBLIC_GRAPHQL_URL must match the backend GraphQL endpoint.');
