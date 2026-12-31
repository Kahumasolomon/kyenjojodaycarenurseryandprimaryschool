import PageHeader from "@/components/PageHeader";
import { getPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const suppliedSchoolMap = "https://maps.app.goo.gl/2nnZi5AuH15VQ9UYA?g_st=aw";

function phoneLink(value: string) {
  const cleaned = value.trim().replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

function whatsappLink(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const callUrl = phoneLink(settings.phone);
  const whatsappUrl = whatsappLink(settings.whatsapp || settings.phone);
  const emailUrl = settings.email ? `mailto:${settings.email}` : "";
  const mapUrl =
    settings.map_url && settings.map_url !== "https://maps.google.com/?q=Kyenjojo,Uganda"
      ? settings.map_url
      : suppliedSchoolMap;

  return (
    <main id="main">
      <PageHeader
        title="Contact Us"
        description={`We would be pleased to hear from you. Contact ${settings.school_name} using any of the options below.`}
      />
      <div className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 sm:py-10">
        <section className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-6" aria-label="School contact options">
          <div className="min-w-0 rounded-2xl border border-primary/20 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Get in touch</p>
            <h2 className="mt-2 break-words text-xl font-bold text-gray-900">{settings.school_name}</h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              Our school team is ready to assist with admissions, enquiries and general information.
            </p>

            <div className="mt-6 grid gap-3">
              {callUrl ? (
                <a href={callUrl} className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 font-semibold text-white shadow-sm transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
                  <span><span className="block text-xs font-medium text-white/80">Speak to us</span><span className="block">Call the school</span></span>
                  <span aria-hidden="true" className="text-xl">☎</span>
                </a>
              ) : (
                <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">Phone number: To be updated</div>
              )}

              {whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 font-semibold text-green-800 transition hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2">
                  <span><span className="block text-xs font-medium text-green-700">Send a message</span><span className="block">Chat on WhatsApp</span></span>
                  <span aria-hidden="true" className="text-xl">◉</span>
                </a>
              ) : (
                <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">WhatsApp number: To be updated</div>
              )}

              {emailUrl ? (
                <a href={emailUrl} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 font-semibold text-primary transition hover:bg-primary/10 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
                  <span><span className="block text-xs font-medium opacity-75">Write to us</span><span className="block break-all">{settings.email}</span></span>
                  <span aria-hidden="true" className="text-xl">✉</span>
                </a>
              ) : (
                <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">Email: To be updated</div>
              )}
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-primary/20 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Visit us</p>
            <h2 className="mt-2 text-xl font-bold text-gray-900">Find our school</h2>
            <div className="mt-5 rounded-xl bg-gray-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">School location</p>
              <p className="mt-2 break-words text-base font-semibold text-gray-900">{settings.location}</p>
            </div>
            <div className="mt-4 rounded-xl border border-dashed border-primary/30 p-4">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-2xl">⌖</span>
                <div>
                  <p className="font-semibold text-gray-900">Directions to the school</p>
                  <p className="mt-1 text-sm leading-5 text-gray-600">Open the school location in Google Maps to plan your journey.</p>
                </div>
              </div>
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-center font-bold text-white shadow-sm transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
                Get directions in Google Maps <span aria-hidden="true">↗</span>
              </a>
            </div>
            <p className="mt-4 text-xs leading-5 text-gray-500">For the precise map preview on this page, the school's pin needs to be verified from the full Google Maps location link.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
