import PageHeader from "@/components/PageHeader";
import { getPublicSettings } from "@/lib/settings";

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const mapUrl = settings.map_url || "https://maps.app.goo.gl/2nnZi5AuH15VQ9UYA?g_st=aw";
  const mapSearch = [settings.school_name, settings.location, "Uganda"]
    .filter(Boolean)
    .join(", ");
  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(mapSearch)}&output=embed`;

  return (
    <main id="main">
      <PageHeader title="Contact Us" description={`Get in touch with ${settings.school_name}.`} />
      <div className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 sm:py-10">
        <div className="grid min-w-0 gap-5 lg:grid-cols-[0.85fr_1.15fr] lg:gap-7">
          <section className="min-w-0 rounded-2xl border border-primary/15 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-primary">School Details</h2>
            <ul className="mt-5 space-y-4 text-sm text-gray-700">
              <li><strong className="text-gray-900">Phone:</strong> {settings.phone || "To be updated"}</li>
              <li className="break-all"><strong className="text-gray-900">Email:</strong> {settings.email || "To be updated"}</li>
              <li><strong className="text-gray-900">WhatsApp:</strong> {settings.whatsapp || "To be updated"}</li>
              <li><strong className="text-gray-900">Location:</strong> {settings.location}</li>
            </ul>
          </section>

          <section className="min-w-0 overflow-hidden rounded-2xl border border-primary/15 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-primary">Find Our School</h2>
                <p className="mt-1 text-sm text-gray-600">View our location on Google Maps.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <span className="h-2 w-2 rounded-full bg-green-600" />
                Live map
              </span>
            </div>

            <div className="mt-4 aspect-[16/10] w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100 sm:aspect-[16/9]">
              <iframe
                title={`Google Maps location for ${settings.school_name}`}
                src={embedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>

            <div className="mt-3 flex justify-end">
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-label="Get directions to the school in Google Maps"
              >
                Get directions
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4.5 10h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
