import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection } from "@/components/doc-page";
import { brand, pageTitle } from "@/lib/brand";

export const metadata: Metadata = {
  title: pageTitle("About"),
  description: "Why this exists and what it will and will not do.",
};

export default function About() {
  return (
    <DocPage title={`About ${brand.name}`} intro="Wedding invitations people open on their phones, with one link for the whole celebration.">
      <DocSection title="Why">
        <p>A wedding is not one event. There is a mehendi, a sangeet, the pheras, a reception, and a different list of guests for each. Invitations are sent by WhatsApp, replies come back as scattered messages, and the family spends weeks counting.</p>
        <p>{brand.name} puts the invitation, the events, the replies, the gifts and the guests&rsquo; wishes behind one link. Guests need no app and no account.</p>
      </DocSection>
      <DocSection title="What we will not do">
        <ul>
          <li>Ask guests to sign up or install anything.</li>
          <li>Show your guests&rsquo; names or numbers to anyone but the people managing the invitation.</li>
          <li>Sell or share guest information.</li>
        </ul>
      </DocSection>
      <DocSection title="Where it is today">
        <p>Weddings come first and are built for India: many functions, many families, both English and Indian-language invitations, UPI gifts. Other occasions follow. Features are listed on the <Link href="/features">features page</Link> only when they work.</p>
      </DocSection>
    </DocPage>
  );
}
