// Shared by the industry page (a Server Component) and its button row (IndustryActions, a Client
// Component), so it lives outside both.

/** One look for every button in the row (the shared `btn`): small on phones, the usual size from tablet
 * up. The primary one is the row's filled button; `on` marks a toggle that is switched on. */
export function actionClass(primary: boolean, on = false) {
  return (
    "btn min-h-9 min-w-0 whitespace-nowrap px-3 text-center text-[13px] sm:min-h-10 sm:px-3.5 sm:text-sm lg:flex-none lg:px-3 xl:px-4 " +
    (primary ? "btn-solid" : on ? "border-ink bg-panel font-semibold" : "")
  );
}
