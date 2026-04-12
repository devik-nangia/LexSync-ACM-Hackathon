# LEXSYNC

Product Requirements Document

Version 1.0 | Confidential

*Because every word in a contract has a history.*

---

## Table of Contents

1. Product Overview
2. Technology Stack
3. System Architecture
4. Database Schema
5. API Design
6. Offline-First Sync Architecture
7. Feature Specifications
8. AI Prompt Specifications
9. Frontend Pages & Routing
10. Frontend State Management
11. Authentication & Security
12. Complete User Flows
13. Non-Functional Requirements
14. Project File Structure
15. Environment Variables
16. Implementation Priorities
17. Global Design System

---

## 1. Product Overview

### 1.1 Executive Summary

LexSync is an offline-first, collaborative contract negotiation platform that brings version control to legal documents. Inspired by Git, it allows lawyers, clients, and organisations to negotiate contracts clause by clause — with full history, AI-powered semantic diffing, structured conflict resolution, and a cryptographic audit trail — without relying on continuous internet connectivity.

> **Core Problem**
>
> Contracts are negotiated over email, with manually tracked versions, no structured conflict resolution, and no record of why a change was made. Existing tools (Google Docs, DocuSign) solve signing but not negotiation. LexSync solves the entire lifecycle from first draft to signed obligation tracker.

### 1.2 Problem Statement (ACM Hackathon PS2)

Most modern applications rely on continuous internet connectivity for real-time synchronization. In offline or low-connectivity environments, multiple devices may independently modify the same data, leading to inconsistencies and conflicts when synchronization resumes.

LexSync addresses this directly: legal professionals often work in courts, during travel, or in rural areas with limited connectivity. Multiple lawyers from different firms may simultaneously edit the same clause on their own devices. LexSync resolves this with an offline-first architecture and structured conflict resolution.

### 1.3 Target Users

| User Type | Use Case |
|---|---|
| Law Firms | Managing high-volume contract negotiations across multiple clients simultaneously |
| Startups & SMEs | Negotiating vendor, investor, or employment contracts without a large in-house legal team |
| Enterprise Legal | Complex multi-party agreements with compliance and audit requirements |
| Freelancers | Professional, trackable way to negotiate and sign client contracts |
| Government Bodies | Policy documents requiring transparent change history and approval workflows |

### 1.4 Key Differentiators

- Clause-level versioning, not document-level
- Offline-first: works with zero connectivity, syncs automatically on reconnect
- Intent tagging: every edit must state why the change was made
- AI Semantic Diff: explains the real-world legal implication of textual changes
- Structured conflict resolution: not raw merge conflicts but guided negotiation cards
- Cryptographic audit trail: tamper-proof, court-admissible record of every action
- Post-signing obligation tracker: extracts deadlines and duties from signed contracts

---

## 2. Technology Stack

### 2.1 Frontend

| Technology | Purpose / Notes |
|---|---|
| Framework | React 18 with TypeScript |
| Build Tool | Vite |
| Routing | React Router v6 |
| State Management | Zustand (global state) + React Query (server state) |
| UI Components | shadcn/ui (Radix primitives) + custom components |
| Styling | Tailwind CSS with custom design tokens |
| Rich Text Editor | TipTap (ProseMirror-based, supports custom extensions) |
| Diff Rendering | diff-match-patch for word-level text diffing |
| Offline Storage | IndexedDB via Dexie.js (primary local store) |
| Sync Queue | Custom queue layer built on top of Dexie.js |
| Offline Detection | navigator.onLine + window online/offline events |
| Cryptography | Web Crypto API (SHA-256 hashing in browser) |
| HTTP Client | Axios with interceptors for auth and offline queuing |
| Form Handling | React Hook Form + Zod validation |
| Date/Time | date-fns |
| Icons | Lucide React |
| Animations | Framer Motion |
| PDF Export | jsPDF + html2canvas for audit trail export |

### 2.2 Backend

| Technology | Purpose / Notes |
|---|---|
| Runtime | Node.js 20 LTS |
| Framework | Express.js with TypeScript |
| Authentication | JWT (access token 15min + refresh token 30 days) |
| Password Hashing | bcrypt (12 salt rounds) |
| Input Validation | Zod (shared schema types between frontend and backend) |
| ORM | Prisma (type-safe DB queries, migrations) |
| File Upload | Multer (for contract PDF imports) |
| Email | Nodemailer + SendGrid (invitations, notifications) |
| Background Jobs | BullMQ + Redis (obligation deadline reminders, sync processing) |
| Logging | Winston + Morgan |
| API Documentation | Swagger / OpenAPI 3.0 |
| Rate Limiting | express-rate-limit |
| CORS | cors middleware, whitelist frontend origin |

### 2.3 Database

| Component | Technology |
|---|---|
| Primary Database | PostgreSQL 15 |
| Cache / Queue | Redis 7 (BullMQ job queues, session caching) |
| Local (Client) | IndexedDB via Dexie.js (offline storage on device) |
| Migrations | Prisma Migrate |
| Connection Pooling | PgBouncer or Prisma connection pool |

### 2.4 AI Integration

| Feature | Description |
|---|---|
| Provider | Gemini API (gemini-2.0-flash) |
| Semantic Diff | Compare two clause versions, return plain English legal impact analysis |
| Conflict Suggestion | Given two conflicting clauses + intents, suggest compromise language |
| Obligation Extraction | Parse signed contract, extract all obligations/deadlines into structured JSON |
| Risk Flagging | Identify clauses that shift liability, change timeframes, or alter scope |
| API Call Location | All Gemini API calls made from backend only (key never exposed to client) |

### 2.5 Infrastructure

| Component | Technology |
|---|---|
| Hosting | Railway or Render (simple deployment, auto-scaling) |
| Frontend Hosting | Vercel (CDN, edge network) |
| Database Hosting | Railway PostgreSQL or Supabase |
| Redis Hosting | Railway Redis or Upstash |
| Environment Config | .env files + dotenv, secrets via platform env vars |
| Version Control | To be defined |
| CI/CD | To be defined |

---

## 3. System Architecture

### 3.1 High-Level Architecture

LexSync follows a three-tier architecture: React frontend (client), Express backend (server), and PostgreSQL database. The critical addition is a client-side offline layer built on IndexedDB that intercepts all write operations and queues them when connectivity is unavailable.

> **Architecture Pattern**
>
> Frontend (React/Vite) <-> REST API (Express) <-> PostgreSQL. Offline layer sits between frontend app and Axios HTTP client. When online: writes go directly to server. When offline: writes are stored in IndexedDB queue and replayed when reconnected.

### 3.2 Frontend Architecture

#### Layer Structure

| Layer | Responsibility |
|---|---|
| Pages Layer | Route-level components (Dashboard, ContractWorkspace, DiffViewer, etc.) |
| Components Layer | Reusable UI components (ClauseEditor, ConflictCard, AuditEntry, etc.) |
| Hooks Layer | Custom hooks (useOfflineSync, useClauseHistory, useConflicts, etc.) |
| Store Layer | Zustand stores (authStore, contractStore, offlineQueueStore, syncStore) |
| Service Layer | API service modules (contractService, clauseService, aiService, etc.) |
| Offline Layer | OfflineManager class + Dexie.js database + SyncQueue manager |
| Utils Layer | Cryptographic hashing, diff utilities, date formatters, validators |

### 3.3 Backend Architecture

#### Layer Structure

| Layer | Responsibility |
|---|---|
| Routes Layer | Express routers defining API endpoints grouped by resource |
| Controllers Layer | Request/response handling, input validation, error formatting |
| Services Layer | Business logic (ContractService, ClauseService, SyncService, AIService) |
| Repositories Layer | Database access via Prisma (ContractRepo, ClauseRepo, AuditRepo) |
| Middleware Layer | Auth verification, rate limiting, error handling, request logging |
| Jobs Layer | BullMQ workers for obligation reminders, async AI processing |
| Utils Layer | Hash generation, diff computation, email templates |

---

## 4. Database Schema

### 4.1 Core Tables

#### users

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| email | TEXT, unique, not null |
| password_hash | TEXT, not null |
| full_name | TEXT, not null |
| role | ENUM: lawyer \| client \| company \| compliance \| admin |
| avatar_url | TEXT, nullable |
| created_at | TIMESTAMP WITH TIME ZONE |
| updated_at | TIMESTAMP WITH TIME ZONE |
| last_seen_at | TIMESTAMP WITH TIME ZONE |

#### contracts

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| title | TEXT, not null |
| description | TEXT, nullable |
| status | ENUM: draft \| in_negotiation \| pending_signature \| signed \| archived |
| created_by | UUID, FK -> users.id |
| template_id | UUID, FK -> templates.id, nullable |
| signed_at | TIMESTAMP, nullable |
| integrity_hash | TEXT (SHA-256 hash of final signed state) |
| created_at | TIMESTAMP WITH TIME ZONE |
| updated_at | TIMESTAMP WITH TIME ZONE |

#### contract_parties

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| contract_id | UUID, FK -> contracts.id |
| user_id | UUID, FK -> users.id |
| branch_name | TEXT (e.g. "company-legal", "client-lawyer") |
| role_in_contract | ENUM: owner \| reviewer \| approver \| observer |
| invited_at | TIMESTAMP |
| accepted_at | TIMESTAMP, nullable |
| status | ENUM: pending \| active \| removed |

#### clauses

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| contract_id | UUID, FK -> contracts.id |
| title | TEXT, not null |
| order_index | INTEGER (for ordering within contract) |
| status | ENUM: untouched \| in_progress \| conflict \| agreed |
| agreed_at | TIMESTAMP, nullable |
| agreed_by_party_ids | UUID[] (array of party IDs who approved) |
| created_at | TIMESTAMP WITH TIME ZONE |
| updated_at | TIMESTAMP WITH TIME ZONE |

#### clause_versions

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| clause_id | UUID, FK -> clauses.id |
| branch_name | TEXT (which branch this version belongs to) |
| version_number | INTEGER (auto-incrementing per clause per branch) |
| content | TEXT (rich text HTML from TipTap editor) |
| content_hash | TEXT (SHA-256 of content, for tamper detection) |
| author_id | UUID, FK -> users.id |
| intent_tag | ENUM: risk_reduction \| regulatory \| client_request \| ambiguity_fix \| commercial \| other |
| intent_note | TEXT, nullable |
| created_at | TIMESTAMP WITH TIME ZONE |
| is_offline_commit | BOOLEAN (was this created while offline?) |
| offline_created_at | TIMESTAMP (device-local time when created offline) |
| synced_at | TIMESTAMP, nullable (when it was uploaded to server) |

#### merge_requests

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| contract_id | UUID, FK -> contracts.id |
| title | TEXT |
| from_branch | TEXT |
| to_branch | TEXT (usually "main") |
| submitted_by | UUID, FK -> users.id |
| status | ENUM: open \| under_review \| approved \| rejected \| merged |
| created_at | TIMESTAMP WITH TIME ZONE |
| resolved_at | TIMESTAMP, nullable |

#### conflicts

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| merge_request_id | UUID, FK -> merge_requests.id |
| clause_id | UUID, FK -> clauses.id |
| version_a_id | UUID, FK -> clause_versions.id |
| version_b_id | UUID, FK -> clause_versions.id |
| ai_suggestion | TEXT, nullable (AI-generated compromise clause) |
| resolution_type | ENUM: accept_a \| accept_b \| ai_suggestion \| custom \| unresolved |
| resolution_content | TEXT, nullable (final resolved text) |
| resolved_by | UUID, FK -> users.id, nullable |
| resolved_at | TIMESTAMP, nullable |
| status | ENUM: open \| resolved |

#### audit_events

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| contract_id | UUID, FK -> contracts.id |
| clause_id | UUID, FK -> clauses.id, nullable |
| actor_id | UUID, FK -> users.id |
| event_type | ENUM: clause_edit \| clause_agree \| conflict_open \| conflict_resolve \| merge_submit \| merge_approve \| merge_reject \| contract_sign \| party_invite \| party_join \| version_restore \| export |
| description | TEXT (plain English description of event) |
| metadata | JSONB (event-specific data: version IDs, intent tags, etc.) |
| event_hash | TEXT (SHA-256 of event content for tamper detection) |
| previous_hash | TEXT (hash of previous audit event - chain integrity) |
| created_at | TIMESTAMP WITH TIME ZONE |

#### obligations

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| contract_id | UUID, FK -> contracts.id |
| clause_id | UUID, FK -> clauses.id (source clause) |
| description | TEXT (AI-extracted plain English description) |
| responsible_party_id | UUID, FK -> users.id, nullable |
| due_date | DATE, nullable |
| status | ENUM: upcoming \| due_soon \| overdue \| completed |
| is_manual | BOOLEAN (manually added vs AI-extracted) |
| completed_at | TIMESTAMP, nullable |
| completed_by | UUID, FK -> users.id, nullable |
| created_at | TIMESTAMP |

#### templates

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| title | TEXT |
| category | ENUM: nda \| employment \| vendor \| investment \| freelance \| other |
| created_by | UUID, FK -> users.id |
| is_public | BOOLEAN |
| clause_count | INTEGER |
| created_at | TIMESTAMP |
| updated_at | TIMESTAMP |

#### comments

| Column | Type & Notes |
|---|---|
| id | UUID, primary key |
| clause_id | UUID, FK -> clauses.id |
| clause_version_id | UUID, FK -> clause_versions.id (linked to specific version) |
| author_id | UUID, FK -> users.id |
| parent_comment_id | UUID, FK -> comments.id, nullable (threading) |
| content | TEXT |
| created_at | TIMESTAMP |
| updated_at | TIMESTAMP |
| deleted_at | TIMESTAMP, nullable (soft delete) |

---

## 5. API Design

### 5.1 API Conventions

- Base URL: `/api/v1`
- All responses: `{ success: boolean, data: any, error?: string, meta?: object }`
- Authentication: Bearer token in Authorization header
- Content-Type: `application/json`
- Timestamps: ISO 8601 UTC strings
- IDs: UUID v4 strings
- Pagination: `?page=1&limit=20`, response includes `meta.total` and `meta.pages`
- Errors: HTTP status codes + error message in response body

### 5.2 Authentication Endpoints

| Endpoint | Description |
|---|---|
| POST /auth/register | Register new user. Body: `{ email, password, full_name, role }` |
| POST /auth/login | Login. Body: `{ email, password }`. Returns access + refresh tokens |
| POST /auth/refresh | Exchange refresh token for new access token |
| POST /auth/logout | Invalidate refresh token |
| POST /auth/forgot-password | Send password reset email |
| POST /auth/reset-password | Reset password with token from email |
| GET /auth/me | Get current user profile |

### 5.3 Contract Endpoints

| Endpoint | Description |
|---|---|
| GET /contracts | List all contracts for current user. Supports filter and sort query params |
| POST /contracts | Create new contract. Body: `{ title, description, template_id? }` |
| GET /contracts/:id | Get contract with all clauses and parties |
| PATCH /contracts/:id | Update contract metadata (title, description, status) |
| DELETE /contracts/:id | Soft-archive contract |
| POST /contracts/:id/parties | Invite a party. Body: `{ email, branch_name, role_in_contract }` |
| DELETE /contracts/:id/parties/:partyId | Remove party from contract |
| POST /contracts/:id/sign | Mark contract as signed, generate integrity hash, trigger obligation extraction |
| GET /contracts/:id/export | Export contract as PDF with full version history |

### 5.4 Clause Endpoints

| Endpoint | Description |
|---|---|
| GET /contracts/:id/clauses | List all clauses for contract |
| POST /contracts/:id/clauses | Create new clause. Body: `{ title, content, intent_tag, intent_note? }` |
| GET /contracts/:id/clauses/:clauseId | Get clause with current version |
| PATCH /contracts/:id/clauses/:clauseId | Update clause metadata (title, order_index, status) |
| DELETE /contracts/:id/clauses/:clauseId | Soft-delete clause |
| POST /contracts/:id/clauses/:clauseId/versions | Save new version. Body: `{ content, intent_tag, intent_note?, branch_name, is_offline_commit?, offline_created_at? }` |
| GET /contracts/:id/clauses/:clauseId/versions | Get all versions for a clause |
| POST /contracts/:id/clauses/:clauseId/versions/:versionId/restore | Restore a specific version |
| POST /contracts/:id/clauses/:clauseId/agree | Mark clause as agreed by current party |

### 5.5 Diff & AI Endpoints

| Endpoint | Description |
|---|---|
| POST /diff/text | Get word-level text diff. Body: `{ version_a_id, version_b_id }` |
| POST /diff/semantic | Get AI semantic analysis. Body: `{ version_a_id, version_b_id }`. Triggers Gemini API call on backend |
| POST /ai/conflict-suggestion | Get AI compromise suggestion. Body: `{ conflict_id }` |
| POST /ai/extract-obligations | Trigger obligation extraction from signed contract. Body: `{ contract_id }` |
| POST /ai/risk-flags | Get risk flags for a clause version. Body: `{ version_id }` |

### 5.6 Merge Request Endpoints

| Endpoint | Description |
|---|---|
| GET /contracts/:id/merge-requests | List all merge requests for contract |
| POST /contracts/:id/merge-requests | Submit merge request. Body: `{ from_branch, to_branch, title }` |
| GET /contracts/:id/merge-requests/:mrId | Get merge request with all conflicts |
| PATCH /contracts/:id/merge-requests/:mrId | Update status (approve, reject) |
| GET /contracts/:id/merge-requests/:mrId/conflicts | List all conflicts in merge request |
| POST /contracts/:id/merge-requests/:mrId/conflicts/:conflictId/resolve | Resolve a conflict. Body: `{ resolution_type, resolution_content? }` |

### 5.7 Sync Endpoints

| Endpoint | Description |
|---|---|
| POST /sync/push | Push batch of offline queued operations. Body: `{ operations: Operation[] }` |
| GET /sync/pull | Pull all changes since last sync. Query: `?since=ISO_TIMESTAMP&contract_ids=[]` |
| GET /sync/status | Get sync status for current user session |
| POST /sync/resolve-collision | Resolve a collision detected during sync push. Body: `{ operation_id, resolution }` |

### 5.8 Audit & Obligation Endpoints

| Endpoint | Description |
|---|---|
| GET /contracts/:id/audit | Get full audit trail. Supports filter by event_type and date range |
| GET /contracts/:id/audit/verify | Verify integrity of audit chain. Returns verification report |
| GET /contracts/:id/audit/export | Export audit trail as signed PDF |
| GET /obligations | List all obligations across all contracts for current user |
| GET /contracts/:id/obligations | List obligations for specific contract |
| POST /contracts/:id/obligations | Add manual obligation |
| PATCH /contracts/:id/obligations/:oblId | Update obligation (mark complete, change due date) |
| DELETE /contracts/:id/obligations/:oblId | Delete manual obligation |

---

## 6. Offline-First Sync Architecture

> **This is the most technically critical section of the document. Read carefully before implementation.**
>
> The offline-first sync system is the core differentiator of LexSync. Every architectural decision should preserve the guarantee that no user work is ever lost, and that conflicts from concurrent offline edits are always surfaced to users for resolution rather than silently overwritten.

### 6.1 Core Principles

1. All writes go to IndexedDB first, always — even when online
2. A background sync worker continuously flushes the IndexedDB queue to the server when online
3. When offline, operations queue locally. On reconnect, they replay in order
4. Conflicts from concurrent offline edits are surfaced as Conflict Cards, never auto-resolved
5. The user is always shown accurate sync status — never silently out of date

### 6.2 IndexedDB Schema (Dexie.js)

The client-side IndexedDB database is the source of truth while offline. It stores:

| Table | Description |
|---|---|
| offline_queue | Ordered list of pending operations waiting to sync to server. Fields: id, operation_type, payload, created_at, retry_count, status (pending\|syncing\|failed\|synced) |
| contracts_cache | Local cache of contract metadata for offline access |
| clauses_cache | Local cache of all clauses and their current versions |
| versions_cache | Local cache of clause versions pulled from server |
| sync_metadata | Per-contract last_synced_at timestamps and sync cursors |
| conflicts_cache | Locally detected and server-reported conflicts awaiting resolution |
| audit_cache | Local audit events generated offline, pending server write |

### 6.3 Operation Queue Structure

Every user action that modifies data is serialized as an Operation object before being executed:

```
id: UUID (client-generated)
operation_type: "clause_version_create" | "clause_agree" | "conflict_resolve" | "comment_create" | "clause_create" | "clause_delete"
payload: { ...operation-specific data }
contract_id: UUID
branch_name: string
created_at: ISO timestamp (device local time)
retry_count: number
status: "pending" | "syncing" | "synced" | "failed" | "collision"
```

### 6.4 Sync Engine (Frontend)

#### SyncManager Class — Responsibilities

- Listens to `window online/offline` events
- On online: triggers `flushQueue()`
- `flushQueue()`: pulls all pending operations from IndexedDB queue in order
- For each operation: POST to `/sync/push` endpoint with the operation batch
- On 200 success: marks operations as synced, pulls server changes via `/sync/pull`
- On 409 collision: stores collision in `conflicts_cache`, marks operation as "collision", surfaces ConflictCard to user
- On network failure: increments `retry_count`, backs off exponentially (1s, 2s, 4s... up to 60s)
- On `retry_count > 10`: marks as failed, alerts user to review
- Runs periodic pull every 30 seconds when online to catch changes from other parties

### 6.5 Conflict Detection Logic

A collision occurs when two parties (on different devices or branches) independently modify the same clause and both try to push their version to the server. The server detects this and returns a 409 response.

#### Server-Side Collision Detection

1. When receiving a `clause_version_create` operation, the server checks: does a version exist for this clause on the same branch with a `created_at` timestamp newer than the operation's `base_version_id`?
2. If yes: this is a collision. Server does NOT apply the operation. Returns 409 with both conflicting versions
3. Server creates a Conflict record in the database linking both versions
4. Server notifies all parties in the contract via their next sync pull

#### Client-Side Collision Handling

1. SyncManager receives 409 response with conflict data
2. Stores conflict in local `conflicts_cache` in IndexedDB
3. Updates Zustand `conflictStore` with new conflict
4. Displays amber banner: "A conflict was detected while syncing. Review required."
5. User is taken to Conflict Card UI to resolve before this clause can be edited further

### 6.6 Pull Sync (Receiving Server Changes)

After a successful push, and periodically when online, the client pulls all changes from the server that occurred after its `last_synced_at` timestamp.

- `GET /sync/pull?since=TIMESTAMP&contract_ids=[...]`
- Server returns: new clause versions, new conflict records, resolved conflicts, new comments, obligation updates, audit events
- Client merges these into IndexedDB caches and updates Zustand stores
- React components re-render automatically via Zustand subscriptions
- `last_synced_at` is updated in `sync_metadata` table

### 6.7 Offline Indicator States

| State | Description |
|---|---|
| Connected — All synced | Green pill in sidebar. All operations synced. |
| Connected — Syncing... | Green pill with spinner. Flush in progress. |
| Offline — X changes queued | Amber pill in sidebar. Shows count of pending ops. |
| Conflict detected | Red badge on Conflict Queue nav item. Amber banner on dashboard. |
| Sync failed | Red pill. Shows failed operation count. Manual retry button. |

### 6.8 Save Button Behaviour

- When online: button reads "Save & Sync". Writes to IndexedDB then immediately flushes to server.
- When offline: button reads "Save Locally". Writes to IndexedDB queue only. Shows amber "Offline" badge.
- After successful server sync: toast notification "Saved and synced" appears bottom-right.
- The editor is never blocked by offline state. Users can always save.

---

## 7. Feature Specifications

### Feature 1: Clause-Level Versioning

**User Story**

As a lawyer, I want to track every change to every individual clause so I can see exactly what changed, when, and who changed it — and restore any previous version instantly.

**Requirements**

- Every save of a clause creates a new immutable ClauseVersion record
- Version numbers auto-increment per clause per branch (not globally)
- TipTap rich text editor stores content as HTML string
- Content hash (SHA-256) is computed on every save and stored on the version
- Version list is displayed in the right panel of Contract Workspace
- Clicking any version in the history shows full clause text in a preview modal
- Hover state on each version shows "View" and "Restore" action buttons
- Restoring creates a new version (does not overwrite history)
- Intent tag is mandatory before saving — UI prevents save without tag

### Feature 2: Party Branching

**User Story**

As a contract owner, I want each party to work on their own branch so nobody overwrites each other, and I can see exactly what each party proposes.

**Requirements**

- Contract owner creates the contract and works on the "main" branch
- Each invited party is assigned a unique `branch_name` on invitation
- Branch selector dropdown in Contract Workspace shows available branches
- Switching branches loads that branch's latest version of each clause
- Clause Navigator shows per-clause status across all branches via colour indicators
- Parties cannot directly edit another party's branch
- Merge Request is the only path to propose cross-branch changes

### Feature 3: Smart Diff Viewer

**User Story**

As a lawyer, I want to compare any two versions of a clause side by side and see exactly what words changed.

**Requirements**

- Diff Viewer accessible from: dashboard quick action, version history panel, conflict cards, merge request review
- Version selectors allow choosing: any branch, any version number, or any date
- Word-level diff computed using diff-match-patch library
- Removed words: highlighted with soft red background (#FFDCD9)
- Added words: highlighted with soft green background (#D4EDDA)
- Both panels scroll in sync
- Version metadata (author, date, intent tag, note) displayed above each panel
- "Run AI Semantic Analysis" button triggers Gemini API call (see Feature 4)
- "Previous Clause" and "Next Clause" navigation without leaving Diff Viewer

### Feature 4: AI Semantic Diff

**User Story**

As a lawyer reviewing contract changes, I want to understand the real-world legal implication of a textual change, not just which words were added or removed.

**Requirements**

- Triggered by "Run AI Semantic Analysis" button in Diff Viewer
- Frontend sends `POST /diff/semantic` with `version_a_id` and `version_b_id`
- Backend fetches both version content strings from database
- Backend calls Gemini API with structured prompt (see AI Prompts section)
- Gemini returns JSON: `{ summary, risk_flags, timeframe_changes, liability_shifts, recommendation }`
- Results displayed in a card below the diff with sections for each category
- Risk flags shown with amber warning icons
- Liability shifts shown with red warning icons
- Always include disclaimer: "AI-generated. Review with a qualified lawyer."
- Results cached per version pair — same comparison does not re-call Gemini API

### Feature 5: Intent Tagging

**User Story**

As a contract reviewer, I want to know not just what changed but why — so I can understand the negotiation history without reading emails.

**Requirements**

- Intent tag bar appears below TipTap editor when content is modified
- Six tag options rendered as clickable pills: Risk Reduction, Regulatory Compliance, Client Request, Ambiguity Fix, Commercial Adjustment, Other
- Only one tag selectable at a time
- Optional free-text note field (max 200 chars)
- "Save Version" button disabled until a tag is selected
- Tag and note stored on ClauseVersion record
- Tag displayed on version history entries and diff viewer metadata
- Tags used as input to AI conflict suggestion prompts

### Feature 6: Conflict Resolution Cards

**User Story**

As a party in a negotiation, I want to resolve conflicting clause edits through a structured interface rather than emailing back and forth.

**Requirements**

- Conflict Card generated whenever two branches have divergent versions of the same clause
- Card layout: Party A version (left column) + Party B version (right column)
- Each column labelled with party branch name and editor avatar
- Each column shows the intent tag and note from that version
- AI Suggestion section at bottom of card with compromise clause text
- AI suggestion requested automatically when conflict is created (background job)
- Four resolution actions: "Accept Party A" | "Accept Party B" | "Use AI Suggestion" | "Write Custom Resolution"
- "Write Custom Resolution" opens inline TipTap editor within the conflict card
- Resolving a conflict creates a new ClauseVersion on the target branch and closes the conflict
- Resolved cards collapse with green "Resolved" status and show final resolution text
- Merge Request cannot be approved until all conflicts are resolved (enforced on backend)

### Feature 7: Offline-First Sync

Refer to Section 6 (Offline-First Sync Architecture) for full specification. Summary:

- All writes go to IndexedDB first, always
- Background SyncManager flushes queue continuously when online
- Save button adapts label based on connectivity state
- Offline indicator in sidebar always reflects current state
- Collisions surface as Conflict Cards, never silently overwritten
- No user work is ever lost due to connectivity issues

### Feature 8: Cryptographic Audit Trail

**User Story**

As a legal team, I want an immutable, verifiable record of every action taken on this contract that could be used as evidence in a dispute.

**Requirements**

- Every significant action creates an AuditEvent record (see database schema)
- Each event is hashed using SHA-256: `hash(event_type + actor_id + contract_id + clause_id + timestamp + metadata_json)`
- Each event stores the hash of the previous event (blockchain-style chain)
- Chain integrity can be verified: `GET /contracts/:id/audit/verify` recomputes all hashes and checks chain
- Audit Trail page displays events in reverse chronological order
- Filters: by event type, by date range, by actor
- Each event shows: icon, actor name + role, plain English description, timestamp, truncated hash with copy button
- "Export Audit Trail" generates a PDF signed with a verification certificate
- Exported PDF includes verification hash and verification instructions

### Feature 9: Post-Signing Obligation Tracker

**User Story**

As a party to a signed contract, I want to automatically know all my obligations and deadlines without reading the entire contract again.

**Requirements**

- Triggered automatically when contract is signed via `POST /contracts/:id/sign`
- Backend queues AI extraction job (BullMQ worker)
- Worker calls Gemini API with full contract text, requesting structured JSON of obligations
- Gemini returns: `[{ description, responsible_party_hint, due_date, source_clause_title }]`
- Backend creates Obligation records, matching `responsible_party_hint` to `contract_parties`
- List View: table of all obligations with status, due date, responsible party, source clause link
- Calendar View: standard monthly calendar with obligation pills
- Status colours: upcoming (grey), due soon within 7 days (amber), overdue (red), completed (green)
- "Mark Complete" button on each obligation
- "Add Manual Obligation" for items AI missed
- BullMQ jobs send email reminders 7 days before and 1 day before due dates

### Feature 10: Contract Templates

**User Story**

As a lawyer, I want to start new contracts from pre-built templates rather than from scratch every time.

**Requirements**

- Templates stored as a set of pre-written clauses (same schema as regular clauses)
- Templates have categories: NDA, Employment, Vendor, Investment, Freelance, Other
- Public template library: any user can browse and fork public templates
- My Templates: templates created by current user
- Team Templates: templates shared within organisation (future feature, scope as placeholder)
- "Use Template" forks the template: creates new contract with all template clauses pre-loaded
- "Preview" modal shows all clauses expanded before using
- After use, users can edit any clause — template content is just a starting point

---

## 8. AI Prompt Specifications

All Gemini API calls are made from the backend only. The API key is never exposed to the frontend. All prompts should be implemented as server-side functions in the AIService class.

### 8.1 Semantic Diff Prompt

**System Prompt**

```
You are a legal analysis assistant. You compare two versions of a contract clause and explain the practical and legal implications of the changes. Be precise, factual, and concise. Return only valid JSON with no preamble or markdown.
```

**User Prompt Template**

```
Compare these two versions of a contract clause and identify what changed in legal meaning.

VERSION A (original): {version_a_content}

VERSION B (proposed change): {version_b_content}

Return JSON:
{
  "summary": "one sentence plain English summary",
  "risk_flags": ["list of risk changes"],
  "timeframe_changes": ["list of any deadline/period changes with calculated impact"],
  "liability_shifts": ["list of any liability changes and direction"],
  "recommendation": "brief recommendation"
}
```

### 8.2 Conflict Suggestion Prompt

**System Prompt**

```
You are a legal drafting assistant helping two parties resolve a conflict over contract clause wording. Given both versions and their stated intents, suggest compromise language that addresses both parties' goals. Return only valid JSON.
```

**User Prompt Template**

```
Two parties have conflicting versions of a contract clause. Suggest a compromise.

PARTY A VERSION: {version_a_content}
Party A intent: {version_a_intent_tag} - {version_a_intent_note}

PARTY B VERSION: {version_b_content}
Party B intent: {version_b_intent_tag} - {version_b_intent_note}

Return JSON:
{
  "suggested_clause": "full compromise clause text",
  "rationale": "why this compromise addresses both parties"
}
```

### 8.3 Obligation Extraction Prompt

**System Prompt**

```
You are a legal contract analyst. Extract all obligations, deadlines, and deliverables from a signed contract. Return only valid JSON with no preamble.
```

**User Prompt Template**

```
Extract all obligations from this contract. For each obligation identify who is responsible, what the deadline is, and which clause it comes from.

CONTRACT: {full_contract_text}
PARTIES: {parties_list}

Return JSON array:
[{
  "description": "plain English obligation",
  "responsible_party_name": "name or null",
  "due_date": "YYYY-MM-DD or null",
  "source_clause_title": "clause title"
}]
```

---

## 9. Frontend Pages & Routing

| Route | Description |
|---|---|
| / | Landing / Marketing page. Public. |
| /auth/register | Registration page. Public. |
| /auth/login | Login page. Public. |
| /auth/forgot-password | Forgot password page. Public. |
| /dashboard | Main dashboard. Protected. |
| /contracts | Contract list / repository. Protected. |
| /contracts/new | Create new contract flow. Protected. |
| /contracts/:id | Contract workspace (clause editor, history, branches). Protected. |
| /contracts/:id/diff | Diff viewer for clauses within this contract. Protected. |
| /contracts/:id/merge-requests | List of merge requests. Protected. |
| /contracts/:id/merge-requests/:mrId | Merge request review + conflict resolution. Protected. |
| /contracts/:id/audit | Audit trail for this contract. Protected. |
| /contracts/:id/obligations | Obligation tracker for this contract. Protected. |
| /audit | Global audit trail across all contracts. Protected. |
| /obligations | Global obligation tracker. Protected. |
| /templates | Template library. Protected. |
| /sync | Sync Manager (offline queue status). Protected. |
| /settings | User settings (profile, notifications, security). Protected. |
| /settings/team | Team management. Protected. |

---

## 10. Frontend State Management

### 10.1 Zustand Stores

| Store | Key State & Actions |
|---|---|
| authStore | user, accessToken, isAuthenticated, login(), logout(), refreshToken() |
| contractStore | contracts[], activeContract, activeBranch, setActiveBranch(), loadContract() |
| clauseStore | clauses[], activeClause, setActiveClause(), updateClauseLocally() |
| versionStore | versions per clause, loadVersions(), addLocalVersion() |
| offlineQueueStore | queue[], queueCount, addToQueue(), removeFromQueue(), getQueueStatus() |
| syncStore | isOnline, isSyncing, lastSyncedAt, syncErrors[], triggerSync() |
| conflictStore | conflicts[], openConflictCount, resolveConflict(), loadConflicts() |
| uiStore | sidebarCollapsed, activeDiffVersions, modals{}, toasts[] |

### 10.2 React Query Usage

React Query handles all server state that does not need offline queuing — read-heavy data that is refreshed from the server:

- `useContracts()` — GET /contracts with caching and background refresh
- `useContract(id)` — GET /contracts/:id
- `useClauseVersions(clauseId)` — GET versions list for a clause
- `useAuditTrail(contractId)` — GET audit events
- `useObligations(contractId)` — GET obligations
- `useTemplates()` — GET templates list
- All mutations (writes) go through the offline queue layer, not React Query mutations

---

## 11. Authentication & Security

### 11.1 Authentication Flow

1. User registers or logs in. Server returns `accessToken` (15min JWT) + `refreshToken` (30 days, httpOnly cookie)
2. `accessToken` stored in Zustand `authStore` (memory only, not localStorage)
3. Axios request interceptor attaches `Authorization: Bearer {accessToken}` to every request
4. Axios response interceptor catches 401 errors, calls `POST /auth/refresh` using refresh cookie
5. On successful refresh, retries original request with new `accessToken`
6. On failed refresh (expired refresh token), redirects to `/auth/login`

### 11.2 Authorization

- All protected routes require valid JWT
- Contract access: user must be in `contract_parties` for that contract
- Branch writes: user can only create versions on their own `branch_name`
- Merge request approval: only parties with role `approver` or `owner` can approve
- Audit trail: read-only for all parties in the contract
- Contract signing: only owner can sign
- Template creation: any authenticated user

### 11.3 Security Requirements

- Passwords: bcrypt, 12 salt rounds minimum
- JWT secret: minimum 256-bit random string from environment variable
- HTTPS only in production (enforce with HSTS header)
- CORS: only allow frontend origin
- Rate limiting: 100 requests/15min per IP on auth endpoints, 1000/15min on general endpoints
- Input sanitization: all user-provided HTML content from TipTap sanitized with DOMPurify on client and server before storage
- SQL injection: prevented by Prisma ORM parameterised queries
- Gemini API key: server-side only, never in frontend bundle

---

## 12. Complete User Flows

### Flow 1: Creating and Negotiating a Contract

1. User registers, logs in, lands on Dashboard
2. Clicks "New Contract" — enters title, description, optionally selects template
3. Contract Workspace opens with empty clause list (or template clauses pre-loaded)
4. User adds clauses via "Add New Clause" button — enters title and content, selects intent tag, saves
5. User invites counterparty via "Invite Party" — enters email, assigns branch name, selects role
6. Counterparty receives email, clicks invite link, registers or logs in, lands in Contract Workspace on their branch
7. Both parties edit clauses on their respective branches independently
8. When a party is done with a round of edits, clicks "Submit for Review" — creates Merge Request
9. Other party receives notification, opens Merge Request page, reviews all clause diffs
10. Conflicts surface as Conflict Cards — parties resolve each one
11. All conflicts resolved — approver clicks "Approve Merge" — branches merge
12. Process repeats for subsequent rounds until all clauses show "Agreed" status
13. Owner clicks "Sign Contract" — contract status changes to "signed", obligation extraction triggered

### Flow 2: Offline Editing and Sync

1. User is working in Contract Workspace — connectivity drops
2. Sidebar offline indicator switches to amber: "Offline — changes queued"
3. Save button reads "Save Locally"
4. User continues editing, each save writes to IndexedDB queue
5. User closes laptop, reopens later at location with connectivity
6. App detects online event, SyncManager starts flushing queue automatically
7. If no collisions: toast "3 changes synced successfully"
8. If collision detected: amber banner "1 conflict detected while syncing — review required"
9. User navigates to Conflict Queue, resolves the conflict card
10. All changes now reflected server-side

### Flow 3: Resolving a Conflict

1. Conflict Card appears in Conflict Queue (from merge request or from offline sync collision)
2. User opens Conflict Card — sees Party A version and Party B version side by side
3. User reads both versions and their stated intents
4. User clicks "Run AI Suggestion" if not already loaded — AI compromise appears in bottom section
5. User selects "Use AI Suggestion" — `resolution_content` populated with AI text
6. User can edit the AI suggestion inline before confirming
7. Clicks "Confirm Resolution" — conflict marked resolved, new version created on target branch
8. Conflict Card collapses with green "Resolved" status

### Flow 4: Using the Audit Trail

1. User navigates to Audit Trail from sidebar or contract workspace
2. Sees full chronological timeline of all events on this contract
3. Filters by event type "conflict_resolve" to see all conflict resolutions
4. Clicks on a specific audit event — sees metadata including which clause, who resolved, what resolution type
5. Clicks "Verify Integrity" — system recomputes hashes, returns "All 47 records verified"
6. Clicks "Export Audit Trail" — downloads PDF with verification certificate

---

## 13. Non-Functional Requirements

### 13.1 Performance

- Dashboard initial load: under 2 seconds
- Clause version save (online): under 500ms round trip
- Clause version save (offline): under 100ms (local IndexedDB write)
- Diff computation: under 200ms for clause up to 5000 words
- AI Semantic Diff response: under 8 seconds (Gemini API call)
- Sync flush (10 queued operations): under 3 seconds

### 13.2 Reliability

- Zero data loss guarantee: all offline writes persisted in IndexedDB before any network call
- Sync retry logic: exponential backoff up to 10 retries before marking as failed
- Audit chain integrity: verifiable at any time, any tampering surfaced immediately
- Database: daily automated backups, point-in-time recovery

### 13.3 Scalability

- Backend: stateless Express server, horizontally scalable
- Database connection pooling via PgBouncer
- AI calls: queued via BullMQ to prevent rate limit breaches
- File exports: generated asynchronously, user notified when ready

### 13.4 Accessibility

- WCAG 2.1 AA compliance
- All interactive elements keyboard navigable
- Colour contrast ratios meet AA standard
- Screen reader support via ARIA labels on all custom components

---

## 14. Project File Structure

### 14.1 Frontend Structure

```
src/
  pages/                    # Route-level page components
  components/               # Reusable UI components
    clause/                 # ClauseEditor, ClauseNavigator, ClauseCard
    diff/                   # DiffViewer, SemanticAnalysis
    conflict/               # ConflictCard, ConflictQueue
    audit/                  # AuditTimeline, AuditEntry
    obligations/            # ObligationList, ObligationCalendar
    sync/                   # SyncStatusBadge, OfflineQueue, SyncManager
    ui/                     # Button, Modal, Toast, Badge, Dropdown (shadcn)
  hooks/                    # useOfflineSync, useConflicts, useClause, useDiff
  stores/                   # authStore, contractStore, offlineQueueStore, syncStore
  services/                 # api.ts, contractService, clauseService, aiService, syncService
  offline/                  # OfflineManager.ts, SyncQueue.ts, db.ts (Dexie schema)
  utils/                    # hash.ts, diff.ts, dates.ts, validators.ts
  types/                    # TypeScript interfaces mirroring backend Zod schemas
  lib/                      # axios instance, queryClient
```

### 14.2 Backend Structure

```
src/
  routes/                   # Express routers (auth, contracts, clauses, sync, diff, ai, audit, obligations)
  controllers/              # Request handlers per resource
  services/                 # ContractService, ClauseService, SyncService, AIService, AuditService
  repositories/             # Prisma queries (ContractRepo, ClauseRepo, AuditRepo)
  middleware/               # auth.ts, errorHandler.ts, rateLimiter.ts, logger.ts
  jobs/                     # BullMQ workers (obligationReminder, aiExtraction, auditExport)
  utils/                    # hashChain.ts, diffUtils.ts, emailTemplates.ts
  types/                    # Shared Zod schemas (imported by frontend too)
  prisma/                   # schema.prisma, migrations/
```

---

## 15. Environment Variables

### 15.1 Backend .env

```env
DATABASE_URL=postgresql://user:password@host:5432/lexsync
REDIS_URL=redis://localhost:6379
JWT_ACCESS_SECRET=<256-bit random string>
JWT_REFRESH_SECRET=<256-bit random string>
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=30d
GEMINI_API_KEY=<your Gemini API key>
SENDGRID_API_KEY=<sendgrid key>
FROM_EMAIL=noreply@lexsync.app
FRONTEND_URL=https://lexsync.app
NODE_ENV=production
PORT=3000
```

### 15.2 Frontend .env

```env
VITE_API_BASE_URL=https://api.lexsync.app/api/v1
VITE_APP_ENV=production
```

---

## 16. Implementation Priorities

Build in this order for maximum demo impact with minimum risk. Each phase is independently demoable.

### Phase 1 — Core (Build First)

- User auth (register, login, JWT)
- Contract CRUD + Clause CRUD
- TipTap clause editor with version saving
- Intent tag bar on save
- Version history panel in Contract Workspace
- Basic text Diff Viewer
- Offline queue + IndexedDB setup (even without full sync logic)

### Phase 2 — Negotiation (Build Second)

- Party invitation + branch assignment
- Branch selector in Contract Workspace
- Merge Request creation and review flow
- Conflict Card UI with resolution actions
- AI Semantic Diff integration
- AI Conflict Suggestion integration

### Phase 3 — Trust & Compliance (Build Third)

- Cryptographic audit trail with hash chaining
- Audit Trail page with integrity verification
- Post-signing obligation extraction via AI
- Obligation Tracker (list and calendar views)
- Full Sync Manager page

### Phase 4 — Polish (Build Last)

- Template library
- PDF export for contracts and audit trail
- Email notifications and obligation reminders
- Settings pages
- Landing / marketing page

---

## 17. Global Design System

### 17.1 Typography

| Role | Font | Usage |
|---|---|---|
| Primary | Tiempos Text | Headings, clause content, all legal text body copy |
| Secondary | Inter or DM Sans | UI labels, buttons, metadata, intent tags, form fields |
| Monospace | JetBrains Mono | Version hashes, audit trail IDs, diff viewer, content hashes |

**Loading:** Tiempos Text is a licensed font — self-host via `@font-face` in the global CSS or load via a font service. Inter and JetBrains Mono are available on Google Fonts. Define all three in `src/index.css` and expose them as Tailwind font tokens in `tailwind.config.ts`:

```js
fontFamily: {
  serif: ['Tiempos Text', 'Georgia', 'serif'],
  sans: ['Inter', 'DM Sans', 'system-ui', 'sans-serif'],
  mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
}
```

**Usage rules:**
- All clause text rendered in TipTap editor: `font-serif`
- All contract body copy, headings (h1–h3): `font-serif`
- All navigation, buttons, labels, tags, metadata: `font-sans`
- All hashes, IDs, version numbers in audit trail and diff viewer: `font-mono`

### 17.2 Colour Palette

Define all colours as CSS custom properties in `src/index.css` and register them as Tailwind tokens in `tailwind.config.ts`.

#### Base Colours

| Token | Hex | Usage |
|---|---|---|
| `--color-bg` | `#FAFAF8` | App-wide background (warm off-white) |
| `--color-surface` | `#FFFFFF` | Cards, modals, panels |
| `--color-border` | `#E8E4DC` | All dividers, card borders, input borders |

#### Text Colours

| Token | Hex | Usage |
|---|---|---|
| `--color-text-primary` | `#1C1C1A` | Body text, headings, clause content |
| `--color-text-secondary` | `#6B6860` | Metadata, timestamps, secondary labels |
| `--color-text-muted` | `#A8A49C` | Placeholders, disabled states, hints |

#### Accent Colours

| Token | Hex | Usage |
|---|---|---|
| `--color-accent-primary` | `#1A3A2A` | Primary buttons, active nav items, links |
| `--color-accent-secondary` | `#C4A882` | Badges, highlights, parchment accents |

#### Semantic Colours

| Token | Hex | Usage |
|---|---|---|
| `--color-conflict` | `#C0392B` | Conflict indicators, destructive actions |
| `--color-resolved` | `#2E7D52` | Resolved status, success states, agreed clauses |
| `--color-offline` | `#D4820A` | Offline indicator, queued changes badge, sync warnings |

#### Tailwind config registration

```js
colors: {
  bg: '#FAFAF8',
  surface: '#FFFFFF',
  border: '#E8E4DC',
  primary: '#1A3A2A',
  secondary: '#C4A882',
  conflict: '#C0392B',
  resolved: '#2E7D52',
  offline: '#D4820A',
  text: {
    primary: '#1C1C1A',
    secondary: '#6B6860',
    muted: '#A8A49C',
  },
}
```

### 17.3 Design Principles

These rules apply to every component and page across the entire application. They are not optional — they define the visual identity of LexSync.

**Whitespace:** Generous padding and margin throughout. Minimum `p-6` on cards, `p-4` on inputs. Never pack elements tightly. Legal professionals associate density with chaos.

**Corners:** `rounded-lg` (8px) for all cards, panels, modals, and conflict cards. `rounded` (4px) for all inputs, buttons, and tags. Never `rounded-full` except for avatars and status pills.

**Shadows:** Use only subtle shadows. `shadow-sm` is the default for cards. `shadow-md` for modals and floating elements. Never `shadow-xl` or `shadow-2xl` anywhere in the app.

**Gradients:** No gradients except a single very subtle one permitted on the landing page hero area. All app screens: flat colour only.

**Destructive actions:** Every action that deletes, archives, or irreversibly modifies data must show a confirmation modal before executing. No inline delete without confirmation.

**State coverage:** Every interactive area of the app must have a designed state for all four conditions — loading (skeleton or spinner), empty (illustrated empty state with CTA), error (inline error message with retry), and offline (amber indicator with queue count). Undesigned states are not acceptable.

**Navigation:** Sidebar always visible and fixed on desktop (≥1024px). On mobile, sidebar collapses to a bottom navigation bar or hamburger drawer.

**Responsiveness:** Desktop-first. All layouts designed at 1280px wide first, then adapted for tablet (768px) and mobile (375px). The clause editor, diff viewer, and conflict cards are desktop-priority surfaces.

### 17.4 Component Specifications

#### Offline Status Pill (Sidebar)

```
Online + synced:    bg-resolved/10  text-resolved   • Connected
Online + syncing:   bg-resolved/10  text-resolved   ↻ Syncing...
Offline + queued:   bg-offline/10   text-offline    ⚡ Offline — N queued
Conflict:           bg-conflict/10  text-conflict   ✕ Conflict detected
Sync failed:        bg-conflict/10  text-conflict   ✕ Sync failed
```

Font: `font-sans text-xs font-medium`. Shape: `rounded-full px-3 py-1`.

#### Clause Status Indicators

```
untouched:    text-text-muted     — Untouched
in_progress:  text-offline        ● In Progress
conflict:     text-conflict       ✕ Conflict
agreed:       text-resolved       ✓ Agreed
```

#### Intent Tag Pills

Rendered as selectable pills in the TipTap toolbar. Unselected: `bg-bg border border-border text-text-secondary`. Selected: `bg-primary text-white border-primary`. Font: `font-sans text-xs`.

#### Diff Viewer Highlights

- Removed text: background `#FFDCD9`, no underline
- Added text: background `#D4EDDA`, no underline
- Both use `font-serif` to match clause body text
- Line metadata (author, date, intent tag) above each panel: `font-sans text-sm text-text-secondary`

#### Conflict Card Layout

Two-column layout at desktop. Left column: Party A version. Right column: Party B version. Each column header: party branch name in `font-sans font-semibold` + avatar. Clause text: `font-serif`. Intent tag shown as a small pill below the header. AI Suggestion section: full-width below both columns, separated by a `border-t border-border`. Resolution action buttons: `font-sans` with `rounded` corners, full-width on mobile.

#### Audit Trail Entries

Timeline layout with a vertical connector line in `border-border`. Each entry: event icon (Lucide) + actor name (`font-sans font-medium text-text-primary`) + plain English description (`font-sans text-text-secondary`) + timestamp (`font-sans text-xs text-text-muted`). Hash: `font-mono text-xs text-text-muted` with a copy-to-clipboard button.

### 17.5 Tailwind Configuration Summary

The complete `tailwind.config.ts` must include:

```ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Tiempos Text', 'Georgia', 'serif'],
        sans: ['Inter', 'DM Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        bg: '#FAFAF8',
        surface: '#FFFFFF',
        border: '#E8E4DC',
        primary: '#1A3A2A',
        secondary: '#C4A882',
        conflict: '#C0392B',
        resolved: '#2E7D52',
        offline: '#D4820A',
        text: {
          primary: '#1C1C1A',
          secondary: '#6B6860',
          muted: '#A8A49C',
        },
      },
      borderRadius: {
        DEFAULT: '4px',
        lg: '8px',
      },
      boxShadow: {
        sm: '0 1px 3px rgba(0,0,0,0.06)',
        md: '0 4px 12px rgba(0,0,0,0.08)',
      },
    },
  },
  plugins: [],
}

export default config
```

### 17.6 Global CSS

`src/index.css` must set the application background and default font:

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

/* Tiempos Text: self-hosted */
@font-face {
  font-family: 'Tiempos Text';
  src: url('/fonts/TiemposText-Regular.woff2') format('woff2');
  font-weight: 400;
  font-display: swap;
}
@font-face {
  font-family: 'Tiempos Text';
  src: url('/fonts/TiemposText-Medium.woff2') format('woff2');
  font-weight: 500;
  font-display: swap;
}

body {
  background-color: #FAFAF8;
  color: #1C1C1A;
  font-family: 'Inter', 'DM Sans', system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}
```

---

*LexSync — Because every word in a contract has a history.*

Document Version 1.0 | Confidential | ACM Hackathon 1.0
