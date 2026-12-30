# Contributing

## Setup

```sh
npm install
npm run build
```

## Tests

```sh
npm test
```

Tests run against a fake fetch transport and need no Deskline
account and no WooCommerce account.

## Generated code

The resource modules under `src/resources/` and the bundled
`openapi.json` come from the Deskline coverage data for this
connector. When the API changes, regenerate from the new coverage
data instead of editing generated files by hand. Hand-written code
belongs in `src/core` and `src/client.ts`.

## Releases

Releases are cut by release-please from conventional commits on
`main`. Do not bump versions by hand.
