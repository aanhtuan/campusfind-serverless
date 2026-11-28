# CampusFind delivery workflow

Target: feature branch → PR + CI + Vercel Preview → review → merge `main` →
CI `validate` passes on the merged commit → Vercel promotes Production → HTTP smoke.

## Activation status

Prepared in `codex/ci-gated-production` on 2026-11-18. Repository configuration
alone does not activate GitHub branch protection or Vercel Deployment Checks.
Remote settings and the first complete release must be verified after activation.
GitHub and Vercel MCP are authenticated. The remote activation evidence below
records which gates are active and which release steps remain outstanding.

## Required GitHub settings

Protect `main` with an active branch ruleset:

- Require a pull request and one approval from another collaborator. Dismiss
  stale approvals when new commits arrive; resolve review conversations.
- Require the GitHub Actions `validate` check and an up-to-date branch.
- Require the `Vercel – campusfind-serverless-3btc` Preview result on the PR.
- Block force pushes and branch deletion; apply rules to administrators without
  an everyday bypass. A sole author needs another collaborator for approval.

Keep the `validate` job name unique and stable. It runs for PRs, pushes to `main`
and manual dispatch. Its offline configuration is intentionally separate from
the environment of a real deployment. Do not use `pull_request_target` to execute
untrusted PR code with credentials.

## Required Vercel settings

Project: `campusfind-serverless-3btc`, team `Atunas`.
Repository: `aanhtuan/campusfind-serverless`, Production branch `main`.

1. Keep Git integration and automatic Production domain assignment enabled.
2. In **Build and Deployment → Deployment Checks → Add Checks**, select
   **GitHub** and require **validate**. This is the release gate: Vercel may
   build in parallel, but must wait for CI on that same commit before assigning
   the Production domains. A failed or missing check must not be force-promoted.
3. In **Git**, enable **deployment_status Events** so the post-deploy smoke
   workflow runs. Keep Preview deployment enabled for feature branches.
4. Use Node 22.x and existing build/install commands. Confirm the three public
   application variables are configured for their intended environments.
   Production `NEXT_PUBLIC_SITE_URL` must be exactly
   `https://campusfind-serverless-3btc.vercel.app`; public variables require a
   rebuild after changes. Review an exact Preview origin separately if testing
   independent Preview authentication.

Native GitHub Deployment Checks reuse the existing Vercel Git integration;
no new deploy token, service-role credential or separate deploy job is needed.
See [Vercel Deployment Checks](https://vercel.com/docs/deployment-checks).

## Build configuration gate

`npm run build` runs `scripts/check-build-env.mjs` through npm's `prebuild`
hook. It loads production env files with `@next/env`, validates the public
Supabase URL/key and the trusted site origin using the application's existing
validators, and stops before compilation when configuration is missing or
invalid. It makes no network requests and does not print key values.

CI supplies offline fixture values. Hosted builds need the real environment
configuration. Passing this gate proves configuration syntax only, not hosted
Supabase connectivity or authenticated runtime behavior. CI also runs the
12-route deployment checker against its local production server.

## Per-change procedure

1. Create a dedicated branch from current `main`, commit scoped changes and open
   a PR using the template. Preserve unrelated local work.
2. Wait for CI and Preview; test affected UI/flows and record the actual Preview
   URL, results and limitations. HTTP smoke is not authenticated end-to-end QA.
3. Obtain independent review, resolve comments, update the branch and merge only
   when required checks pass. Do not approve your own PR or bypass the rules.
4. Confirm CI `validate` and the Vercel deployment reference the same merged SHA.
   Vercel must hold domain assignment while `validate` is pending or failed.
5. Verify Production promotion and the **Deployment smoke** workflow. The smoke
   checks the canonical site, uses no credentials, sends no emails and writes no
   user data. It does not certify which SHA is currently served: compare the
   current Production deployment SHA separately in Vercel.

Run HTTP checks manually with:

```sh
npm run test:deployment
# Against the offline local production build with matching SITE_URL:
npm run test:deployment -- http://localhost:3100
```

## Failure and recovery

CI failure: fix the branch and rerun checks; retain the current healthy release.
Build/check failure: leave the failed deployment unpromoted. Do not use Force
Promote or weaken required checks.

Post-release smoke/runtime failure: inspect failing routes and Vercel runtime
logs, record the failing SHA, and use Vercel's rollback operation to select the
previous known healthy Production deployment. Verify the canonical site's HTTP
checks again, then submit a fix through a new PR. Do not automatically revert
database changes; review their data implications separately. Rollback is an
operator action, not implemented as automatic deletion/redeployment here.

## Acceptance evidence to capture

- Active `main` ruleset, required checks, review requirement and bypass state.
- Vercel `validate` Deployment Check and enabled deployment-status events.
- PR CI and Preview results; reviewer and merged SHA.
- CI on that SHA, Production promotion, and successful post-deploy smoke.
- A deliberately failed check on a disposable feature PR must block merging.
  Verify the Production gate without intentionally publishing broken code.

Baseline observation on 2026-11-18: the existing Production deployment is Ready,
but an anonymous GET to `/dashboard` returned HTTP 503. The Production environment
list showed no `NEXT_PUBLIC_SITE_URL`; confirm the runtime diagnostics and exact
environment configuration before a new release. Do not label the current hosted
application healthy based on its landing page alone.

## Local preparation verification (2026-11-18)

- PASS: lint, 120/120 unit tests, production build and typecheck on Next 16.4.6.
- PASS: `npm audit --omit=dev` reports zero vulnerabilities after the patch update.
- PASS: both workflow YAML files parse; package/lockfile agree on Node 22.x.
- PASS: existing local HTTP Auth smoke and 12/12 new deployment checks against
  the local production server with offline fixture configuration.
- PASS: a temporary HTTP fixture confirms the new checker accepts healthy
  routes, fails when protected routes return 503, and rejects an untrusted origin.
- FAIL: current hosted baseline passes 6/12 checks; all six tested protected
  routes return 503 instead of the required login redirect.
- NOT RUN: remote ruleset/check activation, PR/Preview review, merge and a new
  gated Production release. No authenticated hosted flows or email delivery
  were exercised by these checks.

## Activation retry (2026-11-28)

- PASS: lint, 124/124 tests, production build, typecheck and production dependency
  audit (zero vulnerabilities), using Node 22.23.1 and Next 16.4.6.
- PASS: local production Auth-route smoke and 12/12 deployment HTTP checks with
  offline fixture configuration.
- FAIL: the canonical hosted site still passes only 6/12 deployment checks.
  All six tested protected routes return HTTP 503 with
  `Authentication configuration unavailable.` Inspect hosted public variables
  and runtime diagnostics through an authenticated Vercel connection; the
  response alone does not distinguish which configuration value is invalid.
- PASS: the release branch is pushed; GitHub and Vercel MCP are authenticated,
  including explicit access to the Vercel `atunas` team.
- CONFIRMED CAUSE: failed Preview `dpl_63EYQZ6so1WZdpzoNsBqAuVF6K3r`
  for `b03a5e2` stopped in `prebuild` because `NEXT_PUBLIC_SITE_URL` was missing.
  Existing Supabase URL/key variables were retained.
- PASS: Vercel project Node is now `22.x`. The trusted site origin is configured
  for Production and Preview; the release branch has an exact Preview-origin
  override. Other Preview branches use the canonical Production origin until an
  intentional branch override is configured. Independent Preview email Auth
  also requires a matching Supabase redirect allowlist; it has not been tested.
- PASS: rebuilt Preview `dpl_6t9RAmMxR4eHuh2bB575X6mZTjGP` for `b03a5e2`
  is `READY`. MCP HTTP reads cover the same 12 routes: public pages return 200,
  protected routes reach the login page, and `/auth/validation` returns 404.
  MCP follows redirects, so these reads do not independently verify the first
  response's 307 status or Location header. No authenticated writes were made.
- PASS: Production Deployment Check
  `chk_cbb5edcf-cdc4-4fa2-b49b-dfc4df44e0cb` imports GitHub `validate`, blocks
  `deployment-alias`, and waits up to 1200 seconds. CLI readback confirms it.
- PASS: `gitProviderOptions.createDeployments` is `enabled`, enabling GitHub
  deployment-status events for the post-deploy workflow. Repository-dispatch
  events remain disabled; this workflow uses `deployment_status`.
- NOT COMPLETE: GitHub still reports `main` unprotected at `043fa648` and no PR
  for this release branch. The MCP PR tool requires submission of its interactive
  form before a PR exists. Required checks/review, merge, the first gated
  Production release and post-deploy smoke remain to be verified.
- SCOPE: two other Vercel projects are also linked to this repository and had
  failed checks. They were not disconnected, deleted or reconfigured here;
  the canonical target remains `campusfind-serverless-3btc`.
