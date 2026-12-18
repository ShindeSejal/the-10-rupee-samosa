"""FastAPI multiplayer transport. Run one worker (rooms are in memory)."""
import asyncio
from contextlib import asynccontextmanager, suppress
from dataclasses import dataclass, field
import json, os, re, secrets, sqlite3, time
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi import HTTPException
from engine import Court, ROLES

ROOT = Path(__file__).parent
DB = os.getenv("SAMOSA_DB", str(ROOT / "scores.db"))
ROOM_TTL = 3600
MAX_ROOMS = 100
@dataclass
class Room:
    code: str
    game: Court = field(default_factory=lambda: Court(secrets.randbits(31)))
    players: dict = field(default_factory=dict)
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    started: bool = False
    saved: bool = False
    updated: float = field(default_factory=time.monotonic)

    def snapshot(self):
        return {"type": "state", "code": self.code, "started": self.started,
                "players": {r: p[0] for r, p in self.players.items()}, "game": self.game.snapshot()}

    async def broadcast(self):
        state = self.snapshot()
        for _, ws in list(self.players.values()):
            with suppress(Exception):
                await asyncio.wait_for(ws.send_json(state), timeout=2)

    def advance(self):
        while not self.game.finished and self.game.role not in self.players:
            self.game.bot()

rooms: dict[str, Room] = {}

def save_score(code, score):
    with sqlite3.connect(DB) as db:
        db.execute("CREATE TABLE IF NOT EXISTS scores (room TEXT PRIMARY KEY, chaos INTEGER NOT NULL)")
        db.execute("INSERT INTO scores VALUES (?, ?) ON CONFLICT(room) DO UPDATE SET chaos=max(chaos, excluded.chaos)", (code, score))

@asynccontextmanager
async def lifespan(app):
    def init():
        with sqlite3.connect(DB) as db:
            db.execute("CREATE TABLE IF NOT EXISTS scores (room TEXT PRIMARY KEY, chaos INTEGER NOT NULL)")
    await asyncio.to_thread(init)
    async def cleanup():
        while True:
            await asyncio.sleep(60)
            for code, room in list(rooms.items()):
                if not room.players and time.monotonic() - room.updated > ROOM_TTL:
                    rooms.pop(code, None)
    task = asyncio.create_task(cleanup())
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task

app = FastAPI(title="The ₹10 Samosa: Party Court", lifespan=lifespan)

@app.get("/api/health")
async def health():
    return {"status": "ok"}

@app.get("/api/leaderboard")
async def leaderboard():
    def read():
        with sqlite3.connect(DB) as db:
            return [{"room": r, "chaos": c} for r,c in db.execute("SELECT room, chaos FROM scores ORDER BY chaos DESC LIMIT 10")]
    return await asyncio.to_thread(read)

@app.websocket("/ws")
async def play(ws: WebSocket):
    await ws.accept()
    room = None
    role = None
    last = 0.0
    try:
        while True:
            raw = await asyncio.wait_for(ws.receive_text(), timeout=1800)
            if len(raw) > 2048:
                await ws.close(code=1009)
                return
            if time.monotonic() - last < .1:
                continue
            last = time.monotonic()
            try:
                msg = json.loads(raw)
                if not isinstance(msg, dict):
                    raise ValueError("Invalid message.")
                action = msg.get("action")
                if room is None:
                    if action not in ("create", "join"):
                        raise ValueError("Join a room first.")
                    name = str(msg.get("name", "")).strip()[:24]
                    requested = msg.get("role")
                    if not name or requested not in ROLES:
                        raise ValueError("Enter a name and choose a role.")
                    if action == "create":
                        if len(rooms) >= MAX_ROOMS:
                            raise ValueError("Server is full. Try again later.")
                        code = secrets.token_hex(3).upper()
                        while code in rooms:
                            code = secrets.token_hex(3).upper()
                        rooms[code] = Room(code)
                    else:
                        code = str(msg.get("code", "")).upper()
                        if not re.fullmatch(r"[A-F0-9]{6}", code) or code not in rooms:
                            raise ValueError("Room not found.")
                    candidate = rooms[code]
                    async with candidate.lock:
                        if candidate.started or requested in candidate.players:
                            raise ValueError("Room has started or that role is taken.")
                        role = requested
                        room = candidate
                        room.players[role] = (name, ws)
                        room.updated = time.monotonic()
                        await ws.send_json({"type": "joined", "role": role, "code": code})
                        await room.broadcast()
                    continue
                async with room.lock:
                    room.updated = time.monotonic()
                    if action == "start" and not room.started:
                        room.started = True
                        room.advance()
                    elif action == "move" and room.started:
                        room.game.apply(role, msg.get("choice"), msg.get("revision"))
                        room.advance()
                    elif action == "ping":
                        continue
                    else:
                        raise ValueError("Action not available.")
                    if room.game.finished and not room.saved:
                        await asyncio.to_thread(save_score, room.code, room.game.chaos)
                        room.saved = True
                    await room.broadcast()
            except (ValueError, TypeError, json.JSONDecodeError) as exc:
                await ws.send_json({"type": "error", "message": str(exc)})
    except (WebSocketDisconnect, asyncio.TimeoutError):
        pass
    finally:
        if room and role:
            async with room.lock:
                room.players.pop(role, None)
                room.updated = time.monotonic()
                if room.started and room.players:
                    room.advance()
                    if room.game.finished and not room.saved:
                        await asyncio.to_thread(save_score, room.code, room.game.chaos)
                        room.saved = True
                    await room.broadcast()
                if not room.players:
                    rooms.pop(room.code, None)

# Allowlist public files; never serve the SQLite database or server source.
PUBLIC = frozenset({"index.html", "party.html", "party.css", "party.js", "engine.py", "story-court.webp", "style.css", "assets.js", "app.js", "chase.js", "story.js", "voice-bank.js"})

@app.get("/")
async def homepage():
    return FileResponse(ROOT / "index.html")

@app.get("/{filename}")
async def public_file(filename: str):
    if filename not in PUBLIC or not (ROOT / filename).is_file():
        raise HTTPException(404)
    return FileResponse(ROOT / filename)
