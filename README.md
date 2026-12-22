# Kettleworks QA automation

This repository contains automated tests for the [Kettleworks practice shop](https://interview-qa-task.vercel.app/). It tests what a customer and a shop owner can do in the browser, and checks the public product data directly over HTTP. It does not contain the shop's source code; Playwright runs against the deployed practice site.

- **UI tests** open a browser, interact with the app, and check what a user sees or can do.
- **API tests** send requests directly and check the response without opening a browser.
- **Basic accessibility, security and performance checks** use the same tools. They are deliberately simple so they are easy to explain.
- A **spec** is a test file. An **assertion** is an `expect(...)` check that tells Playwright what should happen.

The manual testing results are in [manual-testing/FINDINGS.md](./manual-testing/FINDINGS.md): 18 bugs (KW-001 to KW-018) and 9 enhancements (KWE-001 to KWE-009), each written as a ticket with steps, expected and actual results, and screenshots in [manual-testing/evidence/](./manual-testing/evidence/).

## Get started

Install **Node.js 22 or later** (which includes npm). Open a terminal in this repository, where [package.json](./package.json) lives, and run:

```sh
npm ci
npx playwright install chromium
npm run build
npm test
```

In order, these commands install the pinned dependencies, download the Chromium test browser, check the TypeScript code, and run the 20 baseline checks (14 UI and 6 HTTP). The baseline is expected to pass. Browser windows are visible by default (**headed mode**); the HTTP checks run without a window. An API-only run needs `npm ci` but does not need a browser download.

The test accounts and delivery details are synthetic. The practice app accepts any email and password; `qa.customer@example.com` is a customer, `qa.orders@example.com` is used for order history, and `admin@example.com` receives the documented shop-owner role. Use the practice site only: some tests submit sample orders or a review, or click Restock. No real payment or dispatch takes place there.

## Run and watch the tests

| Command | What it does |
| --- | --- |
| `npm test` | Runs the Chromium UI and API baseline, excluding known defects. |
| `npm run test:ui -- --workers=1` | Runs the Chromium UI baseline one test at a time, so it is easier to watch. |
| `npm run test:api` | Runs the six API/HTTP checks, including the basic security and performance checks. No browser opens. |
| `npm run test:cross-browser` | Runs the seven smoke checks in each of Firefox, WebKit and the iPhone SE emulation (21 tests). Install the extra browsers first, as shown below. |
| `npm run test:bugs` | Runs the 18 known-defect checks separately. These are expected to fail while the defects remain. |
| `npm run report` | Opens the HTML report from the most recent run. |

**Watch one spec or one scenario.** A file path selects the spec; `--project` selects where to run it; `--grep` (`-g`) filters by test name or tag. In an `npm run` command, `--` passes the arguments after it to Playwright.

```sh
# Watch the Chromium smoke tests in one browser at a time.
npx playwright test src/ui/smoke.spec.ts --project=chromium --workers=1

# Watch all three order-related scenarios.
npx playwright test src/ui/order.spec.ts --project=chromium --workers=1

# Watch only the practice order and order-history scenario.
npx playwright test src/ui/order.spec.ts --project=chromium -g "reopen it from order history"

# See the cart-to-checkout promo defect on its own.
npm run test:bugs -- -g KW-013

# See the two security bugs: unprotected /admin and script in reviews.
npm run test:bugs -- -g "KW-017|KW-018" --workers=1

# Run the accessibility scans, then open the report to read the attached axe results.
npx playwright test src/ui/accessibility.spec.ts --project=chromium
npm run report

# Run only the security and performance HTTP checks.
npx playwright test src/api/security-performance.spec.ts --project=api

# Preview what Playwright would run without opening a browser or sending requests.
npx playwright test --list
```

To try every browser project, first run `npx playwright install chromium firefox webkit`. Then run `npm run test:cross-browser` for the additional three projects, or `npx playwright test src/ui/smoke.spec.ts --workers=1` to watch smoke in all four UI projects, including Chromium. A plain `npx playwright test` without filters selects all projects **and** includes the known-defect tests.

### Why only smoke runs across all four UI projects

[playwright.config.ts](./playwright.config.ts) defines the site URL, headed mode, and the projects. A Playwright **project** is a named test configuration. Its `testMatch` pattern decides which files it picks up. The device presets specify the browser engine for UI projects.

| Project | Browser or request mode | Files it picks up |
| --- | --- | --- |
| `chromium` | Desktop Chrome preset (Chromium engine) | `**/ui/*.spec.ts`: smoke, order, accessibility and known defects |
| `firefox` | Desktop Firefox | `**/ui/smoke.spec.ts`: smoke only |
| `webkit` | Desktop Safari preset (WebKit engine, not the Safari app) | `**/ui/smoke.spec.ts`: smoke only |
| `mobile` | WebKit with iPhone SE emulation, not a physical phone | `**/ui/smoke.spec.ts`: smoke only |
| `api` | Direct HTTP requests | `**/api/*.spec.ts`: catalog and security/performance HTTP checks |

Smoke matches the Chromium wildcard and the three exact smoke patterns. Order, accessibility and known defects match only the Chromium wildcard. This gives the core flows broad browser coverage without repeating every order flow and defect check in every browser. KW-015 sets a narrow viewport within Chromium; it is not run by the `mobile` project.

## What each spec checks

### [smoke.spec.ts](./src/ui/smoke.spec.ts) — seven quick checks of the main flows

| Scenario | What the test verifies |
| --- | --- |
| Filter and open a product | Selecting Bakeware shows the three expected products. Opening the Loaf Tin shows its name and a price of ₹740. |
| Sort by price | Sorting the full catalog low to high puts the Wooden Spatula Set first. This checks the first result, not the order of every product. |
| Customer sign-in and sign-out | The account shows the customer's email and role, the admin link is absent, and the sign-in link returns after sign-out. |
| Shop-owner inventory | The owner can open Inventory and see zero stock for the Carbon Steel Tawa. |
| Out-of-stock product | The Carbon Steel Tawa's Add to Cart button is disabled. |
| Cart after refresh | The Loaf Tin is still in the cart at quantity 1 after a reload; removing it shows the empty cart. |
| Empty checkout | Submitting a blank delivery form shows required name and PIN messages and keeps the shopper on checkout. |

### [order.spec.ts](./src/ui/order.spec.ts) — three broader UI scenarios

1. **Place and reopen a practice order.** Sign in as the order customer, add a Loaf Tin, fill in sample delivery details, and place the order. The test checks the confirmation heading, the ordered item, and an order URL ending with a generated reference such as `KW123`. It extracts that reference, opens the matching entry in order history, and checks that it returns to the same order URL. It does not rely on a fixed order number.
2. **Compare inventory with public product data.** Read `/api/products` directly, then sign in as the owner in the browser and open Inventory. The test checks the number of rows against the API product count and compares each product's displayed stock with the API stock by product ID. It does not change stock.
3. **Recover from an invalid product link.** Open a product URL with a nonexistent ID. The test checks that the not-found heading and a back-to-shop link are visible. It does not click the link or check the HTTP status.

### [catalog.spec.ts](./src/api/catalog.spec.ts) — two direct HTTP checks

1. **Check the catalog response.** `GET /api/products` must return HTTP 200 and JSON with a `products` array. The test checks representative items (including the Loaf Tin's price and the Tawa's zero stock), required fields, unique product IDs (SKUs), positive prices, and nonnegative whole-number stock counts.
2. **Check a product page response.** The test confirms that the Cast Iron Kadai is in the catalog, then sends a `GET` request to its product URL and expects HTTP 200 with an HTML content type. It does not render the page or assert its visible content.

**Why there is no login here:** `GET` is a request to read a resource. Whether login is needed depends on the endpoint, not on the method. The storefront catalog is public, so the built-in Playwright `request` fixture can call it directly. Owner inventory access and checkout are exercised in the browser; this suite does not call a login or checkout API.

### [security-performance.spec.ts](./src/api/security-performance.spec.ts) — four basic HTTP checks

These are simple checks a manual tester can explain without security or performance tooling. All four currently pass.

1. **HTTPS with HSTS.** The site URL uses `https:`, and the homepage sends a `Strict-Transport-Security` header, which tells browsers to always use HTTPS for this site.
2. **Catalog API rejects writes.** A `POST /api/products` with a fake product must be refused (HTTP 405, "method not allowed"), so nobody can add products through the public endpoint.
3. **Homepage response time.** `GET /` must respond within a 2-second budget.
4. **Catalog API response time.** `GET /api/products` must respond within the same 2-second budget. It currently takes about 0.7 s.

A **budget** is a simple pass/fail limit. These checks catch a severe slowdown; they are not a load test.

### [accessibility.spec.ts](./src/ui/accessibility.spec.ts) — four automated accessibility scans

Each test opens a page (catalog, product, login, and checkout with an item in the cart) and runs [axe-core](https://github.com/dequelabs/axe-core), a widely used accessibility rules engine, for WCAG 2.1 level A and AA rules. A test fails only if axe reports a **serious** or **critical** violation. All four currently pass. The full axe result is attached to each test in the HTML report (`npm run report` → open a test → **Attachments**), including minor issues such as those logged as KWE-008 and KWE-009.

An automated scan finds only some accessibility problems. Keyboard use is checked separately in KW-009, and narrow-screen layout in KW-015.

### [known-bugs.spec.ts](./src/ui/known-bugs.spec.ts) — 18 separate defect checks

Each test has an issue ID and asserts what the app **should** do. For example, KW-013 checks that `SAVE10` appears in the cart, then checks that the discount carries over to the checkout summary. The latter assertion fails when checkout drops the discount. The `@known-bug` tag keeps these checks out of the default baseline.

| ID | Expected behavior |
| --- | --- |
| KW-001 | Two units are reflected in the cart line total and checkout totals. |
| KW-002 | GST is not added again when the advertised price already includes it. |
| KW-003 | The cart shows the same INR currency as the storefront. |
| KW-004 | Adding zero units does not create a priced cart line. |
| KW-005 | The cart does not retain a quantity above the displayed stock. |
| KW-006 | Featured pagination shows each SKU from the public API exactly once. |
| KW-007 | Searching for `kadai` shows the matching product instead of staying loading. |
| KW-008 | Restocking the out-of-stock Tawa updates the displayed count. |
| KW-009 | Keyboard focus moves inside the care dialog, and Escape closes it. |
| KW-010 | A signed-out reviewer is not labeled a verified buyer. |
| KW-011 | A cash-on-delivery order is not marked paid at confirmation. |
| KW-012 | Checkout does not accept letters as a mobile number or PIN. |
| KW-013 | The `SAVE10` discount carries from the cart to checkout. |
| KW-014 | Sorting by price preserves the active Bakeware category. |
| KW-015 | The owner's inventory page fits a 320 px viewport without horizontal page overflow. |
| KW-016 | The cart badge clears when a completed order leaves the cart empty. |
| KW-017 | Signed-out visitors and customers cannot use the owner's inventory by opening `/admin` directly. |
| KW-018 | Review text is shown as plain text; HTML or script typed into a review does not run. |

## Manual testing findings

[manual-testing/FINDINGS.md](./manual-testing/FINDINGS.md) contains every manual finding as a ready-to-file ticket:

- **Bugs KW-001 to KW-018.** Every bug also has an automated check above.
- **Enhancements KWE-001 to KWE-009.** These cover usability, copy, mobile input, sign-in validation, review length and accessibility structure.
- **Testing notes.** These cover browsers, performance (including Lighthouse scores), security and accessibility: what was checked, what passed, and what was out of scope.

Screenshots are in [manual-testing/evidence/](./manual-testing/evidence/) and are linked from each ticket. The Lighthouse JSON reports are in [manual-testing/evidence/lighthouse/](./manual-testing/evidence/lighthouse/).

## How the repository is designed

| Location | Responsibility |
| --- | --- |
| [src/ui/](./src/ui/) | Browser scenarios and their expected results. |
| [src/api/](./src/api/) | Direct HTTP checks using Playwright's built-in `request` fixture, including basic security and performance checks. |
| [src/pages/](./src/pages/) | Page objects for the catalog, product, account, cart, checkout, inventory and orders, plus the shared header component. |
| [ui-fixtures.ts](./src/support/ui-fixtures.ts) | Gives each UI test a `shop` object with page objects that share that test's isolated Playwright page. |
| [test-data.ts](./src/support/test-data.ts) | Shared seeded products, test accounts and sample delivery details. |
| [manual-testing/](./manual-testing/) | Manual findings written as tickets, with screenshot evidence. |
| [playwright.config.ts](./playwright.config.ts) | Test discovery, browser projects, base URL and reporting settings. |
| [package.json](./package.json) | Dependencies and the named commands used above. |

### Page Object Model, with an example

The **Page Object Model (POM)** separates *how to use a page* from *what the test expects*. A page object owns locators (how Playwright finds elements) and actions (such as applying a promo). A spec calls those actions and checks the result.

For example, the promo test uses the shared header to open the cart, calls `cart.applyPromo('SAVE10')`, and then checks `expect(cart.discountFor('SAVE10')).toBeVisible()`. If the promo field's label changes, update the locator in [cart.page.ts](./src/pages/cart.page.ts); if the expected behavior changes, update the assertion in the spec. The API tests do not need page objects because they talk directly to HTTP endpoints.

## Read the results

1. Check the terminal for the test name, browser project, and pass or fail result.
2. Run `npm run report` and open the failed test to see the assertion, expected and actual values, and any screenshot or trace Playwright captured. A trace lets you inspect the browser steps after the run. The report reflects the **most recent** run, so open it before starting a different demo if you want to show that result.
3. For a known defect, confirm the test reaches the intended assertion. A failure during setup or navigation does not prove the defect. If the assertion starts passing, check whether the app fixed the issue.

Generated reports and failure diagnostics are local and ignored by Git. The tests assume the practice site's seeded catalog. To point them at another instance of the same practice app, set `KETTLEWORKS_URL`; do not point them at a production store.
