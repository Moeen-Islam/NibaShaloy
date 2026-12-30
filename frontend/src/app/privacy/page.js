import Link from 'next/link';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy — Nibashaloy',
  description: 'How Nibashaloy collects, stores, and protects user and verification data.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Privacy Policy</h1>
            <p className="text-xs text-slate-500">Last updated: December 2026</p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-bold text-slate-900">1. Information We Collect</h2>
            <p className="mt-1">
              When you register on Nibashaloy, we collect your name, email address, 11-digit mobile
              phone number, account role (Tenant or Landlord), and any property listings, rent bids,
              chat messages, and monthly utility bill proofs you submit on the platform.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">
              2. Government ID Verification Documents
            </h2>
            <p className="mt-1">
              To reduce impersonation and unverified listings, landlords and tenants upload a valid
              government-issued identity document (such as a National ID, Passport, or Driving
              License). These files are reviewed strictly by platform Administrators to update your
              account&apos;s identity verification status and are included on official negotiation
              vouchers only when authorized.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">3. How We Use &amp; Share Data</h2>
            <p className="mt-1">
              Property owners&apos; contact details (name, phone number, email) are displayed on
              their active available listings so interested tenants can inquire directly. Once a
              property is marked as occupied, listing details and inquiry messaging are restricted to
              the owner, the assigned tenant, and administrators. We do not sell user data to third
              parties.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">4. Account Security &amp; Support</h2>
            <p className="mt-1">
              Passwords are stored using salted cryptographic hashing, and password reset codes
              expire automatically after 10 minutes. For data removal or privacy questions, reach
              out via our{' '}
              <Link href="/contact" className="font-semibold text-emerald-600 hover:underline">
                Contact page
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
