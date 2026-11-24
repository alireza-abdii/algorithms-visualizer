# Algorithm & Data Structure Master Inventory (`ALGORITHM_INVENTORY.md`)

Complete technical catalog derived from auditing every file in [`alireza-abdii/algorithms-with-js`](https://github.com/alireza-abdii/algorithms-with-js) (**56 source files**, including dual-method implementations) augmented with **20 essential curriculum additions** that fill classic gaps in Sorting, Searching, Data Structures, and Problem-Solving archetypes.

> [!NOTE]
> Every entry marked **`Repo`** maps 1-to-1 to an inspected file in `alireza-abdii/algorithms-with-js`. Entries marked **`Added`** complete standard computer science coverage (such as Selection/Heap Sort, Linked Lists, Trees, Hash Tables, Sliding Window, Two-Pointers, Stack Matching, and Backtracking).

---

## Inventory Summary Matrix

| Primary Domain | From `algorithms-with-js` | Essential Additions | Total Visualizers | Primary Renderer Stage(s) |
| :--- | :---: | :---: | :---: | :--- |
| **1. Sorting Algorithms** | 5 | 4 | **9** | `ArrayBarStage` + Auxiliary Bucket/Heap Overlays |
| **2. Searching Algorithms** | 12 | 3 | **15** | `MemoryCellStage`, `GraphTreeCanvas`, `StringPatternStage` |
| **3. Data Structures** | 3 | 7 | **10** | `LinearStructureStage`, `GraphTreeCanvas`, `HashBucketStage` |
| **4. Algorithmic Problems** | 36 | 6 | **42** | `GraphTreeCanvas`, `MatrixGridStage`, `CallStackPanel`, Bespoke Stages |
| **Total** | **56** | **20** | **76** | **Unified Immutable `VisualizationStep` Engine** |

---

## 1. Sorting Algorithms (`Sort-Algorithms/` + Additions)

| # | Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time (Best / Avg / Worst) | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| S01 | **Bubble Sort** (Early-Exit) | `Repo` | `Sort-Algorithms/Bubble-Sort.js` | Spring vertical bars (`ArrayBarStage`), adjacent comparison bracket `(i, i+1)`, `swapped` flag indicator, shrinking sorted suffix lock | `O(n)` / `O(n²)` / `O(n²)` | `O(1)` |
| S02 | **Insertion Sort** | `Repo` | `Sort-Algorithms/Insertion-Sort.js` | Spring vertical bars with lifted floating `key` card, rightward shift trails `arr[j+1] = arr[j]`, sorted prefix boundary | `O(n)` / `O(n²)` / `O(n²)` | `O(1)` |
| S03 | **Selection Sort** | `Added` | *Ignored in repo* | Spring vertical bars, sweeping `j` scanner, sticky luminous `min` badge marker, single swap arc into sorted prefix | `O(n²)` / `O(n²)` / `O(n²)` | `O(1)` |
| S04 | **Merge Sort** | `Repo` | `Sort-Algorithms/Merge-Sort.js` | Recursive range split brackets + dual-level merge buffer lane showing `left[i]` vs `right[j]` zippering back into place | `O(n log n)` / `O(n log n)` / `O(n log n)` | `O(n)` |
| S05 | **Quick Sort** | `Repo` | `Sort-Algorithms/Quick-Sort.js` | Horizontal dashed `pivot` threshold line across bars, `< pivot` and `>= pivot` partition color zones, recursive range stack | `O(n log n)` / `O(n log n)` / `O(n²)` | `O(log n)` |
| S06 | **Heap Sort** | `Added` | *Ignored in repo (bridges `Binary-Heap.js`)* | Split stage: synchronized Binary Max-Heap node tree above spring array bars, showing `siftDown` + root-to-end extraction | `O(n log n)` / `O(n log n)` / `O(n log n)` | `O(1)` |
| S07 | **Counting Sort** | `Added` | *Ignored standalone (used in `Radix-Sort.js`)* | Three-lane vertical pipeline: Input Array → `count[]` Frequency & Prefix-Sum Histogram → Stable `output[]` placement | `O(n + k)` / `O(n + k)` / `O(n + k)` | `O(n + k)` |
| S08 | **LSD Radix Sort** | `Repo` | `Sort-Algorithms/Radix-Sort.js` | Digit-place spotlight (`1s`, `10s`, `100s`) inside monospace tiles + `0–9` digit buckets / `count[10]` stable collection pass | `O(d(n + b))` / `O(d(n + b))` / `O(d(n + b))` | `O(n + b)` |
| S09 | **Shell Sort** | `Added` | *Ignored in repo* | Spring vertical bars connected by curved overhead `gap`-stride arches (`gap = n/2 … 1`) highlighting interleaved `h`-subarrays | `O(n log n)` / `O(n^1.25)` / `O(n²)` | `O(1)` |

---

## 2. Searching Algorithms (`Search-Algorithms/` + Additions)

### 2A. 1D Sorted & Unsorted Array Search

| # | Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time (Best / Avg / Worst) | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| A01 | **Linear Search** | `Added` | *Ignored in repo* | Horizontal `MemoryCellStage` with sequential probe cursor `i`, `target` badge, and dimmed inspected prefix | `O(1)` / `O(n)` / `O(n)` | `O(1)` |
| A02 | **Binary Search** | `Repo` | `Search-Algorithms/Binary-Search.js` | Horizontal memory cells, sliding `left`, `mid`, `right` pointer pills, smooth opacity dimming of halved eliminated ranges | `O(1)` / `O(log n)` / `O(log n)` | `O(1)` |
| A03 | **Jump Search** | `Repo` | `Search-Algorithms/Jump-Search.js` | Memory cells with overhead parabolic `√n` jump arcs (`prev` → `step`), followed by focused linear walk inside candidate block | `O(1)` / `O(√n)` / `O(√n)` | `O(1)` |
| A04 | **Interpolation Search** | `Repo` | `Search-Algorithms/Interpolation-Search.js` | Hybrid value-height + cell chart displaying geometric secant line from `(low, arr[low])` to `(high, arr[high])` intersecting `target` at `pos` | `O(1)` / `O(log log n)` / `O(n)` | `O(1)` |
| A05 | **Exponential Search** | `Repo` | `Search-Algorithms/Exponential-Search.js` | Two-phase stage: Phase 1 powers-of-two range expansion (`1, 2, 4, 8…`) → Phase 2 zoomed Binary Search inside `[i/2, min(i, n-1)]` | `O(1)` / `O(log i)` / `O(log n)` | `O(1)` |
| A06 | **Ternary Search** | `Repo` | `Search-Algorithms/Ternary-Search.js` | Memory cells trisected by dual midpoint markers `mid1` and `mid2`, dimming two-thirds of the active range per recursive step | `O(1)` / `O(log₃ n)` / `O(log₃ n)` | `O(log₃ n)` |

### 2B. Graph Traversal & Heuristic Search

| # | Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time (Best / Avg / Worst) | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| G01 | **Breadth-First Search (BFS)** | `Repo` | `Search-Algorithms/Breadth-First-Search.js` | Interactive `GraphTreeCanvas` with concentric wave-front level rings + synchronized live `queue[]` conveyor & `visited` set | `O(V + E)` / `O(V + E)` / `O(V + E)` | `O(V)` |
| G02 | **Depth-First Search (Recursive)** | `Repo` | `Search-Algorithms/Depth-First-Search-Recursive.js` | `GraphTreeCanvas` highlighting active DFS tree edges & backtrack edges + synchronized live recursive `CallStackPanel` | `O(V + E)` / `O(V + E)` / `O(V + E)` | `O(V)` |
| G03 | **Depth-First Search (Iterative Stack)** | `Repo` | `Search-Algorithms/Depth-First-Search-Stack.js` | `GraphTreeCanvas` paired with explicit LIFO `stack[]` chamber showing push order vs pop traversal order | `O(V + E)` / `O(V + E)` / `O(V + E)` | `O(V)` |
| G04 | **A* (A-Star) Heuristic Search** | `Added` | *Ignored in repo* | Interactive weighted obstacle grid / graph displaying `f(n) = g(n) + h(n)` cell telemetry, open-set frontier glow, and optimal path | `O(E)` / `O(E log V)` / `O(E log V)` | `O(V)` |

### 2C. String & Pattern Matching

| # | Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time (Best / Avg / Worst) | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| T01 | **Knuth-Morris-Pratt (KMP)** | `Repo` | `Search-Algorithms/Knuth-Morris-Pratt.js` | Dual-phase ribbon: Phase 1 builds `LPS[]` prefix-suffix table; Phase 2 slides `pattern` under `text` using non-backtracking `j = lps[j-1]` jumps | `O(n + m)` / `O(n + m)` / `O(n + m)` | `O(m)` |
| T02 | **Rabin-Karp Rolling Hash** | `Repo` | `Search-Algorithms/Rabin-Karp.js` | Sliding `m`-char window over `text` with live polynomial rolling hash inspector (`tHash` vs `pHash` mod `101`), spurious hit vs verified match states | `O(n + m)` / `O(n + m)` / `O(nm)` | `O(1)` |
| T03 | **Z-Algorithm** | `Repo` | `Search-Algorithms/Z-Algorithm.js` | Concatenated `pattern + "$" + text` character track with translucent `[left, right]` Z-box window and synchronized `Z[i]` array values | `O(n + m)` / `O(n + m)` / `O(n + m)` | `O(n + m)` |
| T04 | **Suffix Array & Kasai LCP Array** | `Repo` | `Search-Algorithms/Suffix-Array-and-LCP-Array.js` | Lexicographically sorted suffix matrix (`index`, `suffix`) paired with `rank[]` and `LCP[]` shared-prefix highlight bars | `O(n log n)` / `O(n log² n)` / `O(n² log n)`* | `O(n)` |
| T05 | **Boyer-Moore String Search** | `Added` | *Ignored in repo* | Right-to-left character comparison cursor inside sliding pattern track + Bad-Character last-occurrence jump table | `O(n / m)` / `O(n)` / `O(nm)` | `O(Σ)` |

*\*Note: `Suffix-Array-and-LCP-Array.js` uses JS `.sort(localeCompare)` (`O(n² log n)` string comparisons) + Kasai's linear `O(n)` LCP pass; both phases are visualized accurately.*

---

## 3. Interactive Data Structures (`Data-structure/` + Additions)

| # | Data Structure | Source | Original File Path | Visual Metaphor & Live Operations | Complexity (`Access` / `Search` / `Insert` / `Delete`) | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| D01 | **Stack (LIFO)** | `Repo` | `Data-structure/Stack.js` | Vertical spring-animated LIFO chamber with `TOP` pointer badge; live `push(x)`, `pop()`, `peek()`, `isEmpty()`, `clear()` | `O(n)` / `O(n)` / `O(1)` / `O(1)` | `O(n)` |
| D02 | **Queue (FIFO)** | `Repo` | `Data-structure/Queue.js` | Horizontal open-ended FIFO track with `FRONT` and `REAR` badges; live `enqueue(x)`, `dequeue()`, `front()`, `clear()` | `O(n)` / `O(n)` / `O(1)` / `O(1)`* | `O(n)` |
| D03 | **Binary Min-Heap** | `Repo` | `Data-structure/Binary-Heap.js` | Synchronized split view: Binary Tree canvas + contiguous `heap[]` array (`2i+1`, `2i+2` arcs); live `insert`, `extractMin`, `peek` | `—` / `O(n)` / `O(log n)` (`peek O(1)`) / `O(log n)` | `O(n)` |
| D04 | **Singly Linked List** | `Added` | *Ignored in repo* | Horizontal node cards (`[val | next] →`) with `HEAD`, `TAIL`, and `NULL` terminator; live `insertHead`, `insertTail`, `insertAt`, `delete`, `search`, `reverse` | `O(n)` / `O(n)` / `O(1)–O(n)` / `O(1)–O(n)` | `O(n)` |
| D05 | **Doubly Linked List** | `Added` | *Ignored in repo* | Bidirectional node cards (`⇄ [prev | val | next] ⇄`) with `HEAD`/`TAIL` markers; live forward/backward traversal, head/tail/index insert & delete | `O(n)` / `O(n)` / `O(1)–O(n)` / `O(1)–O(n)` | `O(n)` |
| D06 | **Binary Search Tree (BST)** | `Added` | *Ignored in repo* | Hierarchical SVG/Canvas node-edge tree with `<` left / `>` right comparison path glow; live `insert`, `delete` (0/1/2 children), `search`, 4 traversals | `O(log n)` avg / `O(n)` worst across ops | `O(n)` |
| D07 | **AVL Tree (Self-Balancing)** | `Added` | *Ignored in repo* | BST with per-node `height` & `bf` (`-1, 0, +1`) pills; live `insert`/`delete` triggering choreographed `LL`, `RR`, `LR`, `RL` spring rotations | `O(log n)` / `O(log n)` / `O(log n)` / `O(log n)` | `O(n)` |
| D08 | **Hash Table (Chaining)** | `Added` | *Ignored in repo* | Hash computation pipeline (`key → hash(key) % M`) routing into indexed bucket array with linked overflow chains & live load-factor gauge | `—` / `O(1)` avg / `O(1)` avg / `O(1)` avg | `O(n + M)` |
| D09 | **Trie (Prefix Tree)** | `Added` | *Ignored in repo* | Multi-way character tree with terminal word halo badges; live `insert(word)`, `search(word)`, `startsWith(prefix)` subtree highlight | `O(L)` / `O(L)` / `O(L)` / `O(L)` (`L` = word len) | `O(Σ · N)` |
| D10 | **Disjoint Set (Union-Find)** | `Added` | *Extracted from `Problems/Kruskal.js`* | Multi-tree forest canvas + `parent[]` & `rank[]` arrays; live `union(u, v)` by rank and `find(u)` flattening pointers via path compression | `—` / `O(α(n))` (`find`) / `O(α(n))` (`union`) / `—` | `O(n)` |

---

## 4. Algorithmic Problems (`Problems/` + Prompt Archetype Additions)

### 4A. Graph Shortest Paths, Minimum Spanning Trees & DAGs

| # | Problem / Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time Complexity | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| P01 | **BFS Unweighted Shortest Path** | `Repo` | `Problems/BFS-Shortest-Path.js` | Graph canvas with hop-distance badges `d[v]` + live BFS queue & shortest-path parent edges | `O(V + E)` | `O(V)` |
| P02 | **Dijkstra's Shortest Path** | `Repo` | `Problems/Dijkstra.js` | Weighted graph + live `MinHeap` priority queue inspector + `distances[]` relaxation table & settled set | `O((V + E) log V)` | `O(V)` |
| P03 | **Bellman-Ford Shortest Path** | `Repo` | `Problems/Bellman-Ford.js` | Weighted directed graph + `V - 1` epoch counter sweeping edge list `(u, v, w)` + `V`-th negative-cycle detector pass | `O(V · E)` | `O(V)` |
| P04 | **Label-Correcting (SPFA)** | `Repo` | `Problems/Label-Correcting.js` | Weighted graph + dynamic FIFO `queue[]` with `inQueue[v]` boolean pills relaxing only improved frontier neighbors | `O(V · E)` worst / `O(E)` avg | `O(V)` |
| P05 | **Floyd-Warshall All-Pairs SP** | `Repo` | `Problems/Floyd-Warshall.js` | Split view: Weighted graph + `V × V` `dist[i][j]` matrix highlighting pivot row `k` and column `k` during `dist[i][k] + dist[k][j]` checks | `O(V³)` | `O(V²)` |
| P06 | **Kruskal's MST** | `Repo` | `Problems/Kruskal.js` | Sorted weight edge list + graph canvas accepting safe edges in green / rejecting cycle edges in muted red via live `UnionFind` sets | `O(E log E)` | `O(V)` |
| P07 | **Prim's MST** | `Repo` | `Problems/Prim.js` | Graph canvas with glowing MST cut boundary + synchronized `key[]`, `parent[]`, `inMST[]` table | `O(V²)` (matrix) | `O(V)` |
| P08 | **Topological Sort (Kahn's DAG)** | `Added` | *Ignored in repo* | Directed Acyclic Graph with live `inDegree[v]` badges, zero-indegree queue, edge peeling, and linear topological output track | `O(V + E)` | `O(V)` |

### 4B. Dynamic Programming & Memoization

| # | Problem / Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time Complexity | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| P09 | **Fibonacci DP Tabulation** | `Repo` | `Problems/Fibonacci.js` | 1D `dp[0..n]` array cells with animated additive arcs from `dp[i-2]` and `dp[i-1]` feeding `dp[i]` | `O(n)` | `O(n)` |
| P10 | **Rod Cutting (Bottom-Up DP)** | `Repo` | `Problems/Rod-Cutting-DP.js` | Price table + `dp[0..n]` & `cuts[0..n]` strips + proportional physical rod diagram sliced at optimal cut points | `O(n²)` | `O(n)` |
| P11 | **Rod Cutting (Memoized Top-Down)** | `Repo` | `Problems/Rod-Cutting-Recursive.js` | Live recursive `CallStackPanel` / tree where `memo[n]` cache hits flash emerald and prune redundant subtrees | `O(n²)` | `O(n)` |
| P12 | **0/1 Knapsack** | `Repo` | `Problems/Knapsack.js` | Item cards (`weight`, `value`) + `(n+1) × (W+1)` DP grid highlighting include vs exclude cells + reverse selection path | `O(n · W)` | `O(n · W)` |
| P13 | **Longest Common Subsequence (LCS)** | `Repo` | `Problems/LCS-Length.js` | 2D `(m+1) × (n+1)` matrix bordered by `str1` & `str2` with `↖`, `↑`, `←` directional arrows and highlighted traceback subsequence | `O(m · n)` | `O(m · n)` |
| P14 | **Longest Increasing Subsequence** | `Repo` | `Problems/Longest-Increasing-Subsequence.js` | Dual-mode switcher faithful to both functions in file: Mode A `LIS_DP` (`dp[]` bars) & Mode B `LIS_BinarySearch` (`tails[]` patience piles + `prevIndices[]` chain) | `O(n²)` & `O(n log n)` | `O(n)` |
| P15 | **Matrix Chain Multiplication** | `Repo` | `Problems/Matrix-Chain-Order.js` | Diagonal-wave upper-triangular `m[i][j]` cost & `s[i][j]` split matrices + live synthesized `((A1 × A2) × A3)` parse tree | `O(n³)` | `O(n²)` |
| P16 | **Optimal Binary Search Tree** | `Repo` | `Problems/Optimal-BST.js` | Dual upper-triangular `weight[i][j]` and `cost[i][j]` tables testing roots `r ∈ [i+1..j]` + reconstructed probability-weighted BST | `O(n³)` | `O(n²)` |

### 4C. Greedy & Reinforcement Learning

| # | Problem / Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time Complexity | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| P17 | **Greedy Activity Selector** | `Repo` | `Problems/Greedy-Activity-Selector.js` | Horizontal Gantt timeline sorted by finish time, vertical `lastEndTime` cursor line, accepted emerald bars vs dimmed overlapping bars | `O(n log n)` | `O(n)` |
| P18 | **Huffman Coding** | `Repo` | `Problems/Huffman.js` | 3-panel studio: Character frequency bars → Priority Queue min-pair merges → Binary Huffman Tree (`0`/`1` edges) + color-coded bitstring | `O(n + k log k)` | `O(k)` |
| P19 | **Epsilon-Greedy Bandit** | `Repo` | `Problems/Epsilon-Greedy.js` | `K` bandit arm columns showing hidden true probability vs live estimated `values[arm]`, `counts[arm]`, and `ε`-Explore vs `1-ε`-Exploit badge | `O(T · K)` (`T` steps) | `O(K)` |

### 4D. Divide & Conquer, Computational Geometry & Matrix Algebra

| # | Problem / Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time Complexity | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| P20 | **Closest Pair of Points** | `Repo` | `Problems/Closest-Pair-of-Points.js` | 2D Cartesian SVG plane: vertical `x = midPoint.x` split lines, recursive `minDist` radii, shaded `2δ` center strip, and winning segment | `O(n log² n)` (repo slice/filter) / `O(n log n)` | `O(n)` |
| P21 | **Maximum Subarray** | `Repo` | `Problems/Find-Maximum-Subarray.js` | Signed positive/negative bar baseline chart showing Divide-and-Conquer Left / Right / Midpoint-Crossing spans (plus Kadane's `O(n)` comparison mode) | `O(n log n)` (D&C) / `O(n)` (Kadane) | `O(log n)` / `O(1)` |
| P22 | **Rectangular Matrix Multiply** | `Repo` | `Problems/Matrix-Multiply.js` | Three-matrix equation layout `A (rA×cA) × B (rB×cB) = C (rA×cB)` highlighting row `i`, column `j`, and accumulating `a[i][k] * b[k][j]` | `O(rA · cB · cA)` | `O(rA · cB)` |
| P23 | **Square Matrix Multiply** | `Repo` | `Problems/Square-Matrix-Multiply.js` | `n × n` matrix product stage supporting standard `O(n³)` inner-product sweep (with toggleable view of repo's `O(n²)` Hadamard elementwise loop) | `O(n³)` / `O(n²)` | `O(n²)` |
| P24 | **Recursive Block Matrix Multiply** | `Repo` | `Problems/Square-Matrix-Multiply-Recursive.js` | Quadrant-partitioned `2^k × 2^k` matrices (`A11, A12, A21, A22` × `B11..B22`) synced with 8-branch recursion call tree | `O(n³)` | `O(n²)` |
| P25 | **Strassen's Matrix Multiply** | `Repo` | `Problems/Strassen.js` | Quadrant matrices + 7 algebraic sub-product cards (`M1` through `M7`) lighting up as `C11, C12, C21, C22` assemble in 7 instead of 8 recursive calls | `O(n^2.807)` | `O(n²)` |

### 4E. Arrays, Strings, Hashing, Sliding Window, Two-Pointers & Stack

| # | Problem / Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time Complexity | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| P26 | **Find Duplicates in Array** | `Repo` | `Problems/Find-Duplicates-in-Array.js` | Input array scanner + live `counts` frequency cards (`count > 1` badge) + `duplicates[]` & `uniqueArray[]` output lanes | `O(n)` | `O(n)` |
| P27 | **Remove Duplicates in String** | `Repo` | `Problems/Find-Duplicates-in-String.js` | Character tile stream + `seen` HashSet inspector (`has(char)` hit/miss) + deduplicated `result` string builder | `O(n)` | `O(k)` |
| P28 | **First Non-Repeated Character** | `Repo` | `Problems/Find-First-Non-Repeated-Char.js` | Two-pass stage: Pass 1 populates character frequency histogram; Pass 2 scans keys to lock onto the first `count === 1` tile | `O(n)` | `O(k)` |
| P29 | **Find Min and Max in Array** | `Repo` | `Problems/Find-Min-and-Max-in-Array.js` | Bar/tile track with horizontal dashed `min` floor and `max` ceiling lines updating live as cursor `i` sweeps | `O(n)` | `O(1)` |
| P30 | **Find Missing Number** | `Repo` | `Problems/Find-Missing-Number.js` | Expected `1..n` Gauss sum bar `n(n+1)/2` vs accumulating `actualSum` gauge, revealing `missingNum` snapping into the empty index slot | `O(n log n)` (with index sort) / `O(n)` (sum) | `O(n)` / `O(1)` |
| P31 | **Find Most Repeated Word** | `Repo` | `Problems/Find-Most-Repeated-Word.js` | Word token pills + growing horizontal frequency bars + dynamic leader highlight tracking `mostWord` & `maxCount` | `O(n)` | `O(u)` |
| P32 | **Find Target-Sum Pairs (Two-Sum)** | `Repo` | `Problems/Find-Pairs.js` | Array track computing `complement = target - num`, probing `seen` Set with connector arc when `complement` matches, emitting `[c, num]` pairs | `O(n)` | `O(n)` |
| P33 | **Palindrome Verifier** | `Repo` | `Problems/isPalindrome.js` | String normalization pipeline (`cleanedStr`) + converging `left`/`right` mirror pointers & reversed-mirror comparison track | `O(n)` | `O(n)` |
| P34 | **Longest Unique Substring** | `Added` | *Prompt Metaphor: Sliding Window* | Elastic translucent `[left..right]` **Sliding Window** frame expanding on unique chars and contracting past duplicates with `Set` state | `O(n)` | `O(min(n, Σ))` |
| P35 | **Container With Most Water** | `Added` | *Prompt Metaphor: Two-Pointer Track* | Vertical wall bars with converging `left` and `right` **Two-Pointer** markers, shaded translucent water volume `min(h[L], h[R]) × (R - L)`, and max-area record | `O(n)` | `O(1)` |
| P36 | **Valid Parentheses** | `Added` | *Prompt Metaphor: Stack Matching* | Bracket token stream `({[]})` paired with vertical LIFO **Stack** animating push on open brackets and matched pair pop arcs | `O(n)` | `O(n)` |

### 4F. Recursion, Backtracking & Number Theory

| # | Problem / Algorithm | Source | Original File Path | Visual Metaphor & Stage | Time Complexity | Space |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| P37 | **Recursive Factorial** | `Repo` | `Problems/Factorial.js` | Vertical `CallStackPanel` pushing frames `factorial(n) … factorial(1)` then unwinding return products `1 → 2 → 6 → 24 …` | `O(n)` | `O(n)` |
| P38 | **Greatest Common Divisor (GCD)** | `Repo` | `Problems/Greatest-Common-Divisor.js` | Proportional `n1` and `n2` length bars + trial `divisor` Remainder Gauge (with side-by-side Euclidean `a % b` fast-tile comparison) | `O(min(a, b))` (trial) / `O(log min(a, b))` (Euclid) | `O(1)` |
| P39 | **Extended Euclidean Algorithm** | `Repo` | `Problems/Extended-Euclid.js` | Recursive `(a, b, ⌊a/b⌋, a mod b)` table filling downward to base case `(gcd, 1, 0)`, then back-substituting Bézout coefficients `ax + by = gcd` upward | `O(log min(a, b))` | `O(log min(a, b))` |
| P40 | **Primality Test (`isPrime`)** | `Repo` | `Problems/isPrime.js` | Number tile + sweeping trial `divisor` meter (`n % divisor`) highlighting `√n` boundary and factor discovery vs prime confirmation | `O(n)` (repo) / `O(√n)` (optimized toggle) | `O(1)` |
| P41 | **Sieve of Eratosthenes** | `Added` | *Ignored in repo* | `1..N` 10-column number matrix locking prime `p` and sweeping rhythmic composite waves (`p², p²+p, …`) in distinct prime-factor hues | `O(n log log n)` | `O(n)` |
| P42 | **N-Queens Backtracking** | `Added` | *Ignored in repo* | `N × N` chessboard showing queen placements & diagonal/column attack rays synced with a live pruning Backtracking Decision Tree | `O(N!)` | `O(N²)` |
