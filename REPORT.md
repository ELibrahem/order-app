# Report

## Evidence

- Public repository: https://github.com/ELibrahem/order-app
- Last green run: https://github.com/ELibrahem/order-app/actions/runs/50323599564
- Red run from the deliberate endpoint break: https://github.com/ELibrahem/order-app/actions/runs/50318236924
- Merged pull request: https://github.com/ELibrahem/order-app/pull/1

## Scope

I wrote API tests and UI tests, but no unit tests, so the pipeline has two jobs instead of three: `api-tests`, and `ui-tests`, which waits for `api-tests` through `needs`. I kept the API and UI levels because the student-number rule names API and UI tests.

## Answers

### 1. Which defect did you find first, and which test exposed it? What was the fix?

Both defects were in `OrderService.checkout`, and both broke rules in the README. Both showed up in my first run of the tests against the original code. The discount test failed first in the output, because it runs before the quantity test in the same file.

- **Zero quantity was accepted.** The check was `quantity < 0`, but the README says quantity must be greater than zero. The API test "quantity zero returns 400" got 201, and the UI test "an invalid quantity shows the error message" found no error on the page.
- **A subtotal of exactly 100 got the discount.** The check was `subtotal >= 100`, but the README says the discount applies only above 100. The API test "subtotal of exactly 100 gets no discount" got 90 instead of 100.

The fix was in commit `99d6b70`: `quantity <= 0` and `subtotal > 100`.

### 2. Which of the three levels gave you feedback fastest? Which was slowest? Give the times you saw.

The API level gave feedback fastest, and the UI level was slowest. In every green run, `api-tests` was faster than `ui-tests`:

| Run | api-tests | ui-tests |
| --- | --- | --- |
| First push (`50317801115`) | 30 s | 33 s |
| Pull request checks (`50319068409`) | 23 s | 49 s |
| Revert (`50318424786`) | 15 s | 48 s |
| Green run after the merge (`50319439800`) | 21 s | 52 s |
| Latest green run (`50323599564`) | 13 s | 1 min 11 s |
| Red run (`50318236924`) | failed at 32 s | skipped |

These are GitHub's job times. They include checkout, Java and Node setup, the Maven build, and the npm install, not only the test steps.

### 3. Why do the UI tests run last, and what would happen to the pipeline time if you reversed the order?

The UI tests run last because they are the slowest. The UI job also installs Chromium and drives a browser through the whole stack, while the API tests only send HTTP requests. With `needs: api-tests`, the API job acts as a cheaper first check: when it fails, the UI job never starts, as the red run shows.

If I reversed the order, the UI job would run first and take between 48 and 71 seconds in my runs before the API tests started. A broken API would be reported later, and the pipeline would spend that UI time before reaching the failure. On a green run, the total time would be about the same, because the jobs run one after another either way. The difference only shows on a failed run.

### 4. What did you have to change in the tests so they could run on the pipeline and not only on your machine?

I did not change the test logic. The tests use relative paths such as `/api/orders` and `/`, and `playwright.config.ts` sets the base URL to `http://localhost:8080`, so the same tests run on my machine and in CI. The changes were around the tests:

- I committed `e2e/package-lock.json` (commit `2326f44`), so `npm ci` installs the same versions in CI as on my machine.
- I set `retries: 0`, so a retry does not hide a real failure.
- The workflow starts the backend in the background and waits for `http://localhost:8080` with curl retries, because the tests need the server to be up first.
- The UI job installs Chromium with its system dependencies, because a fresh CI runner does not have a browser.
- The Playwright HTML report is uploaded only when the UI tests fail, together with the traces.

### 5. One test that was flaky or failed for a reason you did not expect. What caused it?

No test was flaky in the runs I watched. Retries are off, and every green run passed on the first attempt. The failure I did not expect was the API test "quantity zero returns 400". I wrote it to expect 400 because the README says quantity must be greater than zero, but the original code returned 201 and created the order. The cause was the `quantity < 0` check in `OrderService`, which let zero through.
