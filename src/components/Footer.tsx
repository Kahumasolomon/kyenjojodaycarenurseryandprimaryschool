import Link from "next/link";
import { school, navItems } from "@/lib/content";
import { getPublicSettings } from "@/lib/settings";

export default async function Footer() {
  const settings = await getPublicSettings();

  return (
    <footer className="bg-primary-dark pt-10 pb-6 text-white sm:pt-16 sm:pb-8">
      <div className="mx-auto grid max-w-7xl gap-7 px-4 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4">
        
        {/* Brand */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white p-1 rounded-lg">
              <img src="/logo.png" alt="Logo" className="h-12 w-auto object-contain" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight max-w-[180px]">Kyenjojo Daycare Nursery and Primary School</div>
            </div>
          </div>
          <p className="text-xs text-accent-light font-semibold tracking-wider uppercase mb-3">{school.motto}</p>
          <p className="text-sm text-blue-200 leading-relaxed">
            Providing quality education and a safe environment for your children to learn, play, and grow.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Quick Links</h2>
          <ul className="space-y-1 text-sm text-blue-200">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-10 items-center py-2 hover:text-accent transition focus:outline-none focus:underline focus:underline-offset-4">{item.label}</Link>
              </li>
            ))}
            <li><Link href="/downloads" className="inline-flex min-h-10 items-center py-2 hover:text-accent transition focus:outline-none focus:underline focus:underline-offset-4">Downloads</Link></li>
          </ul>
        </div>

        {/* Portals */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Portals</h2>
          <ul className="space-y-1 text-sm text-blue-200">
            <li><Link href="/login" className="hover:text-accent transition font-bold text-white">Parent Portal &rarr;</Link></li>
            <li><Link href="/login" className="hover:text-accent transition">Teacher Login</Link></li>
            <li><Link href="/login" className="hover:text-accent transition">Learner Portal</Link></li>
            <li><Link href="/admin/login" className="hover:text-accent transition">Admin Access</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Contact Us</h2>
          <ul className="space-y-3 text-sm text-blue-200">
            <li className="flex items-start gap-2">
              <span className="text-accent">📍</span> {settings.location}
            </li>
            <li className="flex items-start gap-2">
              <span className="text-accent mt-0.5">📞</span> 
              <div className="flex flex-col">
                <span>{settings.phone || "Contact details to be updated"}</span>
                {settings.whatsapp && <span>WhatsApp: {settings.whatsapp}</span>}
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-accent">✉️</span> info@kyenjojodaycare.online
            </li>
          </ul>
        </div>

      </div>
      
      <div className="mx-auto mt-8 flex max-w-7xl flex-col items-start justify-between gap-3 border-t border-blue-900/50 px-4 pt-6 text-xs text-blue-300 sm:mt-12 sm:flex-row sm:items-center sm:pt-8">
        <p>© {new Date().getFullYear()} {school.name}. All rights reserved.</p>
        <div className="flex gap-4 mt-4 sm:mt-0">
          <Link href="/policies" className="hover:text-white">Policies & Protection</Link>
          <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link href="/child-protection" className="hover:text-white">Child Protection</Link>
        </div>
        <p className="text-xs text-blue-300 sm:text-right">Powered by <a href="tel:+2567520741038" className="font-semibold text-white underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-primary-dark" aria-label="Call Solo on +256 752 0741038">Solo</a></p>
      </div>
    </footer>
  );
}