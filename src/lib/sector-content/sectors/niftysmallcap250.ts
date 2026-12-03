// niftysmallcap250: binds the Nifty Smallcap 250 index (../indices/niftysmallcap250.ts) to the shared helpers, like ./nifty50.ts.
import { defineNiftySmallcap250 } from "../indices/niftysmallcap250";
import { ASOF, co } from "./shared";

export default defineNiftySmallcap250({ co, ASOF });
