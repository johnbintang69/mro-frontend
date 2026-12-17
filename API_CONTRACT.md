# API Contract — MRO Frontend Integration

This document defines the REST API contract required by the modernized MRO
frontend (React + Vite) to integrate with the iWeb / KEK Reporting backend.

It serves as the integration guide for the backend developer/mentor.

---

## 1. Authentication & RBAC (SSO)

The MRO module runs as a separate service. It authenticates against iWeb SSO
and receives a signed token (JWT) containing the user's department.

**Required claims in token payload:**

```json
{
  "sub": "bintang.kurniawan",
  "name": "Bintang Ilham Kurniawan",
  "department": "PROCUREMENT",   // 1 of the 19 official IT Inventory departments
  "roles": ["mro_user"],         // or ["mro_admin"] for ADMIN ONLY
  "iat": 1765400000,
  "exp": 1765403600
}
```

**Official departments (19):**

`CELL-EQUIPMENT`, `CELL QUALITY`, `CUSTOMS`, `EHS`, `FACILITY`, `FINANCE`,
`HRGA`, `HRGS`, `IT`, `LEGAL`, `MODULE-EQUIPMENT`, `MODULE-QUALITY`,
`PLANNING`, `PMC-CELL`, `PMC-MODULE`, `PROCUREMENT`, `SALES`, `WAREHOUSE`,
`ADMIN ONLY`

**Endpoints:**

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/sso/exchange` | Exchange iWeb SSO ticket → MRO JWT token |
| GET | `/api/auth/me` | Returns `{ user: { name, department, roles } }` |

---

## 2. Jumpserver Timestamp (Delete ≤ 3 days rule)

All records carry `created_at`. The backend exposes the authoritative
Jumpserver clock so the frontend can compute the 3-day delete lock.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/jumpserver/time` | Returns current Jumpserver timestamp |

**Response:**

```json
{
  "timestamp": "2026-12-11T09:00:00+07:00",
  "timezone": "Asia/Jakarta",
  "source": "Jumpserver"
}
```

**Delete rule (client-side + server-side enforcement):**

```
can_delete = (department === "ADMIN ONLY")
           || (now_jakarta - created_at) <= 3 days
```

Backend MUST also reject `DELETE` on records older than 3 days unless the
caller's department is `ADMIN ONLY`.

---

## 3. Master Item (trilingual EN / CN / ID)

Used by the Add/Edit modal for item search, lot control, and the Item name
column (trilingual display).

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/master/items` | List master items (filterable, paginated) |
| GET | `/api/master/items/:itemNo` | Detail + lot/expiry attributes |

**Query params:** `q` (search on itemNo/nameEN/nameID/nameCN), `search` (alias: search as-you-type on itemNo/nameEN/nameID/nameCN), `category`, `page`, `pageSize`.

**Response item:**

```json
{
  "itemNo": "MXA05809",
  "nameEN": "High Pressure Hose",
  "nameCN": "高压软管",
  "nameID": "Selang Tekanan Tinggi",
  "category": "Machine and Equipment",
  "categoryCode": "IC5",
  "uom": "PCS",
  "hasLotControl": true,
  "hasExpiry": true,
  "availableQty": 50,
  "lotControl": [
    { "lotNo": "L001", "qty": 10, "expiryDate": "2027-03-01" }
  ]
}
```

---

## 4. MRO Transaction CRUD

### 4.1 List MRO Records

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/mro/public/items` | Public Item Lookup (search, category) |
| POST | `/api/mro/auth/login` | Login: {email, password, recaptchaToken} -> {token, user, server_time} |
| GET | `/api/mro/records` | Paginated list, filtered by RBAC + 6 filters |

**Query params:**

| Param | Type | Description |
|-------|------|-------------|
| `fromDate` | `YYYY-MM-DD` | Issued date range start |
| `toDate` | `YYYY-MM-DD` | Issued date range end |
| `issuedNo` | string | Partial match on issued no. |
| `itemNo` | string | Partial match on item no. |
| `status` | enum | `In use`, `Metal`, `Plastic`, `Paper`, `Wood`, `Glass` |
| `category` | string | Item category |
| `department` | string | Admin-only override filter |
| `page` | int | Page number |
| `pageSize` | int | 25 / 50 / 100 / 500 |

**Response:**

```json
{
  "data": [
    {
      "id": 1,
      "no": 1,
      "department": "PROCUREMENT",
      "issuedNo": "ISS-2026-0001",
      "issuedDate": "2026-12-11",
      "createdAt": "2026-12-11T09:00:00+07:00",
      "itemNo": "MXA05809",
      "lotNo": "L001",
      "item": {
        "nameEN": "High Pressure Hose",
        "nameCN": "高压软管",
        "nameID": "Selang Tekanan Tinggi",
        "category": "Machine and Equipment"
      },
      "uom": "PCS",
      "qty": 5,
      "applicant": "Bintang Ilham Kurniawan",
      "location": "01",
      "status": "In use"
    }
  ],
  "total": 1507,
  "page": 1,
  "pageSize": 25
}
```

### 4.2 Create MRO Record

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/mro/records` | Create record (server-side stock validation) |

**Request body:**

```json
{
  "itemNo": "MXA05809",
  "lotNo": "L001",
  "issuedNo": "ISS-2026-0001",
  "issuedDate": "2026-12-11",
  "qty": 5,
  "applicant": "Bintang Ilham Kurniawan",
  "location": "01",
  "status": "In use"
}
```

**Validation (server MUST enforce):**

- All required fields present: `itemNo`, `applicant`, `issuedNo`, `issuedDate`,
  `qty > 0`, `location`.
- `qty <= availableQty` for the selected lot (prevents the MZC08471 bug where
  qty 50 was requested against available 5).
- Lot is checked when `itemNo` is selected (lot control active).

**Error response (422):**

```json
{
  "error": "STOCK_EXCEEDED",
  "message": "Total quantity (50) exceeds available quantity (5).",
  "availableQty": 5
}
```

### 4.3 Update MRO Record

| Method | Path | Description |
|--------|------|-------------|
| PUT | `/api/mro/records/:id` | Update record |

Same body as create. Same validation applies.

### 4.4 Delete MRO Record

| Method | Path | Description |
|--------|------|-------------|
| DELETE | `/api/mro/records/:id` | Delete (≤ 3 days rule, ADMIN ONLY override) |

**Error response (403):**

```json
{
  "error": "DELETE_LOCKED",
  "message": "Record is older than 3 days. Only ADMIN ONLY can delete."
}
```

---

## 5. Waste / Scrap Classification

Clicking the interactive `Waste/Scrap` badge opens a confirmation modal with a
reason and scrap quantity. Status transitions:

`In use` → `Metal` | `Plastic` | `Paper` | `Wood` | `Glass`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/mro/records/:id/scrap` | Transition status + record scrap reason |

**Request body:**

```json
{
  "status": "Metal",
  "reason": "Hose burst after 12 months of operation",
  "scrapQty": 5,
  "photoUrl": null
}
```

**Side effects (backend must handle):**

1. Record status updated in `mro_records`.
2. Scrap quantity pushed into **Laporan 6: Rejected Goods and Scrap**
   (KEK Reports → DJBC Compliance Sync, PER-24/BC/2023).
3. Scrap quantity influences **Laporan 7: Machine & Equip. Movement**.
4. Data synced to iWeb and INSW Module for DJBC audit (no null/empty mapping).

---

## 5b. Exclusive RBAC Endpoints

### Waste/Scrap Management (Role: GA / EHS / ADMIN ONLY)
- `GET /api/mro/waste-scrap`: Retrieve all items across departments with status `Metal`, `Plastic`, `Paper`, `Wood`, or `Glass`.
- `PATCH /api/mro/waste-scrap/{id}`: Validate outbound (update status to `Validated / Outbound Ready`).

### Item Master Management (Role: PMC / ADMIN ONLY)
- `GET /api/mro/master-items`: Retrieve all master items with trilingual descriptions.
- `POST /api/mro/master-items`: Create new master item.
- `PUT /api/mro/master-items/{code}`: Update descriptions (`ID`/`EN`/`CN`), category, and UoM.

### User Management (Role: IT / ADMIN ONLY)
- `GET /api/mro/users`: Retrieve all internal user accounts.
- `POST /api/mro/users`: Create new internal user account.
- `PATCH /api/mro/users/{nik}`: Update department RBAC mapping and toggle active/inactive status.

---

## 6. Response Envelope (standard)

All endpoints follow:

```json
{
  "success": true,
  "data": { ... },
  "error": null
}
```

On failure:

```json
{
  "success": false,
  "data": null,
  "error": { "code": "VALIDATION_ERROR", "message": "..." }
}
```

---

## 7. Notes for Backend

- The frontend uses a mock layer (`src/services/mroApi.ts`) that mirrors this
  contract exactly. Replace it with real `fetch` calls to the endpoints above.
- RBAC is enforced server-side per department; the frontend only hides what the
  server already rejects.
- Timestamps must use Asia/Jakarta (+07:00) to match the Jumpserver clock used
  for the 3-day delete rule.
- Trilingual item names must always be returned (`nameEN`, `nameCN`, `nameID`)
  so the UI can render the active language as primary and the others as sub-text.
