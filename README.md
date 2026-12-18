# The ₹10 Samosa — Party Court (v5)

[Play the game](https://shindesejal.github.io/the-10-rupee-samosa/) · [Python Party Court](https://shindesejal.github.io/the-10-rupee-samosa/party.html)

A comedy court and chase game, now with a reusable Python game engine. The original six-chapter story, courtroom voices and arcade chase remain playable.

## New in v5

- Play a police officer, lawyer, culprit or judge across three randomized rounds. Python bots fill the remaining roles.
- The same pure-Python engine runs via Pyodide in the browser and FastAPI on a server.
- Real multiplayer via WebSockets with server-side role/turn validation, revision checks, isolated room state and per-room asyncio locks.
- SQLite leaderboard, async database execution, typed dataclasses, enums, deterministic random generation, and unit tests.
- Browser speech synthesis for new dialogue. Procedural comedy, not an LLM; no API key needed.

## Run Python multiplayer locally

Python 3.10+:

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m unittest -v test_engine
uvicorn server:app --host 0.0.0.0 --port 8000
```

Open http://localhost:8000/party.html. Create a room, choose a role, and join it from other tabs or devices using the server's reachable address. Start the trial when friends have joined. Room state is ephemeral and currently uses one worker; scores persist in SQLite for the life of the database file.

## Public multiplayer

GitHub Pages serves static files only. To enable real multiplayer, deploy this repo as a Python web service (a sample Render blueprint is included; provider availability and pricing may change). Use the HTTPS service URL in Party Court and share the room invite. No hosted backend is included by default. Solo Python mode downloads Pyodide from a public CDN the first time you play.

Original v4 source and audio are available in [source-project.zip](source-project.zip).
