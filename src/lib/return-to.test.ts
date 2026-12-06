import { test } from "node:test";
import assert from "node:assert/strict";
import { withoutView } from "./return-to";

test("withoutView drops a full-screen view's params and keeps the rest", () => {
  assert.equal(withoutView("/sector/railways?view=pro&sector=railways&layer=rolling_stock"), "/sector/railways");
  assert.equal(withoutView("/sector/railways?view=heatmap&sector=power&pick=1&x=1#companies"), "/sector/railways?x=1#companies");
  assert.equal(withoutView("/sector/railways#companies"), "/sector/railways#companies");
  assert.equal(withoutView("/"), "/");
});
