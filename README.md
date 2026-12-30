# PUSAT website

Static website for Purbanchal University School of Science and Technology, planned for new1.pusat.edu.np. It needs Node 20.12 or later. The pages have no dependencies; the AI assistant uses the packages in `package.json`.

    npm install        # once, for the assistant
    node build.mjs     # writes dist/
    node serve.mjs     # preview at http://localhost:8190

## Updating content

| To change | Edit |
|---|---|
| Contacts, director, intake banner | `content/site.json` |
| Programs, seats, eligibility | `content/programs.json` |
| Notices and results | `content/notices.json`, with files in `static/docs/` |
| Course lists and syllabus files | `content/syllabus.json`, with files in `static/docs/syllabus/` |
| Page text and layout | `build.mjs`, `static/style.css` |

Run `node build.mjs` after each change. When an intake opens, set `intake.open` to `true` and update its text.

## Staff page for notices

Staff add, edit and remove notices at `/admin/`, and the site rebuilds itself after each change. It needs `node serve.mjs` running.

- Set the password with `node set-password.mjs`, then restart the server. Run it again to change the password.
- Everyone shares one password. Sign-in lasts 8 hours, and five wrong passwords block that address for 15 minutes.
- Attachments can be PDF, JPG or PNG, 20 MB in total. Files from removed notices move to `removed/`, which is not public. Delete them from there when no longer needed.
- Changes are written to `content/notices.json` and `static/docs/` on the server. Back up both, and do not overwrite them when uploading a new version of the site.

## Chat button

The "Ask PUSAT" button on every page (`static/chat.js`) answers from the site's own content. It matches words, so it needs no AI, key or payment, and typed questions stay in the visitor's browser.

- Programs, courses, notices and contacts come from `content/*.json`, so answers follow the site when those change.
- Other answers, such as scholarships and documents, are in `content/chat.json`. Update them when the matching page text in `build.mjs` changes. The entrance form fee is `formFee` in `build.mjs`.
- If nothing matches, it gives the office's phone number.
- It draws bar charts of seats (by program or level) and notices (by month, year or type), counted from the same data.
- **Speak**: press once and keep talking in English, Nepali or Hindi, even mixed. **Or only** English, नेपाली or हिन्दी listens for that language alone, which is more exact. The site listens, answers aloud, then listens again until **End voice**, or about three minutes in which nobody speaks. It uses the browser's free speech service, which may send the sound to the browser's maker. It works in Chrome, Edge and Safari, and is hidden in browsers without it, such as Firefox. After changing how questions are understood, run `node tests/heard.mjs`: it replays what Chrome really wrote down from recorded voices. The answer is in the language of the question; eligibility rules, course names and notice titles stay in English.

## Insights and the AI assistant

The Insights page helps a visitor choose a program: what they can apply for, two programs side by side, and the months when entrance notices and results came out. All of it is worked out from `content/*.json`, so a new notice updates the calendar by itself if its title names a program, such as "MCA Entrance Result". Seat and notice charts follow. Its question box uses Claude (`ask.mjs`).

- Claude writes the sentence and picks a chart. The page draws the chart from the data, so chart numbers never come from the model.
- To connect it, copy `.env.example` to `.env`, add an API key from https://platform.claude.com, and restart `node serve.mjs`. For local work, `ant auth login` also works, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
- Without a key the question box is switched off and the charts still work.
- Limits: 300 characters a question, 8 questions per visitor in 10 minutes, and `ASK_DAILY_LIMIT` a day in total. Counts reset when the server restarts. Set a spend limit in the Claude Console too.
- The server log records token counts, not questions. Questions go to Anthropic, and Claude Opus 5.6 requires 30-day data retention.
- If Claude declines a question, Anthropic may retry it on another Claude model (`fallbacks` in `ask.mjs`).
- Restart the server after changing content, so the assistant sees it.

## Deploying on Streamlit

`streamlit_app.py` shows the same pages full screen and answers the question box in Python. The pages it shows are in `streamlit_site/`, which is committed because Streamlit's servers do not run Node.

1. Sign in at https://share.streamlit.io with the GitHub account that owns the repository, and choose **Create app**.
2. Repository `rajaramayan/collegewesite`, branch `main`, main file `streamlit_app.py`. Choose an address ending in `.streamlit.app`, then **Deploy**.
3. For the assistant, open the app's **Settings, Secrets** and add these lines. Never commit the key.

       ANTHROPIC_API_KEY = "your key"
       ASK_DAILY_LIMIT = 200

After changing content, run `npm run streamlit`, then commit and push. Streamlit picks up the push by itself.

- Notices are added on the live site, see below. The `/admin/` staff page works only with `node serve.mjs`.
- To try it locally: `pip install -r requirements.txt`, then `streamlit run streamlit_app.py`.

### Staff page on Streamlit

Open the app's address with `?page=staff` at the end. Staff can add, edit and remove notices and attach PDF, JPG or PNG files, 20 MB in total.

Each change is saved as a commit to the GitHub repository, because files saved on Streamlit are lost when it restarts. The `Build site` job in GitHub Actions then rebuilds `streamlit_site/`, and Streamlit updates in about three minutes.

To set it up:

1. On GitHub, open **Settings, Developer settings, Personal access tokens, Fine-grained tokens** and choose **Generate new token**. Under **Repository access** select only `collegewesite`. Under **Permissions**, give **Contents** the access **Read and write**. Note the expiry date: publishing stops then, until a new token is added.
2. In the Streamlit app's **Settings, Secrets**, add these lines. Never commit them.

       STAFF_PASSWORD = "a long password, at least 12 characters"
       GITHUB_TOKEN = "github_pat_..."

- Everyone shares one password. Ten wrong passwords in 15 minutes block sign-in for everyone until the 15 minutes pass.
- The repository is public, so attached files stay in its history even after a notice is removed. Do not attach anything that may need to be withdrawn.
- If a notice does not appear, look at the repository's **Actions** tab for a failed `Build site` job.
- Run `git pull` on your computer before editing, so you have the notices staff added.

## Going live

1. Get the school's approval, and have the college's hosting manager create new1.pusat.edu.np.
2. Have the office check the items below.
3. Set `"preview": false` in `content/site.json`. This removes the preview bar and lets search engines index the site.
4. Build, then upload everything in `dist/`, including `.htaccess`, to the web root. Turn on HTTPS at the host.
5. For the assistant, the host must run Node. Run `node serve.mjs` as the Node app, with the key in the host's environment settings, never inside `dist/`. Set `TRUST_PROXY=1` if the host's proxy sets `X-Forwarded-For`. On a host without Node, the site works with the question box off.

## Where the content came from (December 2026)

| Content | Source |
|---|---|
| Eligibility, notice list, photos, logo | pusat.edu.np public WordPress API |
| Address, phones, email, director, 2083 fees and dates | PUSAT notice dated 2083/03, `static/docs/entrance-notice-2083.jpg` |
| Scholarship share | Faculty notice, 2082/05/10 |
| MCA and MIT first-semester fee | PUSAT notice, 2082/01/19 |
| Course lists and files: BCA, BIT, MCA, PGDCA, B.Tech AI years 1 and 4, PGD-AI, PGD-CS | Finalized syllabus files supplied by the site owner (2021 to 2026) |
| Course lists: MIT, B.Tech AI years 2 and 3 | Scans of the signed syllabus. The scans carry signatures, so they are not on the site |
| Lab, library and project photos, facilities, careers, robotics results, alumni quotes | PUSAT prospectus, October 2025 |
| Seats | pufost.edu.np/college |
| Program lengths, BCA as first program | collegenp.com, Purbanchal University faculty page |
| Founding year, facilities, office hours | Search-engine excerpts of the old site |

## Check with the office

- MIT seats: the faculty says 30, the university page says 33.
- Founding year: the school says 1999, collegenp.com says 1994.
- Office hours.
- Director: the October 2025 prospectus names Naresh Kumar Shah, the later website names Dr. Gopal Prasad Sharma. The site uses the later one.
- Syllabus versions. The BCA, MCA and PGDCA files predate the BCA-IT, MCA-IT and PGDCA-IT names.
- Course files still needed for MIT and B.Tech AI years 2 and 3.
- Permission from the people in the photos and the two graduates quoted.
- The building photos show a School of Engineering and Technology sign.
- 39 of the 56 notices have no file attached. Files for six others still load from pusat.edu.np, so copy them over before that site is retired.
