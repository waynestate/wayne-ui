# ADR-0016: The front page is a stack member's front page, and the old one is the overview

- **Status:** Accepted
- **Date:** 2026-11-01
- **Deciders:** Adam Perkins (Enterprise Applications).
- **Resolves:** n/a. Related to ADR-0013 (the built site is committed).

## Context

The `/` page of the showcase site was a developer landing page: a sidebar, the
measured numbers, the four paths, the two templates. It was accurate and it was
not a front page. Every other member of the Wayne State app stack has a marketing
front page with one idea, real motion and an agent-ready file set, and WayneUI,
which is project 0 of that stack, did not.

## Decision

1. `/` is a member-style front page, built as `src/pages/Home.vue`. Its idea is the
   frame: every application hangs in the same frame, and the gold label tab says
   which one. It uses WayneUI's own components and tokens, in both themes, with no
   screenshot anywhere. The rest of the page is the four paths, the stack's other
   members, the accessibility gate, the upgrade from 1.x and an agent job ticket.
2. The previous landing page moves, unchanged in content, to `/overview/`
   (`src/pages/Overview.vue`). The bar has an Overview item and the front page links
   to it.
3. WayneUI joins `stack-env.js`. It is added to `PROJECTS`, so `?env=dev|test|production`
   switches the stack links on the front page the way it does on the other members'
   pages. The file lives in `static/assets/` and is copied to the document root by
   `scripts/copy-assets.mjs`, with the agent-ready files.
4. All motion lives in `src/front/front.js` and `front.css`, starts only when the
   system has no reduced-motion request, and stands down if one arrives mid-visit.
   Nothing flashes more than three times a second and every control has a visible
   focus ring.

## Consequences

- The front page is rendered by Vue and prerendered at build time
  (`scripts/prerender.mjs`: server-render the page, write the markup into the
  built HTML). The page is complete without JavaScript, and Squire's agent-ready
  generator reads real text, so the Markdown twins, `llms.txt`, `llms-full.txt`,
  `robots.txt` and `sitemap.xml` in `static/` are generated, not written by hand.
  The client still mounts fresh (no hydration), so there is no mismatch to chase.
  The kit script is a literal tag in `index.html` (the generator checks for it);
  `src/entries/home.js` loads it once more after the mount so it binds the
  mounted DOM.
- `stack-env.js` is loaded by `src/entries/home.js` after the mount, because the
  links it rewrites do not exist before then. It is the same file as the other
  members', apart from the `PROJECTS` list.
- `/overview/` is a sixth page for the showcase gate (`SITE_PAGES`) and the built
  artefact (ADR-0013).
