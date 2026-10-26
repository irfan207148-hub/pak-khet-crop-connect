<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Business rules (permissions, offers, contact privacy, filters) live as pure functions in src/lib/rules.ts — keeps them testable and reusable when swapping storage.
- src/lib/store.ts reads Lovable Cloud and persists `act(rule)` changes through user-scoped RLS; seed() is test-only, never served to visitors.
- All UI text goes through src/lib/i18n.tsx (English/Urdu pairs) — Urdu switches the page to right-to-left.
- Applied Drizzle migrations are the database source of truth; supabase-schema.sql is retired planning material, not an executable migration.
- Admin access lives only in protected user_roles rows assigned by a trusted operator; no signup/admin self-promotion is allowed.
- Admins moderate listings and maintain sourced fair-price guidance; transaction asking prices and offers remain seller/buyer controlled.
