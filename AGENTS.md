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
- src/lib/store.ts is a localStorage demo store; replace its internals with Lovable Cloud calls, keeping the `act(rule)` call sites — UI stays unchanged.
- All UI text goes through src/lib/i18n.tsx (English/Urdu pairs) — Urdu switches the page to right-to-left.
- supabase-schema.sql is the planned database + RLS mirroring rules.ts; apply it as a migration when Cloud is enabled.
