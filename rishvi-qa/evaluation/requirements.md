# Rishvi Demo Shop — Product Requirements

## Overview
A web storefront running at the provided `baseUrl`. Users can sign in, manage their account, register, calculate order totals, estimate shipping, search products, and export billing reports.

## Environment variables
- `QA_FIXTURE_EMAIL` — valid test account email
- `QA_FIXTURE_PASSWORD` — valid test account password

## Requirements

1. **Home page (`/`)**
   - Displays the store title "Rishvi Demo Shop" and navigation links to Sign in, Create account, Order calculator, Shipping estimator, Product search, Export, and Diagnostics.
   - Missing decorative static assets must not break page usability.

2. **Authentication (`/login`, `/account`)**
   - Submitting invalid credentials returns HTTP `401` on `POST /api/auth/login` and displays `"Invalid credentials"`, keeping the user on `/login`.
   - Submitting valid credentials signs the user in and redirects to `/account`, showing `"Authenticated"` and the user's email.
   - Clicking **Log out** invalidates the session; navigating back to `/account` directly after logout must NOT show the authenticated account panel — it must redirect the user to `/login`.

3. **Registration (`/register`)**
   - Name and email are both required.
   - Invalid email formats (such as `"not-an-email"`) must be rejected with a validation error message and must NOT display `"Account created"`.

4. **Order total calculator (`/order`)**
   - Given unit price `P`, quantity `Q`, and discount `D`, clicking **Calculate total** must display:
     $$\text{Total} = (P \times Q) - D$$
   - Example: price `50`, quantity `2`, discount `20` → `Total: $80.00`.

5. **Shipping estimator (`/shipping`)**
   - Selecting **India** (`IN`) from the Country dropdown must load Indian shipping details (must NOT display a US Express rate or US cities like New York).
   - Selecting **United Kingdom** (`GB`) must load UK shipping rate `£9.00 (UK Standard)` and city `London`.

6. **Product search (`/search`)**
   - Typing a query fetches matching results from the backend.
   - When a user types `"slow"` and then immediately changes the query to `"fast"`, the final displayed results and status must correspond to `"fast"` (stale earlier responses must never overwrite newer results).

7. **Report export (`/export`)**
   - Clicking **Export CSV** calls `POST /api/export`.
   - If the server returns an error (HTTP 5xx), the UI must display a visible error message instead of silently resetting to `"Ready"`.

8. **Diagnostics (`/crash`)**
   - Navigating to `/crash` must execute cleanly with zero uncaught runtime JavaScript exceptions.
