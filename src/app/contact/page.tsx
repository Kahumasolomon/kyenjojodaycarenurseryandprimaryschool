import PageHeader from "@/components/PageHeader";
import { getPublicSettings } from "@/lib/settings";

export default async function ContactPage() {
  const settings = await getPublicSettings();
  return (
    <main id="main">
      <PageHeader title="Contact Us" description="Get in touch with Lords Care Junior School." />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-lg border border-primary/20 bg-white p-6">
            <h2 className="text-lg font-bold text-primary">School Details</h2>
            <ul className="mt-4 space-y-3 text-sm text-gray-700">
              <li><strong>Phone:</strong> {settings.phone || "To be updated"}</li>
              <li><strong>Email:</strong> {settings.email || "To be updated"}</li>
              <li><strong>WhatsApp:</strong> {settings.whatsapp || "To be updated"}</li>
              <li><strong>Location:</strong> {settings.location}</li>
            </ul>
          </div>
          <div className="rounded-lg border border-primary/20 bg-white p-6">
            <h2 className="text-lg font-bold text-primary">Map</h2>
            <p className="mt-4 text-sm text-gray-600">Map embed will be added here.</p>
            {settings.map_url && (
              <a href={settings.map_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-primary underline">
                Open Google Maps link
              </a>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}