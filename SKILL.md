---
name: mro-frontend-api
description: Use when working with the MRO frontend codebase — API integration, RBAC, tx_code endpoints, and graphify indexing.
---

# MRO Frontend API Integration

## Scope

This skill governs work on the MRO frontend (`E:\rebrand\mro-frontend`) — specifically:
- API endpoint construction (`postTx`, `txUrl`)
- Login/auth flow (JWT, RBAC roles)
- `tx_code` endpoint integration (especially `tx_code: 30` for Item Master)
- Field mapping between backend response and frontend types
- Graphify knowledge graph indexing for audit/documentation

## Always-On Rules

### 1. URL Construction for `postTx`

**Never use `new URL('/tx', base)`** — it resolves `/tx` against the domain root, stripping `/api`:
```ts
// WRONG: resolves to http://host/tx
const url = new URL('/tx', 'http://10.199.2.42:5151/api');

// CORRECT: string concatenation with trailing slash normalization
const base = API_BASE_URL.replace(/\/+$/, '');
const url = `${base}/tx`; // → http://10.199.2.42:5151/api/tx
```

Use the `txUrl()` helper in `src/services/env.ts`:
```ts
export function txUrl(): string {
  const base = API_BASE_URL.replace(/\/+$/, '');
  if (base.endsWith('/api')) return `${base}/tx`;
  if (base.endsWith('/tx')) return base;
  return `${base}/api/tx`;
}
```

### 2. `.env` Consistency

`VITE_API_BASE_URL` must be `http://10.199.2.42:5151/api` (no `/tx` suffix, no trailing slash). The `txUrl()` helper appends `/tx` dynamically.

Local `.env` stays `VITE_USE_MOCK=true` for dummy data; production VM uses `VITE_USE_MOCK=false` with real API.

### 3. RBAC Role Extraction

Frontend must decode JWT to extract `role` — do NOT rely on `currentDept` prop alone:
```ts
const token = localStorage.getItem('authToken');
const payload = token ? JSON.parse(atob(token.split('.')[1])) : null;
const role = payload?.role || 'guest';

// Guard logic:
const isAdmin = role === 'admin_pmc';
const isPmcUser = role === 'pmc';
const canCreate = isAdmin;
const canUpdate = isPmcUser || isAdmin;
const canDelete = isAdmin;
```

Backend must return `{ success, data: { user: { role: 'admin_pmc' } }, token }` on login.

### 4. Login Flow

`LoginModal.tsx` must call `mroApi.login()` async — not dummy localStorage auth:
```ts
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  try {
    const res = await mroApi.login(username, password);
    if (res.success) {
      localStorage.setItem('authToken', res.token);
      // decode role, navigate
    }
  } catch (err: any) {
    setAuthError(err.message || 'Login gagal');
  }
};
```

Handle 401 explicitly in `mroApi.login()`.

### 5. tx_code: 30 Field Mapping

Backend response fields differ from frontend `MasterItemRow` — always use `adaptRow()` adapter:

| Backend Field | Frontend Field | Notes |
|---------------|----------------|-------|
| `item_no_src` | `item_no` | ✅ direct |
| `item_desc` | `en_desc` / `cn_desc` | needs split/translate |
| `base_unit` / `uom_ref_target` | `en_uom` / `cn_uom` | needs mapping |
| `item_type`, `inc_ref_target`, `insw_item_name` | — | not mapped |

Strip newlines from descriptions before render:
```ts
const cleanText = (s: string) => s?.replace(/[\r\n]+/g, ' ')?.trim() ?? '';
```

### 6. Graphify Indexing for Audit

After any API/RBC fix or audit documentation:
1. Write `PEMETAAN_PMC.md` (or update existing) with mapping tables and checklist
2. Run `graphify . --code-only --update` to extract new code
3. Run `graphify cluster-only .` to regenerate report
4. Verify new nodes appear in correct community (`mroApi.ts` for auth, `ItemMasterManagement.tsx` for field mapping)

Query the graph for audit trails:
```bash
graphify query "How to fix 401 in mroApi?"
graphify query "What is tx_code 30 field mapping?"
```

## Pitfalls

- **404 on `searchPublicCatalog`**: caused by `postTx` forming URL as `http://host/tx` instead of `.../api/tx` — always use `txUrl()` helper.
- **Label shows `PMC` not `admin_pmc`**: frontend reading `currentDept` prop instead of JWT `role` — decode token on login.
- **Filter `mdc` returns 0 results**: backend may filter on specific fields (`item_code`, `item_name`) — verify `q` parameter mapping.
- **Graphify empty edges**: AST extraction succeeded but semantic extraction skipped (no API key) — use `--code-only` for code-only corpus.

## Commands

```bash
# Rebuild graph after code changes
cd E:\rebrand\mro-frontend
graphify . --code-only --update
graphify cluster-only .
graphify export html

# Query for audit
graphify query "<question>"
graphify def postTx
graphify callers txUrl
```

## Files

- `src/services/env.ts` — `postTx`, `txUrl`, `API_BASE_URL`
- `src/services/mroApi.ts` — `login`, `searchPublicCatalog`, `TX` constants
- `src/components/LoginModal.tsx` — auth UI
- `src/components/ItemMasterManagement.tsx` — PMC admin UI
- `src/modals/PublicCatalog.tsx` — guest read-only view
- `PEMETAAN_PMC.md` — audit documentation (graphify-indexed)