import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ClosingCall } from "@/components/shop/closing-call";
import { PageBanner } from "@/components/shop/page-shell";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

const WRAP = "mx-auto w-full max-w-7xl px-5 sm:px-8";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};

  const dict = getDictionary(lang);
  return {
    title: dict.about.title,
    description: dict.about.subtitle,
    alternates: { canonical: `/${lang}/about` },
  };
}

/**
 * About Grand Group.
 *
 * The copy is the company's own profile (overview, vision, goals, strengths,
 * sectors, agencies), kept in the dictionaries under `about`. The profile's
 * detailed machine specifications — sizes, wattages, print heads — are left to
 * the product pages, where they belong to a product rather than to the story.
 *
 * Laid out like the printed profile it comes from: large type, ruled columns,
 * and colour only where a whole page turns navy or red.
 */
export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);
  const about = dict.about;
  const contactHref =
    process.env.NEXT_PUBLIC_WHATSAPP_URL ?? `tel:${dict.footer.phone.replace(/\s+/g, "")}`;

  return (
    <>
      <PageBanner eyebrow={dict.common.appName} title={about.title} subtitle={about.subtitle} />

      {/* --- overview, beside the founding year --- */}
      <section className={`${WRAP} grid gap-14 py-20 lg:grid-cols-[1.35fr_1fr] lg:gap-24 lg:py-28`}>
        <div className="flex flex-col items-start gap-6">
          <h2 className="text-display text-balance">{about.introTitle}</h2>
          {about.introBody.map((paragraph) => (
            <p key={paragraph.slice(0, 24)} className="text-lede text-muted max-w-2xl">
              {paragraph}
            </p>
          ))}
        </div>

        <div className="border-foreground flex flex-col self-end border-t-2 pt-5">
          <span className="text-lg font-medium">{about.sinceLabel}</span>
          <span className="text-brand-text text-[clamp(6rem,4rem+8vw,11rem)] leading-none font-black tracking-tight">
            {about.sinceYear}
          </span>
          <span className="text-muted mt-3 max-w-xs">{about.sinceCaption}</span>
        </div>
      </section>

      {/* --- vision --- */}
      <section className="bg-navy text-white">
        <div className={`${WRAP} flex flex-col gap-6 py-20 lg:py-28`}>
          <h2 className="text-white/70">{about.visionEyebrow}</h2>
          <p className="max-w-5xl text-2xl leading-relaxed font-bold text-balance sm:text-4xl sm:leading-relaxed">
            {about.vision}
          </p>
        </div>
      </section>

      {/* --- goals --- */}
      <section className={`${WRAP} flex flex-col gap-12 pt-20 lg:pt-28`}>
        <h2 className="text-display text-balance">{about.goalsTitle}</h2>
        <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {about.goals.map((goal) => (
            <li key={goal.title} className="border-foreground flex flex-col gap-3 border-t-2 pt-5">
              <span className="text-xl font-bold">{goal.title}</span>
              <span className="text-muted leading-relaxed">{goal.body}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* --- sectors: one ruled row each, as a table of contents --- */}
      <section className={`${WRAP} flex flex-col gap-12 py-20 lg:py-28`}>
        <h2 className="text-display text-balance">{about.sectorsTitle}</h2>
        <ul className="border-border border-t">
          {about.sectors.map((sector) => (
            <li
              key={sector.title}
              className="border-border grid gap-x-16 gap-y-3 border-b py-8 lg:grid-cols-[1fr_1.4fr]"
            >
              <h3 className="text-2xl leading-snug font-bold lg:text-3xl lg:leading-snug">
                {sector.title}
              </h3>
              <div className="flex flex-col gap-3">
                <p className="leading-relaxed">{sector.body}</p>
                <p className="text-muted text-sm leading-relaxed">
                  {sector.tags.join(lang === "ar" ? "، " : ", ")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* --- strengths: the red page --- */}
      <section className="bg-brand text-brand-foreground">
        <div className={`${WRAP} grid gap-12 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:py-28`}>
          <h2 className="text-display text-balance">{about.strengthsTitle}</h2>
          <ul className="border-t border-white/40">
            {about.strengths.map((strength) => (
              <li
                key={strength}
                className="border-b border-white/40 py-5 text-lg font-bold lg:text-xl"
              >
                {strength}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* --- agencies & brands --- */}
      <section className={`${WRAP} flex flex-col gap-12 pt-20 lg:pt-28`}>
        <h2 className="text-display text-balance">{about.brandsTitle}</h2>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {about.brands.map((brand) => (
            <li key={brand.name} className="flex flex-col items-start gap-1">
              <span dir="ltr" className="text-2xl font-black tracking-tight">
                {brand.name}
              </span>
              <span className="text-muted text-sm">{brand.note}</span>
            </li>
          ))}
        </ul>
      </section>

      <ClosingCall
        title={dict.home.cta.title}
        body={dict.home.cta.body}
        contact={{ href: contactHref, label: dict.home.cta.secondary }}
        shop={{ href: `/${lang}/shop`, label: dict.home.cta.primary }}
      />
    </>
  );
}
