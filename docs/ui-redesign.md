# CampusFind UI redesign

The interface was rebuilt using a project-local Impeccable skill, installed from [pbakaus/impeccable](https://github.com/pbakaus/impeccable) in the original design worktree. The upstream README's manual-copy Codex layout was installed with Codex's skill installer. Skill metadata version: 4.9.2. The third-party design tooling and local review artifacts are not included in the application release.

The user delegated visual direction with usability first. Product context is in [PRODUCT.md](../PRODUCT.md), the implemented design system in [DESIGN.md](../DESIGN.md), and machine-readable previews in `.impeccable/design.json`. The route brief lives in `.impeccable/surfaces/src-app-page-tsx.md`.

## Changes

- Deep blue actions, cool white working surfaces, navy panels and amber route endpoints; replaces the green direction rejected by the user.
- Self-hosted Be Vietnam Pro with its OFL license under `src/app/fonts/`.
- Functional home search and category shortcuts; no fabricated live report feed.
- Direct task-oriented Vietnamese copy; sentimental banners and slogans removed per user feedback. Auth schema messages localized without changing validation constraints.
- Shared navigation with active states and a mobile disclosure that closes with Escape and restores focus.
- Full-width discovery search, query-preserving type links and removable filters, compact box cards, localized category labels and explicit state labels.
- Updated account entry pages and dashboard; shared report, claim and handover styles migrated to the same tokens.
- Global Vietnamese document language, keyboard skip link, focus styles and reduced-motion support.

All category labels are presentation-only. Stored category values, private photo access, authentication verification, report validation, workflow operations, contact consent and two-party return confirmation retain their existing behavior.

## Skill use

After reloading skills, invoke `$impeccable` in Codex. The launcher can also run directly from the project root:

```sh
.agents/skills/impeccable/scripts/impeccable detect --json src
```

The engine verifies its downloaded binary against the skill's checksum manifest. This install uses the manual skill layout; no automatic design hook is active. The detector was run manually for this redesign.

## Validation scope

- `npm run lint`, `npm run typecheck`, `npm test` (120 tests), production build.
- Manual Impeccable source detector: no findings at the finishing pass.
- Production-browser checks: public routes, search, query-preserving filters, local form validation, mobile menu, keyboard skip link and protected-route redirection.
- Responsive checks at 320, 390, 768 and 1440 px.
- Dashboard, report form and handover layout previews use isolated static fixture data, explicitly labeled as illustrative. These previews do not authenticate users, bypass application guards, write to Supabase or prove authenticated workflow E2E.
- Runtime scripts, screenshots and verification JSON are ignored under `.impeccable/review/`.

The original design worktree used Next.js 16.4.3 and emitted a security advisory. The release branch retains main's patched Next.js 16.4.6 and Node 22 configuration, including the existing CI and Production deployment gate. No database migration is required by the redesign.

## Release recovery (2026-11-28)

The redesign remained uncommitted in worktree `a642` while main and Vercel contained the earlier purple interface. A successful CI/configuration deployment therefore did not include this interface. The recovered release copies the application source, private-thumbnail component, category labels, fonts and license from that worktree onto current main; it preserves the original worktree and the existing CI/CD configuration.

Before merging, validate lint, 128 unit tests, production build, TypeScript, production HTTP checks and the dependency audit. After deploying, compare the canonical Production page against the local interface: the home heading is `Tìm đồ thất lạc trong trường.`, actions use deep blue, and the old illustrative live feed is absent. Check discovery, search, authentication entry pages and mobile navigation in the browser. HTTP availability and a READY deployment alone are insufficient proof that the intended UI was published.

## Discovery refinement with UI UX Pro Max

The user requested a second design skill for `/items`. Read the upstream README at https://github.com/nextlevelbuilder/ui-ux-pro-max-skill and installed the Codex templates using `ui-ux-pro-max-cli` 2.15.0 (`init --ai codex --offline`) into `.agents/skills/ui-ux-pro-max`. Read its SKILL.md and used its local Python search for no-results UX and Next.js Server Component guidance. No second global design system was generated; DESIGN.md remains authoritative.

The refinement removes the sidebar and oversized nested cards. Search leads, type links preserve the other filters, advanced category/location fields use native disclosure, and applied values can be removed individually. Item rows prioritize title, location and event date; authenticated reporter context is compact while retaining the authorized handover link. Private images and evidence remain outside the public summary query. Loading now follows the same feed structure.

Refinement verification: lint and TypeScript passed; all 120 unit tests passed outside the restricted child-process sandbox. A clean isolated production build passed after the existing Next advisory reminder, then its artifacts were placed into the active checkout and served on port 3101. Actual authenticated listing, type filtering, combined filters, individual filter removal, empty recovery, detail/back navigation, keyboard disclosure, and narrow/tablet/desktop reflow were checked. Anonymous HTTP returned eight rows with no actor blocks. Browser console had no errors. No handover mutation or hosted deployment was performed. Evidence: `.impeccable/review/feed-verification.json`, `feed-final.png`, `feed-mobile.png`.

The user subsequently preferred the earlier box-card presentation. Discovery now uses individual cards in a three/two/one-column responsive grid, while keeping the improved search, type links, removable filters and compact actor context.

Desktop card-density refinement groups category and event date into the header, uses an 18px title, keeps status and location in the body, and combines reporter context with the detail action in a single footer. The rendered first row at 1440 CSS pixels decreased from 391.24px to 302.32px (about 23%). Verified no horizontal overflow at 320/768/1440 CSS pixels, no browser console errors, lint, production build and TypeScript. Final authenticated preview is on port 3101. Evidence: `.impeccable/review/boxes-density-final.png`.

The subsequent quieter pass applies both installed skills: Impeccable's quieter/craft-floor guidance and UI UX Pro Max's visual hierarchy, contrast, touch-target and responsive rules. It removes category icon tiles, repetitive status/actor icons and competing status backgrounds. Lost/found labels use restrained blue/neutral tints. Status remains explicit text; reporter names and a 44px detail link share a single footer. Full account identifiers remain available in the detail view and accessible summary, and authorized handover progress links are preserved. This pass changes presentation only. Verification and screenshots: `.impeccable/review/boxes-quieter-verification.json`, `boxes-quieter-final.png`.

Following feedback that the cards were too empty, the latest pass applies Impeccable colorize and UI UX Pro Max image sizing/hierarchy rules. A small right-hand thumbnail uses the report's first existing attachment; no photo is fabricated. Location pins are red, lost reports rose, found reports blue, OPEN amber and IN_PROGRESS blue. Titles keep their full width. The image slot is 96×96px, reduced to 72×80px below 400px so location text remains readable.

Preview metadata is loaded in one bounded browser request after verified authentication, scoped to at most twelve displayed report IDs. Only the lowest occupied photo slot per item is downloaded near the viewport. The existing private bucket and RLS remain authoritative. Downloads use no-store, abort on unmount and revoke Blob URLs; session and page transitions hide previews synchronously before re-verification. Anonymous discovery remains text-only at the data boundary; attachment paths are not passed through server-rendered props, public URLs or Next's shared image optimizer. Existing sign-out/stale-response tests plus four new preview query tests pass in the 124-test suite. No schema, storage policy or data mutation is part of this change.

Verified the final build at authenticated port 3101: six existing attachments loaded as private Blob images and two reports correctly show missing-photo placeholders. No overflow at 320/768/1440px, all new text color pairs exceed 4.5:1, the location icon exceeds 3:1, type filtering works, and the browser console has no errors. Anonymous HTTP returns 200 with no attachment paths or actor blocks. Lint, build, TypeScript and 124 tests pass. Evidence: `.impeccable/review/boxes-media-final.png`, `boxes-media-verification.json`, `boxes-media-anonymous.json`.
