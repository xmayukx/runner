import type { Metadata } from "next";
import { CONTACT, LegalPage, type Section } from "@/components/global/legal-page";

export const metadata: Metadata = { title: "Privacy Policy - Runner" };

const sections: Section[] = [
  {
    title: "Who runs Runner",
    body: <p>Runner is a beta automation tool built and run by Mayukh Hazari. You can get in touch through {CONTACT}.</p>,
  },
  {
    title: "What Runner stores",
    body: (
      <ul>
        <li>Your account: name, email address and profile picture.</li>
        <li>Your workflows: their names, blocks, settings and message templates.</li>
        <li>Run history: the name, link and type of each file or event that started a run, and what happened to it.</li>
        <li>Connected apps: the access tokens or webhook addresses for Slack, Discord and Notion, and the names and IDs needed to send to them.</li>
        <li>Billing: your plan, credits and completed checkout IDs. Card details go to Stripe and never reach Runner.</li>
      </ul>
    ),
  },
  {
    title: "Google user data",
    body: (
      <>
        <p>If you connect Google, Runner uses that access to:</p>
        <ul>
          <li>sign you in with your name, email address and profile picture;</li>
          <li>list your Drive files and folders, so you can choose a folder to watch;</li>
          <li>notice new files in your Drive and read their name, type, link, creation time and folder.</li>
        </ul>
        <p>
          Runner does not open or copy the contents of your files, and does not change or delete them. The name and link of
          a new file are saved in your run history and sent only to the destinations you set up in a workflow. Your Google
          access token is held by Clerk, the sign-in provider.
        </p>
        <p>
          Google user data is not sold, not used for advertising, and not used to train AI models. Nobody reads it unless
          you ask for help with a problem, it is needed to investigate abuse or a security issue, or the law requires it.
        </p>
        <p>
          Runner&apos;s use and transfer of information received from Google APIs to any other app will adhere to the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
      </>
    ),
  },
  {
    title: "Who else handles your data",
    body: (
      <>
        <p>These services run parts of Runner and process data for it:</p>
        <ul>
          <li>Clerk: accounts and sign-in.</li>
          <li>Vercel: hosting.</li>
          <li>Neon: the database.</li>
          <li>Inngest: background jobs.</li>
          <li>Stripe: payments.</li>
        </ul>
        <p>
          When a workflow runs, your message is sent to the Slack, Discord, Notion or webhook destination you chose, under
          that service&apos;s own privacy terms.
        </p>
      </>
    ),
  },
  {
    title: "Cookies",
    body: <p>Runner uses cookies to keep you signed in and to secure app connections, and remembers your sidebar setting in your browser. It has no advertising or analytics trackers.</p>,
  },
  {
    title: "Keeping and deleting data",
    body: (
      <>
        <p>
          Data is kept while you have an account. Deleting a workflow also deletes its run history. Disconnecting Slack,
          Discord or Notion deletes the saved connection. You can remove Runner&apos;s Google access at any time from your{" "}
          <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">
            Google account connections
          </a>
          .
        </p>
        <p>To have your account and all its data deleted, or to get a copy of it, get in touch through {CONTACT}.</p>
      </>
    ),
  },
  {
    title: "Changes",
    body: <p>If this policy changes, the new version will be posted on this page with a new date.</p>,
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" updated="27 December 2026" sections={sections} />;
}
