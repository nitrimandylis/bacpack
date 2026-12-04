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
