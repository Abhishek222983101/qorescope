---
doc: design-system
status: template
last_updated:
---
# Design system
Skills in order: `frontend-design` (direction) → `charles-design-laws` (structure) → build → `charles-unslop` (audit) → `charles-ux-animation` (motion) → `charles-polish` → `npx impeccable detect <url>` clean → screenshot (`node tools/shoot.mjs`).

## 0. Direction (fill before any UI)
| | |
|---|---|
| Subject | |
| Audience | |
| Primary job | |
| World (materials, vernacular of the subject) | |
| Character | |
| Signature moment (the ONE rich thing) | |

## 1. Anti-slop rules (hard rules; breaking one needs a DECISIONS entry)
Source: murphmaxxing "20 UI tricks to fix AI slop" (checked 30 Nov 2026) + unslop/impeccable audits.
1. No purple-by-default, no gradients (backgrounds or text), no glows or coloured shadows, no blobs/orbs.
2. One neutral background tinted toward the product's world; one accent on < 5% of the screen (primary button, selection, one key number).
3. Depth = a surface one step lighter + hairline border at 6–10% opacity.
4. No emoji in UI; one line-icon set, one size, one stroke; icons only where they explain.
5. No pill badge above the headline, no stat banner, no unsourced reviews/user counts/stars.
6. Copy says what it does, for whom. Banned: seamless, unlock, supercharge, revolutionize, all-in-one, AI-powered, "!".
7. Left-align; don't centre everything. Product or one real visual on the right.
8. One filled primary button per screen, ≤ 1 quiet secondary; 44–48 px tall.
9. Sentence case; no tiny ALL-CAPS labels.
10. Not Inter by default. Headings weight 400–500; hierarchy from size. Don't accent one word in a headline. (Ideas: Instrument Sans, DM Sans — warm; Geist, IBM Plex Sans — technical; Newsreader for one large headline.)
11. 4-pt spacing: 4, 8, 12, 16, 24, 32, 48, 64, 96. Sections 80–128 px apart on landing pages.
12. Radius by size: 4–6 tags · 8–10 buttons/inputs · 12–16 cards; nested = outer − padding.
13. Numbered markers only for real sequences. Every number sits next to what it measures, with a source.
14. No icon tile on every card; each card says one specific thing.
15. Nothing moves on its own. One easing curve `cubic-bezier(0.22, 1, 0.36, 1)`; 120–180 ms hover/press; 300–500 ms enter; respect reduced motion.
16. Put the richness in one or two product-specific moments; keep nav, buttons and text quiet.

## 2. Tokens · 3. Screens · 4. Components · 5. Accessibility
(fill per project)
