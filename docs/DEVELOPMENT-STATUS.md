# EverPaw development status • 2026-12-17 ET

Smart Openings demo on everpaw-mobile only. Search /openings/nearby from ZIP 28027. One opt-in alert per owner matches new openings by service and approximate ZIP center radius. Alerts appear in-app. /provider/openings supports publishing and cancellation. Confirmed future bookings support a one-time calendar download. Imported events do not sync.

Development rollback checks covered matching and nonmatching ZIPs, grouping, opt-out, seen state, cancellation and republication. Edge static preview checks covered login and both openings layouts from 320 to 1920 pixels. Physical devices and signed-in browser workflows remain unverified.

## Earlier EverPaw development status • 2026-12-16 ET

## Verified
- Initial branch 1ef96d6 built, but the first full test run (c68f60b) had 359 passing, eight failing and four skipped. The first JSX revision failed compilation. The corrected 0c2724c passed types and lint with 388 passing, one failure and four skipped.
- Recovered the missing Luna approval migration from development history and replayed the repository migrations in PGlite. Vercel preview f0dde85 reached READY. At f0dde85 TypeScript, lint and 401 tests passed, zero failed, four skipped. Hosted integration coverage is incomplete.
- Twelve parser and identity tests also passed locally under Node 24. Placeholder chips cannot establish identity. Calendar rollover and conflicting values block approval.
- Verified the original 27,543-byte fictional PDF independently from Downloads with SHA-256 b08668a3613af1be3c8b9f8fdc4d6334672bfd30ec2c6d205526f5a172814110. Reproduce using Node 24 with `node scripts/verify-luna.ts /path/to/Luna_Fictional_Veterinary_Test.pdf`. The offline decoder checks the exact bytes before reading the single page, compares normalized text, and checks both vaccinations. This narrow decoder cannot handle arbitrary PDFs.
- Development policy migration 20261217015731 applied. The rollback-only test in scripts/check-inbox-review.sql confirmed unrelated-user read/write isolation and owner rejection with acceptance blocked even for a simulated identity match. Confirmed zero residual extractions and one saved approval with both original rows after rollback.

## In progress
- The mobile preview runs typecheck, lint and the full automated suite before Next.js. A successful preview does not establish browser or end-to-end readiness.
- Fixture interpretation separates source pages, validated clinical fields, identity comparison, duplicate/conflict warnings and audit metadata. Evidence matching is a necessary check, never proof of clinical correctness.
- Source attachment remains quarantined. No medical records created. No new paid services or production changes.

## Still open
- General parsing and OCR, malware isolation and signature freshness, privacy review, identity discrepancy resolution, durable review drafts, transactional clinical import, and downstream reminders.
- Continue vet requests, provider and marketplace workflows, Graph synchronization, notifications, Health ID sharing, insurance, visual QA, security and performance testing, subscription preparation and release review. Feature presence is not verification. No release clearance.

## Subsequent checks
- 3838a4f reached READY after typecheck, lint and 405 passing tests with four skipped. Signed-out requests to the protected Luna route on the prior preview returned a login redirect without clinical details. Browser screenshots blocked by Vercel sign-in.
- The next change adds an unsent Luna-only clinic request preview. There is no transport, persistence, or provider access. The scan receipt precondition helper uses a provisional 24-hour signature freshness limit and three attempts. It cannot grant access, validate PDF structure or perform scanning. Tests only use simulated receipts. All 16 local Node checks passed, including request and receipt checks.

## Offline PDF reader and practice import
- c7a17fc preview READY with 409 passing and 4 skipped. The first offline reader build 1064c68 stopped at TypeScript due to the missing NODE_ENV in its isolated child process. Set it explicitly to test.
- Development migration 20261217024449 adds an isolated practice schema and owner-only operation. Rolled-back test exercised the owner confirmation requirement, foreign user denial, private table denial and replay. Two submissions produced one simulated import and two due dates. No official clinical records, trust badges, attachments or notifications are involved. Edited values outside the two known fictional rows require review.
- The PDF worker is an offline test harness. Its separate process limits runtime and heap but is not a security sandbox. Keep it disconnected from incoming documents. OCR and real scanning remain pending.

- Windows OCR ran locally on the original, hash-pinned Luna sample raster at 1800 px width. The default OCR ordered vaccine data by column. Bounding-box reconstruction recovered both rows and all dates. The fixture parser verified the patient and both rows. Minor punctuation differences remain. No other documents tested. Local script policy prevented invoking a .ps1 file directly, so the same code ran inline without a policy change.
- 0ac68e9 typecheck and lint passed, 410 tests passed, 2 PDF tests failed with worker_failure, four skipped. Added a focused PDF check before the full preview suite and isolated diagnostic output.

## Document and booking demo verification
- f58fd6b READY after PDF.js cleanup fix. 412 passing, 0 failing, 4 skipped. TypeScript, ESLint, Next.js build passed. PDF tests covered synthetic 3-page input with an OCR gap, page limit, timeout, oversized and malformed files, invalid format and an encryption marker. Actual encrypted files and real inbox documents remain untested.
- Windows OCR test on both PNG and JPEG renderings of the same controlled Luna page recovered the same two named vaccines and four dates using word coordinates. The offline tool is restricted to that original file.
- Private market migration 20261217025059 applied to EverPaw-Dev. scripts/test-market-holds.sql passed with rollback before and after application. A user can simulate both roles within their own private demo. The database locks the opening, keeps one claim per slot, checks the current attempt on decisions and expires holds after ten minutes or at appointment start. Declines and expired holds allow a fresh attempt. This is not provider authentication. No email, payment or real appointment is issued.
- Local Node tests passed 19/19. True simultaneous multi-session booking tests, authenticated browser checks and provider confirmation by email remain outstanding. Rollback verification found zero leftover demo claims, events or practice imports.

## Provider response rehearsal
- ab0a9e2 preview READY with 415 passing, four skipped. Added an unsent email preview and a separate signed-in decision page. GET loads the active reservation only. The link identifies an attempt and is not a bearer credential. The private owner is acting out the provider role.
- Local Node suite 22 passed. The development rollback suite for private_market_holds passed again, including foreign and anonymous denial, duplicate response, expiration and stale attempt rejection.
- To exercise as a demo owner, open /openings/market, simulate a cancellation, select a pet, claim, expand Preview provider email, then choose Review appointment. Leave without responding to preserve a hold. Confirm once or decline to reopen. Old links should show unavailable.
- Still outstanding: authenticated UI walkthrough, separate verified provider recipient, controlled message delivery, provider authorization and notification integration. Never use the private demo link as real provider access.

## Linked provider and owner rehearsal
- Baseline 622353c READY, 418 passed, 4 skipped. Development-only migration 20261217030804 creates private sites, slots and requests. scripts/enroll-cuts-demo.sql enrolls the existing Cuts demo organization in fictional ZIP 28027. Enrollment is explicit and separate from business or clinical verification.
- scripts/test-linked-bookings.sql passed in rolled-back transactions before and after migration using two distinct development account identities. Covered publish, ZIP scope, pet ownership, duplicate claim, owner self-confirmation denial, stranger denial, decline, re-claim, stale attempt, confirmation, replay denial, owner calendar and unread state. No generated appointment retained.
- Provider dashboard → Smart Openings → publish. Separate owner → Openings → Nearby appointments → 28027 → claim. Provider → review and decide. Owner → Notifications and Care calendar. Separate practice schedule, no medical or live calendar write. Existing single-user practice remains.
- Exact ZIP only, account-scoped review links and unsent previews. No delivery recipient has been approved for booking emails. Multi-session races, authenticated browser rendering, live email delivery, and real booking remain unverified.

## Delivery controls
- Linked preview 9a7f551 READY, 421 passed, 4 skipped, typecheck and lint passed. Additional rollback checks covered expiration, direct denial, and cross-account unread isolation. No sample claims left behind.
- Optional explicit provider test action only. EVERPAW_BOOKING_TEST_TO is an encrypted preview branch variable. EVERPAW_BOOKING_TEST_FROM and EVERPAW_BOOKING_RESEND_KEY must be configured in Vercel for the everpaw-mobile preview only. Use a verified sender and a development sending-only key. No production credentials. Email tests use mock responses. No actual email was sent.
- The test link points to the protected provider page, requires fresh scheduling permission, and never confirms on GET. Only the fixed test inbox is accepted. Idempotency is scoped to the short-lived request. Provider delivery is not automatic.

## Smart Openings search, alerts and responsive layouts
Development migration 20261217134144 passed scripts/test-opening-alerts.sql before and after application using rolled-back fictional rows. One active search per owner. Matches use straight-line ZIP center distances for enrolled areas at save time. Refresh the search when adding locations. Matching alerts are in-app only and reflect available slots. The bell checks every minute while visible. Separate provider confirmation is still required. Booking cancellation invalidates calendar download access. Downloaded .ics copies are static and contain the start time only, with no invented duration.
The preview-only /dev-layout route renders inert synthetic owner and provider fixtures with the same presentation components. No real data or auth bypass. Production does not serve this route.
