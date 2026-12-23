import Link from "next/link";

import { Swoosh } from "@/components/brand/swoosh";
import { PrintPress, type PressItem } from "@/components/shop/print-press";
import { buttonClass } from "@/components/ui/button";

/** One of the store's promises, in the row under the hero. */
export type HeroFeature = { id: string; title: string; body: string };

/** One figure in the line under the calls to action. */
export type HeroStat = { id: string; value: string; label: string };

/**
 * The storefront's opening screen: a claim on one side, and a working printer
 * on the other proving it.
 *
 * One idea, so everything else is quiet — a flat navy ground with the logo's
 * crescents tone on tone, one red button, no panels or badges. The finished
 * print hangs over the hero's bottom edge onto the page, which is what ties
 * the two together.
 */
export function StoreHero({
  title,
  description,
  primaryCta,
  secondaryCta,
  features,
  stats,
  press,
  pressLabels,
  image = "/hero-backdrop.svg",
}: {
  /** The headline, split so the middle word can carry the swoosh. */
  title: { lead: string; accent: string; tail: string };
  description: string;
  primaryCta: { href: string; label: string };
  secondaryCta: { href: string; label: string };
  features: HeroFeature[];
  stats: HeroStat[];
  /** Products with a photograph. Empty prints the logo instead. */
  press: PressItem[];
  pressLabels: { group: string; view: string; pause: string; play: string };
  image?: string;
}) {
  return (
    <>
      <section className="bg-footer relative isolate text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-cover bg-center rtl:-scale-x-100"
          style={{ backgroundImage: `url(${image})` }}
        />

        <div className="mx-auto grid w-full max-w-7xl gap-12 px-5 pt-12 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-14">
          <div className="flex flex-col items-start gap-7 lg:pt-8 lg:pb-10">
            <h1 className="print-in text-hero">
              {title.lead}{" "}
              <span className="text-display-accent">
                {title.accent}
                <Swoosh />
              </span>{" "}
              {title.tail}
            </h1>

            <p className="text-lede max-w-lg text-white/75">{description}</p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={primaryCta.href}
                className={buttonClass({ variant: "brand", size: "lg" })}
              >
                {primaryCta.label}
              </Link>
              <Link
                href={secondaryCta.href}
                className={buttonClass({ variant: "onDark", size: "lg" })}
              >
                {secondaryCta.label}
              </Link>
            </div>

            <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-4 lg:mt-auto">
              {stats.map((stat) => (
                <div key={stat.id} className="flex flex-col-reverse">
                  <dt className="text-sm text-white/65">{stat.label}</dt>
                  <dd className="text-xl font-bold sm:text-2xl">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="-mb-16 lg:-mb-28">
            <PrintPress
              items={press}
              label={pressLabels.group}
              viewLabel={pressLabels.view}
              pauseLabel={pressLabels.pause}
              playLabel={pressLabels.play}
            />
          </div>
        </div>
      </section>

      <ul className="mx-auto grid w-full max-w-7xl gap-x-12 gap-y-8 px-5 pt-28 sm:grid-cols-3 sm:px-8 lg:pt-40">
        {features.map((feature) => (
          <li key={feature.id} className="border-foreground flex flex-col gap-2 border-t-2 pt-5">
            <span className="text-lg font-bold">{feature.title}</span>
            <span className="text-muted max-w-sm text-sm leading-relaxed">{feature.body}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
