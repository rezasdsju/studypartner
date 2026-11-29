import { ContactForm, ContactInfo } from "@/components/contact/contact-form";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b bg-muted/25">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              Contact
            </p>
            <h1 className="mt-3 font-serif text-4xl tracking-tight">Let&apos;s talk.</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Questions about the platform, a partnership idea, or something that needs a
              moderator&apos;s attention? Send us a note.
            </p>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
          <ContactForm />
          <ContactInfo />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
