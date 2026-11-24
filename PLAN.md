# Implementation Plan — Interactive Algorithm & Data Structure Studio (`PLAN.md`)

## Goal Description
Design and build a **high-craft, 100% English, dual-theme (`Obsidian Studio` Dark & `Editorial Lab` Light) Algorithm & Data Structure Visualizer** in `d:\algorithms-visualizer` using **Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + Motion + `@xyflow/react` + Shiki**.

Every single file in [`alireza-abdii/algorithms-with-js`](https://github.com/alireza-abdii/algorithms-with-js) (**56 files**) plus **20 essential CS additions** (**76 total visualizers**, cataloged in [ALGORITHM_INVENTORY.md](file:///C:/Users/a.abdi/.gemini/antigravity/brain/7c66516f-5950-4aee-a643-07b3e6c87b86/ALGORITHM_INVENTORY.md)) will be powered by a **pure, deterministic TypeScript `VisualizationStep` engine**, decoupled from React rendering and controlled by a universal floating playback dock with live line-synced code inspection and telemetry.

---

## User Review Required

> [!IMPORTANT]
> **Strict Atomic Execution Protocol:** No workspace files have been created or modified yet. Once you approve this plan, execution will proceed **strictly ONE numbered step per turn** (`Step 01`, then stop; `Step 02`, then stop; etc.). Every step ends with `tsc --noEmit` + build verification, visual test instructions, a Conventional Commit message, and a hard stop awaiting your `"next"` / `"continue"`.

Please review three findings discovered while auditing every line of `alireza-abdii/algorithms-with-js`:

1. **Bug Fix in `Problems/Find-Maximum-Subarray.js` (Step 67):** The original repo file had two typos (`sum = arr[j]` instead of `sum += arr[j]` on the right-crossing scan, and recursive calls invoking `findMaxCrossingSubarray` instead of `findMaximumSubarray`). Step 67 implements the mathematically faithful CLRS Divide-and-Conquer algorithm (plus a toggle for Kadane's `O(n)` scan) so all inputs compute exact maximum subarrays.
2. **`Problems/Square-Matrix-Multiply.js` Behavior (Step 69):** The original repo file's loop wrote `result[i][j] += A[i][j] * B[i][j]` (element-wise Hadamard product) rather than standard `O(n³)` row-by-column multiplication (`A[i][k] * B[k][j]`). Step 69 defaults to standard `O(n³)` square matrix multiplication (so it directly contrasts with Step 70 Recursive `O(n³)` and Step 71 Strassen `O(n^2.81)`) while offering an optional `"Element-wise (Repo Literal)"` mode toggle.
3. **20 Curriculum-Completing Additions:** Alongside all 56 repo files, the roadmap adds 20 missing foundational topics (`Selection/Heap/Counting/Shell Sort`, `Linear/A*/Boyer-Moore Search`, `Singly/Doubly Linked List, BST, AVL, Hash Table, Trie, Union-Find`, `Topological Sort, Sliding Window, Two-Pointer Water Container, Valid Parentheses, Sieve, N-Queens`). Let me know if you want all 20 kept or any adjusted.

---

## Open Questions

> [!NOTE]
> **Optional Preferences Before Starting Step 01:**
> 1. **Git Repository Initialization:** In Step 01, should I initialize `git init` in `d:\algorithms-visualizer` and copy `DESIGN.md`, `ALGORITHM_INVENTORY.md`, and `PLAN.md` into the project root? (I will still provide the Conventional Commit message at the end of each step so you control whether you commit manually or ask me to commit.)
> 2. **Package Manager:** Both `npm` (`11.20.0`) and `pnpm` are installed on your machine (Node `v26.13.0`). Would you prefer **`pnpm`** (faster, strict lockfile) or **`npm`**?

---

## Core System Architecture

```mermaid
flowchart LR
    subgraph Engine["Pure TypeScript Engine (src/algorithms/ & src/engine/)"]
        Input["Preset / Custom / Random Input"] --> Gen["Pure Algorithm Step Generator"]
        Gen --> Timeline["Immutable VisualizationStep[] Timeline"]
        Timeline --> Playback["usePlayback() Controller + Keyboard + SoundSynth"]
    end

    subgraph Studio["Interactive Studio UI (src/components/)"]
        Playback --> Stage["Category Stage Renderer (GPU Transform/Spring)"]
        Playback --> Code["Shiki Synced Code & English Narration"]
        Playback --> Dock["Floating Playback Dock & Live Telemetry Ticker"]
    end
```

### Core Type Contract (`src/types/visualization.ts`)

```ts
export type SemanticVizState =
  | 'default'
  | 'active'
  | 'compare'
  | 'swap'
  | 'pivot'
  | 'found'
  | 'sorted'
  | 'eliminated';

export interface StepMetrics {
  comparisons: number;
  swaps: number;
  arrayAccesses: number;
  steps: number;
  recursionDepth: number;
}

export interface PointerMarker {
  id: string;
  label: string; // e.g., "i", "j", "low", "mid", "high", "pivot", "L", "R"
  index: number;
  tone?: SemanticVizState;
}

export interface VisualizationStep<TPayload = unknown> {
  id: number;
  payload: TPayload;            // Immutable snapshot of bars, cells, graph, matrix, stack, etc.
  highlights: Record<string | number, SemanticVizState>;
  pointers?: PointerMarker[];
  activeLines: number[];        // 1-indexed lines in displayed TypeScript/JS code
  explanation: string;          // Clear English narration of WHY this step occurred
  metrics: StepMetrics;
  soundEvent?: { type: 'compare' | 'swap' | 'found' | 'complete'; valueNorm: number };
}
```

### Dual-Theme Visual Design System (`DESIGN.md` Direction)
Synthesized from Refero Devtools Design Systems (*Linear — Midnight Precision Instrument* + *Raycast Command Center* for Dark Mode; *UI Clinical Blueprint on Frosted Paper* + *Cursor Warm Parchment Atelier* for Light Mode):
- **Typography:** `'Plus Jakarta Sans'` (crisp geometric UI & headings, `-0.02em` tracking) + `'JetBrains Mono'` (`font-variant-numeric: tabular-nums` for array values, indices, complexity pills, telemetry counters, and Shiki code).
- **Dark Mode (`"Obsidian Studio"`):**
  - Surfaces: `#090A0D` canvas → `#101217` stage surface → `#161920` elevated dock/inspector; crisp `1px solid rgba(255, 255, 255, 0.07)` hairline borders.
  - Zero purple-to-blue gradients; subtle radial dot-matrix canvas (`rgba(255,255,255,0.05)`).
- **Light Mode (`"Editorial Lab"`):**
  - Surfaces: `#F7F6F2` warm alabaster canvas → `#FFFFFF` pure lab sheet stage → `#F0EFEA` inset wells; multi-layered ambient shadows (`0 1px 2px rgba(15,18,24,0.05), 0 8px 24px -8px rgba(15,18,24,0.06)`) with subtle `rgba(15,18,24,0.08)` hairlines.
- **Semantic Visualization Tokens (WCAG AA ≥ 4.5:1 verified in both modes):**
  - `--viz-default` (neutral slate bar/node)
  - `--viz-active` (electric cyan / cobalt focus cursor)
  - `--viz-compare` (warm amber inspection highlight)
  - `--viz-swap` (coral-vermilion mutation pulse)
  - `--viz-pivot` (ochre/violet structural anchor — solid semantic hue, never decorative gradient)
  - `--viz-found` (crisp emerald confirmation)
  - `--viz-sorted` (muted teal/sage settled lock)
  - `--viz-eliminated` (low-contrast receded state, `opacity: 0.28`)
- **Motion Engineering Rules:**
  - Only GPU-composited `transform` (`translate3d`, `scaleY`, `scale`) and `opacity` animated during steps; bar heights use `transform: scaleY(...)` with `transform-origin: bottom` or `motion` layout transforms to prevent layout thrashing.
  - Separate UI micro-interaction springs (`stiffness: 420, damping: 32`, `<220ms`) from algorithm playback step duration (`playbackSpeed` `0.25x`–`4x`), honoring `prefers-reduced-motion`.

---

## Atomic Step-by-Step Roadmap (90 Steps — Strictly ONE Task Per Step)

### Phase 1: Design System, Scaffold, Studio Shell & Core Engine (Steps 01–12)

---

#### Step 01 — Project Scaffold & `DESIGN.md` Specification
- **[NEW]** `DESIGN.md`, `ALGORITHM_INVENTORY.md`, `PLAN.md`, `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`
- **Atomic Task:** Scaffold Vite + React 19 + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) in `d:\algorithms-visualizer` and author the complete `DESIGN.md` design system specification in the project root.
- **Commit:** `chore(init): scaffold Vite React 19 TypeScript app and author DESIGN.md`

#### Step 02 — Tailwind CSS v4, Fonts & Dual-Theme Semantic Tokens
- **[NEW]** `src/styles/globals.css`, `src/providers/ThemeProvider.tsx`, `src/components/ui/ThemeToggle.tsx`
- **Atomic Task:** Configure Tailwind CSS v4 `@theme` tokens, load `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`), define Dark (`Obsidian Studio`) and Light (`Editorial Lab`) surface ladders + `--viz-*` semantic CSS variables, and wire zero-FOUC theme switching.
- **Commit:** `feat(theme): configure Tailwind v4 tokens and Obsidian/Editorial dual theme`

#### Step 03 — Accessible UI Primitives (`shadcn/ui` + Motion Tokens)
- **[NEW]** `src/lib/utils.ts`, `src/lib/motion.ts`, `src/components/ui/{button,slider,tabs,tooltip,badge,dialog,sheet,input,select,sonner}.tsx`
- **Atomic Task:** Install and style tactile `shadcn/ui` base controls, `lucide-react`, `motion`, and shared spring/easing presets (`prefers-reduced-motion` safe) strictly adhering to `DESIGN.md` radii and hairlines.
- **Commit:** `feat(ui): add accessible studio primitives and motion spring presets`

#### Step 04 — Pure Algorithm Schema & Categorized Registry Contract
- **[NEW]** `src/types/visualization.ts`, `src/algorithms/registry.ts`
- **Atomic Task:** Define the framework-agnostic TypeScript interfaces (`VisualizationStep`, `StepMetrics`, `PointerMarker`, `AlgorithmDefinition`, `InputPreset`, category taxonomy, and stage payload discriminated unions) plus the typed central algorithm registry.
- **Commit:** `feat(engine): define immutable VisualizationStep schema and algorithm registry`

#### Step 05 — Universal Playback Controller (`usePlayback`)
- **[NEW]** `src/engine/usePlayback.ts`
- **Atomic Task:** Implement the deterministic timeline controller hook supporting Play/Pause, Step Forward, Step Backward, Jump to Start/End, Scrubber Seek, Speed Multiplier (`0.25x`–`4x`), Custom/Random/Preset input regeneration, and global keyboard shortcuts (`Space`, `←`, `→`, `Home`, `End`, `R`).
- **Commit:** `feat(engine): implement universal playback timeline hook and keyboard shortcuts`

#### Step 06 — Web Audio API Harmonic Sound Synthesizer
- **[NEW]** `src/engine/soundSynth.ts`
- **Atomic Task:** Build a zero-dependency Web Audio API synthesizer mapping normalized element values (`0..1`) and step events (`compare`, `swap`, `found`, `complete`) to gentle, low-gain pentatonic/harmonic tones with persistent mute toggle (muted by default).
- **Commit:** `feat(audio): add toggleable Web Audio API harmonic step synthesizer`

#### Step 07 — Live `shiki` Code Playback & Step Narration Inspector
- **[NEW]** `src/components/studio/CodeInspector.tsx`, `src/lib/shikiHighlighter.ts`
- **Atomic Task:** Build the dual-theme `shiki` syntax-highlighted source panel with spring-animated active-line indicator, automatic smooth line scrolling, copy-code action, and clear English step narration card explaining *why* the current step occurred.
- **Commit:** `feat(studio): build Shiki line-synced code inspector and narration panel`

#### Step 08 — Floating Playback Dock, Input Workbench & Telemetry Ticker
- **[NEW]** `src/components/studio/PlaybackDock.tsx`, `src/components/studio/TelemetryTicker.tsx`, `src/components/studio/InputWorkbench.tsx`
- **Atomic Task:** Build the macOS-style floating playback dock (scrubber timeline, tactile transport controls, speed selector, audio mute) paired with animated `tabular-nums` metric tickers (`Comparisons`, `Swaps`, `Accesses`, `Depth`) and Preset / Custom Input / Randomize drawer.
- **Commit:** `feat(studio): implement floating playback dock, input workbench, and telemetry ticker`

#### Step 09 — Studio Layout Shell, Categorized Sidebar, Router & `Cmd+K` Palette
- **[NEW]** `src/components/layout/StudioShell.tsx`, `src/components/layout/SidebarNav.tsx`, `src/components/layout/CommandPalette.tsx`, `src/pages/VisualizerPage.tsx`
- **Atomic Task:** Set up React Router (`/`, `/category/:categoryId`, `/visualize/:slug`), collapsible categorized sidebar with Big-O badges, breadcrumb header, and instant `Cmd+K` / `Ctrl+K` fuzzy command palette across all 76 algorithms.
- **Commit:** `feat(shell): build studio layout shell, router, and Cmd+K command palette`

#### Step 10 — Interactive Bento Hub & Ambient Dot-Grid Hero (`HomePage`)
- **[NEW]** `src/pages/HomePage.tsx`, `src/pages/CategoryPage.tsx`, `src/components/hub/AmbientDotCanvas.tsx`, `src/components/hub/SpotlightBentoCard.tsx`
- **Atomic Task:** Build the landing hub featuring a subtle interactive GPU-friendly dot-grid canvas, Spotlight Bento category cards (`Sorting`, `Searching`, `Data Structures`, `Problems`), complexity filter pills, and coverage stats.
- **Commit:** `feat(hub): create interactive Bento category hub and ambient dot-grid hero`

#### Step 11 — Reusable Stage Renderers Part 1 (`ArrayBarStage` & `MemoryCellStage`)
- **[NEW]** `src/components/visualizers/ArrayBarStage.tsx`, `src/components/visualizers/MemoryCellStage.tsx`
- **Atomic Task:** Build GPU-accelerated spring vertical bar renderer (value labels, index ticks, animated pointer badges `i`/`j`/`pivot`/`min`, auxiliary bucket lane) and horizontal 1D/string memory cell renderer (sliding pointers, elastic window frames, dimmed eliminated ranges).
- **Commit:** `feat(stages): implement spring ArrayBarStage and MemoryCellStage renderers`

#### Step 12 — Reusable Stage Renderers Part 2 (`GraphTreeCanvas`, `MatrixGridStage` & `CallStackPanel`)
- **[NEW]** `src/components/visualizers/GraphTreeCanvas.tsx`, `src/components/visualizers/MatrixGridStage.tsx`, `src/components/visualizers/CallStackPanel.tsx`
- **Atomic Task:** Build the pan/zoom interactive SVG / `@xyflow/react` graph & tree stage (directed/undirected weighted edges, node badges, synchronized array strip), 2D matrix/DP table renderer (row/col headers, directional traceback arrows, cell formulas), and live recursion call-stack/tree panel.
- **Commit:** `feat(stages): implement GraphTreeCanvas, MatrixGridStage, and CallStackPanel`

---

### Phase 2: Sorting Algorithms — 1 Step Per Visualizer (Steps 13–21)

#### Step 13 — Bubble Sort (`Sort-Algorithms/Bubble-Sort.js`)
- **[NEW]** `src/algorithms/sorting/bubbleSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement early-exit `do...while(swapped)` Bubble Sort step generator with adjacent comparison brackets, swap spring transitions, `swapped` state pill, and shrinking sorted suffix.
- **Commit:** `feat(sort): implement Bubble Sort step generator and bar visualizer`

#### Step 14 — Insertion Sort (`Sort-Algorithms/Insertion-Sort.js`)
- **[NEW]** `src/algorithms/sorting/insertionSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Insertion Sort step generator visualizing lifted `key` card, rightward `arr[j + 1] = arr[j]` shifts, and sorted prefix growth.
- **Commit:** `feat(sort): implement Insertion Sort step generator and key-shift visualizer`

#### Step 15 — Selection Sort (*Added*)
- **[NEW]** `src/algorithms/sorting/selectionSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Selection Sort step generator with sweeping `j` cursor, sticky `min` pointer badge, and prefix placement swap.
- **Commit:** `feat(sort): implement Selection Sort step generator and min-pointer visualizer`

#### Step 16 — Merge Sort (`Sort-Algorithms/Merge-Sort.js`)
- **[NEW]** `src/algorithms/sorting/mergeSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement recursive Merge Sort step generator showing divide range brackets and auxiliary `merge(left, right)` buffer lane zippering elements into sorted order.
- **Commit:** `feat(sort): implement Merge Sort step generator and dual-lane merge visualizer`

#### Step 17 — Quick Sort (`Sort-Algorithms/Quick-Sort.js`)
- **[NEW]** `src/algorithms/sorting/quickSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Quick Sort step generator featuring horizontal dashed `pivot` threshold line, `< pivot` / `>= pivot` partition coloring, and recursive subarray stack.
- **Commit:** `feat(sort): implement Quick Sort step generator and pivot partition visualizer`

#### Step 18 — Heap Sort (*Added*)
- **[NEW]** `src/algorithms/sorting/heapSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement in-place Heap Sort step generator pairing synchronized binary max-heap tree nodes above the spring bar array during `buildMaxHeap` and `siftDown` extractions.
- **Commit:** `feat(sort): implement Heap Sort step generator with synced heap-tree stage`

#### Step 19 — Counting Sort (*Added*)
- **[NEW]** `src/algorithms/sorting/countingSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Counting Sort step generator visualizing input scan, `count[]` histogram tally, cumulative prefix sums, and reverse stable placement into `output[]`.
- **Commit:** `feat(sort): implement Counting Sort step generator and histogram pipeline`

#### Step 20 — LSD Radix Sort (`Sort-Algorithms/Radix-Sort.js`)
- **[NEW]** `src/algorithms/sorting/radixSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement base-10 LSD Radix Sort (`countingSortByDigit`) highlighting active digit column (`1s`, `10s`, `100s`), `count[0..9]` buckets, and pass-by-pass collection.
- **Commit:** `feat(sort): implement Radix Sort step generator and digit-bucket visualizer`

#### Step 21 — Shell Sort (*Added*)
- **[NEW]** `src/algorithms/sorting/shellSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Shell Sort step generator rendering overhead `gap`-stride comparison arches across `h`-interleaved subarrays down to `gap = 1`.
- **Commit:** `feat(sort): implement Shell Sort step generator and gap-stride arch visualizer`

---

### Phase 3: Searching Algorithms — 1 Step Per Visualizer (Steps 22–36)

#### Step 22 — Linear Search (*Added*)
- **[NEW]** `src/algorithms/searching/linearSearch.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement sequential Linear Search on `MemoryCellStage` with sliding index cursor `i`, `target` comparator card, and inspected-cell dimming.
- **Commit:** `feat(search): implement Linear Search step generator and cell visualizer`

#### Step 23 — Binary Search (`Search-Algorithms/Binary-Search.js`)
- **[NEW]** `src/algorithms/searching/binarySearch.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Binary Search step generator with animated `left`, `mid`, `right` pointer badges and smooth `eliminated` range dimming.
- **Commit:** `feat(search): implement Binary Search step generator and range-halving stage`

#### Step 24 — Jump Search (`Search-Algorithms/Jump-Search.js`)
- **[NEW]** `src/algorithms/searching/jumpSearch.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Jump Search step generator rendering parabolic `√n` block jump arcs followed by linear scan inside `[prev, min(step, n)]`.
- **Commit:** `feat(search): implement Jump Search step generator and block-leap visualizer`

#### Step 25 — Interpolation Search (`Search-Algorithms/Interpolation-Search.js`)
- **[NEW]** `src/algorithms/searching/interpolationSearch.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Interpolation Search step generator with geometric linear-interpolation probe line illustrating how `pos` is estimated from `arr[low]` and `arr[high]`.
- **Commit:** `feat(search): implement Interpolation Search step generator and probe-slope overlay`

#### Step 26 — Exponential Search (`Search-Algorithms/Exponential-Search.js`)
- **[NEW]** `src/algorithms/searching/exponentialSearch.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Exponential Search step generator showing `i = 1, 2, 4, 8…` doubling bound hops transitioning seamlessly into bounded Binary Search.
- **Commit:** `feat(search): implement Exponential Search step generator and bound-doubling stage`

#### Step 27 — Ternary Search (`Search-Algorithms/Ternary-Search.js`)
- **[NEW]** `src/algorithms/searching/ternarySearch.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement recursive Ternary Search step generator with dual `mid1` / `mid2` dividers trisecting the active range and synced recursion depth.
- **Commit:** `feat(search): implement Ternary Search step generator and trisection visualizer`

#### Step 28 — Graph Breadth-First Search (`Search-Algorithms/Breadth-First-Search.js`)
- **[NEW]** `src/algorithms/searching/bfs.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Graph BFS step generator on `GraphTreeCanvas` with concentric frontier highlights, live FIFO `queue[]` conveyor, and `visited` set badges.
- **Commit:** `feat(search): implement Graph BFS step generator with live queue inspector`

#### Step 29 — Graph Depth-First Search Recursive (`Search-Algorithms/Depth-First-Search-Recursive.js`)
- **[NEW]** `src/algorithms/searching/dfsRecursive.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Recursive Graph DFS step generator pairing directed/undirected `GraphTreeCanvas` edge traversal with live `CallStackPanel` push/unwind frames.
- **Commit:** `feat(search): implement Recursive DFS step generator with live call-stack panel`

#### Step 30 — Graph Depth-First Search Iterative (`Search-Algorithms/Depth-First-Search-Stack.js`)
- **[NEW]** `src/algorithms/searching/dfsStack.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Stack-based Iterative Graph DFS step generator syncing graph exploration with an explicit LIFO `stack[]` chamber.
- **Commit:** `feat(search): implement Iterative Stack DFS step generator and stack inspector`

#### Step 31 — A* Heuristic Pathfinding Search (*Added*)
- **[NEW]** `src/algorithms/searching/aStarSearch.ts`, `src/components/visualizers/PathfindingGridStage.tsx` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement A* Search step generator + interactive weighted obstacle grid/graph displaying `g`, `h`, and `f = g + h` telemetry, open-set frontier, closed set, and reconstructed shortest path.
- **Commit:** `feat(search): implement A-Star heuristic search generator and pathfinding stage`

#### Step 32 — Knuth-Morris-Pratt String Search (`Search-Algorithms/Knuth-Morris-Pratt.js`)
- **[NEW]** `src/algorithms/searching/kmp.ts`, `src/components/visualizers/StringPatternStage.tsx` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Build the aligned `StringPatternStage` and implement KMP step generator animating both `computeLPSArray(pattern)` construction and zero-backtrack `text`/`pattern` shift alignment.
- **Commit:** `feat(search): implement KMP string search generator and LPS pattern stage`

#### Step 33 — Rabin-Karp Rolling Hash (`Search-Algorithms/Rabin-Karp.js`)
- **[NEW]** `src/algorithms/searching/rabinKarp.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Rabin-Karp step generator displaying sliding `m`-window, live polynomial hash formula (`d = 256, prime = 101`), `pHash == tHash` checks, spurious collisions, and verified matches.
- **Commit:** `feat(search): implement Rabin-Karp rolling hash generator and hash window UI`

#### Step 34 — Z-Algorithm (`Search-Algorithms/Z-Algorithm.js`)
- **[NEW]** `src/algorithms/searching/zAlgorithm.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Z-Algorithm step generator over `pattern + "$" + text` showing the active `[left, right]` Z-box window, prefix comparisons, `Z[i]` array population, and match extraction (`Z[i] === m`).
- **Commit:** `feat(search): implement Z-Algorithm step generator and Z-box window visualizer`

#### Step 35 — Suffix Array & Kasai LCP Array (`Search-Algorithms/Suffix-Array-and-LCP-Array.js`)
- **[NEW]** `src/algorithms/searching/suffixAndLcpArray.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Suffix Array sorting + Kasai's `O(n)` `buildLCPArray` step generator visualizing suffix table rows, `rank[]` mapping, and highlighted shared common prefixes between adjacent suffixes.
- **Commit:** `feat(search): implement Suffix Array and Kasai LCP step visualizer`

#### Step 36 — Boyer-Moore String Search (*Added*)
- **[NEW]** `src/algorithms/searching/boyerMoore.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Boyer-Moore string search step generator featuring right-to-left pattern verification and Bad-Character shift-table multi-cell jumps.
- **Commit:** `feat(search): implement Boyer-Moore bad-character string search visualizer`

---

### Phase 4: Interactive Data Structures — 1 Step Per Structure (Steps 37–46)

#### Step 37 — Stack (`Data-structure/Stack.js`)
- **[NEW]** `src/algorithms/data-structures/stack.ts`, `src/components/visualizers/LinearStructureStage.tsx` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Build interactive LIFO `Stack` workbench supporting live user-triggered `push(el)`, `pop()`, `peek()`, `isEmpty()`, `size()`, `clear()` operations and preset operation scripts synced with `Stack.js` lines.
- **Commit:** `feat(ds): implement interactive LIFO Stack workbench and spring chamber`

#### Step 38 — Queue (`Data-structure/Queue.js`)
- **[NEW]** `src/algorithms/data-structures/queue.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement interactive FIFO `Queue` workbench with `FRONT` / `REAR` markers and live `enqueue(el)`, `dequeue()`, `front()`, `isEmpty()`, `size()`, `clear()` animations.
- **Commit:** `feat(ds): implement interactive FIFO Queue workbench and conveyor stage`

#### Step 39 — Binary Min-Heap (`Data-structure/Binary-Heap.js`)
- **[NEW]** `src/algorithms/data-structures/binaryHeap.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement interactive `MinHeap` workbench displaying synchronized Binary Tree + contiguous `heap[]` array (`parent`, `2i+1`, `2i+2` index mapping) for `insert` (`heapifyUp`), `extractMin` (`heapifyDown`), and `peek`.
- **Commit:** `feat(ds): implement interactive Binary Min-Heap with synced tree and array views`

#### Step 40 — Singly Linked List (*Added*)
- **[NEW]** `src/algorithms/data-structures/singlyLinkedList.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement interactive Singly Linked List canvas (`[val | next] →`) with `HEAD`/`TAIL`/`NULL` markers and step-animated `insertHead`, `insertTail`, `insertAt`, `delete`, `search`, and in-place `reverse`.
- **Commit:** `feat(ds): implement interactive Singly Linked List pointer workbench`

#### Step 41 — Doubly Linked List (*Added*)
- **[NEW]** `src/algorithms/data-structures/doublyLinkedList.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement interactive Doubly Linked List canvas (`⇄ [prev | val | next] ⇄`) with animated `prev`/`next` pointer rewiring on head/tail/middle insertions, deletions, and bidirectional traversals.
- **Commit:** `feat(ds): implement interactive Doubly Linked List bidirectional workbench`

#### Step 42 — Binary Search Tree (*Added*)
- **[NEW]** `src/algorithms/data-structures/bst.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement interactive BST workbench supporting `insert`, `search`, `delete` (leaf, single-child, and inorder-successor two-child cases), plus animated `Inorder`, `Preorder`, `Postorder`, and `Level-Order` traversals.
- **Commit:** `feat(ds): implement interactive Binary Search Tree and 4-mode traversals`

#### Step 43 — AVL Self-Balancing Tree (*Added*)
- **[NEW]** `src/algorithms/data-structures/avlTree.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement interactive AVL Tree workbench displaying node heights & balance factors (`-1, 0, +1`) and choreographed spring animations for `LL`, `RR`, `LR`, and `RL` rotations.
- **Commit:** `feat(ds): implement interactive AVL Tree with animated structural rotations`

#### Step 44 — Hash Table with Separate Chaining (*Added*)
- **[NEW]** `src/algorithms/data-structures/hashTable.ts`, `src/components/visualizers/HashBucketStage.tsx` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Build `HashBucketStage` and implement interactive Hash Table workbench showing character-code hash arithmetic, bucket slot routing, collision chain traversal, `put`/`get`/`remove`, and load factor gauge.
- **Commit:** `feat(ds): implement interactive Hash Table workbench with collision chaining`

#### Step 45 — Trie / Prefix Tree (*Added*)
- **[NEW]** `src/algorithms/data-structures/trie.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement interactive Trie workbench visualizing character-labeled edges, end-of-word node halos, `insert(word)`, `search(word)`, and `startsWith(prefix)` autocomplete subtree highlighting.
- **Commit:** `feat(ds): implement interactive Trie prefix-tree workbench`

#### Step 46 — Disjoint Set / Union-Find (*Added — Promoted from `Problems/Kruskal.js`*)
- **[NEW]** `src/algorithms/data-structures/unionFind.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement interactive `UnionFind` forest workbench pairing parent-pointer trees with `parent[]` & `rank[]` strips, animating `union(u, v)` by rank and `find(u)` path-compression pointer flattening.
- **Commit:** `feat(ds): implement interactive Disjoint Set Union-Find with path compression`

---

### Phase 5: Algorithmic Problems — 1 Step Per Problem (Steps 47–88)

#### Step 47 — BFS Unweighted Shortest Path (`Problems/BFS-Shortest-Path.js`)
- **[NEW]** `src/algorithms/problems/bfsShortestPath.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `bfsShortestPath` step generator displaying hop-count `distances[v]` badges, live `queue[]`, and highlighted shortest-path tree edges from `start`.
- **Commit:** `feat(problems): implement BFS Unweighted Shortest Path visualizer`

#### Step 48 — Dijkstra's Algorithm (`Problems/Dijkstra.js`)
- **[NEW]** `src/algorithms/problems/dijkstra.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `dijkstra` + `MinHeap` step generator combining weighted graph edge relaxations, live priority-queue heap state, `visited` set, and `distances` table.
- **Commit:** `feat(problems): implement Dijkstra shortest-path and MinHeap visualizer`

#### Step 49 — Bellman-Ford Algorithm (`Problems/Bellman-Ford.js`)
- **[NEW]** `src/algorithms/problems/bellmanFord.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `bellmanFord` step generator visualizing `V - 1` relaxation epochs across `edges[]`, `distances` table updates, and the `V`-th negative-weight cycle detection pass (including a negative-cycle preset!).
- **Commit:** `feat(problems): implement Bellman-Ford relaxation and negative-cycle visualizer`

#### Step 50 — Label-Correcting Shortest Path (`Problems/Label-Correcting.js`)
- **[NEW]** `src/algorithms/problems/labelCorrecting.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement queue-based `labelCorrecting` (SPFA) step generator visualizing dynamic `queue[]`, `inQueue[v]` flags, and targeted neighbor edge relaxations.
- **Commit:** `feat(problems): implement Label-Correcting SPFA shortest-path visualizer`

#### Step 51 — Floyd-Warshall All-Pairs Shortest Path (`Problems/Floyd-Warshall.js`)
- **[NEW]** `src/algorithms/problems/floydWarshall.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `floydWarshall` step generator pairing the weighted graph with the `V × V` `dist[i][j]` matrix, spotlighting intermediate vertex `k` row/column crosshairs and `dist[i][k] + dist[k][j] < dist[i][j]` updates.
- **Commit:** `feat(problems): implement Floyd-Warshall matrix and graph all-pairs visualizer`

#### Step 52 — Kruskal's Minimum Spanning Tree (`Problems/Kruskal.js`)
- **[NEW]** `src/algorithms/problems/kruskal.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `kruskalMST` step generator displaying sorted edge queue, weighted graph, component color clusters via `UnionFind`, accepted MST edges, and rejected cycle-forming edges.
- **Commit:** `feat(problems): implement Kruskal MST and Union-Find cycle-check visualizer`

#### Step 53 — Prim's Minimum Spanning Tree (`Problems/Prim.js`)
- **[NEW]** `src/algorithms/problems/prim.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `primMST` step generator showing the expanding `inMST` vertex cut, minimum `key[v]` frontier selection, and `parent[v]` tree growth over the adjacency matrix/graph.
- **Commit:** `feat(problems): implement Prim MST frontier-cut and key-table visualizer`

#### Step 54 — Topological Sort on DAGs (*Added*)
- **[NEW]** `src/algorithms/problems/topologicalSort.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Kahn's Topological Sort step generator on a Directed Acyclic Graph with live `inDegree[]` badges, zero-indegree queue, dependency peeling, and ordered topological sequence.
- **Commit:** `feat(problems): implement DAG Topological Sort visualizer`

#### Step 55 — Fibonacci DP Tabulation (`Problems/Fibonacci.js`)
- **[NEW]** `src/algorithms/problems/fibonacci.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement bottom-up `fibonacci` `dp[0..n]` step generator with animated two-predecessor addition arcs (`dp[i-1] + dp[i-2]`).
- **Commit:** `feat(problems): implement Fibonacci bottom-up DP strip visualizer`

#### Step 56 — Rod Cutting Bottom-Up DP (`Problems/Rod-Cutting-DP.js`)
- **[NEW]** `src/algorithms/problems/rodCuttingDp.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `rodCuttingDP` step generator pairing `prices[]`, `dp[0..n]`, and `cuts[0..n]` tables with a scaled physical rod graphic sliced at optimal `resultCuts`.
- **Commit:** `feat(problems): implement Rod Cutting bottom-up DP and cut-diagram visualizer`

#### Step 57 — Rod Cutting Memoized Recursive (`Problems/Rod-Cutting-Recursive.js`)
- **[NEW]** `src/algorithms/problems/rodCuttingRecursive.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement top-down `rodCuttingRecursive` step generator combining a live recursion call tree with `memo[n]` lookup table where cached subproblems flash emerald and skip re-expansion.
- **Commit:** `feat(problems): implement Rod Cutting memoized recursion-tree visualizer`

#### Step 58 — 0/1 Knapsack DP (`Problems/Knapsack.js`)
- **[NEW]** `src/algorithms/problems/knapsack.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `knapsack` step generator displaying item weight/value cards, `(n+1) × (capacity+1)` DP matrix `Math.max` dependency cells, and reverse-walk `selectedItems` reconstruction.
- **Commit:** `feat(problems): implement 0/1 Knapsack 2D DP table and traceback visualizer`

#### Step 59 — Longest Common Subsequence (`Problems/LCS-Length.js`)
- **[NEW]** `src/algorithms/problems/lcsLength.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `lcsLength` step generator rendering `str1 × str2` DP matrix, character match/max cell transitions, `↖`/`↑`/`←` directional arrows, and highlighted `lcs` string reconstruction.
- **Commit:** `feat(problems): implement Longest Common Subsequence matrix traceback visualizer`

#### Step 60 — Longest Increasing Subsequence (`Problems/Longest-Increasing-Subsequence.js`)
- **[NEW]** `src/algorithms/problems/longestIncreasingSubsequence.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement both functions from `Longest-Increasing-Subsequence.js` via mode selector: `LIS_DP` (`O(n²)` `dp[]` length bars) and `LIS_BinarySearch` (`O(n log n)` `tails[]`, `indices[]`, `prevIndices[]` binary-search patience piles).
- **Commit:** `feat(problems): implement dual-mode DP and Binary Search LIS visualizers`

#### Step 61 — Matrix Chain Multiplication (`Problems/Matrix-Chain-Order.js`)
- **[NEW]** `src/algorithms/problems/matrixChainOrder.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `matrixChainOrder` step generator animating chain-length `l` diagonal waves across upper-triangular `m[i][j]` cost and `s[i][j]` split matrices plus live `buildParentheses` optimal expression tree.
- **Commit:** `feat(problems): implement Matrix Chain Order triangular DP and parse-tree visualizer`

#### Step 62 — Optimal Binary Search Tree (`Problems/Optimal-BST.js`)
- **[NEW]** `src/algorithms/problems/optimalBst.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `optimalBST` step generator visualizing `keys`, `p[]` hit probabilities, `q[]` dummy probabilities, `weight[i][j]` & `cost[i][j]` tables, root split tracking, and the resulting optimal BST layout.
- **Commit:** `feat(problems): implement Optimal BST probability DP and tree visualizer`

#### Step 63 — Greedy Activity Selector (`Problems/Greedy-Activity-Selector.js`)
- **[NEW]** `src/algorithms/problems/greedyActivitySelector.ts`, `src/components/visualizers/IntervalTimelineStage.tsx` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Build `IntervalTimelineStage` and implement `greedyActivitySelector` showing finish-time sorting, vertical `lastEndTime` sweep line, accepted non-overlapping bars, and rejected conflicting intervals.
- **Commit:** `feat(problems): implement Greedy Activity Selector Gantt timeline visualizer`

#### Step 64 — Huffman Coding (`Problems/Huffman.js`)
- **[NEW]** `src/algorithms/problems/huffman.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `huffmanEncoding` step generator animating frequency tally, priority-queue min-pair node merges, growing `0`/`1` binary prefix tree, `huffmanCodes` codebook, and color-segmented bitstring output.
- **Commit:** `feat(problems): implement Huffman tree construction and bit-encoder visualizer`

#### Step 65 — Epsilon-Greedy Multi-Armed Bandit (`Problems/Epsilon-Greedy.js`)
- **[NEW]** `src/algorithms/problems/epsilonGreedy.ts`, `src/components/visualizers/BanditStage.tsx` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Build `BanditStage` and implement seeded deterministic `EpsilonGreedy` simulation showing `ε` explore vs greedy exploit decisions, Bernoulli reward pulls, `counts[arm]`, and empirical `values[arm]` converging toward true probabilities.
- **Commit:** `feat(problems): implement Epsilon-Greedy multi-armed bandit studio visualizer`

#### Step 66 — Closest Pair of Points (`Problems/Closest-Pair-of-Points.js`)
- **[NEW]** `src/algorithms/problems/closestPairOfPoints.ts`, `src/components/visualizers/GeometryPlaneStage.tsx` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Build 2D SVG `GeometryPlaneStage` and implement `closestPairDivideAndConquer` showing `x`-sorted split lines, recursive left/right `minDist` chords, translucent `2 * minDist` center strip, and winning closest pair.
- **Commit:** `feat(problems): implement Closest Pair of Points 2D divide-and-conquer visualizer`

#### Step 67 — Maximum Subarray (`Problems/Find-Maximum-Subarray.js`)
- **[NEW]** `src/algorithms/problems/findMaximumSubarray.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement positive/negative zero-baseline bar chart for Divide-and-Conquer Maximum Subarray (left, right, and midpoint-crossing scans) with an instant comparison toggle for Kadane's `O(n)` running-sum window.
- **Commit:** `feat(problems): implement Divide-and-Conquer and Kadane Maximum Subarray visualizer`

#### Step 68 — Rectangular Matrix Multiplication (`Problems/Matrix-Multiply.js`)
- **[NEW]** `src/algorithms/problems/matrixMultiply.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `matrixMultiply(A, B)` 3-matrix equation stage highlighting active row `i` in `A`, column `j` in `B`, pair product `a[i][k] * b[k][j]`, and accumulating sum in `result[i][j]`.
- **Commit:** `feat(problems): implement Rectangular Matrix Multiplication dot-product visualizer`

#### Step 69 — Square Matrix Multiplication (`Problems/Square-Matrix-Multiply.js`)
- **[NEW]** `src/algorithms/problems/squareMatrixMultiply.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `n × n` Square Matrix Multiplication stage (standard `O(n³)` inner-product default + optional `"Element-wise (Repo Literal)"` toggle) with operation count telemetry for comparing against Steps 70–71.
- **Commit:** `feat(problems): implement Square Matrix Multiplication visualizer`

#### Step 70 — Recursive Block Matrix Multiplication (`Problems/Square-Matrix-Multiply-Recursive.js`)
- **[NEW]** `src/algorithms/problems/squareMatrixMultiplyRecursive.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `squareMatrixMultiplyRecursive` visualizing `2^k × 2^k` quadrant partitioning (`A11..A22`, `B11..B22`), 8 recursive sub-multiplications in `CallStackPanel`, and `combineMatrices(C11, C12, C21, C22)`.
- **Commit:** `feat(problems): implement Recursive Block Matrix Multiplication quadrant visualizer`

#### Step 71 — Strassen's Matrix Multiplication (`Problems/Strassen.js`)
- **[NEW]** `src/algorithms/problems/strassen.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `strassenMultiply` highlighting quadrant sums/differences feeding the 7 algebraic product cards (`M1`–`M7`) and assembling `C11, C12, C21, C22` with scalar-multiplication savings vs naive 8-call recursion.
- **Commit:** `feat(problems): implement Strassen 7-product matrix multiplication visualizer`

#### Step 72 — Find Duplicates in Array (`Problems/Find-Duplicates-in-Array.js`)
- **[NEW]** `src/algorithms/problems/findDuplicatesInArray.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `findDuplicates` supporting both numeric and string array presets (`stringArray` & `numberArray` from repo), live `counts` map cards, `duplicates[]` badges, and `uniqueArray[]` output lane.
- **Commit:** `feat(problems): implement Find Duplicates in Array frequency-map visualizer`

#### Step 73 — Remove Duplicates in String (`Problems/Find-Duplicates-in-String.js`)
- **[NEW]** `src/algorithms/problems/findDuplicatesInString.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `removeDuplicates` character stream scanner paired with live `seen` Set tiles (`!seen.has(char)` accept vs duplicate reject) and progressive `result` string construction.
- **Commit:** `feat(problems): implement Remove Duplicates in String Set-filter visualizer`

#### Step 74 — First Non-Repeated Character (`Problems/Find-First-Non-Repeated-Char.js`)
- **[NEW]** `src/algorithms/problems/findFirstNonRepeatedChar.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement two-pass `firstNonRepeatedChar` step generator: Pass 1 builds character count histogram; Pass 2 scans entries to highlight and return the first `count === 1` character.
- **Commit:** `feat(problems): implement First Non-Repeated Character two-pass visualizer`

#### Step 75 — Find Min and Max in Array (`Problems/Find-Min-and-Max-in-Array.js`)
- **[NEW]** `src/algorithms/problems/findMinAndMax.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `findMinMax` step generator showing single-pass array scan with animated `min` and `max` record cards and horizontal watermark lines across values.
- **Commit:** `feat(problems): implement Find Min and Max single-pass watermark visualizer`

#### Step 76 — Find Missing Number (`Problems/Find-Missing-Number.js`)
- **[NEW]** `src/algorithms/problems/findMissingNumber.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `findMissingNum` step generator visualizing Gauss `totalSum = n(n+1)/2` vs progressive `actualSum` reduce bar, `totalSum - actualSum` arithmetic, and `missingIndex` gap reveal.
- **Commit:** `feat(problems): implement Find Missing Number Gauss-sum visualizer`

#### Step 77 — Find Most Repeated Word (`Problems/Find-Most-Repeated-Word.js`)
- **[NEW]** `src/algorithms/problems/findMostRepeatedWord.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `findMostRepeatedWord` step generator displaying word token stream, live horizontal frequency bars, and Pass-2 `maxCount` / `mostWord` leader tracker.
- **Commit:** `feat(problems): implement Find Most Repeated Word frequency-leader visualizer`

#### Step 78 — Find Target-Sum Pairs (`Problems/Find-Pairs.js`)
- **[NEW]** `src/algorithms/problems/findPairs.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `findPairs(arr, target)` step generator displaying `complement = target - num` calculation, `seen.has(complement)` Set lookup arc, and discovered `[complement, num]` pair cards.
- **Commit:** `feat(problems): implement Find Target-Sum Pairs complement-Set visualizer`

#### Step 79 — Palindrome Verifier (`Problems/isPalindrome.js`)
- **[NEW]** `src/algorithms/problems/isPalindrome.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `isPalindrome` step generator showing regex alphanumeric cleaning (`"A man, a plan, a canal: Panama"` → `"amanaplanacanalpanama"`), mirrored `reversedStr` / converging `L` & `R` pointers, and match/mismatch verdict.
- **Commit:** `feat(problems): implement Palindrome normalization and mirror-pointer visualizer`

#### Step 80 — Sliding Window: Longest Unique Substring (*Added — Prompt Metaphor*)
- **[NEW]** `src/algorithms/problems/longestUniqueSubstring.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement elastic `[left..right]` Sliding Window frame over character cells with live `windowSet` membership, `maxLen` record bracket, and smooth left-edge contraction on duplicate characters.
- **Commit:** `feat(problems): implement Sliding Window Longest Unique Substring visualizer`

#### Step 81 — Two-Pointer Track: Container With Most Water (*Added — Prompt Metaphor*)
- **[NEW]** `src/algorithms/problems/containerWithMostWater.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement converging `left`/`right` Two-Pointer wall chart rendering translucent water fill `min(h[L], h[R]) * (R - L)`, greedy shorter-wall inward step explanation, and best-container ghost outline.
- **Commit:** `feat(problems): implement Two-Pointer Container With Most Water visualizer`

#### Step 82 — Stack Matching: Valid Parentheses (*Added — Prompt Metaphor*)
- **[NEW]** `src/algorithms/problems/validParentheses.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement bracket token scanner paired with animated LIFO `Stack` chamber visualizing open-bracket pushes, matched pair pop arcs, and early mismatch/unclosed error diagnostics.
- **Commit:** `feat(problems): implement Stack-based Valid Parentheses matching visualizer`

#### Step 83 — Recursive Factorial (`Problems/Factorial.js`)
- **[NEW]** `src/algorithms/problems/factorial.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `factorial(n)` step generator animating recursive frame push down to base case `n <= 1` and step-by-step return multiplication unwinding (`1 → 2 → 6 → 24 → 120 → 720`).
- **Commit:** `feat(problems): implement Recursive Factorial call-stack unwind visualizer`

#### Step 84 — Greatest Common Divisor (`Problems/Greatest-Common-Divisor.js`)
- **[NEW]** `src/algorithms/problems/gcd.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `greatestCommonDivisor(n1, n2)` trial-divisor sweep (`n1 % d === 0 && n2 % d === 0`) with proportional length bars plus toggleable Euclidean modulo tile subdivision (`O(log min(a,b))`).
- **Commit:** `feat(problems): implement Greatest Common Divisor trial and Euclidean visualizer`

#### Step 85 — Extended Euclidean Algorithm (`Problems/Extended-Euclid.js`)
- **[NEW]** `src/algorithms/problems/extendedEuclid.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `extendedEuclid(a, b)` step generator rendering top-down `(a, b, ⌊a/b⌋, a % b)` recursion rows followed by bottom-up Bézout coefficient (`x = y₁`, `y = x₁ - ⌊a/b⌋y₁`) verification `ax + by = gcd`.
- **Commit:** `feat(problems): implement Extended Euclid Bezout-coefficient table visualizer`

#### Step 86 — Primality Test (`Problems/isPrime.js`)
- **[NEW]** `src/algorithms/problems/isPrime.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement `isPrime(num)` step generator displaying candidate divisor sweep, live modulo remainder gauge `num % divisor`, `√num` optimization marker, and composite factor / prime verdict badge.
- **Commit:** `feat(problems): implement Primality Test trial-division modulo visualizer`

#### Step 87 — Sieve of Eratosthenes (*Added*)
- **[NEW]** `src/algorithms/problems/sieveOfEratosthenes.ts` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Implement Sieve of Eratosthenes `2..N` number matrix locking prime cells and sweeping rhythmic multiple-elimination waves (`p², p²+p, …`) with prime count summary.
- **Commit:** `feat(problems): implement Sieve of Eratosthenes number-grid wave visualizer`

#### Step 88 — N-Queens Backtracking (*Added*)
- **[NEW]** `src/algorithms/problems/nQueens.ts`, `src/components/visualizers/ChessboardStage.tsx` | **[MODIFY]** `src/algorithms/registry.ts`
- **Atomic Task:** Build `ChessboardStage` (`N = 4..8`) and implement N-Queens backtracking generator visualizing row-by-row queen placement, column/diagonal conflict rays, dead-end backtrack pruning, and synced decision tree.
- **Commit:** `feat(problems): implement N-Queens chessboard and backtracking tree visualizer`

---

### Phase 6: Motion/A11y Audit & Engine Verification Suite (Steps 89–90)

#### Step 89 — Motion Performance, WCAG Contrast & Responsive Polish Audit
- **[MODIFY]** `src/styles/globals.css`, `src/components/layout/StudioShell.tsx`, `src/components/studio/PlaybackDock.tsx`
- **Atomic Task:** Audit and refine GPU transform-only animations, verify `prefers-reduced-motion` instant-step transitions, validate WCAG AA ≥ 4.5:1 contrast across Light (`Editorial Lab`) and Dark (`Obsidian Studio`), and polish tablet/mobile responsive sheets.
- **Commit:** `perf(ui): audit GPU motion performance, reduced-motion, and WCAG theme contrast`

#### Step 90 — Automated Algorithm Engine Unit Test Suite & Production Build Verification
- **[NEW]** `vitest.config.ts`, `src/algorithms/__tests__/registry.integrity.test.ts`
- **Atomic Task:** Add Vitest integrity tests asserting every registered algorithm (`76/76`) generates non-empty deterministic `VisualizationStep[]` timelines, valid `activeLines` within source bounds, monotonic metrics, and mathematically correct final outputs, plus verify clean `tsc --noEmit` and `vite build` chunk splitting.
- **Commit:** `test(engine): add Vitest integrity suite across all 76 algorithm step generators`

---

## Verification Plan

### Automated End-of-Step Gate (Executed After Every Single Step `01`–`90`)
```powershell
pnpm tsc --noEmit ; pnpm build
```
*(Or `npm run typecheck ; npm run build` depending on your package manager choice, plus `vitest run` once Step 90 lands.)*

### Manual Visual Verification (Provided Concisely at Every Step Gate)
At the conclusion of each atomic step, I will provide:
1. Exact summary of files created/modified.
2. Direct route / `Cmd+K` query and interactive test checklist (Dark & Light mode toggle, Play/Step/Scrub, Preset/Custom input, synced Shiki lines).
3. Clean **Conventional Commit message**.
4. **Hard stop** awaiting your `"next"` / `"continue"` confirmation.
