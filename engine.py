"""Pure Python, deterministic-seeded courtroom game engine for browser and server."""
from dataclasses import dataclass, field, asdict
from enum import Enum
import json
from random import Random
from typing import Final

class Role(str, Enum):
    POLICE = "Police"
    LAWYER = "Lawyer"
    CULPRIT = "Culprit"
    JUDGE = "Judge"

ROLES: Final = tuple(r.value for r in Role)
CASES = (
    "The accused stole the last ₹10 samosa and replaced it with a potato.",
    "The accused said 'five minutes' and arrived three business days later.",
    "The accused opened the group chat and replied to absolutely nobody.",
    "The accused ate everyone's fries while insisting they were not hungry.",
    "The accused borrowed a charger and declared it ancestral property.",
    "The accused put an empty ice cream tub back in the freezer.",
)
TWISTS = (
    "A CCTV camera reveals the witness was actually a goat.",
    "The court stenographer accidentally orders 42 samosas.",
    "A very angry aunty enters with a suspiciously detailed WhatsApp forward.",
    "The key witness is a pigeon who demands payment in crumbs.",
    "Breaking news: the judge's lunch has also disappeared.",
    "The evidence is a screenshot of a screenshot of a screenshot.",
)
CHOICES = {
    "Police": (
        ("Present the suspicious receipt", "Exhibit A: a ₹10 receipt signed by a potato.", 2, 1),
        ("Interrogate the chutney seller", "The chutney seller says the accused looked deliciously suspicious.", 1, 3),
        ("Recreate the crime dramatically", "The entire police station performs an interpretive dance.", 0, 5)),
    "Lawyer": (
        ("Object: the samosa was lonely", "My client was providing emotional support to a snack.", -2, 3),
        ("Call a surprise witness", "Your Honour, my witness is the accused's stomach.", -1, 4),
        ("Demand proof of chutney", "No chutney, no crime. That is basic snack law.", -3, 1)),
    "Culprit": (
        ("Blame the stomach", "I was simply following orders from my digestive system.", -1, 3),
        ("Confess with a plot twist", "I confess... the samosa stole MY heart.", 2, 5),
        ("Attempt a dramatic escape", "I request a five-minute recess for running extremely fast.", 1, 4)),
    "Judge": (
        ("Sentence to chai duty", "Guilty of creating unnecessary hunger. Make chai for everyone!", 1, 3),
        ("Order a samosa settlement", "This court orders one samosa per witness. Extra chutney.", -1, 4),
        ("Declare the case a food festival", "Order! Order! Actually, order twenty plates.", 0, 5))
}

@dataclass
class Line:
    role: str
    text: str

@dataclass
class Court:
    seed: int
    case: str = ""
    round: int = 1
    turn: int = 0
    chaos: int = 0
    suspicion: int = 0
    log: list[Line] = field(default_factory=list)
    points: dict[str, int] = field(default_factory=lambda: dict.fromkeys(ROLES, 0))
    finished: bool = False
    revision: int = 0

    def __post_init__(self):
        if not self.case:
            self.case = Random(self.seed).choice(CASES)
        if not self.log:
            self.log.append(Line("Judge", "Order! The Supreme Court of Snacks is now in session."))

    @property
    def role(self):
        return ROLES[self.turn]

    def apply(self, role: str, choice: int, revision: int):
        if self.finished or role != self.role or revision != self.revision:
            raise ValueError("That turn has already passed or does not belong to you.")
        options = CHOICES[role]
        if type(choice) is not int or not 0 <= choice < len(options):
            raise ValueError("Invalid move.")
        _, line, suspicion, chaos = options[choice]
        self.log.append(Line(role, line))
        self.suspicion += suspicion
        self.chaos += chaos
        self.points[role] += chaos
        self.revision += 1
        if role == "Judge":
            if self.round == 3:
                self.finished = True
                verdict = "GUILTY OF SNACK CRIMES" if self.suspicion > 0 else "ACQUITTED (BUT STILL HUNGRY)"
                self.log.append(Line("Judge", f"{verdict}. Total chaos: {self.chaos}. The court is going for chai."))
                return
            twist = Random(self.seed + self.round * 1009).choice(TWISTS)
            self.log.append(Line("Breaking news", twist))
            self.round += 1
        self.turn = (self.turn + 1) % len(ROLES)

    def bot(self):
        rng = Random(self.seed + self.revision * 7919)
        self.apply(self.role, rng.randrange(len(CHOICES[self.role])), self.revision)

    def snapshot(self):
        return {**asdict(self), "role": self.role, "choices": [] if self.finished else [c[0] for c in CHOICES[self.role]]}

# JSON bridge for Pyodide, no network or third-party packages in the engine.
_local = None

def local_start(seed, role):
    global _local
    if role not in ROLES:
        raise ValueError("Unknown role")
    _local = Court(int(seed))
    return local_state(role)

def local_state(role):
    while not _local.finished and _local.role != role:
        _local.bot()
    return json.dumps(_local.snapshot(), ensure_ascii=False)

def local_move(role, choice, revision):
    _local.apply(role, int(choice), int(revision))
    return local_state(role)
