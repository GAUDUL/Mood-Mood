import json, sqlite3, uuid
from contextlib import closing
from pathlib import Path
from typing import Literal

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .model import COLORS, recommend

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "moodmood.db"
Color = Literal[tuple(COLORS)]


class Case(BaseModel):
    case_id: str | None = None
    source: str | None = None
    start_level: int | None = Field(None, ge=1, le=10)
    past_bleach_count: int | None = Field(None, ge=0)
    black_dye_history: Literal["yes", "no"] | None = None
    months_since_last: int | None = Field(None, ge=0)
    target_color: Color | None = None
    result_color: Color | None = None
    result_level: int | None = Field(None, ge=1, le=10)
    bleach_count: int | None = Field(None, ge=0)
    visit_count: int | None = Field(None, ge=1)
    maintenance_level: Literal["low", "normal", "high"] | None = None
    completion_status: Literal["done", "partial"] | None = None
    process_summary: str | None = None
    maintenance_details: str | None = None
    before_image: str | None = None
    after_image: str | None = None


class Query(BaseModel):
    current_level: int | None = Field(None, ge=1, le=10)
    past_bleach_count: int | None = Field(None, ge=0)
    black_dye_history: Literal["yes", "no", ""] = ""
    months_since_last: int | None = Field(None, ge=0)
    target_color: Color
    max_bleach: int = Field(ge=0)
    max_visits: int = Field(ge=1)
    maintenance: Literal["low", "normal", ""] = ""


def db():
    con = sqlite3.connect(DB)
    con.execute("CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY, data TEXT)")
    return con


def all_cases():
    with closing(db()) as con:
        return [json.loads(r[0]) for r in con.execute("SELECT data FROM cases")]


app = FastAPI(title="moodmood")
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")


@app.get("/")
def index():
    return FileResponse(ROOT / "static" / "index.html")


@app.get("/api/cases")
def list_cases():
    return all_cases()


@app.post("/api/cases")
def add_case(case: Case):
    data = case.model_dump()
    data["case_id"] = data["case_id"] or uuid.uuid4().hex[:8]
    fields = [v for k, v in data.items() if k != "case_id"]
    data["data_completeness"] = round(100 * sum(v is not None for v in fields) / len(fields))
    with closing(db()) as con, con:
        con.execute("INSERT OR REPLACE INTO cases VALUES(?,?)", (data["case_id"], json.dumps(data, ensure_ascii=False)))
    return data


@app.post("/api/recommend")
def search(q: Query):
    samples = json.loads((ROOT / "sample_cases.json").read_text(encoding="utf-8"))
    return recommend(q.model_dump(), samples + all_cases())
