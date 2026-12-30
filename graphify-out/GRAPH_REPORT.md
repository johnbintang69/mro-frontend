# Graph Report - mro-frontend  (2026-12-30)

## Corpus Check
- 36 files · ~98,313 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: .example 1, (none) 1)

## Summary
- 315 nodes · 561 edges · 15 communities (11 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0460a113`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WasteScrapManagement.tsx
- ItemMasterManagement.tsx
- mroApi.ts
- package.json
- App.tsx
- compilerOptions
- App.tsx
- compilerOptions
- CustomDatePicker
- PEMETAAN_PMC.md
- vite-env.d.ts
- tsconfig.json
- tailwind.config.js

## God Nodes (most connected - your core abstractions)
1. `App()` - 45 edges
2. `ItemMasterManagement()` - 22 edges
3. `compilerOptions` - 20 edges
4. `react` - 17 edges
5. `CustomSelect()` - 15 edges
6. `compilerOptions` - 15 edges
7. `CustomDatePicker()` - 14 edges
8. `lucide-react` - 13 edges
9. `PaginationToolbar()` - 12 edges
10. `TableLoadingRow()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `tx_code 30 Field Mapping` --references--> `ItemMasterManagement()`  [EXTRACTED]
  PEMETAAN_PMC.md → src/components/ItemMasterManagement.tsx
- `tx_code 30 Field Mapping` --references--> `PublicCatalog()`  [EXTRACTED]
  PEMETAAN_PMC.md → src/modals/PublicCatalog.tsx
- `Auth & Login (401)` --references--> `postTx()`  [EXTRACTED]
  PEMETAAN_PMC.md → src/services/env.ts
- `Auth & Login (401)` --references--> `txUrl()`  [EXTRACTED]
  PEMETAAN_PMC.md → src/services/env.ts
- `App()` --calls--> `ConfirmModal()`  [EXTRACTED]
  src/App.tsx → src/components/ConfirmModal.tsx

## Import Cycles
- None detected.

## Communities (15 total, 4 thin omitted)

### Community 0 - "WasteScrapManagement.tsx"
Cohesion: 0.06
Nodes (38): dependencies, lucide-react@^1.90.0, react@^19.3.1, react-dom@^19.3.1, lucide-react, react, react-dom, ConfirmDetail (+30 more)

### Community 1 - "ItemMasterManagement.tsx"
Cohesion: 0.07
Nodes (34): cleanText(), isBlankValue(), isComplete(), ItemMasterManagement(), catLabelText(), handleExport(), handleOpenEdit(), handleSaveEdit() (+26 more)

### Community 2 - "mroApi.ts"
Cohesion: 0.06
Nodes (39): Auth & Login (401), API_BASE_URL, API_ROOT, getAuthToken(), LoginResponse, LoginResult, postTx(), RbacRole (+31 more)

### Community 3 - "package.json"
Cohesion: 0.08
Nodes (32): devDependencies, autoprefixer@^10.7.1, oxlint@^1.94.0, postcss@^8.5.34, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.6, @types/react@^19.3.0 (+24 more)

### Community 4 - "App.tsx"
Cohesion: 0.13
Nodes (20): AppSession, AppTab, EMPTY_FILTERS, FilterState, I18N, LangKey, ThemeDayNightSwitch(), ThemeDayNightSwitchProps (+12 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (14): App(), handleAddItemToList(), handleDelete(), handleEdit(), handleSaveMro(), handleUpdateMro(), normalize(), refreshMroTable() (+6 more)

### Community 6 - "App.tsx"
Cohesion: 0.09
Nodes (21): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, allowJs, checkJs, erasableSyntaxOnly, jsx, lib (+13 more)

### Community 7 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 8 - "CustomDatePicker"
Cohesion: 0.12
Nodes (4): CustomDatePicker(), WasteScrapManagement(), nameOf(), resolveItemName()

### Community 9 - "PEMETAAN_PMC.md"
Cohesion: 0.40
Nodes (4): tx_code 30 Verification Checklist, tx_code 30 Field Mapping, Graphify Node References, RBAC Role vs Departemen

### Community 10 - "vite-env.d.ts"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

## Knowledge Gaps
- **3 isolated node(s):** `tx_code 30 Verification Checklist`, `Graphify Node References`, `RBAC Role vs Departemen`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 160 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `compilerOptions` to `WasteScrapManagement.tsx`, `ItemMasterManagement.tsx`, `mroApi.ts`, `App.tsx`, `CustomDatePicker`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._
- **What connects `tx_code 30 Verification Checklist`, `Graphify Node References`, `RBAC Role vs Departemen` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `WasteScrapManagement.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06120218579234973 - nodes in this community are weakly interconnected._
- **Why does `react` connect `WasteScrapManagement.tsx` to `ItemMasterManagement.tsx`, `package.json`, `App.tsx`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Should `ItemMasterManagement.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0707070707070707 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `WasteScrapManagement.tsx` to `ItemMasterManagement.tsx`, `package.json`, `App.tsx`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `mroApi.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06376811594202898 - nodes in this community are weakly interconnected._