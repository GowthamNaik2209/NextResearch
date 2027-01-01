import { limitsOn } from "../plans";

// What a free account is for, in one sentence, for every page that says it (the About page and the home
// page's questions). Keep it true to the code: the watchlist and follows APIs, a reader's own baskets, the
// strategy tester (/signals and its alerts), typed questions to NextResearch Intel Beta (/api/assistant/ask),
// the blog's PDF downloads, likes and comments all turn a signed-out visitor to the log-in page. Once the plan limits are on, the strategy tester is named as part of Pro.
export const accountNeeds = (now = new Date()) =>
  `You can browse every industry, report, chart, basket and company without an account. A free account is needed to save companies to a watchlist and follow industries, keep your own baskets, ${limitsOn(now) ? "" : "use the strategy tester with its email alerts, "}type your own questions to NextResearch Intel Beta, and download the India Build-Out Atlas or like and comment on blog posts.${limitsOn(now) ? " The strategy tester is part of NextResearch Pro." : ""}`;
