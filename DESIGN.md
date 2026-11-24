# AlgoStudio Design System Specification (`DESIGN.md`)

A precision design specification for **AlgoStudio** — an Interactive Developer Playground & Creative Engineering Studio for visualizing algorithms and data structures (`alireza-abdii/algorithms-with-js` + curriculum additions).

Inspired by **Linear**, **Raycast**, **Apple Design Engineering**, and clinical/atelier technical labs.

---

## 1. Aesthetic Direction & Anti-Patterns

- **Core Mood:** Quiet, tactile engineering instrument. High-information-density clarity paired with generous stage breathing room.
- **Language:** 100% English across all UI labels, code annotations, complexity metadata, and step explanations.
- **Strict Anti-Patterns (Never Do):**
  - No generic "AI slop" or cliché purple-to-blue decorative gradients.
  - No cluttered nested card-inside-card-inside-card layouts; use clean hairline dividers and surface luminance steps.
  - No emojis as UI icons; use crisp `lucide-react` strokes (`1.75px` stroke width) exclusively.
  - No layout-thrashing animations (`width`, `height`, `top`, `left` transitions on visualization bars/nodes).

---

## 2. Dual-Theme Surface & Color Tokens

Both themes share a unified semantic token interface switched via `.dark` / `data-theme="dark"` and `.light` / `data-theme="light"` on `<html>`.

### Dark Mode — `"Obsidian Studio"`
Deep warm-charcoal/obsidian surfaces (never pure `#000000`), hairline `1px` translucent borders, and luminous semantic signals.

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#090A0D` | Root studio backdrop & ambient dot-grid canvas |
| `--bg-surface` | `#101217` | Primary visualization stage & code inspector panels |
| `--bg-elevated` | `#161920` | Floating playback dock, command palette (`Cmd+K`), active pills |
| `--bg-inset` | `#0C0E12` | Recessed input wells & inactive control tracks |
| `--bg-glass` | `rgba(22, 25, 32, 0.78)` | Translucent floating dock (`backdrop-filter: blur(16px)`) |
| `--border-hairline` | `rgba(255, 255, 255, 0.07)` | `1px solid` structural dividers |
| `--border-strong` | `rgba(255, 255, 255, 0.14)` | Focused controls & active hover borders |
| `--text-primary` | `#F3F4F6` | Headings, active labels, primary node text |
| `--text-secondary` | `#9CA3AF` | Explanatory narration, metadata, axis labels |
| `--text-muted` | `#646B78` | Index ticks, shortcut hints, disabled states |
| `--accent-primary` | `#38BDF8` | Primary interactive focus ring & active route marker |
| `--shadow-dock` | `0 16px 40px -12px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.08)` | Floating playback dock elevation |

### Light Mode — `"Editorial Lab"`
Crisp warm-alabaster / paper-white canvas, subtle multi-layered shadows instead of heavy borders, and high-contrast semantic colors.

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F6F2` | Warm alabaster root canvas |
| `--bg-surface` | `#FFFFFF` | Pure lab sheet visualization stage & code panels |
| `--bg-elevated` | `#F0EFEA` | Inset control wells, badges, & hover rows |
| `--bg-inset` | `#EAE8E1` | Recessed scrubber tracks & inactive pill wells |
| `--bg-glass` | `rgba(255, 255, 255, 0.85)` | Translucent floating dock (`backdrop-filter: blur(16px)`) |
| `--border-hairline` | `rgba(15, 18, 24, 0.08)` | Subtle `1px` edge definition |
| `--border-strong` | `rgba(15, 18, 24, 0.16)` | Interactive hover & focus ring edges |
| `--text-primary` | `#111318` | High-contrast ink headings & values |
| `--text-secondary` | `#4B5563` | Narration copy & secondary metadata |
| `--text-muted` | `#717A8A` | Index ticks, keycaps, & muted annotations |
| `--accent-primary` | `#0284C7` | Primary interactive focus & active route indicator |
| `--shadow-card` | `0 1px 2px rgba(15, 18, 24, 0.05), 0 8px 24px -8px rgba(15, 18, 24, 0.06)` | Soft physical elevation on lab surfaces |
| `--shadow-dock` | `0 14px 36px -10px rgba(15, 18, 24, 0.14), 0 0 0 1px rgba(15, 18, 24, 0.08)` | Floating playback dock shadow |

---

## 3. Semantic Visualization State Colors (WCAG AA ≥ 4.5:1)

All visualization renderers (`ArrayBarStage`, `MemoryCellStage`, `GraphTreeCanvas`, `MatrixGridStage`, `CallStackPanel`) MUST consume these CSS variables rather than hardcoded hex values:

| Semantic Token | Dark (`Obsidian Studio`) | Light (`Editorial Lab`) | Algorithmic Meaning |
| :--- | :--- | :--- | :--- |
| `--viz-default` | `#262B36` (border `#384050`) | `#E2E5EC` (border `#C5CBD8`) | Neutral unvisited / idle element |
| `--viz-active` | `#38BDF8` | `#0284C7` | Current cursor, active recursion frame, current node |
| `--viz-compare` | `#F59E0B` | `#D97706` | Active comparison pair, condition probe |
| `--viz-swap` | `#FB7185` | `#E11D48` | Swap, overwrite, edge relaxation, or conflict |
| `--viz-pivot` | `#C084FC` | `#7C3AED` | Structural anchor (`pivot`, `mid`, root, DP key) |
| `--viz-found` | `#34D399` | `#059669` | Target found, accepted MST edge, cache/memo hit |
| `--viz-sorted` | `#2DD4BF` | `#0D9488` | Permanently settled / sorted / finalized element |
| `--viz-eliminated` | `rgba(38, 43, 54, 0.28)` | `rgba(226, 229, 236, 0.35)` | Pruned search range, discarded branch (`opacity: 0.28`) |

---

## 4. Typography & Numeric Precision

- **UI & Display Font (`--font-sans`):** `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`
  - Page titles: `1.5rem`–`2rem`, weight `600`–`700`, tracking `-0.025em`.
  - Section labels: `0.75rem`, weight `600`, uppercase tracking `+0.06em`, `--text-muted`.
  - Body / Step narration: `0.875rem`–`0.9375rem`, line-height `1.55`.
- **Technical Monospace Font (`--font-mono`):** `'JetBrains Mono', ui-monospace, monospace`
  - Mandatory `font-variant-numeric: tabular-nums` on every array bar value, index tick, matrix cell, telemetry counter, Big-O badge, and code line so numbers never jitter horizontally during playback.

---

## 5. Layout, Radii & Spacing System

- **Spacing Scale:** `4px` base grid (`4, 8, 12, 16, 20, 24, 32, 48`).
- **Border Radii:**
  - `6px` (`--radius-sm`): Keycaps, pointer badges, small pills, array cells.
  - `10px` (`--radius-md`): Buttons, inputs, code inspector cards, Bento sub-tiles.
  - `14px` (`--radius-lg`): Primary visualization stage canvas, dialog sheets.
  - `9999px` (`--radius-pill`): Floating macOS-style playback dock, speed pills, Big-O tags.
- **Studio Proportions:**
  - Left Sidebar: `272px` collapsible on desktop, slide-over sheet on mobile.
  - Stage + Code Inspector: Responsive split (`62%` interactive canvas / `38%` synced Shiki code + step narration) with bottom floating playback dock (`max-width: 760px`).

---

## 6. Motion & Interaction Craft

- **GPU-Composited Only:** Animate only `transform` (`translate3d`, `scale`, `scaleY`) and `opacity` during step transitions.
- **UI Micro-Interactions:** Crisp `ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`) under `220ms`, or responsive spring `{ stiffness: 420, damping: 32, mass: 0.8 }`.
- **Algorithm Playback Timing:** Decoupled from UI chrome timing; step interpolation duration scales inversely with user playback speed (`0.25x` → `4x`) and interrupts cleanly on scrub/step/pause.
- **Reduced Motion:** When `@media (prefers-reduced-motion: reduce)` is active, disable spring displacement and cross-fade state changes cleanly in `<= 80ms`.
