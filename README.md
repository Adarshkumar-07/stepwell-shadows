# stepwell-shadows
Cinematic solar-powered stealth adventure

## Release checks

Use Node 24 and run `npm ci`. Install the test-only Python binding with
`python3 -m pip install playwright==1.62.0` in a Python 3.12 environment.
The smoke test uses an installed Chromium or Google Chrome, including Chrome on
the GitHub runner. If neither is available, run `python3 -m playwright install chromium`.

Run `npm test && npm run build && npm run test:smoke`. The simulation uses a
fixed seed in CI. Run `node test.mjs` to sample new layouts. The browser test
serves the built files on a temporary loopback port and steps the frame clock
to test input and tab suspension independently of GPU speed.
Only main can upload and deploy the Pages artifact after all checks pass.
