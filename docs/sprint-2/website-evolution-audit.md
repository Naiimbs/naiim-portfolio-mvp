# Sprint 2 — Website Evolution Audit

**Working branch:** `sprint-2/website-evolution`  
**Baseline:** `migration/react-phase-1`  
**Audit date:** 2026-12-08  
**Status:** Initial audit completed; Services content revised in the saved CMS draft. Authenticated visual QA and publication remain open.

## 1. Verified baseline

- The repository is a React 18 + Vite application backed by Supabase CMS, with EN/FR/AR localization and RTL support.
- The README already describes the platform as a content-managed digital experience with a custom CMS/page builder. The public positioning should make the **Experience Management Platform (EPM)** concept clearer rather than presenting the site as a static CV.
- The Supabase project `mywebsite` is `ACTIVE_HEALTHY`.
- The active/default code branch is `migration/react-phase-1`. This Sprint 2 work is isolated on `sprint-2/website-evolution`.

## 2. Current website and CMS findings

### Home

- The homepage is CMS-driven through `HomePage.jsx` and `PageRenderer`.
- The published Home page currently has 10 CMS sections, including a hero, a workflow section, independent builds, MHAF Accessibility use case, career/lab/about/contact sections, and additional project-list/grid sections.
- The current workflow section is labelled **How I Build** and contained five steps in the previous published content. This did not match the established brand framework **4I: I Think, I Design, I Experiment, I Build**.
- The working CMS configuration has now been staged with the approved four 4I steps and EN/FR/AR localized copy. The published snapshot remains unchanged.
- Other homepage modules still need a full content and visibility review, especially the legacy Copilot/Career/Lab/About/Contact blocks and overlapping project-list/grid modules.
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

## 5. First staged content change

- Updated the working CMS configuration for the homepage workflow section from the five-step “How I Build” model to the four approved 4I steps: **I Think, I Design, I Experiment, I Build**.
- Added localized EN/FR/AR titles and descriptions.
- Verified the working CMS row now contains four steps in all three languages.
- The Home page remains `published`, and its existing `published_snapshot` was not changed. The staged content is therefore not yet the public version; it must be reviewed in the authorized CMS preview and deliberately published through the normal workflow after QA.

## 6. Evidence inspected

- Repository `README.md`, `package.json`, `src/App.jsx`, `src/pages/HomePage.jsx`, `src/pages/AboutPage.jsx`, `src/pages/CmsDynamicPage.jsx`, `src/components/cms/PageRenderer.jsx`, and `src/styles/services-page.css`.
- Supabase page records, page sections, Content Registry entries, and navigation items for the `mywebsite` project.

## 7. Services page content review

A detailed review of all 16 CMS sections and the EN/FR/AR publication preparation is documented in [Services Page — Content Review & Publication Readiness](services-content-review.md). The draft no longer displays any price/rate information. It remains private and unpublished pending visual preview and final editorial checks.
