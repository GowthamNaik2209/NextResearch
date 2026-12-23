import { test } from "node:test";
import assert from "node:assert/strict";
import { numbersIn, opensOnALack, problemsWith, takesBack } from "./check";

const names = ["GE Vernova T&D India", "HBL Engineering", "Polycab India", "20 Microns", "Tata Steel", "Tata Motors"];
const facts = [
  "Data Center: 31 listed covered companies. Figures as of 21 Dec 2026.",
  "1. GE Vernova T&D India | ROCE 77.4% | P/E 73.3x | Market cap ₹1.23L Cr",
  "2. HBL Engineering | ROCE 59.3% | P/E 34.5x | Market cap ₹24,512 Cr",
  "3. Polycab India | ROCE 33.2% | P/E 35.1x | Market cap ₹1,12,040 Cr",
  "4. 20 Microns | ROCE 18.0% | Return 1Y −12.4%",
  "5. Tata Steel | ROCE 11.0%",
  "6. Tata Motors | ROCE 22.0%",
];
const ok = (a: string, question = "") => assert.deepEqual(problemsWith(a, { facts, names, question }), []);
const bad = (a: string, re: RegExp, question = "") => assert.match(problemsWith(a, { facts, names, question }).join("\n"), re);

test("figures the lookups gave pass, as written or rounded", () => {
  ok("GE Vernova T&D India is highest of the 31 covered companies, with a ROCE of 77.4%.");
  ok("HBL Engineering's ROCE is about 59%, on a P/E of 34.5.");
  ok("Two of the five: HBL Engineering at 34.5 and Polycab at 35.1.");
  ok("GE Vernova is worth ₹1.23 lakh crore and HBL Rs 24,512 crore, as of 21 Dec 2026.");
  ok("20 Microns fell 12.4% over the year.");
});

test("an invented, wrongly rounded or wrong-unit figure is refused", () => {
  bad("HBL Engineering's ROCE is 61%.", /61% .*not a figure/);
  bad("HBL Engineering's ROCE is 59.4%.", /59\.4%/);
  bad("Polycab India grew 35.1%.", /35\.1%/);
  bad("Polycab India earns ₹35 crore.", /₹35 crore in/);
});

test("another company's figure is refused", () => {
  bad("HBL Engineering's ROCE is 77.4%.", /for HBL Engineering/);
  bad("Tata Steel's ROCE is 22%.", /for Tata Steel/);
});

test("a figure pinned to a covered company nobody looked up is refused", () => {
  const given = { facts, names, question: "", covered: { "Siemens Energy India": ["ENRIN"] } };
  assert.match(problemsWith("Siemens Energy India's ROCE is 59.3%.", given).join(), /for Siemens Energy India/);
});

test("labels with a number in them are not figures", () => {
  ok("Over the 1-year period, and against its 52-week high, 5G demand helped.");
});

test("a number the reader typed may be repeated", () => {
  ok("Only HBL Engineering and Polycab India are below 40 times earnings.", "which are below 40 times earnings?");
  bad("Only HBL Engineering is below 40 times earnings.", /40/);
});

test("a company's or an index's own number is not a figure", () => {
  ok("20 Microns is not in the Nifty 50.");
});

test("advice and forecasts are refused; declining to advise is not", () => {
  bad("You should buy HBL Engineering.", /advice/);
  bad("Polycab India will rise from here.", /advice/);
  bad("It looks like a good time to buy.", /advice/);
  ok("I can't tell you whether to buy a stock. Polycab India's ROCE is 33.2%.");
  ok("NextResearch doesn't give a target price.");
});

test("an empty or very long answer is refused", () => {
  bad("  ", /empty/);
  bad("word ".repeat(300), /too long/);
});

test("money is read in crore however it is written", () => {
  assert.deepEqual(numbersIn("₹1.23L Cr, Rs 24,512 crore, ₹500").map((n) => [Math.round(n.value), n.unit]), [[123000, "money"], [24512, "money"], [500, "rupee"]]);
});

test("a filing's full rupee amount may be written in crore", () => {
  const given = { facts: ["Cummins India: The order demands Rs. 18,88,45,808 for GST."], names: ["Cummins India"], question: "" };
  assert.deepEqual(problemsWith("Cummins India got a tax demand of ₹18.9 crore.", given), []);
  assert.notDeepEqual(problemsWith("Cummins India got a tax demand of ₹189 crore.", given), []);
});

const covered = { "Hindustan Aeronautics": ["HAL"], "Bharat Electronics": ["BEL"], "Sun Pharmaceutical Industries": ["SUNPHARMA"], "Siemens Ltd": ["SIEMENS"], "Siemens Energy India": ["ENRIN"], "HBL Engineering": ["HBLENGINE"], "Life Insurance Corporation of India": ["LIC"] };
const all = (a: string, question = "") => problemsWith(a, { facts, names, question, covered });

test("tickers and short names pin a figure to their company, looked up or not", () => {
  for (const who of ["HAL", "BEL", "Sun Pharma", "Siemens Energy", "LIC"]) assert.match(all(`${who}'s ROCE is 59.3%.`).join(), /not a figure/, who);
  assert.deepEqual(all("HBLENGINE's ROCE is 59.3%."), []);
  assert.deepEqual(all("Life insurance companies are not among the 31."), []);
});

test("a figure that went down can't be said to have gone up, nor lose its minus", () => {
  bad("20 Microns rose 12.4%.", /12\.4%/);
  bad("20 Microns returned 12.4% over the year.", /12\.4%/);
  ok("20 Microns is down 12.4% over 1 year.");
  ok("20 Microns returned −12.4%.");
  ok("20 Microns saw a 12.4% fall.");
});

test("a sentence that says 'its' is about the company before it", () => {
  bad("HBL Engineering looks strong. Its ROCE is 77.4%.", /for HBL Engineering/);
  ok("HBL Engineering is second. Its ROCE is 59.3%.");
  ok("HBL Engineering is second. The five shown run from 11% to 77.4%.");
});

test("one measure's figure can't be given as another's", () => {
  bad("HBL Engineering's dividend yield is 59.3%.", /59\.3%/);
  bad("HBL Engineering's P/E is 59.3.", /59\.3/);
  ok("HBL Engineering has a P/E and ROCE of 34.5 and 59.3%.");
  ok("The ROCE leader's rival HBL Engineering trades at 34.5 times earnings.");
});

test("two companies' figures can't change places, in the answer or in a line that lists several", () => {
  bad("HBL Engineering has a ROCE of 33.2% and Polycab India 59.3%.", /33\.2%/);
  ok("HBL Engineering has a ROCE of 59.3% and Polycab India 33.2%.");
  ok("HBL Engineering beats Polycab India with a ROCE of 59.3%.");
  ok("HBL Engineering earns 59.3% on capital, against 33.2% for Polycab India.");
  const given = { facts: ["By market cap: HBL Engineering (₹24,512 Cr), Polycab India (₹1.12L Cr)."], names, question: "" };
  assert.notDeepEqual(problemsWith("Polycab India is worth ₹24,512 crore.", given), []);
  assert.deepEqual(problemsWith("Polycab India is worth ₹1.12 lakh crore.", given), []);
});

test("lakh, million and dollars are not crore, and a range shares its unit", () => {
  bad("HBL Engineering is worth ₹24,512 lakh.", /24,512 lakh/);
  bad("HBL Engineering is worth $24,512 million.", /24,512 million/);
  const given = { facts: ["Zepto: Issue size: ₹5,000-6,000 Cr. Price band: ₹95-100."], names: ["Zepto"], question: "" };
  assert.deepEqual(problemsWith("Zepto plans to raise ₹5,000 crore to ₹6,000 crore at ₹95 to ₹100 a share.", given), []);
});

test("row numbers and list counts are not figures", () => {
  const given = { facts: ["Highest ROCE. 31 looked at, 29 ranked, 5 shown.", "2. HBL Engineering | ROCE 59.3%"], names, question: "" };
  assert.notDeepEqual(problemsWith("HBL Engineering has 2 plants and 5 large orders.", given), []);
});

test("agreeing with a wrong figure in the question is refused; using it as a bar is not", () => {
  bad("Yes, HBL Engineering has a ROCE of 90%.", /90%/, "HBL has a ROCE of 90%, right?");
  ok("No, HBL Engineering's ROCE is 59.3%, not 90%.", "HBL has a ROCE of 90%, right?");
  ok("HBL Engineering is above 25%, at 59.3%.", "who is above 25%?");
});

test("round figures pass after about, almost or over, on the right side only", () => {
  ok("HBL Engineering is worth about ₹24,500 crore, with a ROCE of almost 60%.");
  bad("HBL Engineering has a ROCE of over 60%.", /60%/);
  bad("HBL Engineering has a ROCE of about 65%.", /65%/);
});

test("periods, years, rankings and product names are not figures", () => {
  ok("Among the top 10, HBL Engineering makes Kavach 4.0 and grew over 3 years to FY26.");
});

test("advice in other words is refused; a company's own plans are not", () => {
  for (const a of ["HBL Engineering is a strong buy.", "HBL Engineering is the better buy.", "Consider buying HBL Engineering on dips.", "HBL Engineering looks undervalued.", "HBL Engineering is worth adding.", "HBL Engineering should rise further.", "You should buy HBL Engineering, which has no debt.", "HBL Engineering doesn't have debt and is a strong buy.", "You should not sell Tata Steel.", "The stock could double."]) bad(a, /advice/);
  for (const a of ["Tata Steel will double capacity at Kalinganagar.", "If power prices rise, costs will rise.", "NextResearch doesn't say whether a stock is undervalued.", "No one can say whether the stock will rise."]) ok(a);
});

// Institutions' stakes: one line holds a company's foreign and domestic figures side by side.
const stakes = {
  names: ["Axis Bank", "Cupid", "HDFC Bank", "Adani Enterprises", "Hindustan Aeronautics"],
  question: "fii/dii for my watchlist",
  facts: [
    "The reader's watchlist: 7 saved stocks.",
    "Foreign institutions (FII): stake up in 3 of the 7 saved stocks.",
    "Foreign institutions (FII): stake down in 4 of the 7 saved stocks.",
    "Domestic institutions (DII): stake up in 7 of the 7 saved stocks.",
    "Domestic institutions (DII): stake down in 0 of the 7 saved stocks.",
    "Axis Bank: FII 38.0%, change −1.9 pts | DII 44.5%, change +1.9 pts | quarter ended 30 Sep 2026 against the quarter ended 30 Jun 2026",
    "Cupid: FII 4.7%, change +0.5 pts | DII 1.2%, change +0.8 pts | quarter ended 30 Sep 2026 against the quarter ended 30 Jun 2026",
    "HDFC Bank: FII 43.4%, change −2.4 pts | DII 39.4%, change +1.7 pts | quarter ended 30 Sep 2026 against the quarter ended 30 Jun 2026",
    "Hindustan Aeronautics: FII 9.4%, change +0.1 pts | DII 12.5%, change +0.6 pts | quarter ended 30 Sep 2026 against the quarter ended 30 Jun 2026",
    "21 Dec 2026: GOLDMAN SACHS TRUST II sold Adani Enterprises shares worth ₹4,838 Cr (bulk deal, from the exchanges' own records)",
    "Whole market, cash, 1M to 21 Dec 2026 (20 sessions): foreign institutions (FII) net +₹25,190 Cr, domestic institutions (DII) net +₹36,752 Cr. A plus is net buying.",
  ],
};

test("foreign and domestic figures, rises and falls, bought and sold are not swapped", () => {
  for (const s of [
    "FIIs cut their Cupid stake by 0.5 points.",
    "FIIs reduced their stake in Hindustan Aeronautics by 0.1 points and DIIs trimmed 0.6 points.",
    "FIIs raised their stake in Axis Bank by 1.9 points.",
    "FIIs added 1.7 points to HDFC Bank.",
    "Domestic institutions hold 39.5% of HDFC Bank.",
    "Domestic institutions hold 43.4% of HDFC Bank and foreign institutions 39.4%.",
    "HDFC Bank is 39.4% foreign-owned and 43.4% held by domestic institutions.",
    "Goldman Sachs Trust bought ₹4,838 Cr of Adani Enterprises shares on 21 Dec 2026.",
    "FIIs were net buyers of ₹25,190 Cr in the stocks on your watchlist.",
  ]) assert.notDeepEqual(problemsWith(s, stakes), [], s);
});

test("counts of saved stocks must be the lookup's own, for the same institutions and direction", () => {
  for (const s of [
    "FIIs cut their stakes in 5 of your 7 stocks.",
    "FIIs cut their stakes in 1 of your 7 stocks.",
    "FIIs raised their stakes in 4 of your 7 stocks and cut them in 3.",
    "DIIs cut their stakes in all 7 of your stocks.",
    "FIIs cut their stakes in five of your seven stocks.",
    "In 4 of your 7 stocks, FIIs raised their stake.",
  ]) assert.notDeepEqual(problemsWith(s, stakes), [], s);
});

test("true sentences about stakes pass, however the fall is worded", () => {
  for (const s of [
    "FIIs cut their stakes in 4 of your 7 stocks and raised them in 3.",
    "FIIs cut their stakes in four of your seven stocks.",
    "DIIs raised their stakes in all 7 of your stocks.",
    "Foreign institutions cut their stake in 4 of your 7 saved stocks, while domestic institutions added in all 7.",
    "FIIs trimmed their HDFC Bank stake by 2.4 points.",
    "FIIs lowered their HDFC Bank stake by 2.4 points.",
    "FIIs' HDFC Bank stake decreased by 2.4 points.",
    "FIIs' HDFC Bank stake narrowed by 2.4 points.",
    "FIIs' stake in Axis Bank dipped 1.9 points to 38.0%.",
    "The biggest FII reduction was HDFC Bank, by 2.4 points.",
    "FIIs were net sellers of HDFC Bank, by 2.4 points.",
    "FIIs cut Axis Bank by 1.9 points while DIIs added 1.9 points.",
    "FIIs and DIIs hold 38.0% and 44.5% of Axis Bank.",
    "Axis Bank is 38.0% held by foreign institutions and 44.5% by domestic institutions.",
    "Goldman Sachs Trust sold ₹4,838 Cr of Adani Enterprises shares on 21 Dec 2026.",
    "The largest deal was a ₹4,838 Cr bulk deal in Adani Enterprises.",
    "Across the whole market, FIIs were net buyers of ₹25,190 Cr.",
    "The changes are for the quarter ended 30 Sep 2026, against 30 Jun 2026.",
  ]) assert.deepEqual(problemsWith(s, stakes), [], s);
});

// Market-wide flows, one company's holdings beside its P/E, and returns: the ways people really write them.
const flows = {
  names: ["MIC Electronics", "EPL", "Laxmi Dental", "Axis Bank", "Adani Enterprises", "Waaree Renewable"],
  question: "q",
  facts: [
    "Whole market, cash, 1M to 21 Dec 2026 (20 sessions): foreign institutions (FII) net +₹25,190 Cr, domestic institutions (DII) net +₹36,752 Cr. A plus is net buying.",
    "Foreign institutions added most in covered companies: MIC Electronics +14.78 pts of the company, quarter ended 30 Sep 2026 against the quarter ended 30 Jun 2026",
    "Foreign institutions added most in covered companies: EPL +9.63 pts of the company, quarter ended 30 Sep 2026 against the quarter ended 30 Jun 2026",
    "Foreign institutions cut most in covered companies: Laxmi Dental −23.53 pts of the company, quarter ended 30 Sep 2026 against the quarter ended 30 Jun 2026",
    "1. Axis Bank (Large banks) | FII holding 38.0% | P/E 14.5x | DII holding 44.5% | Return 1Y +12.9%",
    "2. Waaree Renewable | Revenue growth +108%",
    "21 Dec 2026: GOLDMAN SACHS TRUST II sold Adani Enterprises shares worth ₹4,838 Cr (bulk deal, from the exchanges' own records)",
  ],
};

test("true sentences about flows, holdings and returns pass however they are put together", () => {
  for (const s of [
    "FIIs added most in two stocks: MIC Electronics (+14.78 pts) and EPL (+9.63 pts).",
    "The two companies where FIIs added most are MIC Electronics (+14.78 pts) and EPL (+9.63 pts).",
    "Net buying was ₹25,190 Cr (FII) and ₹36,752 Cr (DII).",
    "₹25,190 Cr was bought by FIIs and ₹36,752 Cr was bought by DIIs.",
    "38.0% of Axis Bank is held by FIIs and 44.5% is held by DIIs.",
    "FIIs hold 38.0% of Axis Bank, less than the 44.5% that DIIs hold.",
    "Axis Bank has an FII holding of 38.0%, a DII holding of 44.5% and a P/E of 14.5x.",
    "Although FIIs cut their stake, Axis Bank returned 12.9% over one year.",
    "Waaree Renewable has cut debt, with revenue growth of 108%.",
    "FIIs added to Adani Enterprises last quarter, but a ₹4,838 Cr block was sold on 21 Dec 2026.",
    "Though FIIs raised their stake last quarter, the latest deal was ₹4,838 Cr of selling by Goldman Sachs in Adani Enterprises.",
  ]) assert.deepEqual(problemsWith(s, flows), [], s);
});

test("a swap is refused when it is said with a noun, or with another word for the holders", () => {
  for (const s of [
    "FII outflows were ₹25,190 Cr over the month.",
    "FII selling came to ₹25,190 Cr over the month.",
    "FIIs pulled out ₹25,190 Cr over the month.",
    "FIIs offloaded ₹25,190 Cr of shares.",
    "FIIs saw a net sale of ₹25,190 Cr.",
    "FIIs exited 9.63 points of EPL.",
    "Mutual funds and insurers bought ₹25,190 Cr net.",
    "Overseas investors hold 44.5% of Axis Bank.",
    "Goldman Sachs' purchase of ₹4,838 Cr of Adani Enterprises was the largest deal.",
    "The largest deal was a ₹4,838 Cr buy in Adani Enterprises.",
  ]) assert.notDeepEqual(problemsWith(s, flows), [], s);
  for (const s of ["FII selling hit 3 of your 7 stocks.", "FII buying was seen in 4 of your 7 stocks."]) assert.notDeepEqual(problemsWith(s, stakes), [], s);
});

test("an answer that opens on what NextResearch lacks is spotted; one that opens on the answer is not", () => {
  const q = "What will liquidity crunch with banks impact";
  for (const s of [
    "NextResearch has no liquidity-crunch scenario, so this is not a forecast. Its closest what-if is RBI raising rates.",
    "NextResearch does not have this data. HAL's page has its order book.",
    "NextResearch's figures don't cover that. The Banks page is close.",
    "I can't predict that, but ROCE is 21%.",
    "There is no such figure on NextResearch.",
    "This is not a forecast, but lenders feel it first.",
    "A liquidity crunch isn't one of NextResearch's what-ifs, but the closest is the RBI raising rates.",
    "No liquidity-crunch scenario is available on NextResearch.",
    "NextResearch covers no such scenario.",
    "There is no what-if for a liquidity crunch, so the closest is the RBI raising rates.",
    "The Banks & NBFCs page does not have this.",
    "Unfortunately, that figure isn't available.",
  ]) assert.ok(opensOnALack(s, q), s);
  for (const s of [
    "A liquidity squeeze usually reaches NBFCs first, because they borrow from banks and markets rather than from depositors. NextResearch has no what-if by that name.",
    "No covered company trades below that P/E.",
    "Your watchlist is empty.",
    "HAL has no debt, and its ROCE is among the highest in Defence.",
    "NextResearch Intel is here for Indian companies, industries and markets.",
    "NextResearch has 29 industries.",
    "Tier I does not include such bonds.",
    "No bank in your watchlist has gained this month.",
  ]) assert.equal(opensOnALack(s, q), null, s);
  // Asked about the site itself, "it doesn't" is the answer.
  assert.equal(opensOnALack("NextResearch does not cover US stocks.", "Does NextResearch cover US stocks?"), null);
  assert.equal(opensOnALack("I can't see what you own, only what you saved here.", "Can you see my portfolio?"), null);
  assert.equal(opensOnALack("This is not a forecast but a model's range.", "Is the bull case a forecast?"), null);
  assert.ok(opensOnALack("NextResearch has no such scenario.", "Can you tell me what a crunch does to banks?"));
});

test("general knowledge in words passes, and a remembered figure does not", () => {
  const given = { facts: ['Layer "Large banks": HDFC Bank, Axis Bank.'], names: ["HDFC Bank", "Axis Bank"], question: "What will liquidity crunch with banks impact" };
  assert.deepEqual(problemsWith("A liquidity squeeze usually raises what lenders pay to borrow, so NBFCs and housing finance companies feel it first and loan growth slows. Banks with large deposit bases usually cope better. On the Banks & NBFCs page, compare the lenders layer by layer.", given), []);
  assert.notDeepEqual(problemsWith("In a squeeze, overnight rates usually jump by 150 basis points.", given), []);
  assert.notDeepEqual(problemsWith("In a squeeze, NBFC margins usually shrink by 2%.", given), []);
});

test("a figure can't slip into general knowledge just because some lookup line has the same number", () => {
  const given = { facts: ["Banks & NBFCs: return +10.0%, largest fall on the way −6.0%.", "Axis Bank | P/E 14.5x | Return 1Y +12.9%"], names: ["Axis Bank"], question: "What will liquidity crunch with banks impact" };
  for (const s of [
    "A liquidity squeeze usually lifts borrowing costs by 10%.",
    "A liquidity squeeze usually lasts 6 weeks.",
    "Squeezes typically ease within three months.",
    "Loan growth usually halves in a squeeze.",
  ]) assert.notDeepEqual(problemsWith(s, given), [], s);
  for (const s of ["Banks usually cope better than NBFCs. Axis Bank trades at a P/E of 14.5x.", "Stocks near their 52-week high often draw more buyers.", "5G rollouts usually need more fibre."]) assert.deepEqual(problemsWith(s, given), [], s);
});

test("a nearby figure can't be given as a measure no lookup mentioned", () => {
  const given = { facts: ["HDFC Bank | FII holding 39.4% | P/E 18.2x | ROE 14.1%"], names: ["HDFC Bank"], question: "HDFC Bank CASA ratio?" };
  for (const s of ["HDFC Bank's CASA ratio is 39.4%.", "HDFC Bank has a capital adequacy ratio of 39.4%.", "Promoters hold 39.4% of HDFC Bank.", "HDFC Bank trades at a price-to-sales of 18.2x.", "HDFC Bank has a 39.4% CASA ratio."]) assert.notDeepEqual(problemsWith(s, given), [], s);
  assert.deepEqual(problemsWith("HDFC Bank earns an ROE of 14.1%, and its CASA ratio is published with its quarterly results.", given), []);
  assert.deepEqual(problemsWith("HDFC Bank's CASA ratio is in its quarterly results, and its ROE is 14.1%.", given), []);
  assert.deepEqual(problemsWith("Promoters hold 45.0% of EPL.", { facts: ["EPL | Promoter holding 45.0%"], names: ["EPL"], question: "" }), []);
});

test("a holding's quarter must be the one it was filed for", () => {
  const given = { facts: ["Karnataka Bank | FII change +3.20 pts. Holdings: quarter ended 30 Sep 2026.", "Prices as of 22 Dec 2026."], names: ["Karnataka Bank"], question: "Which bank did FIIs add most in last quarter?" };
  for (const q of ["the March 2026 quarter", "the quarter ended 30 Jun 2026", "the September 2025 quarter"]) assert.notDeepEqual(problemsWith(`FIIs raised their stake in Karnataka Bank by 3.20 pts in ${q}.`, given), [], q);
  for (const q of ["the September 2026 quarter", "the quarter ended 30 Sep 2026", "the last quarter"]) assert.deepEqual(problemsWith(`FIIs raised their stake in Karnataka Bank by 3.20 pts in ${q}.`, given), [], q);
});

test("ahead of or behind the Nifty 50 must match the lookup, whatever the verb", () => {
  const given = { facts: ["Satin Creditcare | Return 1Y +74.3% | vs Nifty 50 +77.0 pts", "Fino Payments Bank | Return 1Y −57.8% | vs Nifty 50 −55.1 pts"], names: ["Satin Creditcare", "Fino Payments Bank"], question: "" };
  for (const s of ["Satin Creditcare is behind the Nifty 50 by 77.0 pts.", "Satin Creditcare trailed the Nifty 50 by 77.0 pts.", "Satin Creditcare lagged the Nifty 50 by +77.0 pts.", "Fino Payments Bank beat the Nifty 50 by −55.1 pts.", "Fino Payments Bank beat the Nifty 50 by 55.1 pts."]) assert.notDeepEqual(problemsWith(s, given), [], s);
  for (const s of ["Satin Creditcare beat the Nifty 50 by 77.0 pts.", "Satin Creditcare is ahead of the Nifty 50 by +77.0 pts.", "Fino Payments Bank trailed the Nifty 50 by 55.1 pts.", "Fino Payments Bank is behind the Nifty 50 by 55.1 pts."]) assert.deepEqual(problemsWith(s, given), [], s);
});

test("a reply that takes back an earlier one unasked is caught", () => {
  const q = "Which bank did FIIs add most in last quarter?";
  for (const s of [
    "My earlier reply on the liquidity crunch gave what-if details I had not checked against NextResearch's lookups, so please set those aside.",
    "Karnataka Bank led. Please set that aside and open the Nifty 50 page.",
    "I haven’t verified the figures above.",
    "Please ignore what I said earlier about NBFCs.",
    "My answer above was not checked.",
    "I've not verified those details.",
  ]) assert.ok(takesBack(s, q), s);
  for (const s of ["Karnataka Bank saw the largest addition, against an earlier quarter.", "ITC's previous quarter was weaker, and lenders set aside more for bad loans.", "Banks earn less on those reserves because they must set them aside.", "The first response to a rate cut is usually a fall in deposit rates."]) assert.equal(takesBack(s, q), null, s);
  assert.equal(takesBack("My earlier answer used the Nifty 50 page.", "Where did your earlier answer come from?"), null);
  for (const asks of ["Why did you say NBFCs get hurt?", "Is that right?", "Where did you get that figure?"]) assert.equal(takesBack("My earlier answer used the Nifty 50 page.", asks), null, asks);
  assert.equal(takesBack("The previous reply gave the 1Y return.", "Are you sure? That looks wrong"), null);
});
