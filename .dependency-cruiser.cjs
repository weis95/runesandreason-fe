/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment:
        'Modules nothing imports are probably dead code (Next.js route files are entry points).',
      from: {
        orphan: true,
        pathNot: ['[.]d[.]ts$', '^src/app/', '[.]test[.]tsx?$', '^src/lib/graphql/generated/'],
      },
      to: {},
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true, pathNot: ['[.]css$'] },
    },
    {
      name: 'no-non-package-json',
      severity: 'error',
      from: {},
      to: { dependencyTypes: ['npm-no-pkg', 'npm-unknown'] },
    },
    {
      name: 'not-to-dev-dep',
      severity: 'error',
      comment: 'Runtime code must not import devDependencies.',
      from: { path: '^src', pathNot: '[.]test[.]tsx?$' },
      to: { dependencyTypes: ['npm-dev'], dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'not-to-test',
      severity: 'error',
      from: { pathNot: '[.]test[.]tsx?$' },
      to: { path: '[.]test[.]tsx?$' },
    },
    {
      name: 'lib-not-to-ui',
      severity: 'error',
      comment:
        'src/lib is framework-agnostic plumbing; it must not depend on app routes or components.',
      from: { path: '^src/lib/' },
      to: { path: '^src/(app|components)/' },
    },
    {
      name: 'components-not-to-app',
      severity: 'error',
      comment: 'Components are reusable; they must not import from route files.',
      from: { path: '^src/components/' },
      to: { path: '^src/app/' },
    },
  ],
  options: {
    doNotFollow: { path: ['node_modules'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    skipAnalysisNotInRules: true,
  },
};
