import PageHeader from "@/components/PageHeader";
import { getPublicSettings } from "@/lib/settings";

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const mapUrl = settings.map_url || "https://maps.app.goo.gl/2nnZi5AuH15VQ9UYA?g_st=aw";
  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(mapUrl)}&output=embed`;

  return (
    <main id="main">
      <PageHeader title="Contact Us" description="Get in touch with Lords Care Junior School." />
      <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-6">
          <div className="min-w-0 rounded-xl border border-primary/20 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-primary">School Details</h2>
            <ul className="mt-4 space-y-3 text-sm text-gray-700">
              <li><strong>Phone:</strong> {settings.phone || "To be updated"}</li>
              <li className="break-all"><strong>Email:</strong> {settings.email || "To be updated"}</li>
              <li><strong>WhatsApp:</strong> {settings.whatsapp || "To be updated"}</li>
              <li><strong>Location:</strong> {settings.location}</li>
            </ul>
          </div>
          <div className="min-w-0 rounded-xl border border-primary/20 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-primary">Find Our School</h2>
            <div className="mt-4 aspect-[4/3] w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100 sm:aspect-square">
              <iframe
                title="Google Map showing the school's location"
                src={embedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <a href={mapUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-10 items-center break-words text-sm font-semibold text-primary underline">
              Open directions in Google Maps
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
