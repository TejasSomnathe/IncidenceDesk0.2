# AI Usage Log

Use this table to record the AI tools you actually used while working on IncidentDesk Pro. Add a row only for a real activity. Do not add rows for things that did not happen.

**Rules for this log**

- Name the tool honestly. If an AI tool was not used, do not list it.
- Describe what you asked, not what you wish you had asked.
- Under "What I independently verified", write what you checked yourself: a command you ran, a file you read, a test you watched fail and then pass, or a behaviour you tried in the browser.
- Under "Actual outcome", write what really happened, including any problems you had to fix.

| AI tool | Task | What was requested | What I independently verified | Actual outcome |
|---|---|---|---|---|
|  |  |  |  |  |

## Example of the level of detail expected

| AI tool | Task | What was requested | What I independently verified | Actual outcome |
|---|---|---|---|---|
| Buffy (Freebuff coding agent) | Backend test suite | Generate Jest + Supertest tests for the incident lifecycle and SLA rules | Ran `npm test -- --runInBand` in `server/` and read the output; checked that invalid transitions return 400 and that closed incidents return 409 | 91 tests passed across 6 suites after fixing two test date mistakes that my first draft had |
