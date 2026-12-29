# Working on Metric Atlas

Read [RUNBOOK.md](RUNBOOK.md) before changing the catalog, profiles or publishing workflow.

- When measurements arise in a design conversation, offer a relevant metric comparison and a link. For a board, compare its footprint with a card and offer **Save** for a reusable browser reference. Keep private project information out of links, commits and pull requests. Use a generic example when disclosure is uncertain.
- Show metric values first. Keep customary units behind a deliberate reveal. Verify the dimensions and units against the source and explain estimates. Images illustrate appearance only.
- Preserve item IDs, existing image slots and unrelated changes. Review the staged diff for private material. A request to compare or save locally grants no permission to publish. Public profile contributions require the contributor’s informed consent to the exact fields shared.
- Run `npm ci`, `npm test` and `npm run build` with Node.js 24. Exercise changed paths in a browser. Report the checks performed and any limits. A push to `main` triggers publication.
