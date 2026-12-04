# bacpack

## What it is

A CLI over ManageBac for students. It answers "what's due" and "what does this task actually ask", downloads a class's files, logs CAS
experiences and reflections, and writes Learner Portfolio entries, over an ordinary student login.
The official ManageBac+ API is administrator-only, so there is no supported route for a student.

Reads are live. Nothing is mirrored locally, so nothing can go stale. The exceptions are
`class files --download` and `task --download`, which save files to a directory you name, because a PDF you cannot
open offline is not much of a read. `--match` narrows it to one folder or one handout, since a
whole class runs to hundreds of megabytes.

## Why it exists

Four facts about ManageBac make a naive scraper quietly wrong rather than loudly broken:

1. Requests without an **`Accept: text/html`** header get 422 about half the time. It reads
   like rate limiting, or like the session cookie rotating, and is neither. ManageBac does hand
   back a different cookie, but adopting it is what actually breaks the session.
2. Deadlines are printed **without a year**.
3. Teachers **post the same deadline twice**, with different ids and slightly different titles.
4. A session **dies after about a fortnight**, not the year its cookie advertises, and it arrives
   as a `302` to `/login` with an empty body. Read as a success, that empty body looks exactly
   like markup that moved. bacpack logs in again and replays the request instead.

Most of bacpack is the handling of those four, plus refusing to report an empty week when the
markup has changed underneath it.

## Principles

- **Reads are live, writes are deliberate.** Every write previews and exits; `--confirm` posts.
  The failure that matters is an agent double-posting to a permanent school record after an
  ambiguous error, not a slow command.
- **Never guess an identifier.** Classes resolve by name, learning outcomes and portfolio works are
  read from the live form. School-specific ids change every September and hardcoding them is how
  this breaks silently in the autumn.
- **Silence is a bug.** A page that parses to nothing exits non-zero. "Nothing due" and "the
  selectors rotted" must never look the same.
- **Ship no flag that does nothing.** Two options were removed after testing showed ManageBac
  accepts and then discards them. A confident preview that changes nothing is worse than a missing
  feature.
- **Zero runtime dependencies**, and no knowledge of any other system. Content arrives on flags and
  stdin, so the tool stays testable without an account anywhere else.

## Where it's headed

Nothing is committed. Candidates, roughly in order of usefulness:

- **`due --ics`**, writing a calendar file to subscribe to. The only idea here that changes *where*
  the information reaches you rather than adding a command to remember.
- **Coursework submission.** The biggest gap: deadlines say "Submit Coursework" and bacpack can
  show the button but not press it. Needs its form mapped; the multipart post already exists.
- **Uploading files** to portfolio entries, and CAS file evidence. CAS photos are done
  (`cas photos`, 2026-10-26): the reflection form is already multipart, and the same POST with
  `type=AlbumEvidence` makes an album. That made coursework submission a smaller build than it
  looked: the multipart client exists now.
- **CAS reflections can be listed, edited and deleted** (2026-12-04): `cas reflections` reads
  each entry's id and kind off the experience page, `cas edit-reflection` replaces a journal's body
  and resends its ticked outcomes, `cas delete-reflection` removes any entry. Albums have no edit
  form, so changing one means deleting it and uploading again.
- **`portfolio pdf`**, since ManageBac already renders one server-side.
- **`class_stream`**, only if it turns out to be server-rendered somewhere. It returns no items in
  the page source for any class tested.

Explicitly out of scope: **grades**. No endpoint exists for a student session, anywhere. Not
unbuilt, absent.

## Status

Every command has been exercised against a live account (`cas edit-reflection` and `cas delete-reflection` on their first real use, 2026-12-04), including the writes and a full 67-file
download. Zero runtime dependencies, 40 tests over the parts with real logic (year inference,
duplicate deadlines, label resolution across punctuation differences, the file rows, whose
JSON arrives double-escaped inside an HTML attribute, discussion posts, which sit in sibling
divs with no per-post wrapper, and the portfolio index, which is paginated and used to be read
one page deep).

## Distribution

- **On npm as `bacpack` from 0.2.0.** `npx bacpack`, `npm i -g bacpack` or `bun add -g bacpack`,
  on Node 22 or newer.
- **Node APIs only at runtime.** `node:fs`, `node:util` parseArgs and global `fetch`, `FormData`
  and `Blob`. No `Bun.*` call ships, so the one ESM file in `dist/` runs under plain Node.
- **Bun stays the toolchain.** `bun test`, `bun src/index.ts`, `bun run build` for the npm file,
  `bun run compile` for the standalone binary with man page and skill.
- **Releases go through GitHub.** Publishing a GitHub release runs
  `.github/workflows/publish.yml`, which tests, typechecks and runs `npm publish` authenticated
  by OIDC (trusted publishing), so no npm token exists anywhere. npm cannot register a trusted
  publisher for a package that has never been published, so 0.2.0 goes up by hand; every
  version after it goes through a release.
