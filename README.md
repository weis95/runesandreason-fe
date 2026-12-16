# Rune & Reason frontend

Use Node.js 24 and the pnpm version pinned in package.json.

Run `pnpm install` and `pnpm dev`. Open the home page at <http://localhost:3000>.
The `/status` page queries the backend. Run `pnpm codegen` after backend schema changes.

Run `pnpm check` and `pnpm build` to verify the project.

## Automatic releases

Connect the root of `weis95/runesandreason-fe` in AWS Amplify Hosting in Frankfurt. Map the
production environment to `main` and enable Git deployments. Set these public
values for builds and server rendering.

```dotenv
SITE_URL=https://runeandreason.com
BE_URL=https://api.runeandreason.com
NEXT_PUBLIC_GRAPHQL_URL=https://api.runeandreason.com/graphql
```

[amplify.yml](amplify.yml) installs the locked dependencies and runs
`pnpm run build:hosting` to package the standalone Next.js server and static
assets in `.amplify-hosting`. Keep `pnpm_config_node_linker=hoisted` set for
all phases when reproducing this build in a clean checkout.
The pipeline checks the origins, dependencies,
tests and public content before publishing. GitHub CI runs independently.
Use the previous successful Amplify deployment to roll back. Deploy compatible
API changes first. Keep database and provider secrets on the backend.
