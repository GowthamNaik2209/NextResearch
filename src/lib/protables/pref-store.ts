// Pro tables: the visitor's chip set and sort, one set for every industry. Always kept in the browser
// (localStorage "nr-pro-table"); for a signed-in visitor also in the account: one GET per page load,
// then a PUT 800 ms after each change. On sign-in the account's set wins; with none saved yet the
// browser's set is saved to it (planAccountSync). A failed read of the account keeps the browser copy
// and saves nothing on this page, so it can't write an older set over the account's. A failed save (the saved-set table not there yet, a
// blip) changes nothing on screen: the browser copy stays. Module-level state so every user of the
// hook on the page shares one set.
import { useSyncExternalStore } from "react";
import { DEFAULT_PREF, parsePref, type ProPref } from "./state";
import { planAccountSync, type AccountAnswer } from "./pref-sync";

const KEY = "nr-pro-table";
const PUT_DELAY_MS = 800;

let current: ProPref | null = null;
let signedIn = false;
let asked = false;
let answered = false;
// Changed on this page before the account answered: the newer set is saved rather than replaced.
let changedEarly = false;
let putTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

/** The browser's saved set, or null when there is none (or storage is blocked). */
function readLocal(): ProPref | null {
  try {
    const s = window.localStorage.getItem(KEY);
    return s ? parsePref(JSON.parse(s)) : null;
  } catch {
    return null;
  }
}

function writeLocal(p: ProPref) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}

function put(p: ProPref) {
  clearTimeout(putTimer);
  putTimer = setTimeout(() => {
    fetch("/api/pro-tables/pref", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pref: p }) })
      .then((r) => {
        if (r.status === 401) signedIn = false;
      })
      .catch(() => {});
  }, PUT_DELAY_MS);
}

function show(p: ProPref) {
  current = p;
  listeners.forEach((n) => n());
}

function askAccount() {
  if (asked) return;
  asked = true;
  fetch("/api/pro-tables/pref")
    .then((r) => (r.ok ? (r.json() as Promise<AccountAnswer>) : null))
    .then((d) => {
      answered = true;
      // A failed read, signed out or no answer: the browser copy stays and nothing is saved this page.
      const plan = planAccountSync(d, readLocal(), changedEarly ? current : null);
      signedIn = plan.sync;
      if (plan.show && plan.show !== current) {
        writeLocal(plan.show);
        show(plan.show);
      }
      if (plan.put) put(plan.put);
    })
    .catch(() => {
      answered = true;
    });
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  askAccount();
  return () => {
    listeners.delete(onChange);
  };
}

function snapshot(): ProPref {
  if (!current) current = readLocal() ?? DEFAULT_PREF;
  return current;
}

const serverSnapshot = () => DEFAULT_PREF;

/** Replaces the set (always a new object from the state functions: the old one is never changed). */
function setPref(p: ProPref) {
  if (p === current) return;
  if (!answered) changedEarly = true;
  writeLocal(p);
  show(p);
  if (signedIn) put(p);
}

/** The visitor's set and the way to change it. The server render (and the first paint) uses the default set. */
export function useProPref(): [ProPref, (p: ProPref) => void] {
  const pref = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return [pref, setPref];
}
