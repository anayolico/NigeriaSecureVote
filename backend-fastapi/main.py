import asyncio
import json
import sqlite3
import os
import time
from datetime import datetime
from typing import List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Nigeria SecureVote Real-Time Engine")

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    time_str = datetime.now().strftime("%I:%M:%S %p")
    response = await call_next(request)
    process_time = round((time.time() - start_time) * 1000, 2)
    print(f"[HTTP {request.method}] {request.url.path} -> Status {response.status_code} ({process_time}ms) [{time_str}]")
    return response

cors_origins_env = os.getenv("CORS_ORIGINS", "*")
allowed_origins = [o.strip() for o in cors_origins_env.split(",")] if cors_origins_env != "*" else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"[WebSocket] New client connected. Total clients: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            print(f"[WebSocket] Client disconnected. Total clients: {len(self.active_connections)}")

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception as e:
                print(f"[WebSocket] Error broadcasting to client: {e}")

manager = ConnectionManager()

import psycopg2

def get_db_connection():
    db_url = os.getenv("DATABASE_URL")
    if db_url:
        clean_url = db_url.replace("&channel_binding=require", "").replace("?channel_binding=require", "")
        return psycopg2.connect(clean_url)
    
    possible_paths = [
        os.path.join(os.path.dirname(__file__), "..", "backend-node", "prisma", "dev.db"),
        os.path.join(os.path.dirname(__file__), "dev.db")
    ]
    for p in possible_paths:
        if os.path.exists(p):
            return sqlite3.connect(p)
    return sqlite3.connect(possible_paths[0])

def fetch_live_election_data(state: str = None):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        is_state_filtered = state and state != "All Nigeria"

        # Query candidates
        try:
            cursor.execute('SELECT id, name, party, "logoUrl", "voteCount" FROM "Candidate" ORDER BY "voteCount" DESC')
        except Exception:
            conn.rollback()
            cursor.execute("SELECT id, name, party, logoUrl, voteCount FROM Candidate ORDER BY voteCount DESC")

        rows = cursor.fetchall()

        candidates = []
        total_votes = 0

        # Query actual votes count per candidate directly from the Vote table
        try:
            if is_state_filtered:
                cursor.execute('SELECT "candidateId", COUNT(*) FROM "Vote" WHERE "state" = %s GROUP BY "candidateId"', (state,))
            else:
                cursor.execute('SELECT "candidateId", COUNT(*) FROM "Vote" GROUP BY "candidateId"')
        except Exception:
            conn.rollback()
            if is_state_filtered:
                cursor.execute("SELECT candidateId, COUNT(*) FROM Vote WHERE state = ? GROUP BY candidateId", (state,))
            else:
                cursor.execute("SELECT candidateId, COUNT(*) FROM Vote GROUP BY candidateId")
        
        state_vote_rows = cursor.fetchall()
        state_vote_map = {r[0]: r[1] for r in state_vote_rows}

        for row in rows:
            cid, name, party, logo_url, _ = row
            c_votes = state_vote_map.get(cid, 0)
            total_votes += c_votes
            c_party = "NDC (National Democratic Congress)" if "peter obi" in name.lower() else party
            candidates.append({
                "id": cid,
                "name": name,
                "party": c_party,
                "logoUrl": logo_url,
                "votes": c_votes,
            })
        candidates.sort(key=lambda c: c["votes"], reverse=True)

        for c in candidates:
            c["percentage"] = round((c["votes"] / total_votes * 100), 1) if total_votes > 0 else 0.0

        # Query total accredited voters
        try:
            if is_state_filtered:
                cursor.execute('SELECT COUNT(*) FROM "Voter" WHERE "state" = %s', (state,))
            else:
                cursor.execute('SELECT COUNT(*) FROM "Voter"')
        except Exception:
            conn.rollback()
            if is_state_filtered:
                cursor.execute("SELECT COUNT(*) FROM Voter WHERE state = ?", (state,))
            else:
                cursor.execute("SELECT COUNT(*) FROM Voter")
        
        accredited_voters = cursor.fetchone()[0]

        # Query recent vote receipts
        try:
            if is_state_filtered:
                cursor.execute('''
                    SELECT "Vote".id, "Vote".state, "Vote"."votedAt", "Candidate".party, "Voter"."fullName", "Voter"."photoUrl"
                    FROM "Vote" 
                    JOIN "Candidate" ON "Vote"."candidateId" = "Candidate".id 
                    LEFT JOIN "Voter" ON "Vote"."voterId" = "Voter".id
                    WHERE "Vote".state = %s
                    ORDER BY "Vote"."votedAt" DESC LIMIT 10
                ''', (state,))
            else:
                cursor.execute('''
                    SELECT "Vote".id, "Vote".state, "Vote"."votedAt", "Candidate".party, "Voter"."fullName", "Voter"."photoUrl"
                    FROM "Vote" 
                    JOIN "Candidate" ON "Vote"."candidateId" = "Candidate".id 
                    LEFT JOIN "Voter" ON "Vote"."voterId" = "Voter".id
                    ORDER BY "Vote"."votedAt" DESC LIMIT 10
                ''')
        except Exception:
            conn.rollback()
            if is_state_filtered:
                cursor.execute("""
                    SELECT Vote.id, Vote.state, Vote.votedAt, Candidate.party, Voter.fullName, Voter.photoUrl 
                    FROM Vote 
                    JOIN Candidate ON Vote.candidateId = Candidate.id 
                    LEFT JOIN Voter ON Vote.voterId = Voter.id
                    WHERE Vote.state = ?
                    ORDER BY Vote.votedAt DESC LIMIT 10
                """, (state,))
            else:
                cursor.execute("""
                    SELECT Vote.id, Vote.state, Vote.votedAt, Candidate.party, Voter.fullName, Voter.photoUrl 
                    FROM Vote 
                    JOIN Candidate ON Vote.candidateId = Candidate.id 
                    LEFT JOIN Voter ON Vote.voterId = Voter.id
                    ORDER BY Vote.votedAt DESC LIMIT 10
                """)

        recent_votes = cursor.fetchall()
        
        receipts = []
        for r in recent_votes:
            vid, r_state, voted_at, party, full_name, photo_url = r
            receipts.append({
                "id": str(vid)[:8],
                "fullName": full_name or "Verified Citizen",
                "state": r_state or "Lagos",
                "party": party.split()[0] if party else "PARTY",
                "photoUrl": photo_url or "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
                "time": str(voted_at)
            })

        conn.close()

        return {
            "status": "LIVE",
            "selectedState": state or "All Nigeria",
            "totalAccreditedVoters": accredited_voters,
            "totalVotesCast": total_votes,
            "turnoutPercentage": round((total_votes / accredited_voters * 100), 1) if accredited_voters > 0 else 0.0,
            "pendingVoters": max(accredited_voters - total_votes, 0),
            "candidates": candidates,
            "recentReceipts": receipts
        }
    except Exception as e:
        print(f"[Database Poller Error]: {e}")
        return {
            "status": "WAITING_DATA",
            "selectedState": state or "All Nigeria",
            "totalAccreditedVoters": 0,
            "totalVotesCast": 0,
            "turnoutPercentage": 0.0,
            "pendingVoters": 0,
            "candidates": [],
            "recentReceipts": []
        }

async def background_poll_broadcaster():
    while True:
        try:
            if manager.active_connections:
                data = fetch_live_election_data()
                payload = json.dumps(data)
                await manager.broadcast(payload)
        except Exception as e:
            print(f"[Background Poller Exception]: {e}")
        await asyncio.sleep(1.0) # Poll every 1000ms as specified in ARCHITECTURE.md

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(background_poll_broadcaster())
    print("[FastAPI Engine] Server running on http://localhost:8000")
    print("[FastAPI Engine] Background polling broadcaster initialized.")
    
    # Test database connection on startup & ensure candidate party is NDC
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute('UPDATE "Candidate" SET party = %s WHERE name LIKE %s', ('NDC (National Democratic Congress)', '%Peter Obi%'))
            conn.commit()
        except Exception:
            conn.rollback()
            cursor.execute("UPDATE Candidate SET party = ? WHERE name LIKE ?", ('NDC (National Democratic Congress)', '%Peter Obi%'))
            conn.commit()

        db_url = os.getenv("DATABASE_URL")
        if db_url:
            print("[Database Status] Connected successfully to PostgreSQL database!")
        else:
            print("[Database Status] Connected successfully to SQLite database!")
        conn.close()
    except Exception as e:
        print(f"[Database Connection ERROR] Failed to connect to database: {e}")

@app.get("/health")
@app.get("/healthz")
@app.get("/api/health")
def health_check():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT 1")
        conn.close()
        return {
            "status": "ok",
            "db": "connected",
            "service": "Nigeria SecureVote FastAPI Live WebSocket Engine",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        return {
            "status": "error",
            "db": "disconnected",
            "error": str(e),
            "service": "Nigeria SecureVote FastAPI Live WebSocket Engine",
            "timestamp": datetime.now().isoformat()
        }

@app.get("/")
def read_root():
    return {"message": "Nigeria SecureVote FastAPI Live WebSocket Engine running."}

@app.get("/api/live-snapshot")
def get_snapshot(state: str = None):
    print(f"[FastAPI API] Fetching live snapshot for state: {state or 'All Nigeria'}...")
    try:
        data = fetch_live_election_data(state=state)
        print(f"[FastAPI API] Live snapshot returned successfully. Total votes cast: {data.get('totalVotesCast', 0)}")
        return data
    except Exception as e:
        print(f"[FastAPI API ERROR] Failed to fetch live snapshot: {e}")
        raise e

@app.websocket("/ws/live-results")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        # Immediately send snapshot on connect
        data = fetch_live_election_data()
        await websocket.send_text(json.dumps(data))

        # Keep connection open and wait for potential ping messages
        while True:
            data = await websocket.receive_text()
            # If client sends ping, respond with pong
            if data == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"[WebSocket Exception Error]: {e}")
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
import utils.transport
import utils.session
    uvicorn.run(app, host="0.0.0.0", port=8000)

