---
name: website-seo
description: Gets the site found in search: titles, descriptions, headings, local business data and speed. Adapted from the marketing seo-audit skill.
---

# Website SEO

## Keywords
- Choose one primary phrase a buyer would type (service + place for local companies) and two or three secondary phrases.
- Put the primary phrase in the title, the H1, the first 100 words, one H2 and the meta description, always as natural language. Never stuff.

## On the page
- Title tag under 60 characters, primary phrase plus company name.
- Meta description under 160 characters that gives a reason to click.
- Exactly one H1. H2 and H3 in logical order, never skipped for styling.
- Every image has descriptive alt text. Decorative SVG is aria-hidden.
- Descriptive link text, never "click here".
- Open Graph title, description and type tags.
- Write questions the way customers ask them, then answer in the first sentence.

## Structured data
- One JSON-LD block. Use the closest schema.org type (Restaurant, Plumber, Dentist, Store, ProfessionalService, Organization).
- Include only facts the client supplied. Leave unknown fields out; never guess an address, rating, price or opening hours.
- Add FAQPage only when the same questions are visible on the page.

## Technical
- Semantic landmarks: header, nav, main, section, footer.
- Fast first paint: inline CSS, at most two font families, no library unless it does real work.
- Set width and height or aspect-ratio on media so nothing jumps while loading.
- Lazy-load images below the first screen, never the main one.
