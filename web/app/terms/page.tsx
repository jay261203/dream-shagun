import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection } from "@/components/doc-page";
import { brand, pageTitle } from "@/lib/brand";

export const metadata: Metadata = {
  title: pageTitle("Terms"),
  description: "The rules for using the service, in plain words.",
};

export default function Terms() {
  return (
    <DocPage title="Terms" intro="The rules for using the service, in plain words." updated="6 December 2026">
      <DocSection title="Using the service">
        <ul>
          <li>You may make invitations for celebrations you are hosting, and share them with people you invite.</li>
          <li>You are responsible for what you put in an invitation, and for having the right to use the photos, music and words in it.</li>
          <li>Do not use the service to harass people, to deceive them, or to collect money for something that is not real.</li>
        </ul>
      </DocSection>
      <DocSection title="Guests and their information">
        <p>You may enter other people&rsquo;s names and phone numbers in your guest list only to invite them, and only people who would expect to hear from you. Read how information is handled on the <Link href="/privacy">privacy page</Link>.</p>
      </DocSection>
      <DocSection title="Gifts">
        <p>{brand.name} does not take or hold gift money. It shows your UPI details or a payment link and helps you note what you received. Payments happen between the guest and you, through their own payment app.</p>
      </DocSection>
      <DocSection title="Your invitation and ending">
        <p>You can take an invitation offline or delete it whenever you like. We may remove an invitation that breaks these rules. The service is provided as it is, and while we aim to keep it running we cannot promise it will never be down.</p>
      </DocSection>
      <DocSection title="Changes">
        <p>If these terms change we will update this page and its date. Questions go to the <Link href="/contact">contact page</Link>.</p>
      </DocSection>
    </DocPage>
  );
}
