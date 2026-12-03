// niftymidcap150: binds the Nifty Midcap 150 index (../indices/niftymidcap150.ts) to the shared helpers, like ./nifty50.ts.
import { defineNiftyMidcap150 } from "../indices/niftymidcap150";
import { ASOF, co } from "./shared";

export default defineNiftyMidcap150({ co, ASOF });
