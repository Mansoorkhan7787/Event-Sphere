# Frontend Testing

## Quality gates

```bash
npm run lint
npm test
npm run test:e2e
```

`npm run test:all` runs all three gates in sequence. The end-to-end command creates a production build, starts Vite Preview on `127.0.0.1:4173`, and stops it when the suite finishes.

The matrix uses one browser worker by default for deterministic Windows execution. This avoids false timeouts caused by multiple rendering engines competing for local static assets; developers can override it explicitly with Playwright's `--workers` option when appropriate.

## Unit and component coverage

The Vitest and Testing Library suite covers:

- Public value proposition and calls to action
- Expo title filtering
- Exhibitor booth selection and status-aware reservation affordance
- Persisted theme preference changes

## End-to-end coverage

Playwright verifies complete frontend journeys rather than isolated components:

1. Public homepage render and generated hero-image loading.
2. Expo discovery and navigation to a public expo detail page.
3. Theme persistence after reload.
4. Responsive mobile navigation.
5. Attendee, exhibitor, and organizer sign-in routing.
6. Protected dashboard content for every role.
7. Attendee floor-plan loading, accessible table mode, search, and booth selection.
8. Automatic detection of browser console errors and uncaught page exceptions in every test.

The console fixture ignores only Firefox status `2152398850` (`NS_BINDING_ABORTED`) for font requests cancelled by navigation or test teardown. All other console errors and uncaught exceptions fail the test.

## Browser matrix

| Project | Rendering engine | Profile |
| --- | --- | --- |
| `chromium` | Chromium/Blink | Desktop Chrome |
| `firefox` | Gecko | Desktop Firefox |
| `webkit` | WebKit | Desktop Safari equivalent |
| `mobile-chromium` | Chromium/Blink | Pixel 7 responsive viewport |

Run only the three desktop engines with `npm run test:e2e:cross-browser`. Playwright stores an HTML report in `playwright-report/` and JUnit XML in `test-results/e2e-junit.xml`. Traces, screenshots, and videos are retained automatically for failures.

## Interactive diagnosis

```bash
npm run test:e2e:headed
npm run test:e2e:ui
npm run test:e2e:report
```

Frontend mock tests validate the browser experience against the documented mock boundary. API, database, security, concurrency, and upload behavior must be verified separately after backend integration.
