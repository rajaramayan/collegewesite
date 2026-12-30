"""Staff page (?page=staff): add, edit and remove notices.

Files saved on Streamlit's servers are lost on restart, so each change is one commit to the GitHub
repository. .github/workflows/build-site.yml then rebuilds the pages and Streamlit shows them.
"""
import base64
import hmac
import json
import os
import re
import secrets
import time
from datetime import date
from pathlib import Path

import requests
import streamlit as st

ROOT = Path(__file__).parent
API = os.environ.get("GITHUB_API_URL", "https://api.github.com")
LIST = "content/notices.json"
TYPES = ["Result", "Entrance", "Admission", "Exam routine", "News"]
MAX_UPLOAD, MAX_FILES = 20 * 1024 * 1024, 10
MIN_PASSWORD, HOURS_8, LOCK, TRIES = 12, 8 * 3600, 15 * 60, 10


class Problem(Exception):
    """A message to show to staff."""


class Repo:
    """The few GitHub calls needed to read the notices and commit a change."""

    def __init__(self, token, name, branch="main"):
        self.base, self.branch = f"{API}/repos/{name}", branch
        self.http = requests.Session()
        self.http.headers.update({"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"})

    def call(self, method, path, **kw):
        try:
            r = self.http.request(method, f"{self.base}/{path}", timeout=60, **kw)
        except requests.RequestException as e:
            print("staff: GitHub not reached:", type(e).__name__, flush=True)
            raise Problem("GitHub could not be reached. Check the notice list before trying again.") from None
        if r.ok:
            return r
        print("staff: GitHub", method, path.split("?")[0], r.status_code, flush=True)
        if r.status_code in (401, 403, 404):
            raise Problem("GitHub refused the change. Check that GITHUB_TOKEN in the app's secrets is current and can write to the repository's contents.")
        if r.status_code in (409, 422) and method == "PATCH":
            raise Problem("The site was changed at the same moment. Please try again.")
        raise Problem("GitHub could not save the change. Please try again in a minute.")

    def head(self):
        return self.call("GET", f"git/ref/heads/{self.branch}").json()["object"]["sha"]

    def notices(self, ref):
        return json.loads(self.call("GET", f"contents/{LIST}?ref={ref}", headers={"Accept": "application/vnd.github.raw+json"}).content)

    def commit(self, parent, message, files):
        """files maps a path to its bytes, or to None to delete it."""
        tree = []
        for path, data in files.items():
            sha = data and self.call("POST", "git/blobs", json={"content": base64.b64encode(data).decode(), "encoding": "base64"}).json()["sha"]
            tree.append({"path": path, "mode": "100644", "type": "blob", "sha": sha})
        base = self.call("GET", f"git/commits/{parent}").json()["tree"]["sha"]
        new = self.call("POST", "git/trees", json={"base_tree": base, "tree": tree}).json()["sha"]
        who = {"name": "PUSAT staff page", "email": "staff-page@example.invalid"}  # keeps the token owner's email out of the public history
        sha = self.call("POST", "git/commits", json={"message": message, "tree": new, "parents": [parent], "author": who, "committer": who}).json()["sha"]
        self.call("PATCH", f"git/refs/heads/{self.branch}", json={"sha": sha, "force": False})


def kind(data):
    """The file type, from its own first bytes."""
    for start, ext in ((b"%PDF-", "pdf"), (b"\xff\xd8\xff", "jpg"), (b"\x89PNG\r\n\x1a\n", "png")):
        if data.startswith(start):
            return ext


def unused(files, notices):
    """Repository paths of removed files that no other notice or page names."""
    pages = json.dumps(notices) + "".join((ROOT / f).read_text(encoding="utf-8") for f in ("content/site.json", "content/programs.json", "build.mjs"))
    return [f"static{f}" for f in files if re.fullmatch(r"/docs/[\w.-]+", f) and f not in pages]


def save(repo, old, title, day, type_, keep, uploads):
    """Add a notice, or replace `old`. uploads is a list of (name, bytes)."""
    title = " ".join(title.split())
    if not title or len(title) > 200:
        raise Problem("Enter a title of up to 200 characters.")
    if not isinstance(day, date) or type_ not in TYPES:
        raise Problem("Choose a date and a type.")
    if len(keep) + len(uploads) > MAX_FILES:
        raise Problem(f"A notice can have up to {MAX_FILES} files.")
    if sum(len(b) for _, b in uploads) > MAX_UPLOAD:
        raise Problem("Those files are too large. The limit is 20 MB in total.")
    changes, added = {}, []
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:50].rstrip("-") or "notice"
    for name, data in uploads:
        ext = kind(data)
        if not ext:
            raise Problem(f'"{name[:80]}" is not a PDF, JPG or PNG file.')
        file = f"/docs/{day}-{slug}-{secrets.token_hex(3)}.{ext}"
        added.append(file)
        changes[f"static{file}"] = data
    head = repo.head()
    notices = repo.notices(head)
    new = {"date": str(day), "type": type_, "title": title, "files": [*keep, *added]}
    if old:
        if old not in notices:
            raise Problem("Someone else changed that notice. Reload the list and try again.")
        notices[notices.index(old)] = new
        changes.update(dict.fromkeys(unused([f for f in old["files"] if f not in keep], notices)))
    else:
        notices.insert(0, new)
    changes[LIST] = dump(notices)
    repo.commit(head, f"{'Edit' if old else 'Add'} notice: {title}", changes)


def remove(repo, old):
    head = repo.head()
    notices = repo.notices(head)
    if old not in notices:
        raise Problem("That notice has already changed. Reload the list and try again.")
    notices.remove(old)
    repo.commit(head, f"Remove notice: {old['title']}", {**dict.fromkeys(unused(old["files"], notices)), LIST: dump(notices)})


def dump(notices):
    return json.dumps(notices, ensure_ascii=False, indent=1).encode()


@st.cache_resource
def attempts():
    return []


def sign_in(password):
    """Counts wrong passwords for all visitors together, since anyone can open a new session."""
    if st.session_state.get("staff_until", 0) > time.time():
        return True
    with st.form("login"):
        st.title("Staff sign in")
        typed = st.text_input("Password", type="password", autocomplete="current-password")
        if st.form_submit_button("Sign in", type="primary"):
            tries, now = attempts(), time.time()
            tries[:] = [t for t in tries if now - t < LOCK]
            if len(tries) >= TRIES:
                st.error("Too many wrong passwords. Try again in 15 minutes.")
            else:
                tries.append(now)  # counted first, so parallel guesses do not slip through
                if hmac.compare_digest(typed.encode(), password.encode()):
                    tries.remove(now)
                    st.session_state.staff_until = now + HOURS_8
                    st.rerun()
                st.error("That password is not right.")
    return False


def form(repo, old=None):
    """The add form, or the edit form for `old`."""
    n = st.session_state.setdefault("form_no", 0)  # a new number gives an empty form after each change
    key = f"{n}-{json.dumps(old)}"
    title = st.text_input("Title", old["title"] if old else "", max_chars=200, key="title" + key)
    a, b = st.columns(2)
    day = a.date_input("Date (A.D.)", date.fromisoformat(old["date"]) if old else "today", min_value=date(2000, 1, 1), max_value=date(2099, 12, 31), key="date" + key)
    type_ = b.selectbox("Type", TYPES, TYPES.index(old["type"]) if old else None, placeholder="Choose", key="type" + key)
    keep = [f for f in old["files"] if st.checkbox(f"Keep {f.rsplit('/', 1)[-1]}", True, key=f + key)] if old else []
    uploads = st.file_uploader("Attach files (PDF, JPG or PNG, 20 MB in total)", ["pdf", "jpg", "jpeg", "png"], accept_multiple_files=True, key="files" + key)
    ok = not uploads or st.checkbox(
        "The school has approved making these files public, including any student names. I understand that copies stay in the public GitHub history even if the notice is removed later.", key="ok" + key)
    if st.button("Save changes" if old else "Publish notice", type="primary", key="save" + key):
        if not ok:
            raise Problem("Tick the box to confirm that these files may be public.")
        with st.spinner("Publishing"):
            save(repo, old, title, day, type_, keep, [(u.name, u.getvalue()) for u in uploads])
        done("Changes saved." if old else "Notice published.")


def done(text):
    st.session_state.form_no += 1
    st.session_state.notice_done = text + " It appears on the site in about three minutes."
    st.rerun()


def show(password, token, name, live):
    """Draw the page. `live` is the list of notices the public pages show now."""
    if len(password) < MIN_PASSWORD or not token:
        st.title("Staff page is not set up")
        st.write(f"In the app's **Settings, Secrets**, add `STAFF_PASSWORD` (at least {MIN_PASSWORD} characters) and `GITHUB_TOKEN`. The README explains how to make the token.")
        return
    if not sign_in(password):
        return
    left, right = st.columns([4, 1], vertical_alignment="bottom")
    left.title("PUSAT notices")
    if right.button("Sign out"):
        st.session_state.clear()
        st.rerun()
    view = st.radio("Task", ["Add a notice", "Edit or remove"], horizontal=True, label_visibility="collapsed", key="view")
    if text := st.session_state.pop("notice_done", None):
        st.success(text)
    repo = Repo(token, name)
    try:
        if view == "Add a notice":
            form(repo)
            return
        notices = sorted(repo.notices(repo.head()), key=lambda n: n["date"], reverse=True)
        if any(n not in live for n in notices) or any(n not in notices for n in live):
            st.info("The latest changes are not on the public pages yet. Reload this page in a few minutes to check again.")
        old = st.selectbox("Notice", notices, None, format_func=lambda n: f"{n['date']}  {n['title']} ({n['type']})", placeholder="Search by title or date", key=f"pick{st.session_state.get('form_no', 0)}")
        if old:
            form(repo, old)
            st.divider()
            if st.checkbox("I want to remove this notice", key="sure" + json.dumps(old)) and st.button("Remove notice"):
                remove(repo, old)
                done("Notice removed.")
    except Problem as e:
        st.error(str(e))
