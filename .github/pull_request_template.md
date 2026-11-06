## Summary

<!-- What changed and why. Link the issue if there is one. -->

## Checklist

- [ ] `npm run lint`, `npm run typecheck` and `npm test` pass locally
- [ ] If this changes `app/(main)/terms/**`, `lib/terms.ts`, `lib/plans.ts`, `lib/publicModels.ts` or `lib/config.ts`, I updated `lib/supportBot/**` or `public/docs/21-policies.md` — or this PR carries the `bot:skip` label (edits under `public/docs` are the bot corpus itself)
- [ ] I did not edit `public/docs/CHANGELOG.md` by hand (the changelog-sync workflow owns it)
- [ ] No secrets, `.env` values or private keys are included
- [ ] UI changes include a screenshot or recording

## Notes for reviewers

<!-- Anything risky, deferred, or worth a closer look. -->
