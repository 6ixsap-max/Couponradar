---
name: modern-build-quality
description: The finish that separates a professional site from a template: phone layout, speed, accessibility, real working interactions.
---

# Modern build quality

## Phone first
- Works from 360px to 1920px with no sideways scrolling. Grid tracks use minmax(0,1fr); text containers have min-width:0.
- Fluid type and spacing with clamp(). Container queries where a component lives in different widths.
- Touch targets at least 44px. Form inputs at least 16px so iPhones do not zoom.
- Local businesses get an easy-to-reach call or book action on phones.
- Menus open and close, close on Escape and after a link is chosen, and report aria-expanded.

## Accessibility
- Text contrast at least 4.5:1, large text 3:1, checked over images as well.
- Visible focus styles. Everything works by keyboard. A skip link comes first.
- Real button, a, label, details and dialog elements in place of clickable divs.
- Respect prefers-reduced-motion.

## Interaction
- Every control works. No dead links, no buttons without behaviour.
- Content is visible without JavaScript and never waits for a scroll to appear.
- Motion explains a change or gives one memorable moment. Animate transform and opacity only.

## Craft
- CSS custom properties for colour, type and spacing. One spacing rhythm.
- Styled selection, form states, hover, active and disabled states.
- Sections vary in layout and scale; do not repeat one card grid down the page.
- The footer is designed, with contact details and useful links.
