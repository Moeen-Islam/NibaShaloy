import Link from 'next/link';
import { FileText, ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Terms of Service — Nibashaloy',
  description: 'Platform rules and verification scope for Nibashaloy tenants and landlords.',
};

export default function TermsPage() {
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
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Terms of Service
            </h1>
            <p className="text-xs text-slate-500">Last updated: December 2026</p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-bold text-slate-900">1. Platform Role</h2>
            <p className="mt-1">
              Nibashaloy provides digital tools for rental discovery, direct communication, rent
              negotiation recording, and monthly utility invoicing between independent landlords and
              tenants across Bangladesh. Nibashaloy is not a real estate broker and does not charge
              brokerage commissions.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">
              2. What &ldquo;Verified&rdquo; Means
            </h2>
            <p className="mt-1">
              A <strong>Verified</strong> badge indicates that an Administrator has checked a
              user&apos;s submitted government-issued identity document (National ID, Passport, or
              Driving License). Nibashaloy does not conduct in-person physical inspections of listed
              apartments; tenants should always visit properties in person and confirm legal
              ownership before paying deposits.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">
              3. Listings, Rent Bids &amp; Monthly Invoices
            </h2>
            <p className="mt-1">
              Landlords must post accurate flat details, availability status, and authentic utility
              bill proofs. Tenants must submit genuine rent bids and valid identity documents.
              Accepted bids update the flat status to occupied and generate an official negotiation
              voucher record.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900">4. Prohibited Conduct</h2>
            <p className="mt-1">
              Uploading forged identity documents, posting misleading listings, or harassing other
              users may result in verification rejection or account removal by an Administrator.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
