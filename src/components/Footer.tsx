import Link from "next/link";
import { navItems } from "@/lib/content";

export default function Footer() {
  return (
    <footer className="mt-16 bg-primary-dark text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-accent text-primary font-bold" aria-hidden="true">
              LC
            </div>
            <div>
              <div className="text-sm font-semibold">Lords Care Junior School</div>
              <div className="text-xs text-accent-light">We Trust God For Success</div>
            </div>
          </div>
          <p className="mt-3 text-xs text-white/70">Kyenjojo, Uganda</p>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-accent-light">Contact</h2>
          <ul className="mt-3 space-y-1 text-xs text-white/80">
            <li>Phone, email and WhatsApp: see contact strip on the homepage.</li>
            <li className="text-white/60">Details managed from the admin settings page.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-accent-light">Quick Links</h2>
          <ul className="mt-3 grid grid-cols-2 gap-1 text-xs text-white/80">
            {navItems.slice(1, 9).map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-accent-light">{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-accent-light">Policies</h2>
          <ul className="mt-3 space-y-1 text-xs text-white/80">
            <li><Link href="/privacy" className="hover:text-accent-light">Privacy notice (placeholder)</Link></li>
            <li><Link href="/child-protection" className="hover:text-accent-light">Child protection (placeholder)</Link></li>
            <li className="text-white/50">Social links: to be supplied</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © {new Date().getFullYear()} Lords Care Junior School. All rights reserved.
      </div>
    </footer>
  );
}