# Services Page — Content Review & Publication Readiness

**Page:** `/p/services`  
**CMS page:** `services`  
**Working branch:** `sprint-2/website-evolution`  
**Review date:** 2026-12-08  
**Current state:** Content revised in the saved CMS draft; not published.

## Editorial direction

Position the page around the actual professional offer: **Product Engineer & AI Builder** connecting product discovery, UX/UI and UX engineering, AI-assisted development, low-code enterprise delivery, workflow engineering, and team enablement.

The page should communicate a practical end-to-end contribution—not a generic menu of disconnected skills. The 4I method (I Think, I Design, I Experiment, I Build) remains the through-line.

## Detailed 16-section inventory

1. **Hero** — From business ideas to deployed digital products; direct project discussion and in-page services navigation.
2. **What I do** — Explains the connection between discovery, experience design and implementation, with 4I as a connected loop.
3. **Engagement models heading** — Introduces flexible collaboration formats, explicitly not fixed packages.
4. **Engagement models** — Embedded Product Engineer (FDE-inspired), End-to-End Product & AI Development, and Product Discovery & Strategy. The FDE wording is an intervention approach, not a claimed former job title.
5. **Capabilities heading** — Frames six capabilities as adaptable to the problem and existing team.
6. **Capabilities 1–3** — Product discovery & strategy; AI-assisted product development / Vibe Coding; AI agents, custom Skills and workflow engineering.
7. **Capabilities 4–6** — Product Design & UX Engineering; Low-Code & Enterprise Product Delivery; Deployment & Technical Enablement.
8. **4I method heading** — Explains the four-step loop.
9. **4I method cards** — I Think, I Design, I Experiment, I Build, each with a clear contribution/output.
10. **Technical ecosystem heading** — States that tools are selected for the problem, not the reverse.
11. **Technical ecosystem** — Product/UX, front-end, low-code, AI/MCP, backend and infrastructure technologies.
12. **Selected work heading** — Separates independent products from enterprise experience and respects confidentiality.
13. **Selected work** — Independent products (Naiim Bsili EPM, WINNI, Assestini, MHAF Accessibility); enterprise contributions across Saudi banking, MOD/MODHS, DGA, GAMI, JADARAT, ECZA and EBHAR; MHAF Meet and MHAF Cloud explicitly described as early-stage experiments.
14. **Training & team enablement** — Practical AI adoption, AI User → AI Builder, Vibe Coding, AI Skills/workflows/MCP, Product Thinking and UX Engineering. Added the CV-supported record of 1,200+ training hours and 300+ learners in graphic design, visual communication, UI design, Figma and UX fundamentals. The page still makes clear that not every AI-focused programme listed has previously been delivered.
15. **Engagement approach** — Replaced the entire rate/pricing section. No amount, currency, daily rate, monthly range or price wording remains. The new copy says the scope, deliverables, timeline, responsibilities and collaboration format are agreed around the client’s context.
16. **Final CTA** — Invites a focused conversation about a challenge, product idea or workflow.

## Changes made

- Revised section 15 in EN/FR/AR and renamed its CMS label to **Engagement approach**.
- Removed all displayed price values and rate/pricing language from the page content. A full JSON-content scan found no remaining exact price/currency terms in the 16 CMS sections.
- Replaced the section's old rate-card styling with a responsive, neutral editorial engagement panel in `src/styles/services-page.css`.
- Updated training copy in EN/FR/AR with the CV-supported training record and retained the distinction between established training experience and adaptable AI programme topics.
- Reframed the selected-work section in EN/FR/AR to distinguish independent products, enterprise contributions and early-stage MHAF experiments.
- Updated SEO descriptions in EN/FR/AR to match the actual offer.
- Updated service-page email CTAs from the old `contact@` address to `hi@naiimbsili.com`.
- Verified the four public case-study routes used in the page: WINNI, Assestini, MHAF Accessibility and Saudi Banking.

## QA and release gates

- CMS currently has **16 visible sections**, all with French and Arabic localized content.
- Page status remains `draft`; Content Registry remains `draft/private`; no published snapshot exists. No public page state was changed.
- Services is not yet in the header navigation. Add the localized Services navigation item only in the publication release, when the page becomes public.
- A live authenticated CMS preview could not be inspected in the connected browser during this pass. Visual QA at mobile/desktop widths and RTL review are still required before publication.
- The CV spells the operations product **Assettini**, while the dossier and current CMS route spell it **Assestini** (`/work/assestini`). Keep the existing route/content label for now; confirm the canonical brand spelling before public release.
- Final publication should follow preview, language review, link check and production build/deploy validation. Do not publish the page before those gates pass.
