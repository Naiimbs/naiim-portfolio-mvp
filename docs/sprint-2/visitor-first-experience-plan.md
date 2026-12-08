# Sprint 2 — Visitor-First Experience Plan

**Branch:** `sprint-2/website-evolution`  
**Date:** 2026-12-08  
**Status:** Direction and first CMS content staging; implementation and visual QA remain in progress.

## Product experience objective

Every visitor should quickly understand:
1. Who Naiim is and what kind of problems he helps solve.
2. Which parts of the work are relevant to their own goal.
3. What evidence supports the claims.
4. What useful next step they can take.

The experience should feel welcoming, calm, clear, credible and easy to navigate—not like a long CV or a catalogue of every experiment.

## Visitor groups and useful paths

| Visitor intent | What they need to understand | Recommended path |
|---|---|---|
| Recruiter / hiring manager | Role, strengths, experience and proof | Home → About → Selected work → Contact |
| Founder / product or business team | Problems Naiim can help solve and how an engagement works | Home → Services → Relevant case studies → Contact |
| Product / UX / engineering peer | Quality of thinking, design decisions and implementation | Home → Selected work → 4I method → Resources |
| Learner / community member | Practical knowledge, learning material and current educational activity | Home → Resources → AI LAB when its programme is ready |

Do not force visitors through a quiz or pop-up. Offer a small set of clear, optional paths near the top of the homepage, and keep the main navigation predictable.

## Homepage information architecture

1. **Hero — clear value before credentials**
   - Lead with a plain-language outcome: making complex digital products easier to understand and use.
   - Explain the combination of product thinking, UX/UI and hands-on implementation in one short supporting sentence.
   - Keep one primary CTA to selected work and one secondary route to contact.
   - Use the portrait and brand visual language as human context, not as decoration competing with the message.
2. **Choose your path**
   - A compact set of visitor-intent links: Hire / collaborate, Explore product work, Learn / explore resources.
   - Add Services as a route only when the Services page is publicly released.
3. **Selected work**
   - Show a small, curated set with different kinds of evidence: independent product work, enterprise UX/UI/design-system contribution, and a product/design-to-build example.
   - Each card should state the problem/context, Naiim's contribution, and the verified result or current status.
   - Avoid duplicate project lists and avoid presenting inactive experiments as current builds.
4. **The 4I method**
   - Explain I Think, I Design, I Experiment, I Build in short, concrete language.
   - Keep this as a distinctive working philosophy, not four generic marketing slogans.
5. **About / proof**
   - A concise human introduction and a route to the full About page.
   - Separate independent products from professional contributions and respect confidentiality.
6. **Resources / learning**
   - Surface useful public resources. Keep AI LAB as a clear future/active programme only when its content, schedule and registration flow are ready.
7. **Contact**
   - A welcoming invitation with a low-friction email route and optional LinkedIn route.
   - Say what a visitor can contact Naiim about; avoid generic “Get in touch” without context.

## Visual and interaction direction

- Editorial, Swiss-light layout with generous but purposeful whitespace, strong typographic hierarchy and a restrained green accent.
- Make the first screen feel distinctive through composition, portrait, typography and a subtle brand-derived visual motif; avoid heavy gradients, excessive cards or decorative motion.
- Use consistent card patterns, readable line lengths, visible link affordances and clear section transitions.
- Keep animation subtle and respect `prefers-reduced-motion`; no content should depend on animation to be understood.
- Mobile-first: one clear column, comfortable spacing, no horizontal overflow, appropriately sized touch targets and no crowded hero.
- Keep navigation labels and CTA wording consistent across EN / FR / AR.

## Inclusive and accessible experience baseline

Use WCAG 2.2 AA as the target for implementation and manual QA:
- Full keyboard operation, visible focus, logical tab order and a skip-to-content route.
- Semantic landmarks and heading hierarchy; descriptive link names and button labels.
- Text/background contrast checks; do not use color alone to convey meaning.
- Meaningful alternative text for informative images; empty alt for decorative imagery.
- Reduced-motion support and no auto-playing or attention-demanding motion.
- Responsive reflow and zoom support without loss of content or functionality.
- RTL layout and reading order verified in Arabic, not merely right-aligned.
- Forms with explicit labels, helpful instructions, clear inline errors and success feedback.
- Plain language, short paragraphs, scannable headings, and explanations for technical terms where they first appear.
- Accessibility statement or contact route for reporting a barrier.

A widget or accessibility toolbar must never be represented as proof that the website itself conforms to accessibility standards.

## Page-by-page CMS review — first pass

### Home — published page, 10 sections (9 visible)
- Hero currently had a strong English outcome headline but the Arabic and French headline focused on the four 4I verbs. The staged draft now aligns all three languages around a visitor-understandable product outcome.
- The legacy Copilot + Career section is hidden in the working CMS row, not deleted.
- Naïm Copilot was removed from the hero's currently-building list and the independent-builds list in EN / FR / AR.
- The independent-builds section currently contains MHAF Accessibility only. Its copy correctly states that the product is in development and distinguishes verified public rendering from unverified custom-site settings or measured user impact.
- A second project-list section has an empty project array while a project-grid section also exists. This is a likely duplication / empty-module risk; inspect the rendered output before deciding which section to retain.
- The 4I workflow is present with four localized steps.
- Lab, About and Contact are component-driven section types with empty JSON config; their public rendering must be checked in browser before editing or hiding.
- Public page metadata and the published snapshot remain unchanged; all new homepage copy is staged in working CMS only.

### About — published page, 11 sections (9 visible)
- The nine visible sections tell a coherent progression: hero, mechanical-engineering background, visual design, UX/UI/product design, frontend/low-code, current AI learning, philosophy, expertise, proof, sharing, current builds, human side and closing CTA (section copy is detailed and evidence-conscious).
- Strength: the page differentiates documented frontend/design-system experience from AI-assisted workflow learning and avoids overclaiming advanced AI engineering.
- Improvement: reduce repeated 4I statements between hero, philosophy and closing; keep the full journey on About while making the homepage introduction shorter.
- Review proof cards and current-build spotlight for overlap with Home and Work. Keep independent products separate from enterprise contributions.
- Two unused sections (accordion and gallery) are already hidden; preserve unless a concrete content need appears.

### Services — draft/private page, 16 visible sections
- Content review and no-pricing update are recorded in `services-content-review.md`.
- The page remains private until authenticated visual QA, localized link checks, responsive and RTL review, and final release approval.

### AI LAB — draft/private page, 6 visible sections
- The current structure explains the learning concept, audience, practical activities and includes a registration form.
- The registration form is configured as a lead submission. Its EN / FR / AR copy has now been aligned as an expression of interest while AI LAB is being prepared; it does not promise a confirmed place, free session or announced schedule. Before publication, verify actual backend handling, consent/privacy wording and confirmation flow.
- Do not publish or advertise a live cohort until dates, delivery format, learning outcomes and signup operations are confirmed. The approved Training 01 pilot can inform the content, but should not be presented as a delivered programme unless it has been delivered.

### From Idea to MVP — draft/private learning page, 7 modules
- The page is currently an Arabic-first learning experience with seven modules and quizzes/content blocks.
- EN / FR metadata and localization are not present in the current page-section structure. Keep it private until language scope, lesson content, module navigation, quiz behavior and mobile reading experience are reviewed.
- Align its framing with Training 01, “From AI User to AI Builder,” without implying completion or availability before it is ready.

### Blog — route is application-driven; CMS page record is draft/private
- The application routes `/blog` to the dedicated BlogPage component rather than the draft CMS Blog page record. Treat the draft CMS record as legacy/stale until code and data ownership are reconciled.
- The Blog CMS record contains an empty hero, spacer, and two duplicate Contact Channels sections. Their email fields were updated to the canonical `hi@naiimbsili.com`, but these legacy sections should not be used as the source of truth for the live blog route.
- The header and footer both expose Blog. Verify the dedicated BlogPage's language behavior, empty states, pagination, category/filter clarity and article reading experience separately.
- Several public blog articles exist; review article quality, language consistency, publication dates and internal links as a separate content pass.

### My Journey — published Arabic page; English counterpart archived
- The Arabic page is public at `/p/my-journey` and currently has one visible section. The English counterpart is archived/private.
- Its topic overlaps with the About page's career journey. Decide whether this page should remain a focused Arabic long-form story, be integrated into About, or receive a properly localized EN / FR counterpart. Avoid two competing versions of the same story.

### Work and case studies — public
- The Work route is application-driven and the Work CMS page record is a one-section catalog shell.
- The registry contains public case studies for WINNI, Assestini, Cha9a9a, Naïm Copilot, Career OS, Saudi Government, Saudi Banking, DGA, Saudi Regulatory and MHAF Accessibility.
- The two inactive experiments Naïm Copilot and Career OS should not be promoted as current active work. Both are now unfeatured in the projects table; their case-study records remain published/directly accessible pending a separate decision about whether to hide those routes from public Work.
- The Work landing page should group or label independent products, professional contributions and experiments clearly. Each case study needs consistent context, role, constraints, contribution, evidence, confidentiality and outcome language.
- Assestini is the confirmed canonical spelling and route: `/work/assestini`.

### Resources — public route
- The Resources route is application-driven and has several public entries, including guides, prompts and design/engineering tools.
- Review resource taxonomy, card descriptions, language, last-updated cues, download/link destinations and empty states. Avoid presenting resources as services or case studies.

### Navigation and shared contact
- Header currently exposes Home, About, Work, Resources and Blog. Services should be added only with its release.
- Footer has About, Work, Blog and Home; inactive Copilot, Agents, Career and Lab links are already hidden.
- The owner confirmed `hi@naiimbsili.com` as the canonical public contact address. All CMS page-section email fields and Content Registry metadata previously containing `hello@naiimbsili.com` were updated; a database verification found zero remaining occurrences in page-section configs.
- The app has explicit routes for Work, case studies, Resources, Blog, About and dynamic CMS pages; visual and link QA must test each route, not infer it from the CMS registry alone.

## Release and validation gates

1. Finish content review for every public route and every draft page intended for release.
2. Approve one consistent EN / FR / AR narrative, with RTL-specific review for Arabic.
3. Verify all links, forms, contact details, metadata, canonical URLs and navigation targets.
4. Run keyboard, screen-reader landmark, contrast, zoom/reflow, reduced-motion and mobile checks.
5. Perform authenticated CMS preview on desktop and mobile; compare with the unchanged published snapshot.
6. Run build, localization validation, tests, CI and deployment/rollback checks.
7. Publish only the explicitly approved page snapshots and navigation changes; never publish drafts by accident.

## Decisions still needed from owner

- Confirm one canonical public email address for all pages and footers.
- Confirm whether the public Naïm Copilot and Career OS case-study pages should remain directly accessible but unfeatured, or be hidden from public Work entirely.
- Confirm whether My Journey should remain a separate Arabic story or be consolidated into About.
- Provide exact LinkedIn recommendation text, attribution, source links and permission before any testimonial is published.


## Owner decisions and latest staged updates — 2026-12-08

- Canonical public email confirmed: **hi@naiimbsili.com**. Updated the legacy duplicate Blog Contact Channels sections and all other page-section / Content Registry metadata occurrences. Verified zero remaining `hello@naiimbsili.com` references in `page_sections.config`.
- Naïm Copilot is now `is_featured=false`, matching inactive Career OS. Both case-study records remain `published`; no route was deleted or unpublished. This removes the inactive prototype from featured promotion without destroying its history.
- AI LAB's form wording now consistently collects an expression of interest in EN / FR / AR. It no longer claims that a free session is available or that a place is reserved. The page remains draft/private pending backend, privacy, and visual checks.
- Home, About, and Services publication states were not changed. The Home published snapshot remains unchanged.


## Homepage implementation follow-up

- Fixed the React hero component so homepage CTA labels and destinations respect the localized CMS configuration instead of overriding the labels with generic translation strings and hard-coding the destinations.
- The staged Home hero now uses the CMS-defined primary route `/work` and secondary route `/about#contact` (with safe fallbacks if a page has no configured destination).
- Source change: `src/components/hero/HeroSection.jsx`. Static source verification confirms the component now reads the CMS-configured labels and href values.
- GitHub Actions returned no workflow runs for the current Sprint 2 branch at the time of this check; build/test validation is still outstanding.
