# PEMETAAN MODUL PMC — Graphify Reference

## 1. Auth & Login (401)

| Node | File | Line | Keterangan |
|------|------|------|------------|
| `LoginResponse` | src/services/env.ts | L44 | response model login |
| `LoginResult` | src/services/env.ts | L53 | result model login |
| `postTx()` | src/services/env.ts | L96 | helper POST ke /tx |
| `RbacRole` | src/services/mroApi.ts | — | type role dari JWT |

Masalah: `user_pmc@tmai.co.id` gagal login 401 — UI `LoginModal.tsx` belum memanggil `mroApi.login()` secara async.

## 2. RBAC Role vs Departemen

| Role | Akses | Departemen UI |
|------|-------|---------------|
| `admin_pmc` | create + update + delete Item Master | ADMIN ONLY |
| `pmc` | update only Item Master | PMC |
| guest | read-only | — |

Guard rute `/item-master` harus cek `role` dari JWT, bukan hanya `currentDept`.

## 3. tx_code: 30 — Field Mapping (backend response → tabel ItemMasterManagement)

| Backend Field | Tabel Column (MasterItemRow) | Status |
|---------------|------------------------------|--------|
| `id` | — (React key) | ✅ |
| `item_no_src` | `item_no` | ✅ |
| `item_desc` | `en_desc` / `cn_desc` | ❌ perlu `adaptRow()` |
| `base_unit` | `en_uom` / `cn_uom` | ❌ perlu `adaptRow()` |
| `uom_ref_target` | `en_uom` / `cn_uom` | ❌ perlu `adaptRow()` |
| `item_type` | — | tidak dipetakan |
| `inc_ref_target` | — | tidak dipetakan |
| `insw_item_name` | — | tidak dipetakan |

Artefak `\n`: field `en_desc` / `cn_desc` dari API bisa mengandung newline — perlu `.replace(/[\r\n]+/g, ' ')` sebelum render.

## 4. Nodes Graphify terkait

- `postTx()` — src/services/env.ts L96 — komunitas mroApi.ts
- `txUrl()` — src/services/env.ts L84 — komunitas mroApi.ts
- `ItemMasterManagement()` — src/components/ItemMasterManagement.tsx — komunitas ItemMasterManagement.tsx
- `CatalogRow` / `PublicCatalog()` — src/modals/PublicCatalog.tsx — publik read-only

## 5. Tes tx_code: 30 (checklist)

- [ ] `{q: "mdc", limit: 50}` — filter mdc aktif
- [ ] `{q: "", limit: 50}` — q kosong
- [ ] `{limit: 50}` — tanpa q
- [ ] `{q: "描述", limit: 50}` — CN search
- [ ] `{q: "...", limit: 50, page: 1}` — paginasi
