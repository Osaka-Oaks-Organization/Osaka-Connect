# Layout — no extra library

CSS Grid + Flexbox + Tailwind utilities are the layout system. Do **not** add
Bootstrap/Material/react-grid-system on top of Tailwind — two box models fight
and produce the overlap bug we hit in the header.

## What this site uses

| Need                    | Pattern                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------ |
| Page shell              | sticky header + main + footer                                                        |
| Header                  | Three-zone flex: lockup (`shrink-0`) · nav (`min-w-0` + reel) · actions (`shrink-0`) |
| Card grids              | `repeat(auto-fit, minmax(…))` / existing `.grid`                                     |
| Breakpoint for full nav | **xl / 1280px** (eight links need that room)                                         |

Critical flex rule: children default to `min-width: auto`. Without `min-w-0` on the
middle zone, the reel refuses to shrink and paints over the lockup.

## When a library _is_ warranted (behavior, not layout)

| Problem              | Package                   |
| -------------------- | ------------------------- |
| Split panes          | `react-resizable-panels`  |
| Long lists           | `@tanstack/react-virtual` |
| Tables               | `@tanstack/react-table`   |
| Drag/drop            | `@dnd-kit/core`           |
| Carousel (sparingly) | `embla-carousel-react`    |

## USWDS

Stay on Tailwind + shadcn for the **marketing** site (avoids looking like an
agency affiliation). Learn USWDS for delivery work — list it as a capability.

## Debug

```css
/* temporary — every box visible */
* {
  outline: 1px solid rgba(255, 0, 0, 0.25) !important;
}
```

Storybook + viewport addon catches overlap before it reaches a page.
