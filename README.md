# AfterShift
An incident handoff workspace for on-call teams. Watch [the narrated walkthrough](static/AfterShift.mp4) or the [short incident demo](demo.mp4).

## Submission pitch
The most useful handoff during an outage may be a warning about a fix that failed ten minutes ago. AfterShift records the evidence, flags duplicate actions and lets the next shift document a deliberate retry. If a retry works, the agent calls out the conflicting results. Once an engineer resolves an incident, a later incident on the same service can recall that resolution with its source.

## Start with Python 3.12
```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app:app --port 3000
```
Open http://localhost:3000. Choose **Try the workspace** for a private sample session. Demo sessions expire after 24 hours, and signing out ends access. Demo data stays on the server until removed by the operator. Demo mode does not call external services.

## Team walkthrough
1. Sign up with your name, email, a unique password of 12 or more characters and a workspace name. Choose **Include sample incidents** to follow this walkthrough. Save the one-time recovery code privately. Email ownership is not verified and no email will be sent.
2. Open **Team & account** using the top-right avatar. Create an invitation code and share it privately. The recipient signs up in a separate browser using **Join with invitation**. A code expires after 24 hours or one use. Generating another code revokes the previous one. An account belongs to one team.
3. In INC-1042 review the historical citation, return to Overview and hand off to your teammate. Their inbox shows changes within about 15 seconds when the page is visible. They can also refresh manually. Opening the inbox marks listed changes as seen on that browser.
4. Log “Restart API pods” as Failed. Inspect the earlier failure and cancel. A deliberate retry with Helped triggers a conflict.
5. Log a different action as Resolved. Create another checkout-api incident and inspect the past resolution. Use Export for a plain-text brief and complete timeline.
6. Owners can disable or restore members. Disabled members lose sessions. Manually reassign their incidents. Changing a password ends other sessions. Recovery replaces the code and ends all existing sessions.

## Storage and deployment
Use fictional data. The private Cloud preview is for the environment owner. Run the server locally for two separate test browsers. Before opening to other people use HTTPS, set SHIFT_SECURE=1, and configure appropriate proxy trust, abuse prevention, backups and retention. Sessions use HttpOnly SameSite cookies and server-side token digests. Passwords use scrypt. The app has basic attempt limits and requires a custom header on writes. It has not undergone a production security audit.

SHIFT_DATA defaults to data/ and holds accounts.db and per-team SQLite databases. Keep this directory private and persistent. The old unsigned shift.db remains separate and is never assigned automatically to a new account. Registration is open to anyone who can reach the site. There is no outbound mail, email verification or administrator-assisted recovery. Never reuse a password here.

## Architecture
```mermaid
flowchart LR
 A[Engineer browsers] --> B[FastAPI]
 B --> C[SQLite timeline and ownership]
 B --> D[Meko MCP memory_add and memory_search]
 C --> E[Rule-based shift agent]
 D --> E
 E --> A
 B --> F[Optional OpenAI diagnostic question]
```
SQLite owns current state and rejects stale edits. The agent compares normalized action words with a 60% overlap threshold, prioritizes conflicting evidence, then improvements, then the most recent recalled resolution for the service. It issues no infrastructure commands. Match quality depends on wording. Similar incidents can have different causes.

## Live integrations
Use a dedicated test datapack at https://cloud.mekodata.ai. Set secrets in the server environment and restart. In Bash use:
```sh
read -rsp 'Meko key: ' MEKO_API_KEY
export MEKO_API_KEY
read -rp 'Datapack ID: ' MEKO_DATAPACK_ID
export MEKO_DATAPACK_ID
python -m uvicorn app:app --port 3000
```
MEKO_AGENT_ID defaults to aftershift. The MCP client uses https://mcp.mekodata.ai/mcp and Bearer authentication. New timeline updates including names and notes are sent to memory_add. Seed data and initial incident creation are local. On incident load, memory_search looks for resolved events for the service. A successful empty search yields no past resolution. A failed search shows local fallback. Failed writes remain local without automatic retry. Search indexing can lag and reopening a case does not revoke old remote memories. Verify each suggestion.

For live verification create a signed-in workspace, resolve a new case with a unique fictional service and note, then open another case on that service as an invited teammate. Refresh after indexing. Confirm the Meko status, original note and source ID. The app prefixes remote records with the team ID and service. A shared datapack does not provide infrastructure-level tenant isolation. Use a dedicated deployment and datapack for sensitive boundaries. New timeline events from signed-in teams go to the configured external service. Inform members before enabling it.

Optional OPENAI_API_KEY enables an on-demand diagnostic question. Clicking it sends up to 20 recent events and the recalled resolution to OpenAI. SHIFT_MODEL defaults to gpt-4.1-mini. The app checks cited IDs against supplied evidence. It cannot verify the model's conclusions. Never enter customer information or credentials in incident text.

## Verification
Run python -m unittest test_app. Meko is mocked. The included video uses SQLite and the rule-based agent. Neither live external service has been tested. For browser tests install Playwright and Chromium, set CHROME to the executable path, create a frames directory, start a disposable instance on port 8313 with a temporary SHIFT_DATA folder and without integration keys, then run python browser_test.py. This creates two test accounts, writes fictional incidents and saves screenshots. Override BASE_URL to use another local test port.

Before entry, verify the official theme and eligibility rules, demonstrate live Meko, and publish the reviewed repository and demo under your own account.

## Voice notes and practice
The public homepage at /?home features an original landscape, a generated voice sample and a scripted walkthrough. In an incident, use Log update or Hand off shift, then Dictate note to transcribe an English note in browsers supporting SpeechRecognition. Use HTTPS or localhost and allow microphone access. Speech processing may involve the browser vendor. No audio uploads go to AfterShift. Review or edit the note before saving. Typed notes always work.

Practice lab offers three fictional exercises with feedback. Completion stays in browser storage, separate from the team timeline. Run field_browser.py against the same disposable server as browser_test.py to check the homepage, playback and exercises. The dictation test simulates the recognition result. Test actual microphone recognition on your intended device.

Newsreader and DM Sans are bundled under their licenses in static/fonts. The homepage voice and landscape were generated using Sound and ImageGen. The original video covers the core incident workflow.

## Narrated tour and motion
Choose Watch demo below the homepage audio sample to see the 91-second walkthrough. The video includes generated narration and open captions. AfterShift.srt contains a separate text track. The tour uses fictional demo data. The paper plane uses perspective projection and depth sorting. The brief and practice markers use CSS 3D transforms. Enabling reduced motion disables scroll-driven movement.
