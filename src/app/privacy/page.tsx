import Link from "next/link";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/JsonLd";
import { LINK, Mail, P, POLICY_UPDATED, PolicyPage, Row, Rows, type PolicySection } from "@/components/PolicyPage";
import { shareMeta } from "@/lib/site";

// What the site collects, who handles it and how to have it removed. Every statement describes what the
// code does today: the account tables (prisma/schema.prisma), sign-in (src/app/auth), analytics
// (src/lib/analytics.ts, the layout), emails (src/lib/brief), NextResearch Intel (src/lib/assistant) and
// browser storage. When any of those change, or a new outside service sees a reader's data, change the
// matching line here and POLICY_UPDATED.

const PATH = "/privacy";
const TITLE = "Privacy policy";
const DESCRIPTION = "What NextResearch collects, why, which services handle it, how long it is kept, and how to see, correct or delete your data.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  ...shareMeta({ title: TITLE, line: "What we collect, who handles it, and how to have it removed.", path: PATH }),
};

const OUT = { target: "_blank", rel: "noopener noreferrer", className: LINK } as const;

const SECTIONS: PolicySection[] = [
  {
    id: "summary",
    title: "In short",
    body: (
      <>
        <P>
          You can read almost everything on NextResearch without an account. If you create one, we keep your email address and what you save here,
          so the site works for you.
        </P>
        <P>
          <span className="mk">We do not sell your data, and we do not show ads.</span> We never ask for your PAN, bank details, demat account or
          broker login.
        </P>
        <P>
          In this policy, &ldquo;we&rdquo; and &ldquo;NextResearch&rdquo; mean the people who run nextresearchapp.in.
        </P>
      </>
    ),
  },
  {
    id: "collect",
    title: "What we collect",
    body: (
      <Rows>
        <Row term="Your account">
          Your email address, the date you joined, and your display name if you set one. If you choose a password, only a scrambled (hashed) version is
          stored. If you continue with Google, Google shares your name, email address and profile picture link. We never see your Google password.
        </Row>
        <Row term="What you save">
          Your watchlist, with the date and price when you added each stock. The industries you follow, your baskets, your saved strategies and
          alerts, and your table settings.
        </Row>
        <Row term="Your plan">
          If your account has a paid plan: the day it runs to, and your firm&rsquo;s name if the firm pays for your seat.
        </Row>
        <Row term="Blog likes and comments">
          Comments are public and show your display name. Some are held for review before they appear.
        </Row>
        <Row term="Questions to NextResearch Intel">
          We count how many questions you type each day, to apply the daily limit. We do not store the questions or the answers. They are sent to an
          AI provider, as explained under <a href="#services" className={LINK}>Who handles it</a>.
        </Row>
        <Row term="How the site is used">
          Pages opened, buttons used, stocks and industries viewed, the site or post that sent you here, your device and browser type, and your
          approximate location, such as your city. We do not send analytics your name, your email address, or what you type into the search box.
        </Row>
        <Row term="Technical records">
          When you sign in, the time, your IP address and your browser are recorded. Our hosting service also keeps short-term logs of requests to the
          site. These help us keep accounts safe and fix faults.
        </Row>
        <Row term="Emails">
          Which briefs were sent to you, and whether you have switched them off. We do not track whether you open our emails or click links in them.
          If you write to us, we keep the message so we can reply.
        </Row>
      </Rows>
    ),
  },
  {
    id: "use",
    title: "How we use it",
    body: (
      <>
        <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 leading-relaxed text-ink">
          <li>To sign you in and keep your watchlist, baskets and alerts ready for you</li>
          <li>To answer the questions you ask</li>
          <li>To send the emails described below</li>
          <li>To see which parts of the site are useful, and improve them</li>
          <li>To prevent misuse, fix faults and meet legal duties</li>
        </ul>
        <P>We do not use what you save to give you investment advice, and we do not pass it to brokers or advisers.</P>
      </>
    ),
  },
  {
    id: "emails",
    title: "Emails we send",
    body: (
      <>
        <Rows>
          <Row term="Morning brief and newsletters">
            Switched on when you create an account. The brief goes out on weekday mornings and can include news on your saved stocks. Newsletters usually
            go out on Wednesdays and Sundays.
          </Row>
          <Row term="Strategy alerts">Sent only if you switch them on for a saved strategy.</Row>
          <Row term="Account emails">Messages needed to run your account, such as confirming your email address.</Row>
        </Rows>
        <P>
          To stop the brief and the newsletters, use the unsubscribe link in any morning brief, or the switch on your{" "}
          <Link href="/watchlist" className={LINK}>
            watchlist
          </Link>
          . One switch covers both.
        </P>
      </>
    ),
  },
  {
    id: "services",
    title: "Who handles it",
    body: (
      <>
        <P>These companies run parts of the site for us and handle data only as far as their part needs.</P>
        <Rows>
          <Row term="Supabase">Our database and sign-in. Account data is stored in Sydney, Australia.</Row>
          <Row term="Vercel">Hosts the site and counts visits. Its visit counter does not use third-party cookies.</Row>
          <Row term="Google">Google Analytics on every page, and sign-in if you choose &ldquo;Continue with Google&rdquo;.</Row>
          <Row term="Resend">Sends our emails, so it handles your email address and the content of each message.</Row>
          <Row term="Anthropic">
            Writes the answers in NextResearch Intel. It receives your question, the earlier messages in that chat, the page you are on and, when you ask
            about them, your saved stocks or baskets. We do not send your name or email address, so please do not type personal details into a
            question. Under its{" "}
            <a href="https://www.anthropic.com/legal/commercial-terms" {...OUT}>
              commercial terms
            </a>
            , Anthropic does not train its models on this. It normally deletes it within 30 days, and keeps it longer only in cases such as
            suspected misuse or a legal duty.
          </Row>
        </Rows>
        <P>
          Some of these companies store or process data outside India. We may also share data if the law requires it, or to protect our readers or the
          site. If NextResearch moves to a new owner or company, account data may move with it, and we would tell you first.
        </P>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    body: (
      <>
        <Rows>
          <Row term="Sign-in cookie">Keeps you logged in. Its name starts with &ldquo;sb-&rdquo;. The site cannot sign you in without it.</Row>
          <Row term="Analytics cookies">
            Google Analytics sets cookies whose names start with &ldquo;_ga&rdquo;, to tell one visitor from another. They last up to two years.
          </Row>
          <Row term="Saved in your browser">
            Small settings such as light or dark mode, your table columns, and an action you began before logging in. These are not cookies, and clearing
            your browser data removes them.
          </Row>
        </Rows>
        <P>
          To stop Google Analytics, block cookies for this site in your browser or install{" "}
          <a href="https://tools.google.com/dlpage/gaoptout" {...OUT}>
            Google&rsquo;s opt-out add-on
          </a>
          . Everything except signing in works without cookies.
        </P>
      </>
    ),
  },
  {
    id: "sharing",
    title: "What other people can see",
    body: (
      <P>
        Your watchlist, strategies and baskets are private. If you turn on sharing for a basket, anyone with its link can see its name, description,
        stocks, weights and the price when you added each stock, but not your name or email address. Turn sharing off and the link stops working for others.
      </P>
    ),
  },
  {
    id: "keeping",
    title: "How long we keep it",
    body: (
      <>
        <P>
          We keep account data while your account is open. You can remove saved stocks, baskets, strategies and follows yourself at any time.
        </P>
        <P>
          To delete your account, write to <Mail subject="Delete my account" /> from the address you signed up with. We will delete the account,
          everything saved in it, and your blog likes and comments within 30 days. We may keep the little the law requires, and a copy may stay in
          backups for a short time until they are replaced.
        </P>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your choices and rights",
    body: (
      <>
        <P>You can ask us to:</P>
        <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 leading-relaxed text-ink">
          <li>Show you the data we hold about you, and who it has been shared with</li>
          <li>Correct or complete it</li>
          <li>Delete it</li>
          <li>Stop using it where you had agreed to that use</li>
          <li>Record someone who can act for you if you die or cannot act yourself</li>
        </ul>
        <P>
          Write to <Mail subject="My data" />. We may need to check that the account is yours, and we will reply within 30 days. If you have a complaint
          about your data, write to the same address first. If we do not settle it, you can take it to the Data Protection Board of India, as
          the law provides.
        </P>
      </>
    ),
  },
  {
    id: "safety",
    title: "Safety and age",
    body: (
      <>
        <P>
          The site uses an encrypted connection (HTTPS), and access to account data is limited to the people who run NextResearch. No website can
          promise perfect security. If a breach affects your data, we will tell you and the authorities as the law requires.
        </P>
        <P>
          Accounts are for people aged 18 and over. If you believe someone younger has created one, write to us and we will delete it.
        </P>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes and contact",
    body: (
      <>
        <P>
          When this policy changes, we will update the date at the top. If a change affects how we use the data of people with accounts, we will
          email them before it takes effect.
        </P>
        <P>
          Questions, requests and complaints about privacy: <Mail subject="Privacy" />. Use of the site is covered by our{" "}
          <Link href="/terms" className={LINK}>
            terms of use
          </Link>
          .
        </P>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PolicyPage title={TITLE} intro="What we collect, why we need it, who handles it, and how to have it removed." sections={SECTIONS} />
      <JsonLd graph={[webPageLd({ path: PATH, name: TITLE, description: DESCRIPTION, dateModified: POLICY_UPDATED.iso }), breadcrumbLd([[TITLE, PATH]])]} />
    </>
  );
}
