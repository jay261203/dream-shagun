import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection } from "@/components/doc-page";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = {
  title: pageTitle("Help"),
  description: "How to make an invitation, share it, and see who is coming. For hosts and for guests.",
};

export default function Help() {
  return (
    <DocPage title="Help" intro="Short answers for the person making the invitation and for the people receiving it.">
      <nav aria-label="On this page" className="flex flex-wrap gap-2 text-[15px]">
        {[["hosts", "Making an invitation"], ["guests", "If you are a guest"], ["questions", "Common questions"]].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 hover:bg-surface">{label}</a>
        ))}
      </nav>

      <DocSection id="hosts" title="Making an invitation">
        <ol>
          <li><Link href="/templates">Pick a design</Link>, try it with your names, then sign in to keep it. Your details come with you.</li>
          <li>Your invitation opens in the editor. Under <strong>Manage</strong>, fill in <strong>Details &amp; story</strong>, <strong>Events</strong> (each with its time and place) and <strong>Design &amp; music</strong>.</li>
          <li>Open <strong>Publish &amp; share</strong>. Choose your link address, publish, then send the link, QR code or ready WhatsApp message.</li>
          <li>Under <strong>Guests</strong>, add the people you are inviting to your <strong>Guest list</strong>, then watch <strong>Replies</strong> come in. Anyone who has not replied can be reminded on WhatsApp from the list.</li>
        </ol>
        <p>Your invitations are on your <Link href="/dashboard">dashboard</Link>. Catering shows the numbers to give your caterer, per event. The Gift register appears when gifts are on. The Guestbook keeps guests&rsquo; messages, and has nothing to do with gifts. Only the people managing the invitation can read any of it.</p>
      </DocSection>

      <DocSection id="guests" title="If you are a guest">
        <ul>
          <li>You do not need an account or an app. Open the link you were sent.</li>
          <li>Under the events, type your name, say yes, maybe or no for each event, and how many people are coming.</li>
          <li>After you reply you get an edit code. Keep it: it lets you change your reply later.</li>
          <li>You can also leave a message for the hosts, even if you cannot come.</li>
        </ul>
      </DocSection>

      <DocSection id="questions" title="Common questions">
        <h3 className="font-medium">Can I change the link?</h3>
        <p>Yes, until you publish: choose it on <strong>Publish &amp; share</strong>. After that it stays the same, because guests may already have it. You can take the invitation offline from Publish &amp; share at any time, and the link then shows “not found”. Everything stays saved.</p>
        <h3 className="font-medium">Can I stop replies after a date?</h3>
        <p>Yes. Set a last day to reply under <strong>Settings</strong>. Guests can still read the invitation after it.</p>
        <h3 className="font-medium">A guest says they cannot change their reply.</h3>
        <p>They need the edit code shown after they replied. Without it they cannot change it, so ask them to message you and tell you the change.</p>
        <h3 className="font-medium">How do I delete everything?</h3>
        <p>Under <strong>Settings</strong>, choose Delete invitation. It removes the invitation, replies, guest list, messages, gifts and photos. This cannot be undone.</p>
        <h3 className="font-medium">Something is wrong or missing.</h3>
        <p>Tell us on the <Link href="/contact">contact page</Link>.</p>
      </DocSection>
    </DocPage>
  );
}
