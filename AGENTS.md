# STEPWELL SHADOWS: The Last Eclipse

- Keep gameplay logic in game.js independent of Three.js. Run `node test.mjs` after gameplay changes.
- Use Node.js 24 and npm. Install from the lockfile with `npm ci`.
- Keep direct versions exact. Commit package.json and package-lock.json together. Refresh the upstream notices in public/licenses when upgrading Three.js, GSAP, ZzFX or Vite.
- Run `npm run dev` for local work. Keep relative asset URLs for GitHub Pages project paths.
- Verify `npm run build`, then run `npm run preview` and check the title, movement, and mirror controls at http://localhost:8000/ in a WebGL 2 browser.
- Keep node_modules and dist out of Git.
- Keep GSAP timelines in cinema.js separate from the gameplay clock.
- Before adding postprocessing or n8ao, verify both packages support the pinned Three.js version with strict peer checks. Never bypass peer conflicts or downgrade Three.js to resolve them.
- Load ZzFX only after user input. Keep the local keeper.mp3 cue offsets aligned with cinema.js and sound.js.
