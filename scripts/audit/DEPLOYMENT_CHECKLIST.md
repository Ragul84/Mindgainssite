# Release checklist

- [ ] Have an educational reviewer inspect the 60 correction preimages and explanations, including the replacement options. Assign the conflicting-key inventory and reasoning-marker hits and 46 Simple Interest classification leads. Preserve official accepted answers and distinguish repeated PYQs from accidental copies.
- [ ] Review the branch against its recorded baseline and reconcile the 13 local commits ahead of origin/main plus concurrent theatre work. Build from a clean checkout with the audit asset exclusions. Record the previous deployed Worker version and matching static asset release.
- [ ] Run the offline checks in FIX_LOG.md and the complete validation after resolving any merge conflicts. Compare summary.json and the queue with the previous run. If regenerating pages, run the app-only link cleanup and revalidate counts and sitemap.
- [ ] Verify the production-like build with read-only staging data and deploy only to an approved preview. Check actual quiz round/check endpoints, cache behavior, redirects, metadata, Tamil rendering and mobile interaction. Verify that internal audit output is excluded from the asset manifest.
- [ ] Review current dependency advisories and production access policies with the service owner. This branch requires no database migration or credential rotation.
- [ ] Obtain explicit authorization for production. Deploy the approved Worker and its matching assets together using the existing Wrangler release process.
- [ ] After release, verify the canonical and legacy URLs, the three worked examples, eligible count, random round scoring, app-only sitemap exclusions and Search Console URL inspection. Monitor field Core Web Vitals and error rates.
- [ ] If answers, routing or the quiz break, restore the recorded previous Worker and asset version. Verify the same learner journeys after rollback. Keep correction evidence and review records.
