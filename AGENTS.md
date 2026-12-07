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

- New payment flows use TanStack server functions and public server routes, keeping historical provider orders readable; this keeps credentials server-only and avoids changing legacy purchases.
- Asaas charges are matched by order reference and confirmed transactionally in PostgreSQL; this prevents duplicate delivery and incorrect release on retries.
- The checkout input schema is shared between browser and server, and the browser persists order credentials before requesting a charge; this validates consistently and reuses the reference on retries.
- App server functions attach the session from the same Supabase browser client used by the admin pages; this keeps authenticated payment actions authorized without exposing credentials.
- The browser payment adapter calls the existing Wiapy checkout and order-status functions; the return page dispatches by the saved provider so historical Asaas purchases remain readable.
