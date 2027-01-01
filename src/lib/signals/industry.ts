// Which industry baskets the Strategy tester runs on.
import { isBroadIndex, type IndustryBasket } from "@/lib/baskets/industry";

/**
 * An industry basket signals can run on: two stocks or more, and not a broad index. The Nifty 500,
 * Midcap 150 and Smallcap 250 (150 to 500 stocks) are left out: a cold backtest of that many can't
 * finish inside the route's time, and the alerts cron shares one deadline. Every industry (the
 * largest, banks, has about 100) and the Nifty 50 stay. (A size cap at a saved basket's 75 would
 * have dropped banks, real estate, autos and consumer brands.)
 */
export const signalIndustry = (b: Pick<IndustryBasket, "slug" | "stocks">): boolean => b.stocks.length > 1 && !isBroadIndex(b.slug);
