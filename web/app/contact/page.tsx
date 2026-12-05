import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection } from "@/components/doc-page";
import { brand, pageTitle } from "@/lib/brand";

export const metadata: Metadata = {
  title: pageTitle("Contact"),
  description: "How to reach us about a problem, a question or a request.",
};

/** The support address comes from the environment so no made-up address is ever shown. */
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

export default function Contact() {
  return (
    <DocPage title="Contact" intro="Questions, problems and requests.">
      <DocSection title="Write to us">
        {EMAIL ? (
          <p>Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Say which invitation it is about (its link is enough) and what you expected to happen. Never send a password or a UPI PIN.</p>
        ) : (
          <p>{brand.name} is still being built and has no public support address yet. Until it has, the person who gave you the link to this site is the way to reach us.</p>
        )}
      </DocSection>
      <DocSection title="Before you write">
        <ul>
          <li>The <Link href="/help">help page</Link> answers the usual questions.</li>
          <li>Guests: the person who made the invitation can answer questions about the events and can see your reply.</li>
          <li>Replies and messages are read by the host, so ask them first about anything you wrote.</li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
