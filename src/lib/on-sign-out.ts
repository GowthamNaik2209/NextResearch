// What a page visit keeps in the browser for the signed-in reader (their baskets, their tables), dropped
// when they log out: logging out is a client-side move, so a module's own state outlives it. A module
// that keeps something registers how to drop it; the account menu calls forgetReader (UserMenu).
const jobs = new Set<() => void>();

export function onSignOut(forget: () => void) {
  jobs.add(forget);
}

export function forgetReader() {
  for (const forget of jobs) forget();
}
