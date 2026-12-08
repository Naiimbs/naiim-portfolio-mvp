# Sprint 2 — Website Evolution Audit

**Working branch:** `sprint-2/website-evolution`  
**Baseline:** `migration/react-phase-1`  
**Audit date:** 2026-12-08  
**Status:** Initial audit completed; Services content revised in the saved CMS draft; inactive homepage content hidden in the working CMS configuration. Authenticated visual QA and publication remain open.

## 1. Verified baseline

- The repository is a React 18 + Vite application backed by Supabase CMS, with EN/FR/AR localization and RTL support.
- The README already describes the platform as a content-managed digital experience with a custom CMS/page builder. The public positioning should make the **Experience Management Platform (EPM)** concept clearer rather than presenting the site as a static CV.
- The Supabase project `mywebsite` is `ACTIVE_HEALTHY`.
- The active/default code branch is `migration/react-phase-1`. This Sprint 2 work is isolated on `sprint-2/website-evolution`.

## 2. Current website and CMS findings

### Home

- The homepage is CMS-driven through `HomePage.jsx` and `PageRenderer`.
- The Home page has 10 CMS sections: hero, 4I workflow, independent builds, MHAF Accessibility use case, Copilot/Career, Lab, About, Contact, and two project-list/grid modules.
- The working CMS configuration contains the approved four 4I steps with EN/FR/AR localized copy. The published snapshot remains unchanged.
- Per owner direction, the inactive **Copilot + Career** homepage section is now hidden in the working CMS configuration (not deleted).
- Naïm Copilot was also removed from the homepage hero's “currently building” items and from the independent-builds list in EN/FR/AR. This avoids presenting an inactive prototype as a current active build while preserving its project page and source content.
- The separate project-list section currently has no explicit project IDs; the adjacent project-grid module is retained for the selected case studies. Review the rendered result before any further consolidation.
- The Lab, About and Contact modules remain visible pending browser QA; do not remove them solely based on empty CMS config objects because their rendering may be component-driven.
- The live CMS snapshot and actual responsive visual behavior still need browser QA.

### About

- The About page is published and CMS-driven.
- It currently contains nine visible editorial sections: hero, journey from mechanical engineering, philosophy, expertise, selected work/proof, sharing, current builds, human side, and closing CTA.
- Review the full copy and section order against the EPM + 4I positioning. Preserve the human/autodidact story and distinguish independently built products from enterprise contributions.

### Services

- A Services page already exists in Supabase with slug `services`, but its page status is `draft`.
- Its Content Registry entry is also `draft` and `private`, with route `/p/services`; it is therefore not publicly accessible yet.
- It has 16 visible CMS sections, localized in Arabic, French, and English. The current structure covers: hero, approach, engagement models, capabilities, 4I method, technical ecosystem, selected work, training/team enablement, engagement approach, and final CTA.
- The Services page’s own 4I method section uses the approved four steps (I Think, I Design, I Experiment, I Build) with localized AR/FR copy; keep it as the reference when aligning the homepage.
- The existing copy includes an explicit disclaimer that listed training themes are adaptable services and are not a claim that every programme has already been delivered. Preserve this evidence-conscious framing.
- All pricing/rate/currency information has been removed from the Services page content. Engagements are described as scoped around the client's needs, with no published price.
- The header navigation currently has no visible Services item. Add it only as part of the release that makes the page public.
- The page has no published snapshot yet; review and preview the saved draft before changing publication state.

### LinkedIn recommendations / testimonials

- The current database has no dedicated testimonials/recommendations table.
- The existing page-section types also do not include a dedicated testimonials section.
- No recommendation text or attribution was available in the materials inspected for this audit.
- Two CV PDFs were attached to the conversation, but the available file-reading/materialization path failed for both. Their contents were not used in this audit; career-history updates based on those versions remain pending. Do not fabricate or paraphrase endorsements. Obtain the exact text, author name/title/company, LinkedIn source URL where available, and permission to republish.
- Implement a structured, reusable CMS presentation for recommendations only after agreeing the content model and editorial controls. Keep recommendations separate from project case studies and self-authored claims.

## 3. Initial implementation priorities

1. **Positioning and narrative**
   - Make EPM understandable as a living, manageable digital experience—not just a portfolio.
   - Align the homepage and About page with the approved 4I framework.
   - Keep the professional story credible: design + implementation + systems integration + AI-assisted building.

2. **Services publication readiness**
   - Review each section and all three language variants.
   - Verify engagement model/capability cards, CTA destinations, responsive layout, and SEO metadata.
   - Preview the saved CMS draft; publish only after content, links, language and visual checks.
   - Add a visible Services navigation item in the same release.

3. **Recommendations**
   - Design a CMS-managed testimonials/recommendations component with exact source wording and attribution.
   - Add entries only after receiving the source content and republishing permission.

4. **Experience quality**
   - Audit responsive behavior, accessibility, performance, metadata/canonical routes, and navigation consistency.
   - Test EN/FR/AR, RTL, CMS preview, published snapshots, and mobile/desktop layouts.

5. **Release**
   - Keep code changes on this branch, validate build and localization, review the diff, and use the established deployment/rollback process.
   - Do not modify production CMS publication state or deploy until the page content and QA gates are resolved.

## 4. Open inputs / release gates

- Canonical spelling confirmed by the owner: **Assestini**. Use this spelling consistently in website copy and project references. The existing public route remains `/work/assestini`.
- Supply the LinkedIn recommendations in their original wording, with author details and source links; confirm permission for website republication.
- Complete live visual QA against the deployed website; public web metadata alone is not sufficient evidence of the current rendered experience.

## 5. Staged homepage CMS changes

- Updated the working CMS configuration for the homepage workflow section to the four approved 4I steps: **I Think, I Design, I Experiment, I Build**, with localized EN/FR/AR titles and descriptions.
- Set the legacy **Home · Copilot + Career** section's `is_visible` flag to `false`; the row and its content remain preserved.
- Removed the inactive Naïm Copilot card from the homepage hero's “currently building” items and the independent-builds list in all three languages.
- Verified the hidden section remains in the CMS with `is_visible=false`, and the homepage hero and independent-builds lists no longer contain Naïm Copilot.
- The Home page remains `published`; its `published_at` and `published_snapshot` were not changed. These are staged working-CMS changes and are not yet the public version. Review them in the authorized CMS preview and deliberately publish through the normal workflow only after QA.

## 6. Evidence inspected

- Repository `README.md`, `package.json`, `src/App.jsx`, `src/pages/HomePage.jsx`, `src/pages/AboutPage.jsx`, `src/pages/CmsDynamicPage.jsx`, `src/components/cms/PageRenderer.jsx`, and `src/styles/services-page.css`.
- Supabase page records, page sections, Content Registry entries, and navigation items for the `mywebsite` project.

## 7. Services page content review

A detailed review of all 16 CMS sections and the EN/FR/AR publication preparation is documented in [Services Page — Content Review & Publication Readiness](services-content-review.md). The draft no longer displays any price/rate information. It remains private and unpublished pending visual preview and final editorial checks.


## 8. Visitor-first experience review

The broader first-pass page audit and experience direction are documented in [Visitor-First Experience Plan](visitor-first-experience-plan.md). It covers the public routes, draft pages, navigation, work catalogue, language behavior, accessibility baseline, visitor journeys and remaining owner decisions.

- Staged a new visitor-first Home hero headline and supporting copy in EN / FR / AR. The message now explains the outcome (making complex digital products easier to use) and the combination of product thinking, UX/UI and hands-on implementation. The primary CTA now routes directly to `/work`.
- Verified all three localized hero variants in the working CMS. The Home page's published snapshot hash and publication timestamp remain unchanged.
- First-pass review identified additional page-level issues: the Work catalogue had marked inactive Naïm Copilot as featured (now corrected); the AI LAB form language has been aligned to an expression of interest; the Blog CMS shell is stale relative to the app-driven Blog route and contains duplicate legacy contact blocks (email now corrected); My Journey overlaps the About narrative and has no active EN counterpart; and the homepage project-list module may be redundant beside the project grid.
- No further public content was published. These findings are staged for the next review and implementation pass.


## 9. Owner-confirmed contact and follow-up corrections

- Owner confirmed **hi@naiimbsili.com** as the single canonical public contact email.
- Replaced `hello@naiimbsili.com` with `hi@naiimbsili.com` in all matching CMS page-section configs and Content Registry metadata. Verification found zero remaining old-email occurrences in `page_sections.config`.
- Updated the AI LAB lead form copy in EN / FR / AR to collect an expression of interest while the programme is being prepared. Removed the unsupported French promise to reserve a place in a free session. The page remains draft/private.
- Set the inactive Naïm Copilot project's `is_featured` to `false`, matching Career OS. Both records remain `published` and their routes are preserved; no public case study was deleted or unpublished.
- Re-verified that the Home page remains published with the same publication timestamp and published-snapshot hash. No CMS page was published as part of these updates.


## 10. Homepage project-card review — verified implementation findings

A source-level review of `src/components/cms/sectionRegistry.jsx`, `src/components/work/SelectedWorkSection.jsx`, `ProjectCard.jsx` and `MiniProjectCard.jsx` identified a more specific issue than the initial CMS-only inspection:

- The Home CMS currently has a `project_list` section titled “Independent Builds & Prototypes” with one explicit entry (MHAF Accessibility), followed by a separate `project_grid` titled “Selected Case Studies” with an empty `projectIds` array.
- The generic `ProjectGridSection` implementation treats an empty `projectIds` array as a request to load the first six records from `getAdminProjects()`. That means the visible selection is not editorially explicit and can depend on the service's returned ordering. The empty CMS selection must not be mistaken for an intentional curated set.
- The generic `ProjectListSection` renders its wrapper even when its project array is empty. The separate bottom-of-page “Project List” CMS section is empty, while the “Project Grid” is also unconfigured. These are candidates for removal from the visible page once the section order and replacement are verified.
- A richer, data-driven homepage implementation already exists: `SelectedWorkSection.jsx` reads the public Content Registry, filters to supported public case-study routes, and renders featured projects with `ProjectCard` plus non-featured projects with `MiniProjectCard`. However, the current CMS page sections use the generic `project_list` / `project_grid` types rather than the `selected_work` composite type, so this richer component is not currently wired into those CMS slots.
- The richer card design supports a localized title, kicker, short description, tags, image, badge and case-study link. This is a stronger foundation than the generic grid's category badge, 200px image and generic “View Project” button.

### Recommended homepage card composition

Use one editorial “Selected work” section, not two competing project modules:

1. **Assestini — Independent product / concept in development.** Keep its early-stage status explicit; show product thinking and operational workflow design without implying commercial release.
2. **WINNI — Independent product experience.** Lead with the QR-based recovery experience and the principle that a finder should not need to register.
3. **Saudi Banking — Professional contribution.** Label it clearly as work contributed to within WEVIOO / ENVNT, with confidential client details omitted. Emphasize UX flows, Figma and Mendix UI implementation rather than implying sole ownership.

Keep Cha9a9a, DGA, MODHS and other work available in the full Work catalogue or as compact secondary links. Do not mix prototypes, independent products and professional contributions without visible labels. Avoid presenting Naïm Copilot or Career OS as current builds.

### Visual card direction

- Use a responsive editorial grid: one large lead card plus two supporting cards on desktop, stacked cleanly on mobile.
- Each card should include one strong project image, a small context/status label, a clear title, a one- or two-line description of the problem/contribution, and a consistent “View case study” link.
- Use the same image ratio and text hierarchy across cards; avoid excessive tags and decorative badges.
- Use localized card content in EN / FR / AR, and ensure Arabic RTL changes the reading order as well as alignment.
- Keep the full catalogue link visible at the section heading.

### Data and release caution

- The project table and Content Registry are separate sources. A previous update set Naïm Copilot's `projects.is_featured=false`, but the latest direct Content Registry query still showed `content_registry.featured=true` for `naim-copilot`. The homepage's richer `SelectedWorkSection` treats the Content Registry as authoritative. This mismatch must be reconciled before wiring that component into the homepage; do not claim that the Copilot card is fully unfeatured on the live homepage yet.
- The current CMS page sections and published snapshot must remain untouched until the replacement section is previewed in EN / FR / AR, including RTL and mobile.
- No homepage card or visibility change was published as part of this source review.


## 11. Work, Blog and Resources — second-pass implementation review

### Work catalogue

- The published CMS Work page contains one visible `work_catalog` section. The section registry maps this to the dedicated `WorkCatalog` component, which reads published/public case studies from the Content Registry. The one-section shell is therefore intentional and is not an empty page.
- Both `WorkCatalog` and the homepage `SelectedWorkSection` use the Content Registry as the authoritative source for case-study membership, public route support and featured ordering. Featured entries become large `ProjectCard` cards; non-featured entries become compact `MiniProjectCard` cards.
- The public Work catalogue is the right place for the complete set. The homepage should remain a curated introduction rather than duplicate the entire catalogue.
- The current homepage featured set includes WINNI, Assestini, Cha9a9a and (before this audit correction) Naïm Copilot. The four items do not yet express the best balance of independent products, an early-stage concept and professional contribution. Recommend a deliberate four-card set after card image and copy review: MHAF Accessibility (live independent product), WINNI (implemented independent experience), Assestini (concept in development), and Saudi Banking (professional team contribution). This is a recommendation only; do not change the other featured flags without owner confirmation.
- Corrected the Content Registry record for Naïm Copilot to `featured=false`, matching the prior `projects.is_featured=false` change. Its published status and public route are preserved. This removes the data-source mismatch for the homepage's authoritative query.

### Project-card content and imagery

- `ProjectCard` renders a featured image only when `heroImage` exists, then a badge, kicker, title, description, tags and case-study link. Several current featured entries lack `heroImage`, so they fall back to a text-only card body without the intended visual anchor.
- The homepage currently lays out featured cards in four equal columns at extra-large widths. A better editorial hierarchy would be one lead card and two or three supporting cards, or a balanced 2×2 grid if four cards remain featured. Mobile should stack cards without truncating the core contribution.
- The supplied “Références de missions et projets similaires” document supports a careful distinction: Saudi Banking and MODHS/DGA are WEVIOO / ENVNT professional team contributions, whereas MHAF Accessibility and Naiim Portfolio/CMS are independent products. WINNI is an implemented independent experience; Assestini is a concept in development; MHAF Meet is a prototype; MHAF Cloud and Cha9a9a are experiments. Keep these statuses visible and do not imply client ownership or commercial outcomes that are not documented.
- Do not use generic AI-generated project screenshots as final portfolio evidence. Use verified project captures from the existing case-study assets, with explicit alt text and a consistent image crop. Assestini currently has no `heroImage` in its Content Registry record and needs a deliberate cover selection from its case-study media before becoming a lead card.

### Blog

- The Blog route is app-driven and loads published posts via `getPublishedBlogPosts()`; the CMS Blog page supplies header text/SEO only. The stale CMS Blog section shell is not the source of article cards.
- Current Content Registry inspection found six public published blog records. Several published articles have Arabic variants but no French variant; one has no French or Arabic variant. Category labels are stored as English values and rendered directly in the category chips and article cards, so they are not localized with the article title/excerpt.
- The listing uses a featured post only to choose the first matching record; current public published records do not have a featured flag set. The page therefore falls back to the first returned post. Decide whether to intentionally feature one editorially strong article or remove the implied featured behavior.
- Keep the published article dates and reading-time values where present; do not invent missing values. Review article detail pages separately for language fallback, internal links, cover alt text and content completeness.
- Recommended improvements: localize categories and filter labels; use a stable featured-post choice; provide an honest language availability/fallback cue; ensure search covers localized title/excerpt; and review empty states and pagination as the catalogue grows.

### Resources

- The Resources route is app-driven and loads records from the resource service, not the draft CMS Resources shell.
- The public registry currently contains 11 published/public resources. Localization is mixed: some have EN/FR/AR, while others have no Arabic/French variant. Avoid presenting a language switch as if every resource is translated; retain the original-language label and a clear fallback when a localized description is absent.
- Resource cards expose type, optional featured marker, version, description, tags, asset count and explore link. Their preview carousel auto-advances every 4.5 seconds and pauses on hover/focus; verify keyboard operation, reduced-motion behavior and pause controls. The current implementation does not expose a persistent pause/play control.
- Resource categories and use-case filters should be checked against actual metadata values; do not add categories solely to make the taxonomy look complete. Review individual resource detail pages, downloads, external destinations and asset availability before treating the catalogue as fully audited.

### Next pass

1. Inspect individual article/resource detail routes and check localized fallbacks and link integrity.
2. Confirm the homepage selected-work composition and card image assets; only then stage a deliberate featured set.
3. Remove or hide the empty generic homepage project-list/grid modules in the CMS draft after replacing them with the existing `selected_work` composite section and previewing it.
4. Perform authenticated desktop/mobile and RTL visual QA; no visual QA has been completed in this pass.


## 12. Homepage and About / My Journey structure — follow-up verification

- Re-queried the current working Home section rows. The visible sequence is: Home Hero; 4I Method; Independent Builds & Prototypes (one configured project); MHAF Accessibility Use Case (six workflow steps); Lab; compact About; Contact; then an empty “Featured Projects” project-list section and an empty “Selected Case Studies” project-grid section. The legacy Copilot + Career section remains hidden.
- The two workflow sections are not duplicates: one communicates the four-step 4I method; the other is a six-step MHAF Accessibility product use case. Preserve their distinct purposes.
- The bottom “Featured Projects” list has zero projects configured, and the “Selected Case Studies” grid has no explicit project IDs or configured project objects. The generic project grid then falls back to the first six rows from the legacy projects service, which is not an intentional editorial selection. The bottom list renders an empty list wrapper. Replace these two bottom modules with one `selected_work` composite block, using the Content Registry as source of truth, after previewing order and spacing. The existing “Independent Builds & Prototypes” row is separately configured with one project and should be reviewed for overlap before deciding whether to keep it as a compact section or fold it into the unified selected-work block.
- Contact currently appears before the empty project modules in CMS sort order. A curated selected-work block should appear before the closing contact section, not after it.
- About remains a nine-section published page. Its `about_journey` section already provides a concise five-stage career progression; My Journey is a separate Arabic-only long-form `story_timeline` presentation with substantial spoken narrative and student takeaways. They can coexist if their roles are differentiated: About = concise professional overview; My Journey = optional deeper Arabic story / talk. Add a clear link to My Journey from About only if the owner wants it discoverable, and avoid repeating the same timeline copy in both.
- The long-form My Journey narrative contains its own three-part closing motto (“I think, I design, I experiment”) in the talk transcript, while the approved 4I framework now includes “I Build”. Keep the page's historical transcript intact as a record; if re-editing it for current brand positioning, distinguish the original talk wording from the current 4I method rather than silently rewriting a historical quotation.
- The published Home page's live snapshot remains unchanged by these reviews. The only CMS data correction in this pass is the Content Registry `naim-copilot.featured=false`; no other featured flags, page sections or publication snapshots were changed.


## 13. Sprint 2 homepage implementation — card and section changes

- Replaced the two empty bottom-of-homepage project modules with one `selected_work` composite section in the working CMS configuration, positioned after the MHAF Accessibility use-case workflow and before Lab / About / Contact.
- Hid the old “Independent Builds & Prototypes” one-item list to avoid duplicating MHAF Accessibility beside its dedicated six-step use-case story. Hid the empty bottom Project List. The legacy Copilot + Career row remains hidden and preserved.
- Curated the Content Registry featured set to three cards: WINNI (independent product), Assestini (concept in development), and Saudi Banking (professional team contribution within WEVIOO / ENVNT). Other public case studies remain in the full Work catalogue and are no longer promoted as homepage lead cards.
- Added EN / FR / AR card badges, kickers and descriptions for the three featured entries. The descriptions preserve the project statuses and avoid claiming ownership of the Saudi Banking product.
- Updated `SelectedWorkSection` to show a focused three-column responsive featured-card layout only; the full catalogue remains at `/work`.
- Updated `ProjectCard` so cards without a verified image use a restrained brand-monogram visual rather than a blank image area or invented project screenshot. The WINNI card continues to use its existing project image. Added RTL-aware badge positioning.
- Added `.github/workflows/sprint-2-validation.yml` to run npm install, localization validation, homepage/case-study/learning/privacy regression scripts, and production build on pushes to the Sprint 2 branch and PRs targeting `migration/react-phase-1`.
- The Home page's published snapshot remains unchanged. The selected-work section arrangement is saved in the working CMS configuration and still needs authenticated visual preview before publishing. Content Registry featured metadata and card copy are public data and therefore can affect the live Work catalogue independently of the Home page snapshot.
- GitHub Actions run for commit `7a6a0d1` is in progress at the time of this note. Localization validation and all listed regression scripts have passed; production build is still running. Do not merge until the build completes successfully and the PR is marked ready for review.


## 14. Final automated validation status

- Latest Sprint 2 head at this checkpoint: `95154a82197097ed5f565df012dc8bcacf8b79bf`.
- Sprint 2 Validation run `48058060928`: **success** for the latest head, including dependency installation, localization validation, homepage priority, case-study stages/content/CMS bindings, learning experience/player, privacy-consent tests, and production build.
- Existing Case Study Validation run `48058061226`: **success** for the same latest head.
- The PR is no longer Draft and is ready for review.
- Remaining merge gate: authenticated visual inspection of the saved Home draft on desktop, mobile and Arabic RTL. The connected browser context was unavailable in this session, and the public site crawler does not expose a usable rendered preview. No merge or production deployment has been performed.
