<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Loan and matching calculations live as pure functions in `src/lib/loan-math.ts` and `src/lib/lender-matching.ts`, tested in `src/test/loan-rules.test.ts`; route files only render. Why: the rules stay testable and identical across screens.
- Every app screen is a route under `src/routes/_authenticated/`; data is read and written with the browser Cloud client and protected by per-user row-level security (`user_id = auth.uid()`). Why: each user must only ever see their own records.
- Shared screen pieces (`Card`, `Field`, `PageHead`, table styles) live in `src/components/ld.tsx`; reuse them instead of restyling per page. Why: keeps the look of the original LoanDesk consistent.
- Rupee amount fields use `AmountInput` from `src/components/ld.tsx` (value stays plain digits; parsing and formatting are `parseAmountInput`/`formatAmount`/`amountWords` in `loan-math.ts`). Why: every amount box types and reads the same way.
- `public.lenders` is one shared lender master: any unblocked signed-in user reads it, only the owner role writes it (enforced in RLS; the UI hides edit controls via `isOwner` from the `_authenticated` context). The lender form edits structured matching values and `describeMatch()` writes the comparison text columns from them. Why: lender policy is entered once, by the owner, with no duplicated fields.
- Backup JSON keeps the original standalone file's shape (`apps`, `flows`, `lenders` with `f`/`m`/`checked`). Why: users can import backups from the old HTML prototype.
- The owner is identified only by the `owner` role in `public.user_roles` (granted by a database trigger when the owner's email confirms sign-up), never by an email check in app code. Why: role checks must be enforced by the database, not the browser.
- Blocking is a row in `public.blocked_users`; every per-user data policy also requires `NOT is_blocked(auth.uid())`, and the `_authenticated` layout shows the paused screen. New per-user tables must include the same check. Why: a blocked user must lose access at the data level, not just in the UI.
- Owner-wide reads go through the `owner_list_users()` database function, which checks the owner role itself. Why: the owner sees account-level facts without gaining access to other users' records.
- Sign-in and "open app" links navigate to `/home`, which redirects via `landingPath()` in `src/lib/owner.ts`; never link them straight to a screen. Why: the first screen depends on the role and is decided in one place.
- Sign-up details are validated by `signupSchema` in `src/lib/signup.ts` and sent as sign-up metadata; the `on_auth_user_created_profile` trigger copies them into `public.profiles` via `save_signup_profile()`, which re-applies the same rules. App code never inserts profile rows. Why: the details are stored even when email confirmation delays the session.
