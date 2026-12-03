// Each broad index's changes to the shared scenarios (./scenarios.ts IndexTweaks): a replacement
// story, or impact fields by scenario and zone. Kept out of indices/<slug>.ts so the browser's
// scenario code never pulls in a sector definition.
import type { IndexTweaks } from "./scenarios";

export const NIFTY500_TWEAKS: IndexTweaks = {};
export const NIFTYMIDCAP150_TWEAKS: IndexTweaks = {};
export const NIFTYSMALLCAP250_TWEAKS: IndexTweaks = {};
