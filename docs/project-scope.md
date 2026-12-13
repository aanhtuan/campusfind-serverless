# CampusFind MVP scope

CampusFind helps a single university community report misplaced belongings and return them through an integrated, private ownership workflow. The application retains Next.js on Vercel and managed Supabase Auth / PostgreSQL / Storage / Edge Functions. No separate Node server or external paid service is introduced.

## Accounts and access

Registration, login, email verification, logout, verified SSR identity, safe redirects, protected routes and stale-session masking are implemented. Database roles are USER/ADMIN; registration cannot provision ADMIN and user metadata is not authorization. The current membership model is any authenticated account in one campus; university-domain verification and multi-campus isolation require a separately agreed access policy.

## Reporting and discovery

Members create/edit their own LOST/FOUND reports, keep history, manage up to three registered private photos, and recover old unregistered staged uploads. Public visitors browse active report text with title, type, category and location filters and bounded pagination. Photos require a member session. Reports use OPEN, IN_PROGRESS, RESOLVED and CLOSED; terminal reports disappear from discovery while authorized history remains.

## Claims and resolution

Another authenticated member can claim an OPEN FOUND report with immutable private evidence (20–5000 characters) and preview before submission. Active duplicates and self-claims are rejected. Claimants can cancel pending requests. Actual reporters review pending claims; one atomic approval rejects competing pending claims and starts the return. ADMIN receives no automatic evidence access.

Approved participants propose/accept revisioned arrangements at a public campus desk and can request changes before confirmation. Contact sharing is optional and requires explicit consent; account email is never automatically copied. Reporter and claimant confirm their own side separately. Both confirmations are required for matched FOUND and LOST resolution. The reporter may close a completed record; LOST owners can independently resolve an item they recover when no response is selected.

For an OPEN LOST report another member sends a private finder response. The reporter selects one response and submits immutable ownership evidence; only the selected finder can verify it. Selection does not establish ownership or start handover. Mismatch or withdrawal ends the selection while leaving the report OPEN. Verified matches use the shared arrangement and two-confirmation workflow, with the reporter receiving and the finder delivering. Pending responses are rejected atomically at independent recovery or final verification. See [the full flow and tests](lost-finder-workflow.md).

A structured operational issue pauses coordination/completion. Each participant must independently agree to resume; approved claims and existing confirmations remain recorded. The ADMIN handover tab acknowledges these issues without access to contact details or evidence. Unresolved disputes require campus human assistance.

## Content moderation

Signed-in members can report a visible post from another member, with a reason and optional note. Only one report per member and post can be pending at once. Admins open the review queue, inspect the post and registered images, and dismiss individual reports or hide the post. They can also review visible posts proactively and restore hidden posts. Hiding records a reason, resolves pending violation reports for that post, and removes it from discovery and new claims. Existing participants keep their history and ongoing handovers. Restoring a post does not reopen an already completed handover or a dismissed violation report.

Deploy the additive item-moderation migration before deploying the frontend that queries the new columns and tables. The migration does not hide existing posts or change account roles.

## Account moderation

From a reviewable post, Admin can warn its member author or restrict new activity for 1, 7, or 30 days. Each warning, restriction and early lift records its reason, moderator and source post. The member sees the latest warning and current restriction in their own dashboard. A restriction blocks new posts, ownership claims, finder responses and violation reports at the database boundary. It expires automatically and does not revoke login, alter roles, hide prior posts or interrupt existing handovers. Admin accounts cannot be targeted.

Apply the account-moderation migration after the item-moderation migration and before releasing this frontend.

## Acceptance and release

The source implementation and local evidence are documented in [MVP completion](mvp-completion.md), including real PostgreSQL/RLS/concurrency and local API/browser results. Hosted positive Auth/email, Storage, Edge and cross-user E2E acceptance must be recorded after separately authorized migration/function deployment and fixtures. Local tests do not establish hosted behavior or production readiness.

See [workflow and security design](mvp-workflow.md), [initial feature audit](mvp-audit.md) and [deployment approval procedure](mvp-deployment.md).

## Beyond this MVP

Realtime chat, automatic image matching, AI recommendations, push/email notifications for each workflow event, gamification, cross-campus federation, paid provisioning, image content scanning/EXIF stripping, background orphan sweeps/quotas, description/full-text search, forced Admin dispute decisions and university-membership verification are deferred. The existing title search, private Storage model and free-tier-friendly serverless architecture are preserved.
