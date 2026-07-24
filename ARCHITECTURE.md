# ARCHITECTURE.md - Nigeria SecureVote (Decentralized Election System)

## 1. Executive Summary & System Overview

**Nigeria SecureVote** is a resilient, low-latency, hybrid e-voting and real-time result auditing system designed for national and institutional elections. 

### System Goals
- **Dual React Frontends**: Separate Voter App (PWA) and Public Live Audit Dashboard.
- **High Concurrency & Security**: Node.js handles voting transactions, identity approval, and anti-double-voting validation.
- **Real-Time Data Streaming**: Python FastAPI queries the Neon Postgres database and broadcasts live tally updates via WebSockets.
- **Offline Resilience**: Mobile PWA utilizes local caching and Web Workers to queue votes when network connectivity drops.

---

## 2. System High-Level Topology

```
+------------------------------------+           +------------------------------------+
|  FRONTEND 1: React Voter App (PWA) |           | FRONTEND 2: React Live Dashboard   |
|  - Registration & Voter Card       |           | - Real-time WebSocket Feed          |
|  - WebAuthn Fingerprint Trigger    |           | - Interactive Tally & Metrics      |
+------------------------------------+           +------------------------------------+
                   |                                                ^
                   v (REST APIs)                                    | (WebSockets)
+------------------------------------+           +------------------------------------+
|   BACKEND 1: Node.js Express API   |           | BACKEND 2: Python FastAPI Engine   |
|   - Prisma ORM Data Ingestion      |           | - Real-time Database Poller        |
|   - Registration & Atomic Voting   |           | - WS Broadcast Server              |
+------------------------------------+           +------------------------------------+
                   |                                                |
                   +-------------------+  +-------------------------+
                                       |  |
                                       v  v
                   +------------------------------------------+
                   |  DATABASE: Neon Postgres (Serverless SQL) |
                   +------------------------------------------+
```

---

## 3. Database Schema (`prisma/schema.prisma`)

Save this schema inside your project under `prisma/schema.prisma`.

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Voter {
  id            String    @id @default(uuid())
  fullName      String
  voterCardNo   String    @unique
  phoneNumber   String    @unique
  state         String    @default("Rivers")
  isApproved    Boolean   @default(false)
  hasVoted      Boolean   @default(false)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  vote          Vote?
}

model Candidate {
  id          String   @id @default(uuid())
  name        String
  party       String   @unique
  logoUrl     String?
  voteCount   Int      @default(0)
  votes       Vote[]
}

model Vote {
  id          String    @id @default(uuid())
  voterId     String    @unique // Enforces strict 1 voter = 1 vote rule
  candidateId String
  state       String    @default("Rivers")
  votedAt     DateTime  @default(now())

  voter       Voter     @relation(fields: [voterId], references: [id])
  candidate   Candidate @relation(fields: [candidateId], references: [id])
}
```

---

## 4. Backend Specifications

### Backend 1: Node.js + Express + Prisma ORM
- **Port**: `5000`
- **Main Responsibility**: User Auth, Voter Verification Queue, Voting Ingestion.

#### Key API Endpoints:
1. `POST /api/voter/register`: Accepts `{ fullName, phoneNumber, state }`. Creates a `Voter` record with `isApproved: false`.
2. `POST /api/voter/approve`: Accepts `{ voterId }`. Sets `isApproved: true` and generates a unique `voterCardNo` (e.g. `VIN-893041`).
3. `POST /api/voter/vote`: Accepts `{ voterId, candidateId }`.
   - Executes inside a **Prisma Transaction** `$transaction`.
   - Checks if `voter.hasVoted == false`.
   - Creates a `Vote` record, sets `voter.hasVoted = true`, and increments `candidate.voteCount`.

---

### Backend 2: Python FastAPI Real-Time Engine
- **Port**: `8000`
- **Main Responsibility**: WebSockets, Data Aggregation, Dynamic Broadcasting.

#### Key Endpoints & Services:
1. `WS /ws/live-results`: WebSocket endpoint for Frontend 2.
2. **Background Poller**: Queries database metrics every 1000ms:
   ```sql
   SELECT id, name, party, "voteCount" FROM "Candidate";
   ```
3. **Broadcaster**: Pushes formatted JSON to all connected dashboard clients:
   ```json
   {
     "totalVotesCast": 1450,
     "candidates": [
       { "id": "1", "name": "Candidate A", "party": "Party A", "votes": 820, "percentage": 56.5 },
       { "id": "2", "name": "Candidate B", "party": "Party B", "votes": 630, "percentage": 43.5 }
     ]
   }
   ```

---

## 5. Frontend Architecture (React)

### Frontend 1: Voter Portal (`apps/voter-app`)
- **Framework**: React + Vite + Tailwind CSS + Lucide Icons
- **Key Views**:
  1. **Registration Form**: Captures name, phone, state. Features a simulated 5-second countdown timer showing "Verifying Credentials with INEC DB...".
  2. **Digital Voter ID Card Component**: Highlighting Voter VIN, User Photo Placeholder, Approved Badge, and a QR Code.
  3. **Voting Ballot Component**: Displays candidate cards. Clicking "Vote" invokes the WebAuthn API (`navigator.credentials.get()`) to prompt native phone fingerprint/Face ID modal.

### Frontend 2: Live Monitor Dashboard (`apps/dashboard-app`)
- **Framework**: React + Vite + Recharts + WebSockets
- **Key Views**:
  1. **Top Metric Cards**: Total Accredited Voters, Total Votes Cast, System Uptime Status (Green live pulse).
  2. **Candidate Leaderboard**: Progress bars updating instantly without page refreshes.
  3. **Real-time Live Ticker**: Scrolling feed displaying anonymous voting receipts (e.g. `Vote ID #a89f verified in Port Harcourt - 1s ago`).

---

## 6. Execution Instructions for Antigravity Agent

When instructed to build this project, perform the following steps sequentially:

1. **Database Setup**:
   - Initialize Prisma CLI and connect to the Neon Postgres database URL in `.env`.
   - Run `npx prisma db push` to synchronize tables.
   - Run a seed script (`prisma/seed.js`) to seed 2 default Candidates.

2. **Backend Services Setup**:
   - Scaffold the Node.js Express server with Prisma Client.
   - Scaffold the Python FastAPI server with `uvicorn` and `websockets`.

3. **React Applications Setup**:
   - Build React components for Frontend 1 (Voter PWA) and Frontend 2 (Live Dashboard).
   - Ensure WebSockets are linked between Frontend 2 and Python FastAPI port `8000`.
