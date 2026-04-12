# LexSync — Hackathon Synopsis

---

**Team Name:** [TEAM NAME]
**Team Leader:** [TEAM LEADER NAME] — Reg. No. [XXXXXXXX]
**Team Members:**
- [MEMBER 2 NAME] — Reg. No. [XXXXXXXX]
- [MEMBER 3 NAME] — Reg. No. [XXXXXXXX]

---

## Problem Statement

> *Offline-First Data Synchronization — Most modern applications rely on continuous internet connectivity for real-time synchronization. However, in offline or low-connectivity environments, multiple devices may independently modify the same data, leading to inconsistencies and conflicts when synchronization resumes. Build a system that supports offline-first functionality and ensures reliable data synchronization across devices, while effectively handling conflicts arising from concurrent updates.*

---

## Ideation

### Finding the Right Problem Domain

The challenge pushed us to find a real-world domain where offline-first sync and conflict resolution aren't just nice-to-have features — they're existential requirements. We landed on **legal contract negotiation**.

The legal profession is uniquely suited to this problem:
- Lawyers regularly work in courtrooms, during travel, and in rural areas with limited or no connectivity
- Contract negotiation involves **multiple independent parties** modifying the same document simultaneously — the exact collision scenario the problem statement describes
- The stakes are high enough that **no conflict can ever be silently overwritten** — every change, every version, and every resolution must be traceable

### Why Nothing Else Works

The obvious alternative is Google Docs. But Google Docs fails lawyers in fundamental ways:

- **No structured version control** — there's no concept of "versions" per clause or per party; the document is just a flat stream of edits
- **No branching** — two counterparties can't work on their own independent proposals and then merge them; they're forced to edit the same live document
- **No intent tracking** — you can see *what* changed, but never *why* the change was made
- **No conflict resolution** — if two people edit the same paragraph offline and reconnect, Google silently picks one version
- **No audit trail** — revision history is not tamper-proof, court-admissible, or exportable as a verifiable record
- **Requires internet** — Google Docs is fully dependent on connectivity; offline mode is severely limited

Existing legal tools like DocuSign solve the signing problem — not the negotiation problem. Email-based contract negotiation, still the industry standard, means manually tracking versions, losing the reasoning behind changes, and having no structured way to resolve disagreements.

### The Insight: Git for Lawyers

Software engineers solved this exact problem decades ago with **Git** — a version control system where multiple contributors work on branches, propose merges, resolve conflicts, and maintain an immutable history of every change. LexSync brings that model to legal documents.

This solution does not exist in the market today. No legal platform offers clause-level version control, multi-party branching, or structured offline-first conflict resolution.

---

## Implementation

LexSync is built as a full-stack web application with an offline-first architecture at its core.

### Offline-First Sync Architecture

All write operations go to **IndexedDB** (client-side local database) first — regardless of whether the user is online or offline. A background **SyncManager** continuously flushes this queue to the server when connectivity is available.

- When **online**: saves write to IndexedDB, then immediately sync to the server
- When **offline**: saves queue locally, the UI reflects this with an "Offline — N changes queued" indicator
- On **reconnect**: the queue replays in order, and collisions are detected server-side

When two parties independently modify the same clause offline and both try to sync, the server detects the collision and returns a `409 Conflict`. The client surfaces this as a **Conflict Card** — a structured UI where both versions are shown side-by-side and the user must explicitly resolve it. Nothing is ever silently overwritten.

### Contract Negotiation Model

Each party in a contract works on their own **branch** — an isolated copy of the contract's clauses. When a party is ready to propose their changes, they submit a **Merge Request**. The other party reviews all clause diffs, resolves any conflicts through Conflict Cards, and approves the merge. This mirrors the Git pull request workflow, adapted for legal language.

### AI Integration

Every conflict and every semantic diff is backed by **Gemini AI**:
- When two versions of a clause diverge, AI analyses the legal implications of each version
- When a conflict is raised, AI suggests compromise language based on both parties' stated intents
- After a contract is signed, AI extracts all obligations, deadlines, and duties into a structured tracker

---

## Key Features

*(Mapped to the problem statement requirements)*

| Problem Statement Requirement | LexSync Feature |
|---|---|
| Offline functionality | IndexedDB-first writes; full editor works with zero connectivity |
| Reliable sync on reconnect | SyncManager with ordered queue replay and exponential backoff retry |
| Conflict detection | Server-side collision detection on concurrent clause edits |
| Conflict resolution | Structured Conflict Cards with Accept A / Accept B / AI Suggestion / Custom options |
| Multi-device consistency | Pull sync every 30 seconds when online; Zustand store updates propagate to all UI |
| Audit / integrity | SHA-256 hash chain across all events; tamper-proof and verifiable |

### Additional Features Built in the Prototype

- **Clause-level versioning** — every save creates an immutable version; full restore to any prior state
- **Intent tagging** — every edit requires a stated reason (Risk Reduction, Client Request, Regulatory Compliance, etc.)
- **Multi-party branching** — each party works on their own branch; changes only merge through an explicit review process
- **AI Semantic Diff** — explains the real-world legal impact of textual changes, not just which words moved
- **Cryptographic audit trail** — blockchain-style hash chain of every action, exportable as a verifiable PDF
- **Post-signing obligation tracker** — AI extracts all deadlines and duties from the signed contract into a calendar view

### Planned Future Features

- **Contract templates library** — pre-built NDA, employment, vendor, and investment contract templates
- **PDF export** — export the full contract or audit trail as a signed, verifiable PDF
- **Email notifications** — obligation deadline reminders sent 7 days and 1 day before due dates
- **Team & organisation management** — shared template libraries and multi-member firm accounts
- **Mobile-responsive interface** — full feature parity on tablet and mobile devices
- **Third-party integrations** — DocuSign for final signing, Slack for negotiation notifications

---

## Tech Stack

### Frontend
- **React 18 + TypeScript** — component-based UI with type safety
- **Vite** — fast build tooling
- **TipTap (ProseMirror)** — rich text clause editor with custom extensions
- **Zustand** — global client state management
- **React Query** — server state and background data fetching
- **Dexie.js (IndexedDB)** — offline storage and sync queue
- **diff-match-patch** — word-level text diffing
- **shadcn/ui + Tailwind CSS** — component library and styling
- **Web Crypto API** — client-side SHA-256 hashing

### Backend
- **Node.js 20 + Express.js + TypeScript** — REST API server
- **Prisma ORM** — type-safe PostgreSQL queries and migrations
- **PostgreSQL 15** — primary relational database
- **Redis + BullMQ** — job queues for AI calls, obligation reminders, and async processing
- **JWT** — stateless authentication (15-min access tokens + 30-day refresh tokens)
- **Zod** — shared input validation schemas between frontend and backend

### AI
- **Google Gemini API (gemini-2.0-flash)** — semantic diff analysis, conflict suggestion, obligation extraction, risk flagging
- All Gemini calls made server-side only; API key never exposed to client

### Infrastructure
- **Vercel** — frontend hosting with CDN
- **Railway / Render** — backend and database hosting
- **CI/CD Pipeline** — lint, test, and deploy automation

---

## Feasibility

### What We've Built
The core prototype is functional and demonstrates all critical problem statement requirements: offline editing, queue-based sync, collision detection, and structured conflict resolution. The clause editor, version history, branching model, diff viewer, and conflict card UI are all implemented.

### Technical Feasibility
The architecture is well-established. IndexedDB-based offline-first sync is the same pattern used by apps like Notion, Figma, and Linear. The branching and merge model mirrors Git, a system that has scaled to millions of concurrent users globally. There are no novel or unproven technical risks in this stack.

### Development Feasibility
All dependencies are open-source and production-grade. The backend is stateless and horizontally scalable. Database connection pooling and job queues are already in place for background processing. The codebase is structured for team development with clean separation of concerns across routes, services, repositories, and stores.

---

## Scalability

- **Backend** is a stateless Express server — scales horizontally behind a load balancer with no architectural changes
- **Database** uses connection pooling (PgBouncer) and is hosted on managed infrastructure with point-in-time recovery
- **AI calls** are queued through BullMQ workers to prevent rate-limit breaches and ensure reliability at high volume
- **Offline queue** is per-user and per-device — there is no shared mutable state in the sync architecture, eliminating bottlenecks
- **Audit chain** is append-only and hash-linked — reads can be distributed to read replicas without consistency concerns

---

## Impact

LexSync has a clear and immediate real-world application:

**Legal industry** — The global legal services market is valued at over $900 billion. Contract negotiation is a core workflow for every law firm, in-house legal team, and corporate entity. A tool that brings version control, structured conflict resolution, and AI-assisted review to this workflow reduces negotiation cycles from weeks to days and eliminates the risk of version confusion.

**Large-scale law firms** — High-volume practices managing hundreds of simultaneous negotiations stand to gain the most. LexSync's audit trail provides court-admissible records; its branching model supports multi-party, multi-round negotiations that today require armies of associates tracking email chains.

**SMEs and startups** — Small businesses without in-house legal teams can negotiate contracts professionally, with full history and AI-guided risk flagging, without needing to hire specialists for every agreement.

**Beyond legal** — The core architecture — offline-first sync, multi-party branching, structured conflict resolution, and cryptographic audit trails — is applicable to any domain requiring collaborative editing under adversarial or low-connectivity conditions: policy drafting, financial agreements, procurement, and regulatory compliance documentation.

LexSync is not a hackathon demo that solves a toy problem. It is a prototype of software that could realistically be adopted at scale by the legal industry, and the problem it solves — reliable, traceable, offline-capable multi-party document negotiation — has no existing solution in the market today.

---

*LexSync — Because every word in a contract has a history.*
