// nifty500: binds the Nifty 500 index (../indices/nifty500.ts) to the shared helpers, like ./nifty50.ts.
import { defineNifty500 } from "../indices/nifty500";
import { ASOF, co } from "./shared";

export default defineNifty500({ co, ASOF });
