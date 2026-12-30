import Link from "next/link";
import { navItems } from "@/lib/content";
import { getPublicSettings } from "@/lib/settings";

export default async function Footer() {
  const settings = await getPublicSettings();

  return (
    <footer className="bg-primary-dark pt-7 pb-4 text-white sm:pt-16 sm:pb-8">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-5 gap-y-5 px-4 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4">
        {/* Brand */}
        <div className="col-span-2 sm:col-span-1">
          <div className="mb-2 flex items-center gap-2 sm:mb-4 sm:gap-3">
            <div className="rounded-lg bg-white p-1">
              <img src={settings.logo_path || "/logo.png"} alt="Logo" className="h-10 w-auto object-contain sm:h-12" />
            </div>
            <div className="max-w-[180px] text-sm font-bold leading-tight">
              {settings.school_name}
            </div>
          </div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent-light sm:mb-3 sm:text-xs">
            {settings.motto}
          </p>
          <p className="text-xs leading-relaxed text-blue-200 sm:text-sm">
            Providing quality education and a safe environment for your children to learn, play, and grow.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-white sm:mb-4 sm:text-sm">Quick Links</h2>
          <ul className="space-y-0.5 text-xs text-blue-200 sm:space-y-1 sm:text-sm">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-8 items-center py-1 hover:text-accent transition focus:outline-none focus:underline focus:underline-offset-4 sm:min-h-10 sm:py-2">{item.label}</Link>
              </li>
            ))}
            <li><Link href="/downloads" className="inline-flex min-h-8 items-center py-1 hover:text-accent transition focus:outline-none focus:underline focus:underline-offset-4 sm:min-h-10 sm:py-2">Downloads</Link></li>
          </ul>
        </div>

        {/* Portals */}
        <div>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-white sm:mb-4 sm:text-sm">Portals</h2>
          <ul className="space-y-1.5 text-xs text-blue-200 sm:space-y-1 sm:text-sm">
            <li><Link href="/login" className="font-bold text-white transition hover:text-accent">Parent Portal →</Link></li>
            <li><Link href="/login" className="transition hover:text-accent">Teacher Login</Link></li>
            <li><Link href="/login" className="transition hover:text-accent">Learner Portal</Link></li>
            <li><Link href="/admin/login" className="transition hover:text-accent">Admin Access</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div className="col-span-2 sm:col-span-1">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-white sm:mb-4 sm:text-sm">Contact Us</h2>
          <ul className="space-y-2 text-xs text-blue-200 sm:space-y-3 sm:text-sm">
            <li className="flex items-start gap-2">
              <span className="text-accent">📍</span><span>{settings.location}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-accent">📞</span>
              <div className="flex flex-col">
                <span>{settings.phone || "Contact details to be updated"}</span>
                {settings.whatsapp && <span>WhatsApp: {settings.whatsapp}</span>}
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-accent">✉️</span><span>{settings.email || "Email address to be updated"}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-5 flex max-w-7xl flex-col gap-2 border-t border-blue-900/50 px-4 pt-4 text-[11px] text-blue-300 sm:mt-12 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-8 sm:text-xs">
        <p>© {new Date().getFullYear()} {settings.school_name}. All rights reserved.</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/policies" className="hover:text-white">Policies & Protection</Link>
          <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link href="/child-protection" className="hover:text-white">Child Protection</Link>
        </div>
        <p className="text-[11px] text-blue-300 sm:text-right sm:text-xs">Powered by <a href="tel:+2567520741038" className="font-semibold text-white underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-primary-dark" aria-label="Call Solo on +256 752 0741038">Solo</a></p>
      </div>
    </footer>
  );
}
