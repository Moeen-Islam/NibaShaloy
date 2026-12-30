import Link from 'next/link';
import { Building2, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600">
                <Building2 className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold tracking-tight">Nibashaloy</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Direct zero-broker rental discovery and transparent post-rental utility invoicing built
              specifically for households and landlords across Bangladesh.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Popular Districts
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {['Dhaka', 'Sylhet', 'Chattogram', 'Khulna', 'Rajbari'].map((city) => (
                <li key={city}>
                  <Link
                    href={`/properties?city=${city}`}
                    className="inline-flex items-center gap-1.5 text-slate-400 transition hover:text-emerald-400"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Flats in {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/properties" className="text-slate-400 transition hover:text-emerald-400">
                  Search Listings
                </Link>
              </li>
              <li>
                <Link href="/register?role=landlord" className="text-slate-400 transition hover:text-emerald-400">
                  List a Property
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-slate-400 transition hover:text-emerald-400">
                  Member Login
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-slate-400 transition hover:text-emerald-400">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-slate-400 transition hover:text-emerald-400">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-slate-400 transition hover:text-emerald-400">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 text-center text-xs text-slate-500 sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>&copy; {new Date().getFullYear()} Nibashaloy. All rights reserved.</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-4 sm:mt-0">
            <Link href="/privacy" className="hover:text-emerald-400">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-emerald-400">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-emerald-400">
              Contact
            </Link>
            <span>Dhaka &bull; Khulna &bull; Chattogram</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
