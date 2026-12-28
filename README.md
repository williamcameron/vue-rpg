# vue-rpg

## Project setup

```sh
npm install --package-lock=false
```

### Start the development server with hot reload

```sh
npm run serve
```

### Build for production

```sh
npm run build
```

The production build is generated in `dist/` by default.

### Testing and linting

Use Node.js 22. The historical lockfile is not aligned with the manifest; installation temporarily bypasses it until it can be regenerated and reviewed.

```sh
npm run lint
npm test
npm run build
```

Unit tests use Node.js's built-in test runner and require no browser. GitHub Actions runs lint, unit tests and the production build on pull requests and manual dispatches. Superseded runs are cancelled.

### Customize configuration

See the [Vue CLI Configuration Reference](https://cli.vuejs.org/config/).
