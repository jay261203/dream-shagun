import Image from "next/image";
import Link from "next/link";

type Props = { id: string; name: string; cover: string; clip: string; alt: string; width: number; height: number };

/**
 * One design in the home page hero, shown as a silent looping picture of the real invitation opening (made by
 * scripts/make-hero-clip.mjs): no buttons, no sound, nothing to press. The still cover sits underneath, so there is a
 * picture before the loop has loaded, and it is all that people who ask their device for less motion see.
 */
export function HeroInvitation({ id, name, cover, clip, alt, width, height }: Props) {
  return (
    <div className="mx-auto w-full max-w-[300px] sm:mx-0">
      <div className="relative aspect-[780/1280] overflow-hidden rounded-2xl border border-line bg-surface">
        <Image src={cover} alt={alt} width={width} height={height} priority sizes="(min-width: 640px) 300px, 80vw" className="block h-full w-full object-cover" />
        {/* eslint-disable-next-line @next/next/no-img-element -- an animated picture; the image optimiser would flatten it */}
        <img src={clip} alt="" width={450} height={738} decoding="async" className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden" />
      </div>
      <p className="mt-3 text-[14px] text-muted">
        <Link href={`/templates/${id}`} className="underline underline-offset-4">{name}</Link>, with sample names
      </p>
    </div>
  );
}
