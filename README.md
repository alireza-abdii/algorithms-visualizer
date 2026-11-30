# AlgoStudio

[![CI](https://github.com/alireza-abdii/algorithms-visualizer/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/alireza-abdii/algorithms-visualizer/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/alireza-abdii/algorithms-visualizer/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/alireza-abdii/algorithms-visualizer/actions/workflows/deploy.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0284c7)](https://alireza-abdii.github.io/algorithms-visualizer/)

Interactive visual simulator and study studio for **76 algorithms and data structures** across **10 computer science domains** and **3 curriculum tracks**. Built on top of a unified deterministic step engine, synchronized Shiki code tracer, Web Audio sound synthesis, and **13 container-adaptive stage renderers** with desktop/mobile layouts and dual themes (**Obsidian Studio** & **Editorial Lab**).

**Live App:** [https://alireza-abdii.github.io/algorithms-visualizer/](https://alireza-abdii.github.io/algorithms-visualizer/)

---

## Key Capabilities

- **76 Interactive Visualizers:** Covers **56 implementations** adapted from [`alireza-abdii/algorithms-with-js`](https://github.com/alireza-abdii/algorithms-with-js) plus **20 essential curriculum additions** (Selection Sort, Heap Sort, Counting Sort, Shell Sort, Linear Search, A\* Search, Boyer-Moore, Linked Lists, BST, AVL Tree, Hash Table, Trie, Union-Find, Sliding Window, Two-Pointers, Valid Parentheses, and N-Queens).
- **13 Dedicated Stage Renderers:** `ArrayBarStage`, `MemoryCellStage`, `StringPatternStage`, `LinearStructureStage`, `GraphTreeCanvas`, `MatrixGridStage`, `CallStackPanel`, `IntervalTimelineStage`, `BanditStage`, `GeometryPlaneStage`, `PathfindingGridStage`, `HashBucketStage`, and `ChessboardStage`.
- **Synchronized Code & Telemetry:** Shiki-highlighted JavaScript source code synchronized line-by-line with each visualization step, live step explanations, comparisons/swaps/accesses/recursion counters, and preset or custom inputs.
- **Interactive Playback & Navigation:** Play/pause, step forward/backward, frame scrubber, variable playback speed, Web Audio tone feedback, and `Ctrl/⌘ + K` command palette search across slugs, IDs, categories, and paradigms.
- **Responsive & Accessible:** Adaptive mobile/tablet drawers, compact Studio tab switching (Stage / Code), semantic HTML landmarks, keyboard navigation, and `prefers-reduced-motion` support.

---

## Curriculum Overview

| Track | Domain | Primary Stage(s) |
| :--- | :--- | :--- |
| **Track I · Core Foundations** | Data Structures | `LinearStructureStage`, `GraphTreeCanvas`, `HashBucketStage` |
| **Track I · Core Foundations** | Sorting Algorithms | `ArrayBarStage`, `GraphTreeCanvas` |
| **Track I · Core Foundations** | Ordered Array Search | `MemoryCellStage` |
| **Track II · Domain Algorithms** | Arrays, Hashing & Two-Pointers | `MemoryCellStage`, `ArrayBarStage`, `LinearStructureStage` |
| **Track II · Domain Algorithms** | Strings & Pattern Matching | `StringPatternStage`, `MatrixGridStage` |
| **Track II · Domain Algorithms** | Graphs, Pathfinding & MST | `GraphTreeCanvas`, `PathfindingGridStage`, `MatrixGridStage` |
| **Track III · Design Paradigms & Math** | Dynamic Programming | `MatrixGridStage`, `MemoryCellStage`, `CallStackPanel`, `ArrayBarStage` |
| **Track III · Design Paradigms & Math** | Greedy & Online Bandits | `IntervalTimelineStage`, `GraphTreeCanvas`, `BanditStage` |
| **Track III · Design Paradigms & Math** | Divide & Conquer & Matrix Algebra | `GeometryPlaneStage`, `MatrixGridStage`, `ArrayBarStage` |
| **Track III · Design Paradigms & Math** | Backtracking, Recursion & Number Theory | `ChessboardStage`, `CallStackPanel`, `MatrixGridStage`, `MemoryCellStage` |

---

## Tech Stack

- **UI & Styling:** React 19, TypeScript 5.7, Tailwind CSS v4, Radix UI, Lucide React, Motion, Sonner
- **Code Highlighting & Routing:** Shiki 4, React Router 7
- **Build & Testing:** Vite 6, Vitest 5
- **Code Quality & DevOps:** Biome 2.6, Husky, lint-staged, Commitlint (Conventional Commits), Lighthouse CI (`@lhci/cli`), GitHub Actions CI & GitHub Pages CD

---

## Local Development

### Prerequisites
- **Node.js** `>= 22.0.0`
- **pnpm** `12.18.0` (configured via `"packageManager"` in `package.json`)

### Setup & Commands

```bash
# Install dependencies (and register Husky git hooks)
pnpm install

# Start development server
pnpm dev
```

| Script | Description |
| :--- | :--- |
| `pnpm dev` | Run Vite dev server |
| `pnpm build` | TypeScript project build (`tsc -b`) + Vite root build |
| `pnpm build:pages` | Build with `/algorithms-visualizer/` base path + SPA `404.html` & `.nojekyll` |
| `pnpm preview` | Preview built `dist/` bundle locally |
| `pnpm lint` | Run Biome lint & format checks |
| `pnpm lint:fix` | Apply safe Biome lint & format fixes |
| `pnpm format` | Format codebase with Biome |
| `pnpm typecheck` | Run TypeScript type checks (`tsconfig.app.json` & `tsconfig.node.json`) |
| `pnpm test` | Execute the 76-algorithm Vitest integrity suite |
| `pnpm lhci` | Run Lighthouse CI collect, assert, and upload |

---

## CI/CD & Git Workflow

- **Branching:** Active work happens on `develop` and merges into `main` via Pull Requests.
- **Pre-commit & Commit Guardrails:** Husky executes `lint-staged` (Biome) + `pnpm typecheck` on commit, and Commitlint enforces Conventional Commits (`feat`, `fix`, `ci`, `chore`, `docs`, etc.).
- **GitHub Actions CI (`.github/workflows/ci.yml`):** Runs on pushes and PRs to `main` and `develop` — Biome CI, TypeScript typecheck, 76-algorithm Vitest suite, Vite production build, and Lighthouse CI performance/accessibility/best-practices/SEO assertions.
- **GitHub Pages CD (`.github/workflows/deploy.yml`):** Automatically builds with `--base=/algorithms-visualizer/` and deploys `dist/` to GitHub Pages on every push to `main` (or manual `workflow_dispatch`).

---

## Attribution

Algorithm implementations and domain structure build upon [`alireza-abdii/algorithms-with-js`](https://github.com/alireza-abdii/algorithms-with-js).
