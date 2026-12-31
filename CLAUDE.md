# Throwback TD

Football game with a general manager mode. Plain HTML, CSS and JavaScript, no build step. Live: https://throwback-td-five.vercel.app

## How the pieces fit

- GitHub: `ksrini34-ctrl/throwback-TD`, a public repo. `main` is the live site, `next-update` is the next version. Work on `next-update`, or on a branch from it.
- Vercel (team `ksrini`, project `throwback-td`): every push to `main` goes live in under a minute. A push to `next-update` updates https://throwback-td-git-next-update-ksrini.vercel.app/ only.
- Supabase (project `vyihngynahqdhxkbnnsh`): accounts, cloud saves, online leagues. The live site and the test link share this one database, so every SQL change is a live change.

## Rules

- Push to `main` only after KS says this update can go out. Each go-ahead covers that update only.
- Run SQL that changes the database only as part of a release KS approved.
- Players' saves must keep working, and playing alone must not need an account.
- One simple check per change, unless KS asks for more.
- No secrets in the repo. `js/cloud-config.js` holds only the public address and publishable key. Never add a `service_role` key.

## Where things are

- `index.html` loads everything in `js/` and `css/`. `api/league.js` runs on Vercel, called every minute by the Supabase clock. It loads the scripts from `index.html`, so a new script must also load without a page.
- `supabase/*.sql`: `schema.sql` is the base with `league_up`, the others add features.
- `tests/`: `*.cjs` run with Node, `*-browser.cjs` need Playwright. The header of each says how.
- `README.md`: what changed in each version, with files and tests. Look there first for how a feature works.
- `notes/`, if it is there: project notes by subject, only on this computer, not in Git. Start with `notes/MEMORY.md`.

## Release

1. Bump the version: search the old number in `index.html`, `js/` and `tests/patch232.cjs`, plus the cache `NAME` in `sw.js`, and `league_up` in `supabase/schema.sql` if online rules change. Add a section to `README.md`.
2. Run `tests/release-browser.cjs`, and `tests/olup-browser.cjs` if online leagues change.
3. After KS's go-ahead, push to `main` and check that the live link serves the new version.
4. Then run the new SQL, if any, and open an online league on the live link.

## Tools

- `code-review-graph` (MCP): find callers and what a change touches before you read whole files. Run `uvx code-review-graph build` once in a new clone and `uvx code-review-graph update` after edits.
- `rtk`: shortens command output, if installed. `rtk bypass <command>` shows the full output.
