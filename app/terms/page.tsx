import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, LegalPage, type Section } from "@/components/global/legal-page";

export const metadata: Metadata = { title: "Terms of Service - Runner" };

const sections: Section[] = [
  {
    title: "The service",
    body: <p>Runner is a tool that runs automations you set up, such as sending a message when a file is added to Google Drive. It is in beta. By using it you agree to these terms.</p>,
  },
  {
    title: "Your account",
    body: <p>Keep your sign-in secure. You are responsible for what happens under your account.</p>,
  },
  {
    title: "Acceptable use",
    body: (
      <ul>
        <li>Only connect accounts, files and channels you are allowed to use.</li>
        <li>Do not use Runner to send spam, harmful or unlawful content.</li>
        <li>Do not try to break, overload or get around the limits of the service.</li>
      </ul>
    ),
  },
  {
    title: "Your content",
    body: (
      <p>
        Your workflows and data stay yours. You let Runner process them only to provide the service, as described in the{" "}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>
    ),
  },
  {
    title: "Plans and payments",
    body: (
      <p>
        Workflows use credits. Paid plans are subscriptions billed through Stripe, at the price shown at checkout. To cancel
        a subscription, get in touch through {CONTACT}.
      </p>
    ),
  },
  {
    title: "Availability and liability",
    body: (
      <p>
        Runner is provided as it is, without warranties. Runs can be delayed, repeated or fail, so do not rely on it for
        anything urgent or critical. As far as the law allows, Runner is not liable for indirect or consequential loss.
      </p>
    ),
  },
  {
    title: "Ending",
    body: <p>You can stop using Runner at any time. Accounts that break these terms may be suspended or removed.</p>,
  },
  {
    title: "Changes and contact",
    body: <p>Changes to these terms will be posted on this page with a new date. Questions: {CONTACT}.</p>,
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms of Service" updated="27 December 2026" sections={sections} />;
}
