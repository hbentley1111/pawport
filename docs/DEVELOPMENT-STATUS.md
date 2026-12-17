# EverPaw development status • 2026-12-16 ET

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
