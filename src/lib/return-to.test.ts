import { test } from "node:test";
import assert from "node:assert/strict";
import { openedByMap } from "./return-to";

test("openedByMap: only a view the 3D map opened (from=map)", () => {
  assert.equal(openedByMap("/sector/railways?view=pro&sector=railways&layer=rolling_stock&from=map"), true);
  assert.equal(openedByMap("/sector/railways?view=pro&sector=power&from=map#x"), true);
  assert.equal(openedByMap("/sector/railways?view=pro&sector=railways"), false);
  assert.equal(openedByMap("/docs?view=reports&from=mapx"), false);
  assert.equal(openedByMap("/"), false);
});
