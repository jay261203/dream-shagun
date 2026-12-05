import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection } from "@/components/doc-page";
import { brand, pageTitle } from "@/lib/brand";

export const metadata: Metadata = {
  title: pageTitle("Privacy"),
  description: "What information we keep, who can see it, and how to remove it.",
};

export default function Privacy() {
  return (
    <DocPage title="Privacy" intro="What we keep about hosts and guests, who can read it, and how it is removed." updated="6 December 2026">
      <DocSection title="Guests">
        <p>You do not need an account to reply. When you reply or leave a message we keep:</p>
        <ul>
          <li>your name, and a phone number only if you type one;</li>
          <li>your answer for each event, how many people are coming, and a food choice or allergy note if you give one;</li>
          <li>a message for the hosts, if you write one;</li>
          <li>a gift note (name, amount and method) if you record a gift.</li>
        </ul>
        <p>Only the people managing that invitation can read these. Other hosts, and other guests, cannot. We do not sell this information and we do not show advertising.</p>
      </DocSection>

      <DocSection title="Hosts">
        <p>To make an invitation you sign in. We keep your sign-in details, the invitation you build (names, date, story, events, photos, colours), the guest list you type, and the UPI details you choose to add for gifts. Your UPI details are readable only by the people you add to the invitation.</p>
        <p>Photos you upload have their location and camera details removed and are made smaller before they are stored.</p>
      </DocSection>

      <DocSection title="Cookies and tracking">
        <p>We use a sign-in cookie for hosts, so you stay signed in. Guests get none to read an invitation or reply. We do not use advertising or tracking cookies.</p>
      </DocSection>

      <DocSection title="Sharing a link">
        <p>The share button puts only the couple&rsquo;s names and the invitation link into the message. Anyone with the link can read a published invitation, so share it only with people you invite. Taking the invitation offline makes the link show &ldquo;not found&rdquo;.</p>
      </DocSection>

      <DocSection title="Removing information">
        <ul>
          <li>Hosts can delete an invitation under <strong>Settings</strong>. That removes the invitation, every reply, the guest list, messages, gifts and photos.</li>
          <li>A guest who wants a reply or message removed should ask the host, who is the only one who reads it, or use the <Link href="/contact">contact page</Link>.</li>
        </ul>
      </DocSection>

      <DocSection title="Where it is kept">
        <p>Information is stored with our database and hosting providers. {brand.name} is still being built; this page describes how it works now and will be updated when that changes.</p>
      </DocSection>
    </DocPage>
  );
}
