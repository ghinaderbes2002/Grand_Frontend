import { notFound } from "next/navigation";

import { BackToTop } from "@/components/motion/back-to-top";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TabBar } from "@/components/tab-bar";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** The shop-facing chrome. The dashboard has its own and does not get this. */
export default async function StorefrontLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);

  return (
    <>
      <SiteHeader locale={lang} dict={dict} />
      {/* `clip`, not `hidden`: trims anything an animation slides past the
          screen edge without becoming a scroll container, so sticky
          children (the product gallery) still stick. */}
      <main className="flex flex-1 flex-col overflow-x-clip">{children}</main>
      <SiteFooter locale={lang} dict={dict} />
      <BackToTop label={dict.common.backToTop} />
      <InstallPrompt />
      <TabBar />
    </>
  );
}
