import { expect, test } from "bun:test";
import { buildReflectionEditForm, parseReflectionForm, parseReflections } from "./cas.ts";

const page = `
<div class='evidence f-tile f-tile--inline journal-evidence unpinned-item' id='evidence_11'>
<p class='text-truncate color-secondary'>Thu, Dec 3, 2026</p>
<ul class='dropdown-menu'><li>Edit</li></ul>
<div class='body'><p>Going through my photos &amp; notes.</p></div>
</div>
<div class='evidence f-tile f-tile--inline album-evidence unpinned-item' id='evidence_12'>
<p class='text-truncate color-secondary'>Fri, Dec 4, 2026</p>
<ul class='dropdown-menu'><li>Edit</li></ul>
<div class='body'><div class='album'><div class='photo' data-url='a'></div><div class='photo' data-url='b'></div></div></div>
</div>`;

test("reflections read id, kind, date, photo count and text", () => {
  const [journal, album] = parseReflections(page);
  expect(journal).toEqual({ id: "11", kind: "journal", date: "Thu, Dec 3, 2026", photos: 0, text: "Going through my photos & notes." });
  expect(album.kind).toBe("album");
  expect(album.photos).toBe(2);
});

test("editing keeps the ticked outcomes and only the ticked ones", () => {
  const form = `<form class="edit_evidence">
<textarea name="evidence[body]">&lt;p&gt;old&lt;/p&gt;</textarea>
<input type="hidden" name="evidence[learning_outcome_ids][]" value="" />
<input type="checkbox" value="7" checked="checked" name="evidence[learning_outcome_ids][]" />
<input type="checkbox" value="8" name="evidence[learning_outcome_ids][]" /></form>`;
  const current = parseReflectionForm(form);
  expect(current).toEqual({ body: "<p>old</p>", outcomeIds: ["7"] });

  const posted = buildReflectionEditForm("<p>new</p>", current.outcomeIds, "tok");
  expect(posted.get("_method")).toBe("patch");
  expect(posted.getAll("evidence[learning_outcome_ids][]")).toEqual(["", "7"]);
});

test("an album has no edit form, so editing one fails loudly", () => {
  expect(() => parseReflectionForm("<html></html>")).toThrow("Only journal");
});

test("reflections walk every page, and stop when a page repeats", async () => {
  const entry = (id: string) =>
    `<div class='evidence f-tile journal-evidence' id='evidence_${id}'><ul></ul><div class='body'>x</div></div>`;
  const pages: Record<string, string> = {
    "/student/ib/activity/cas/9/reflections": entry("1") + entry("2"),
    "/student/ib/activity/cas/9/reflections/page/2": entry("3"),
    // ManageBac sends page one back for a page past the end.
    "/student/ib/activity/cas/9/reflections/page/3": entry("1") + entry("2"),
  };
  const { listReflections } = await import("./cas.ts");
  const all = await listReflections("9", async (path) => pages[path]);
  expect(all.map((r) => r.id)).toEqual(["1", "2", "3"]);
});
