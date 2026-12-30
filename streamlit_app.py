"""PUSAT website on Streamlit.

Shows the pages in streamlit_site/ full screen and answers the Insights page's questions with Claude.
Staff add notices at ?page=staff (staff.py).
Rebuild streamlit_site/ and streamlit_data.json with `npm run streamlit` after changing content.
"""
import json
import os
import time
from datetime import date
from pathlib import Path
from typing import Literal

import anthropic
import streamlit as st
import streamlit.components.v1 as components
from pydantic import create_model

import staff

ROOT = Path(__file__).parent
MAX_QUESTION, PER_VISITOR, WINDOW = 300, 8, 600
OFFLINE = "The assistant is not connected yet. The charts below still work."

STAFF = st.query_params.get("page") == "staff"

st.set_page_config(page_title="PUSAT staff" if STAFF else "PUSAT", page_icon=str(ROOT / "streamlit_site/img/seal.png"), layout="centered" if STAFF else "wide")


def setting(name, default=""):
    """Read from the app's secrets, then from the environment."""
    try:
        return st.secrets.get(name, os.environ.get(name, default))
    except FileNotFoundError:
        return os.environ.get(name, default)


@st.cache_data(max_entries=2)
def site_data(changed):
    """What `npm run streamlit` wrote. `changed` is the file's time, so an update is read at once."""
    return json.loads((ROOT / "streamlit_data.json").read_text(encoding="utf-8"))


data = site_data((ROOT / "streamlit_data.json").stat().st_mtime)
if STAFF:
    staff.show(str(setting("STAFF_PASSWORD")), str(setting("GITHUB_TOKEN")), setting("GITHUB_REPO", "rajaramayan/collegewesite"), data["notices"])
    st.stop()

st.markdown(
    """<style>
    header[data-testid="stHeader"], footer {display: none}
    .stApp {overflow: hidden}
    .stApp [data-stale] {opacity: 1 !important; transition: none !important}  /* do not fade the site while Claude answers */
    iframe[title$="pusat_site"] {position: fixed !important; inset: 0; width: 100vw !important; height: 100vh !important;
        height: 100dvh !important; border: 0; z-index: 1000; background: #fff}
    </style>""",
    unsafe_allow_html=True,
)
site = components.declare_component("pusat_site", path=str(ROOT / "streamlit_site"))


@st.cache_resource
def shared():
    """One client and one daily count for all visitors."""
    key = setting("ANTHROPIC_API_KEY")
    client = anthropic.Anthropic(api_key=key, timeout=40, max_retries=1) if key else None
    return {"client": client, "day": None, "used": 0}


def reply_format():
    return create_model(
        "Reply",
        answer=(str, ...),
        view=(Literal["none", "seats_by_program", "seats_by_level", "notices_by_year", "notices_by_month", "notices_by_type"], ...),
        year=(Literal[tuple(["all", *data["years"]])], ...),
        type=(Literal[tuple(["all", *data["types"]])], ...),
    )


def limited():
    s, now = shared(), time.time()
    if s["day"] != date.today():
        s.update(day=date.today(), used=0)
    recent = [t for t in st.session_state.get("asked", []) if now - t < WINDOW]
    if len(recent) >= PER_VISITOR:
        return "You have asked several questions already. Please try again in ten minutes."
    if s["used"] >= int(setting("ASK_DAILY_LIMIT", 200)):
        return "The assistant has reached its limit for today. Please try again tomorrow, or call the office."
    st.session_state.asked = [*recent, now]
    s["used"] += 1


def answer(question):
    """Return (status, data), the same replies as ask.mjs."""
    s = shared()
    question = question.strip() if isinstance(question, str) else ""
    if not question or len(question) > MAX_QUESTION:
        return 400, {"error": f"Please ask a question of up to {MAX_QUESTION} characters."}
    if not s["client"]:
        return 503, {"error": OFFLINE}
    if stop := limited():
        return 429, {"error": stop}
    try:
        r = s["client"].beta.messages.parse(
            model="claude-opus-5-6",
            max_tokens=4000,
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            system=[{"type": "text", "text": data["system"], "cache_control": {"type": "ephemeral"}}],
            output_config={"effort": "low"},
            output_format=reply_format(),
            messages=[{"role": "user", "content": question}],
        )
        print("ask", r.stop_reason, r.usage.input_tokens, r.usage.cache_read_input_tokens, r.usage.output_tokens, flush=True)
        if r.stop_reason == "refusal":
            return 200, {"answer": "I can only help with questions about PUSAT programs, courses, admissions and notices.", "view": "none", "year": "all", "type": "all"}
        if r.stop_reason != "end_turn" or r.parsed_output is None:
            raise ValueError(f"no usable reply: {r.stop_reason}")
        return 200, r.parsed_output.model_dump()
    except (anthropic.AuthenticationError, anthropic.PermissionDeniedError):
        s["client"] = None
        print("ask: Claude rejected the API key. Fix it in the app's secrets and reboot the app.")
        return 503, {"error": OFFLINE}
    except anthropic.RateLimitError:
        return 503, {"error": "The assistant is busy. Please try again in a minute."}
    except (anthropic.APIError, ValueError) as e:
        print("ask failed:", type(e).__name__, getattr(e, "status_code", ""))
        return 502, {"error": "The assistant could not answer just now. Please try again."}


asked = site(ready=shared()["client"] is not None, reply=st.session_state.get("reply"), key="site", default=None)
if asked and asked["id"] != (st.session_state.get("reply") or {}).get("id"):
    status, body = answer(asked.get("question"))
    st.session_state.reply = {"id": asked["id"], "status": status, "data": body}
    st.rerun()
