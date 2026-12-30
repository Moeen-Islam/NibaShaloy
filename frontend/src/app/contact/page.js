import Link from 'next/link';
import { Mail, MapPin, ShieldCheck, ArrowLeft, MessageSquare } from 'lucide-react';

export const metadata = {
  title: 'Contact & Support — Nibashaloy',
  description: 'Get in touch with Nibashaloy support for verification, listings, or account help.',
};

export default function ContactPage() {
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
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Contact &amp; Support
            </h1>
            <p className="text-xs text-slate-500">
              Help with account verification, listings, and platform inquiries
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Mail className="h-4 w-4 text-emerald-600" />
              Email Support
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              For verification status inquiries, listing reports, or technical issues:
            </p>
            <a
              href="mailto:support@nibashaloy.com"
              className="mt-3 inline-block text-sm font-bold text-emerald-700 hover:underline"
            >
              support@nibashaloy.com
            </a>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-emerald-600" />
              Service Coverage
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Supporting residential flat discovery and tenancy management across all{' '}
              <strong>64 districts of Bangladesh</strong>, with primary hubs in Dhaka, Khulna, and
              Chattogram.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-900">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            Need Identity Verification Help?
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-emerald-900/90">
            Sign in and visit your{' '}
            <Link href="/profile" className="font-bold underline">
              Profile page
            </Link>{' '}
            to upload or update your National ID (NID), Passport, or Driving License for Admin
            review.
          </p>
        </div>
      </div>
    </div>
  );
}
