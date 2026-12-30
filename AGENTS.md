# Working on Metric Atlas

Read [RUNBOOK.md](RUNBOOK.md) before changing the catalog, profiles or publishing workflow.

- For a comparison, search the Atlas first. Reuse an existing object whenever practical. When a new reference is needed, add something familiar and useful across projects within the authorized scope. Keep the subject separate from the reference. Choose the relevant measurement and check that the link opens the intended comparison. Follow [Help with a design](RUNBOOK.md#help-with-a-design). Keep private project information out of links, commits and pull requests.
- Show metric values first. Keep customary units behind a deliberate reveal. Verify the dimensions and units against the source and explain estimates. Images illustrate appearance only.
- Preserve item IDs, existing image slots and unrelated changes. Review the staged diff for private material. A request to compare or save locally grants no permission to publish. Public profile contributions require the contributor’s informed consent to the exact fields shared.
- Run `npm ci`, `npm test` and `npm run build` with Node.js 24. Exercise changed paths in a browser. Report the checks performed and any limits. A push to `main` triggers publication.
