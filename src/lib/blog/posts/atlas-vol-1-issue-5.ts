import type { BlogPost } from "../types";

// India Build-Out Atlas, Vol 1, Issue 5. Written from media/atlas/issues/5/*.mjs; every figure is as
// printed in media/out/atlas/atlas-vol1-issue5.html ("figures as of 24 Dec 2026" on the cover).
export const atlasVol1Issue5: BlogPost = {
  slug: "atlas-vol-1-issue-5",
  title: "From bank loans to shopping bags",
  date: "2026-12-28",
  tags: ["Atlas"],
  kicker: "Atlas · Vol 1, Issue 5",
  summary:
    "Banks and NBFCs, capital markets, hotels and travel, and retail and consumer brands: how each one works, what moves it, and who earns.",
  cover: { src: "/blog/atlas-vol-1-issue-5/cover.webp", alt: "Cover of the India Build-Out Atlas, Volume 1, Issue 5: Four industries, one at a time" },
  figuresAsOf: "2026-12-24",
  sections: [
    {
      heading: "Four industries, each read on its own",
      paragraphs: [
        "This issue covers four industries most of us deal with every week: banks and NBFCs, capital markets, hotels and travel, and retail and consumer brands. Each chapter stands alone, so read them in any order. It completes Volume 1: all 24 industries, across 5 issues.",
        "Every chapter explains how the industry makes money, what moves it and which numbers to compare, then shows who gets paid. A table at the start puts the four side by side, worked out the same way for each.",
      ],
    },
    {
      heading: "Banks & NBFCs",
      paragraphs: [
        "A salary lands in a bank account and waits for the rent to fall due. The bank pays little for that money and lends it on: to a home buyer, a factory, another lender. NBFCs, which lend without a bank licence, mostly borrow their funds and reach people banks skip. Both live on the gap between what money costs them and what loans earn, minus the loans that go bad.",
        "Bank lending grew 19.3% in the year to 15 November 2026 and deposits 16.4%, so savers' money is in demand. Bad loans are down from 11.6% of lending in March 2018 to 1.52%, and on 4 December the RBI raised the repo rate, the rate at which it lends to banks, to 6.00%.",
        "The five large banks bring in 38% of the income and 44% of the profit, helped by low-cost deposits. The middle home or small-business lender makes ₹3.3 a year on every ₹100 of assets, against ₹1.8 at the middle large bank; consumer, gold and vehicle lenders grew income 16%.",
      ],
      link: { href: "/sector/banks", label: "Explore banks & NBFCs" },
    },
    {
      heading: "Capital markets",
      paragraphs: [
        "Once a month, a SIP (a fixed monthly investment) leaves your bank account for a mutual fund. A fund house invests it, a registrar records it, a broker and an exchange handle the trades, and a depository holds the shares. Each earns a small fee on a very large flow of money, and most need little capital of their own.",
        "SIPs brought in ₹31,965 Cr in November 2026, close to September's record ₹32,490 Cr, and fund assets rose 6.6% to ₹88.9 L Cr. NSE, India's main stock exchange, listed on 24 September, and India had about 23.4 crore demat accounts in July 2026, double the number in March 2023.",
        "Exchanges keep ₹59 of every ₹100 of sales and fund houses ₹53, well ahead of the rest. Together they earn 67% of the profit on 46% of the sales, because their costs are largely fixed while fees grow with trading or with the money managed. Wealth and distribution grew sales fastest, by 24%.",
      ],
      link: { href: "/sector/capmarkets", label: "Explore capital markets" },
    },
    {
      heading: "Hotels & travel",
      paragraphs: [
        "You fly out for a cousin's wedding. The airline, the airport lounge, the booking site and the hotel all earn from that one weekend, and the hotel may carry one company's name while another owns the building. Domestic trips, weddings and pilgrimages fill most rooms, and new rooms take years to open.",
        "Hotel demand is running ahead of rooms: about 14,200 opened in 2025 while 64,118 were signed. ICRA estimates premium hotels were 67-69% full in April-September 2026, up from 65-67% a year earlier, and room revenue per available room rose 25% at IHCL's comparable Indian hotels in July-September, and 21% at ITC Hotels.",
        "Airlines apart, luxury hotel chains bring in 23% of sales and 36% of the profit, and keep ₹22 of every ₹100, the most of any kind of business here. Airlines means one company, IndiGo, whose one-off FY26 result is not counted in profit. Booking and visa services grew sales fastest, by 50%.",
      ],
      link: { href: "/sector/hotels", label: "Explore hotels & travel" },
    },
    {
      heading: "Retail & consumer brands",
      paragraphs: [
        "An AC before summer, a gold chain for a wedding, jeans for the children, a pizza after a film. Retail and consumer brands sell what households buy once essentials are paid for. Most of it is still sold by unorganised shops and family jewellers, so listed brands and chains grow by taking share as well as with incomes.",
        "CAIT, a traders' body, said festive trade passed ₹6 L Cr by 7 November 2026, and retailers estimate Dhanteras and Diwali jewellery sales rose 15-25% in value. In July-September, Voltas sold about 32% more room ACs after a long summer, and Trent said its Zudio chain opened its 1,000th store.",
        "Jewellers lead on both sales (26%) and profit (27%), yet keep about ₹5 of every ₹100 because each sale includes the gold. Spirits and beer makers keep the most, ₹9 of every ₹100, while the middle jeweller makes 21% on its capital, against 12% for the middle spirits or beer maker.",
      ],
      link: { href: "/sector/consumerbrands", label: "Explore retail & consumer brands" },
    },
  ],
  pages: 20,
  pdf: { file: "atlas-vol1-issue5.pdf", downloadName: "india-build-out-atlas-vol1-issue5.pdf", bytes: 4186221 },
};
