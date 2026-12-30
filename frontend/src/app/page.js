'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  MapPin,
  ShieldCheck,
  Receipt,
  MessageSquare,
  ArrowRight,
  Building2,
  CheckCircle2,
  Home as HomeIcon,
  RotateCcw,
} from 'lucide-react';
import api, { CITIES } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import PropertyCard from '@/components/PropertyCard';

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [maxRent, setMaxRent] = useState('');
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const portalHref =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'landlord'
      ? '/dashboard/landlord'
      : '/dashboard/tenant';

  const loadFeatured = useCallback(async (isActive = () => true) => {
    setFetchError('');
    try {
      const { data } = await api.get('/properties?limit=6');
      if (!isActive()) return;
      const list = Array.isArray(data) ? data : [];
      setFeatured(list);
      if (list.length > 0) {
        try {
          sessionStorage.setItem('nibashaloy_featured', JSON.stringify(list));
        } catch {
          // ignore
        }
      } else {
        try {
          sessionStorage.removeItem('nibashaloy_featured');
        } catch {
          // ignore
        }
      }
    } catch {
      // Retry once after brief delay in case backend is waking from cold start
      await new Promise((r) => setTimeout(r, 1200));
      if (!isActive()) return;
      try {
        const { data } = await api.get('/properties?limit=6');
        if (!isActive()) return;
        const list = Array.isArray(data) ? data : [];
        setFeatured(list);
        if (list.length > 0) {
          try {
            sessionStorage.setItem('nibashaloy_featured', JSON.stringify(list));
          } catch {
            // ignore
          }
        }
      } catch {
        if (isActive()) {
          setFeatured((prev) => (prev.length ? prev : []));
          setFetchError('Could not connect to the listings server. Please try again.');
        }
      }
    } finally {
      if (isActive()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    try {
      const cached = sessionStorage.getItem('nibashaloy_featured');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFeatured(parsed);
          setLoading(false);
        } else {
          sessionStorage.removeItem('nibashaloy_featured');
        }
      }
    } catch {
      // ignore
    }

    loadFeatured(() => active);
    return () => {
      active = false;
    };
  }, [loadFeatured]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (area.trim()) params.set('search', area.trim());
    if (maxRent) params.set('maxRent', maxRent);
    router.push(`/properties?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-900 py-20 text-white sm:py-24">
        <div className="absolute inset-0 opacity-15">
          <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-emerald-400 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-teal-500 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
              <MapPin className="h-3.5 w-3.5" />
              All 64 Districts of Bangladesh
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Find Your Next Home,{' '}
              <span className="text-emerald-400">Zero Broker Fees</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              Nibashaloy connects tenants directly with ID-verified landlords (checked by Admin via
              NID, Passport, or Driving License) across Bangladesh—and simplifies every month after
              move-in with itemized rent &amp; utility invoicing.
            </p>
          </div>

          {/* Quick Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="mx-auto mt-10 max-w-4xl rounded-2xl border border-white/10 bg-white p-3 shadow-2xl sm:p-4"
          >
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  District / Area (64 Districts)
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-emerald-500"
                >
                  <option value="">All 64 Districts</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Area or Keyword
                </label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Dhanmondi, Khulshi"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Max Budget (BDT)
                </label>
                <input
                  type="number"
                  value={maxRent}
                  onChange={(e) => setMaxRent(e.target.value)}
                  placeholder="e.g. 30000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <Search className="h-4 w-4" />
                  Search Flats
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Listings */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              ID-Verified Landlords
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Featured Available Flats
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              &ldquo;Verified&rdquo; means an Admin checked the owner&apos;s government ID (NID,
              Passport, or Driving License); flats are self-posted and not physically inspected.
            </p>
          </div>
          <Link
            href="/properties"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Browse all listings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : fetchError && featured.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/70 p-10 text-center">
            <HomeIcon className="mx-auto h-10 w-10 text-amber-500" />
            <h3 className="mt-3 text-base font-bold text-slate-800">{fetchError}</h3>
            <p className="mt-1 text-sm text-slate-600">
              The listings API may be starting up. Click below to reload available flats.
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadFeatured();
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <RotateCcw className="h-4 w-4" />
              Retry Loading Flats
            </button>
          </div>
        ) : featured.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <HomeIcon className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-800">
              No available listings yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Landlords can sign up and publish their first flat in under 2 minutes.
            </p>
            <Link
              href={
                user?.role === 'landlord' || user?.role === 'admin'
                  ? portalHref
                  : '/register?role=landlord'
              }
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              List Your Property
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((property) => (
              <PropertyCard key={property._id} property={property} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Two-Sided Workflow
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              How Nibashaloy Works
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Built for both sides of the rental relationship—from first inquiry to monthly utility ledger.
            </p>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            {/* Tenants */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7">
              <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                For Tenants
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Discover &amp; Rent with Full Clarity
              </h3>
              <ul className="mt-5 space-y-4 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <span>
                    <strong>Filter Real Availability:</strong> Search flats in Dhaka, Khulna, and
                    Chattogram by exact rent budget, bedrooms, and amenities.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <span>
                    <strong>Chat Directly with Owners:</strong> Ask about parking, family/bachelor
                    policies, and visiting hours with zero middlemen.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <span>
                    <strong>Inspect Bill Proofs:</strong> View itemized monthly invoices alongside
                    uploaded DESCO, WASA, or gas bill photos.
                  </span>
                </li>
              </ul>
            </div>

            {/* Landlords */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7">
              <div className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1 text-xs font-bold text-white">
                For Landlords
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Manage Units &amp; Monthly Billing Effortlessly
              </h3>
              <ul className="mt-5 space-y-4 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-slate-800" />
                  <span>
                    <strong>One-Click Vacancy Toggle:</strong> Switch units between Available and
                    Occupied and assign verified tenants by email.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-slate-800" />
                  <span>
                    <strong>Hybrid Monthly Invoicing:</strong> Base rent auto-fills while you add
                    variable electricity, water, gas, and service charges with proof images.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-slate-800" />
                  <span>
                    <strong>Centralized Ledger &amp; Chat:</strong> Track paid, unpaid, and overdue
                    balances and keep tenant communication tied to each property.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Why Nibashaloy */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Why Nibashaloy
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Designed for Real Rental Pain Points in Bangladesh
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Zero Broker Commission</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Save up to a full month&apos;s rent in brokerage fees. Connect directly with property
              owners via in-app messaging before you visit.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Receipt className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Hybrid Utility Invoicing</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              No more blurry WhatsApp bill screenshots or manual calculation disputes. Base rent and
              variable utility bills stay organized with proof attachments.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <MessageSquare className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Property-Linked Chat</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every conversation is tied directly to a specific flat, keeping inquiries, move-in
              coordination, and billing questions cleanly separated.
            </p>
          </div>
        </div>

        <div className="mt-12 rounded-3xl bg-emerald-700 p-8 text-white sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h3 className="flex items-center gap-2 text-2xl font-bold">
                <Building2 className="h-6 w-6 text-emerald-200" />
                Ready to simplify your rental experience?
              </h3>
              <p className="mt-1 text-sm text-emerald-100">
                Create a free Tenant or Landlord account in seconds.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/properties"
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
              >
                Explore Flats
              </Link>
              <Link
                href={user ? portalHref : '/register'}
                className="rounded-xl border border-emerald-400 bg-emerald-800/60 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                {user ? 'Go to My Portal' : 'Create Account'}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
