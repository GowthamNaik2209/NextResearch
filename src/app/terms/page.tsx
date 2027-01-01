import Link from "next/link";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/JsonLd";
import { LINK, Mail, P, POLICY_UPDATED, PolicyPage, Row, Rows, type PolicySection } from "@/components/PolicyPage";
import { accountNeeds } from "@/lib/landing/account";
import { proPriceLine } from "@/lib/plans";
import { shareMeta } from "@/lib/site";

// The price section depends on the date.
export const revalidate = 900;

// The rules for using the site. Keep the SEBI line word for word the same as the footer and the About page
// (src/app/seo.test.ts checks it), and POLICY_UPDATED in step with any change.

const PATH = "/terms";
const TITLE = "Terms of use";
const DESCRIPTION = "The terms for using NextResearch: research and not investment advice, what you may do with the content, accounts, comments and liability.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  ...shareMeta({ title: TITLE, line: "Research, not advice, and what you may do with it.", path: PATH }),
};

// Built at each render: the price lines change with the date.
const sections = (): PolicySection[] => [
  {
    id: "agreement",
    title: "These terms",
    body: (
      <>
        <P>
          These terms apply when you use nextresearchapp.in. By using the site you agree to them. If you do not agree, please do not use it. In these
          terms, &ldquo;we&rdquo; and &ldquo;NextResearch&rdquo; mean the people who run the site.
        </P>
        <P>
          Our{" "}
          <Link href="/privacy" className={LINK}>
            privacy policy
          </Link>{" "}
          explains what data we collect and how to have it removed.
        </P>
      </>
    ),
  },
  {
    id: "not-advice",
    title: "Research, not advice",
    body: (
      <>
        <P>
          <span className="mk">NextResearch is not registered with SEBI as a research analyst or investment adviser.</span>
        </P>
        <P>
          Everything here is for information and education only. Nothing on the site, in our emails or in an answer from NextResearch Intel is
          investment advice, a recommendation, or an offer to buy or sell any security. We do not know your finances or your goals, and nothing here is
          written for your situation.
        </P>
        <P>
          Your investment decisions are your own. Investments in securities are subject to market risk. Do your own research, or consult a
          registered investment adviser, before you decide.
        </P>
      </>
    ),
  },
  {
    id: "figures",
    title: "Figures, models and AI",
    body: (
      <Rows>
        <Row term="Figures">
          They come from public sources and may be late, incomplete or wrong. Check anything important against the company&rsquo;s own filings. The{" "}
          <Link href="/about#sources" className={LINK}>
            About page
          </Link>{" "}
          lists our sources, and how to report a mistake.
        </Row>
        <Row term="Past performance">
          Basket returns and strategy tests show what past prices did. They leave out dividends and taxes, and may leave out trading costs. Past
          performance does not tell you what will happen next.
        </Row>
        <Row term="Projections and what-ifs">These are the output of a model with assumptions. They are not forecasts, targets or promises.</Row>
        <Row term="Alerts">
          A strategy alert says that rules you chose were met. It is not a call to buy or sell. Alerts can arrive late or not at all, so do not rely on
          them for a trade.
        </Row>
        <Row term="NextResearch Intel Beta">An AI writes the answers, and it can be wrong. It is still in testing. Check an answer before you rely on it.</Row>
      </Rows>
    ),
  },
  {
    id: "accounts",
    title: "Your account",
    body: (
      <>
        <P>{accountNeeds()}</P>
        <P>
          You must be 18 or over to create an account. Use your own email address, keep your password private, and tell us if you think someone else
          has used your account. Each account is for one person.
        </P>
        <P>
          You can ask us to delete your account at any time by writing to <Mail subject="Delete my account" />.
        </P>
      </>
    ),
  },
  {
    id: "use",
    title: "Using our content",
    body: (
      <>
        <P>
          The maps, 3D models, reports, text and design belong to NextResearch or to those who license them to us. Company names, logos and source data
          belong to their owners.
        </P>
        <Rows>
          <Row term="You may">
            Use the site and its downloads for your own research, including at work. Share links to any page, and quote short extracts or a screenshot with
            credit to NextResearch.
          </Row>
          <Row term="Ask us first">
            Before you put our content in material for clients, republish it in bulk, build it into a product, or sell it. Write to <Mail subject="Using NextResearch content" />.
          </Row>
          <Row term="You may not">
            Copy the site or its data in bulk by any automated means, get around its limits or security, disrupt it, use another person&rsquo;s account,
            break the law with it, or present our content as investment advice from NextResearch. Search engines and AI assistants may read pages as our
            robots.txt allows.
          </Row>
        </Rows>
      </>
    ),
  },
  {
    id: "comments",
    title: "Comments and what you add",
    body: (
      <>
        <P>
          What you write stays yours. By posting a comment, you allow us to show it on the site. Please do not post stock tips, price targets, spam,
          abuse, private information, or anything you have no right to share.
        </P>
        <P>
          We may hold, hide or remove a comment. Comments are their authors&rsquo; views, not ours.
        </P>
      </>
    ),
  },
  {
    id: "price",
    title: "Plans and price",
    body: (
      <>
        <P>
          {proPriceLine()} The{" "}
          <Link href="/pricing" className={LINK}>
            pricing page
          </Link>{" "}
          shows what each plan includes.
        </P>
        <P>
          We do not take payments on the site yet. You will pay only if you choose a paid plan, after seeing its full price and terms. Nobody is moved to a
          paid plan automatically.
        </P>
      </>
    ),
  },
  {
    id: "other-sites",
    title: "Other sites and services",
    body: (
      <P>
        We link to news, filings and other sites that we do not control. We are not responsible for what they say or do. Their own terms apply when you
        use them.
      </P>
    ),
  },
  {
    id: "changes-to-site",
    title: "Changes and closing accounts",
    body: (
      <P>
        We may change, pause or remove any part of the site. We may suspend or close an account that breaks these terms or puts the site or other readers
        at risk. Where we can, we will tell you why.
      </P>
    ),
  },
  {
    id: "liability",
    title: "Our responsibility to you",
    body: (
      <>
        <P>
          We work to keep the site accurate and running, but we provide it as it is, without any promise that it will be correct, complete or always
          available.
        </P>
        <P>
          As far as the law allows, we are not liable for investment losses, lost profit, or other loss that comes from using the site, relying on
          it, or not being able to use it. Nothing in these terms limits a right or a liability that the law does not allow us to limit.
        </P>
      </>
    ),
  },
  {
    id: "law",
    title: "Law, changes and contact",
    body: (
      <>
        <P>
          Indian law applies to these terms, and the courts in India will decide any dispute. Please write to us first, so we can try to settle it.
        </P>
        <P>
          When these terms change, we will update the date at the top, and we will email people with accounts before an important change takes
          effect. If one part of these terms cannot be enforced, the rest still applies.
        </P>
        <P>
          Questions about these terms: <Mail subject="Terms of use" />.
        </P>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <>
      <PolicyPage title={TITLE} intro="What NextResearch is and is not, and what you may do with what you find here." sections={sections()} />
      <JsonLd graph={[webPageLd({ path: PATH, name: TITLE, description: DESCRIPTION, dateModified: POLICY_UPDATED.iso }), breadcrumbLd([[TITLE, PATH]])]} />
    </>
  );
}
