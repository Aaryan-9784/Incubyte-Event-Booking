# Incubyte Assessment Submission Checklist

Verified evidence ledger for **Event Ticket Booking System** (`main` branch).

---

## 1. Repository & Public Accessibility

| Check                                    | Status                | Evidence                                                                                                                                                                           |
| ---------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public GitHub repository                 | **VERIFIED**          | `https://github.com/Aaryan-9784/Incubyte-Event-Booking` returned HTTP `200` unauthenticated; API `commits/main` matched local `HEAD` (`7024fcf6fc97bfbd3da430562d9fbdd043546cc1`). |
| Required root artifacts on `origin/main` | **VERIFIED**          | Verified via GitHub Contents API: `.github`, `.gitignore`, `.prettierrc`, `.prettierignore`, `README.md`, `backend`, `docs`, `frontend`, `prompts`, `render.yaml`, `test-report`.  |
| Fresh repo & commit timeline             | **VERIFIED**          | Initial commit `d532e34` dated `2026-12-10`, chronological `test:` -> `feat:` -> `fix:` commits ahead of the `13th December, 10 PM` deadline.                                      |
| AI Co-authorship trailers                | **PARTIAL (`21/22`)** | Commits `d532e34..f72e18e` (`21` commits) include `Co-authored-by: Google Antigravity <antigravity@users.noreply.github.com>`; manual commit `7024fcf` omitted the trailer.        |
| Zero secrets / build artifacts tracked   | **VERIFIED**          | `.env`, `backend/.env`, `backend/.env.test`, `frontend/.env` ignored via `git check-ignore -v`; zero tracked `node_modules/`, `dist/`, or credential values.                       |

---

## 2. CI/CD Pipeline (`.github/workflows/ci.yml`)

| Check                                 | Status                                   | Evidence                                                                                                                                                                         |
| ------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Current remote run status (`7024fcf`) | **FAILED (Fixed Locally, Pending Push)** | GitHub Actions run `48823446229` failed before job creation due to `Unrecognized named-value: 'secrets'` on step `if:` line 53 of `.github/workflows/ci.yml`.                    |
| Fix applied locally                   | **FIXED (Unpushed)**                     | Moved `TEST_DATABASE_URL` check inside shell `run: \|` using step `env:` in `.github/workflows/ci.yml`. Requires push to `origin/main` to turn remote GitHub Actions runs green. |

---

## 3. Core Functional & Automated Test Evidence

| Suite / Check                                                             | Status       | Verified Output                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend unit & HTTP tests (`npm run test:unit`)                           | **VERIFIED** | `10` suites passed, `74` tests passed, `0` failed, `0` skipped (`test-report/backend-unit-results.json`).                                                                                                                                                                                 |
| Backend PostgreSQL integration & concurrency (`npm run test:integration`) | **VERIFIED** | `2` suites passed, `5` tests passed (`event_booking_test` schema with `assertSafeTestDatabase()`): concurrent booking zero-oversell (`[201, 409]`), concurrent cancel single-restore, TX rollback, seat/delete guards, auth persistence (`test-report/backend-integration-results.json`). |
| Frontend UI & integration tests (`npm test`)                              | **VERIFIED** | `5` test files passed, `20` Vitest + RTL tests passed (`test-report/frontend-test-results.json`).                                                                                                                                                                                         |
| Clean install, lint, format, typecheck, build                             | **VERIFIED** | Both `backend/` (`npm ci --include=dev`, `prisma generate`, `tsc`, `eslint`, `prettier`, `npm run build`) and `frontend/` (`npm ci`, `tsc -b`, `eslint`, `prettier`, `vite build`) exited `0`.                                                                                            |

---

## 4. Live Deployments & Interactive UI Verification

| Check                                                                     | Status                        | Evidence & Notes                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel Frontend (`https://incubyte-event-booking.vercel.app`)             | **VERIFIED**                  | Unauthenticated `GET /` returned HTTP `200`; SPA rewrite routes `/login`, `/events`, `/register` verified.                                                                                                                                                              |
| Render Backend (`https://incubyte-event-booking.onrender.com/api/health`) | **TIMED OUT IN LATEST AUDIT** | Returned `200` earlier (`2026-12-11T14:23 IST`), timed out (`90s`) on cold-start probe at `22:18 IST`. Local fix applied in `backend/src/server.ts` so `app.listen(env.PORT)` binds immediately before `connectDatabase()`, awaiting push + Render deploy confirmation. |
| Application screenshots (`screenshots/`)                                  | **PENDING**                   | No `screenshots/` directory exists yet; automated Chrome DevTools (`DevToolsActivePort`) was unavailable locally. Real UI screenshots must be captured and committed to `screenshots/` + `README.md` without synthetic mockups.                                         |

---

## 5. Submission Deliverables

- [x] Public GitHub repository (`https://github.com/Aaryan-9784/Incubyte-Event-Booking`)
- [x] Comprehensive `README.md` with `"My AI Usage"`, setup, migrations, live URLs, and test report link
- [x] Automated test report (`test-report/TEST_REPORT.md` + Jest & Vitest JSON reports)
- [x] Complete original (credential/path-redacted) AI session logs (`prompts/session-01-master-prompt-1.jsonl` + `prompts/session-01-continuation-prompts-2-and-3.jsonl`)
- [ ] Green GitHub Actions CI run on `origin/main` (local fix in `.github/workflows/ci.yml` pending push)
- [ ] Confirmed live Render `/api/health` `200` after `server.ts` non-blocking port-bind fix is pushed
- [ ] Genuine UI screenshots in `screenshots/` embedded in `README.md`
