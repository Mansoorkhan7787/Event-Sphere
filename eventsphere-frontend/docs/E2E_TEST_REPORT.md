# EventSphere Frontend Verification Report

**Completed:** 5 December 2026  
**Environment:** Windows, Vite production preview, mock frontend boundary  
**Runner:** Playwright 1.65.2

## Result

✅ **25 tests passed**  
✅ **0 tests failed**  
➖ **3 tests intentionally skipped**

The skipped cases are the mobile-navigation assertion in the three desktop projects. That assertion runs—and passes—only in the dedicated Pixel 7 project.

## Browser matrix

| Project | Engine/profile | Passed | Expected skips | Result |
| --- | --- | ---: | ---: | --- |
| Chromium | Chrome-compatible desktop | 6 | 1 | ✅ Passed |
| Firefox | Gecko desktop | 6 | 1 | ✅ Passed |
| WebKit | Safari-compatible desktop | 6 | 1 | ✅ Passed |
| Mobile Chromium | Pixel 7 responsive profile | 7 | 0 | ✅ Passed |

Installed engine versions used for this verification were Chromium 159.0.8154.6, Firefox 159.0, and WebKit 27.2.

## Verified journeys

- Public homepage, hero asset, and primary calls to action
- Expo discovery and Global Tech Nexus detail navigation
- Persistent theme preference after reload
- Mobile navigation at the Pixel 7 viewport
- Attendee, exhibitor, and organizer authentication routing
- Correct protected dashboard content for all three roles
- Attendee floor-plan loading and accessible table alternative
- Floor-plan search, booth selection, and detail rendering
- Browser console errors and uncaught page exceptions

## Reliability and diagnostics

- Tests execute against `npm run build` and Vite Preview, not a component mock server.
- Chromium, Firefox, WebKit, and mobile Chromium use the same journey specifications.
- One worker is used by default for deterministic Windows cross-browser execution.
- HTML results are generated in `playwright-report/`.
- JUnit XML is generated at `test-results/e2e-junit.xml`.
- Traces, screenshots, and videos are retained when a test fails.
- The only filtered browser message is Firefox `NS_BINDING_ABORTED` status `2152398850` when navigation cancels an in-flight font request; every other console error fails the test.
- Inter, Space Grotesk, and JetBrains Mono are self-hosted to avoid third-party font availability affecting the frontend.

## Reproduction

```bash
npm run test:e2e
```

For desktop engines only:

```bash
npm run test:e2e:cross-browser
```
