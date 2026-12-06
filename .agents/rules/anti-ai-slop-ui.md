---
description: Anti-AI-slop frontend design, typography, layout, and copywriting rules inspired by Wikipedia's Signs of AI writing and Signs of AI design.
---

# Anti-AI-Slop UI & Copywriting Rules

When building or editing any page or component in **GET YOUR OWN AI**, strictly avoid recognizable AI-generated UI and prose clichés.

## Forbidden Visual Patterns
- **No dark-mode indigo/purple gradients** or glowing radial blurs behind headlines.
- **No gradient headline text** (`bg-clip-text text-transparent`).
- **No dot-grid or neon-grid backgrounds**.
- **No glassmorphism** (`backdrop-blur` frosted cards with translucent white borders) or neon hover glows.
- **No tiny uppercase pill "eyebrow" badges** above headings (e.g., `✨ INTRODUCING...`).
- **No decorative sparkle emojis (`✨`) or rocket/brain emojis** in headings, buttons, or badges.
- **No symmetrical 3-card or 6-card icon-plus-filler-text feature grids**.
- **No "boxes within boxes"** (excessive nested bordered cards) and no meaningless colored left/top accent stripes.
- **No fake floating 3D blobs, isometric illustrations, or fake charts**.
- **No bouncy or aggressive scale/glow hover animations**.

## Required Design System
- **Palette (Warm Paper & Ink)**:
  - Canvas background: `#FAF8F4` (`--paper`)
  - Elevated surface: `#FFFFFF` (`--surface`)
  - Muted tint surface: `#F3EFE7` (`--surface-muted`)
  - Primary ink: `#1C1B18` (`--ink`)
  - Secondary ink: `#57534A` (`--ink-muted`)
  - Hairline border: `#E4DFD6` (`--border`)
  - Primary accent (Forest Green): `#1E5643` (`--accent`) with `#174435` hover (`--accent-hover`)
  - Destructive red: `#9E2A2B`
- **Typography**:
  - Headings: `Newsreader` (upright regular/medium, never oversized italic clichés).
  - Body & UI: `IBM Plex Sans`.
  - Monospace only where genuinely appropriate (e.g., SQL snippets or keyboard shortcuts), never as decorative tech tags.
- **Layout & Craft**:
  - Use whitespace, clear typographic scale, and clean `1px` hairlines instead of nested card boxes.
  - Maintain WCAG AA+ contrast and visible `:focus-visible` outlines on every interactive element.
  - Keep layouts responsive and usable on both mobile and desktop.

## Copywriting Rules (Wikipedia: Signs of AI writing)
- Write in plain, direct, human English.
- **Avoid** buzzwords and filler phrases: *"Elevate"*, *"Unlock"*, *"Seamless"*, *"Empower"*, *"Revolutionize"*, *"Delve"*, *"Testament to"*, *"Innovative solutions"*, *"Supercharge"*.
- **Avoid** em-dash (`—`) overuse in UI copy, buttons, and subtitles; use normal periods, commas, or colons.
- **Avoid** over-explaining self-evident UI controls. Show concrete examples (e.g., personal notes or business FAQs) instead of vague promises.
