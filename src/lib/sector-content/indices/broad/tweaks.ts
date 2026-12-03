// Each broad index's changes to the shared scenarios (./scenarios.ts IndexTweaks): a replacement
// story, or impact fields by scenario and zone. Kept out of indices/<slug>.ts so the browser's
// scenario code never pulls in a sector definition.
//
// An override is for a whole industry that reads differently at this size, not for one stock
// (that is a stock note). The shared readings were calibrated on the Nifty 50's mix: its Financial
// Services are big banks and its Services hold an airline. Smaller indices' Financial Services are
// mostly non-bank, housing and microfinance lenders, small banks and market firms, and their
// Services hold logistics, shipping, outsourcing and (Midcap 150) airports and ports, no airline.
// The Nifty 500 holds the airline and the port, but beside them shipping, logistics, outsourcing and
// trading firms, and its Oil & Gas is mostly fuel retailers, refiners and gas sellers beside the
// producers. A group pulled both ways reads "Mixed, leaning up/down: ..." at severity 1, its badge
// the way it leans (scenarios.test.ts checks the two agree).
import type { IndexTweaks } from "./scenarios";

export const NIFTY500_TWEAKS: IndexTweaks = {
  impacts: {
    "crude-spike": {
      services: { severity: 1, effect: "headwind", why: "Mixed, leaning down: the airline and freight firms pay more for fuel; ports, outsourcing and trading firms barely move" },
      oilgas: { severity: 1, effect: "headwind", why: "Mixed, leaning down: fuel retailers, refiners and gas sellers pay more; producers earn more per barrel" },
    },
    "crude-slump": {
      services: { severity: 1, effect: "tailwind", why: "Mixed, leaning up: the airline and freight firms pay less for fuel; ports, outsourcing and trading firms barely move" },
      oilgas: { severity: 1, effect: "tailwind", why: "Mixed, leaning up: fuel retailers, refiners and gas sellers gain; producers earn less per barrel" },
    },
    "rupee-slide": { services: { severity: 1, effect: "headwind", why: "Mixed, leaning down: the airline's dollar costs rise; outsourcing and shipping firms earn in dollars" } },
    "rupee-rebound": { services: { severity: 1, effect: "tailwind", why: "Mixed, leaning up: the airline's dollar costs fall; outsourcing and shipping firms' dollar earnings are worth less" } },
    "middle-east-war": { services: { severity: 2, effect: "headwind", why: "Fuel costs and closed airspace for the airline, Gulf shipping risk for ports and freight; tanker owners can earn more" } },
  },
};

export const NIFTYMIDCAP150_TWEAKS: IndexTweaks = {
  impacts: {
    // Financial Services: more non-bank and housing lenders, and lenders rather than the most
    // foreign-owned large caps.
    "nbfc-funding-freeze": { fin: { severity: 3, why: "Many non-bank and housing lenders that borrow from the market" } },
    "fpi-exodus": { fin: { severity: 2, why: "Foreign-owned lenders and insurers sold" } },
    "fpi-return": { fin: { severity: 2, why: "Foreign-owned lenders and insurers bought back" } },
    // Services: an airport operator, rail freight and ports, no airline. Oil & Gas: one producer
    // beside a state fuel retailer, a city gas distributor and an LNG importer, which lose on a spike.
    "crude-spike": {
      services: { severity: 1, why: "Fuel and freight costs; dearer fares can cut air traffic" },
      oilgas: { severity: 1, effect: "headwind", why: "Mixed, leaning down: the fuel retailer and gas sellers pay more; the producer earns more" },
    },
    "crude-slump": {
      services: { severity: 1, why: "Cheaper fuel for freight; cheaper fares help air traffic" },
      oilgas: { severity: 1, effect: "tailwind", why: "Mixed, leaning up: the fuel retailer and gas sellers gain; the producer earns less" },
    },
    "rupee-slide": { services: { severity: 1, why: "Dollar loans and imported equipment cost more" } },
    "rupee-rebound": { services: { severity: 1, why: "Dollar loans and imported equipment cost less" } },
  },
};

export const NIFTYSMALLCAP250_TWEAKS: IndexTweaks = {
  impacts: {
    // Financial Services: mostly non-bank, housing and microfinance lenders that borrow from the
    // market, small banks, and brokers, fund houses and registrars; no big private bank.
    "rbi-cuts": { fin: { severity: 3, why: "Mostly non-bank, housing and small lenders: funding gets cheaper fast" } },
    "rbi-hikes": { fin: { severity: 3, why: "Mostly non-bank, housing and small lenders: borrowing costs rise straight away" } },
    "nbfc-funding-freeze": { fin: { severity: 3, why: "Mostly non-bank, housing and microfinance lenders that depend on market funding" } },
    "cash-crunch": { fin: { severity: 2, why: "Microfinance and small-business lenders collect in cash" } },
    "fpi-exodus": { fin: { severity: 2, why: "Smaller lenders and brokers sold with the market" } },
    "fpi-return": { fin: { severity: 2, why: "Smaller lenders gain as risk appetite returns" } },
    // Services: logistics, shipping, outsourcing and trading firms; no airline or airport. Oil &
    // Gas: producers and refiners beside city gas and lubricant makers: mixed, leaning the shared way.
    "crude-spike": {
      services: { severity: 1, why: "Fuel and freight costs for logistics firms" },
      oilgas: { severity: 1, effect: "tailwind", why: "Mixed, leaning up: producers and refiners can earn more; city gas and lubricant makers pay more" },
    },
    "crude-slump": {
      services: { severity: 1, why: "Cheaper fuel for logistics firms" },
      oilgas: { severity: 1, effect: "headwind", why: "Mixed, leaning down: producers earn less; city gas and lubricant makers gain" },
    },
    "rupee-slide": { services: { severity: 1, why: "Shipping lines and outsourcing firms earn in dollars", effect: "tailwind" } },
    "rupee-rebound": { services: { severity: 1, why: "Shipping and outsourcing firms' dollar earnings worth less", effect: "headwind" } },
    "middle-east-war": { services: { severity: 1, why: "Freight costs rise, though tanker owners can earn higher rates" } },
    "border-conflict": { services: { severity: 1, why: "Risk-off selling; little direct exposure" } },
  },
};
