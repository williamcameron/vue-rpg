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
npm run build
npx playwright install chromium
npm test
```

The browser smoke test serves the production build and verifies Home and About navigation. GitHub Actions runs these checks on pull requests and pushes to `master`.

### Customize configuration

See the [Vue CLI Configuration Reference](https://cli.vuejs.org/config/).
