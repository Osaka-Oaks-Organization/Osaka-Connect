# UI / UX framework (beyond components)

Disciplines that decide whether the components in [`WEB_UI_GLOSSARY.md`](./WEB_UI_GLOSSARY.md) actually work.

## Process (fidelity)

Discovery → Research (personas / JTBD / journey) → IA (sitemap = route registry) → Flows → Wireframe → Mockup → Prototype → Design system → Build → Usability test.

For Osaka Oaks GovCon, personas are fixed: Contracting Officer, prime capture/teaming manager, SBLO, candidate engineer, veteran end-user (product plane).

## Visual fundamentals

- Type scale: 5–7 steps; display + body (Source Serif / Source Sans already in `globals.css`)
- Measure: ~45–75 characters for body
- Color: primary / neutrals / semantic; WCAG 4.5:1 body, 3:1 large UI
- Spacing: 4/8px multiples; radius sm/md/lg; elevation tied to z-index meaning
- Hierarchy: size, weight, color, space, position — if everything is bold, nothing is
- Gestalt: proximity, similarity, common region (cards), figure/ground

## Heuristics worth memorizing

- **Nielsen’s 10** — status, real-world match, undo, consistency, error prevention, recognition, flexibility, minimalism, recovery, help
- **Fitts’s Law** — large, near targets; sticky CTA helps
- **Hick’s Law** — fewer choices; progressive disclosure
- **Jakob’s Law** — work like other GovCon sites
- **Miller** — chunk lists (~7)
- **Peak-end** — polish success / confirmation states

## Research methods (cheap first)

5-user usability test; guerrilla testing; card sort / tree test for IA; heuristic evaluation; axe + Lighthouse; session replay only if privacy policy allows.

Task for GovCon: “Find this company’s UEI and primary NAICS.” If &gt;15s, move the credentials strip.

## Applied build checklist

- [ ] Landmarks: skip link, header, nav, main, footer
- [ ] All interactive states + five screen states
- [ ] `prefers-reduced-motion`
- [ ] Forms: labels, blur validation, preserved input on error
- [ ] Content: outcome verbs, sentence case, front-loaded links
- [ ] Performance budgets on marketing routes
- [ ] No public LLM chatbot; named POC on Contact
