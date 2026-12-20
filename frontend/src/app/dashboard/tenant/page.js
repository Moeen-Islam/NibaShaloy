'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Home,
  Receipt,
  MessageSquare,
  MapPin,
  Phone,
  Mail,
  Eye,
  CheckCircle2,
  Search,
  Wallet,
  BadgeDollarSign,
} from 'lucide-react';
import api, { formatBDT, resolveAssetUrl } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import BillProofModal from '@/components/BillProofModal';
import ChatPanel from '@/components/ChatPanel';
import ProfileVerificationBanner from '@/components/ProfileVerificationBanner';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80';

function TenantDashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = searchParams.get('tab') || 'flat';
  const initialPropertyId = searchParams.get('propertyId');
  const initialOtherUserId = searchParams.get('otherUserId');

  const [activeTab, setActiveTab] = useState(initialTab);
  const [rentals, setRentals] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [activeProof, setActiveProof] = useState(null);

  // Role guard
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace('/login?redirect=/dashboard/tenant');
      } else if (user.role === 'admin') {
        router.replace('/dashboard/admin');
      } else if (user.role !== 'tenant') {
        router.replace('/dashboard/landlord');
      }
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);

  const fetchTenantData = useCallback(async () => {
    if (!user || user.role !== 'tenant') return;
    try {
      const [rentRes, invRes, negRes] = await Promise.all([
        api.get('/properties/my-rental'),
        api.get('/invoices'),
        api.get('/negotiations'),
      ]);
      setRentals(rentRes.data);
      setInvoices(invRes.data);
      setNegotiations(negRes.data);
    } catch {
      // ignore
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    fetchTenantData();
  }, [fetchTenantData]);

  if (authLoading || !user || user.role !== 'tenant') {
    return <div className="py-20 text-center text-sm text-slate-500">Loading Tenant Portal...</div>;
  }

  const pendingBDT = invoices
    .filter((inv) => inv.status === 'unpaid' || inv.status === 'overdue')
    .reduce((sum, inv) => sum + inv.totalAmount, 0);
  const paidBDT = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.totalAmount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Tenant Portal
            </span>
            {user.verificationStatus === 'verified' && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                Verified Profile
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Welcome, {user.name}
          </h1>
        </div>
        <Link
          href="/properties"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <Search className="h-4 w-4 text-emerald-600" />
          Browse Available Flats
        </Link>
      </div>

      <ProfileVerificationBanner roleLabel="tenant" />

      {/* Quick Summary Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Active Rentals</span>
            <Home className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{rentals.length}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Current Due (BDT)</span>
            <Wallet className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-600">{formatBDT(pendingBDT)}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Total Paid (BDT)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">{formatBDT(paidBDT)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-slate-200 pb-px">
        {[
          { id: 'flat', label: 'My Rented Flat', icon: Home },
          { id: 'negotiations', label: `Negotiations & Bids (${negotiations.length})`, icon: BadgeDollarSign },
          { id: 'invoices', label: 'My Invoices', icon: Receipt },
          { id: 'messages', label: 'Messages', icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                active
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="mt-6">
        {activeTab === 'flat' && (
          <div>
            {loadingData ? (
              <p className="text-sm text-slate-500">Loading your rented flat...</p>
            ) : rentals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <Home className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-bold text-slate-800">
                  You aren&apos;t assigned to a flat yet
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Browse listings, chat directly with landlords, and once your landlord assigns your
                  email ({user.email}), your flat and monthly bills will appear here.
                </p>
                <Link
                  href="/properties"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Find a Flat
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {rentals.map((flat) => {
                  const cover =
                    flat.images && flat.images.length > 0
                      ? resolveAssetUrl(flat.images[0])
                      : FALLBACK_IMG;

                  return (
                    <div
                      key={flat._id}
                      className="grid gap-6 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3"
                    >
                      <img
                        src={cover}
                        alt={flat.title}
                        className="h-56 w-full rounded-2xl object-cover bg-slate-100"
                      />

                      <div className="flex flex-col justify-between md:col-span-2">
                        <div>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h2 className="text-xl font-extrabold text-slate-900">{flat.title}</h2>
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                              Active Lease
                            </span>
                          </div>
                          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
                            <MapPin className="h-4 w-4 text-emerald-600" />
                            {flat.address} ({flat.area}, {flat.city})
                          </p>
                          <p className="mt-3 text-2xl font-extrabold text-emerald-700">
                            {formatBDT(flat.monthlyRent)}{' '}
                            <span className="text-xs font-medium text-slate-500">
                              / month base rent
                            </span>
                          </p>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                          <div className="space-y-1 text-xs text-slate-600">
                            <p className="font-bold text-slate-800">
                              Landlord: {flat.landlordId?.name}
                            </p>
                            <div className="flex flex-wrap gap-4">
                              {flat.landlordId?.phone && (
                                <span className="inline-flex items-center gap-1">
                                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                                  {flat.landlordId.phone}
                                </span>
                              )}
                              {flat.landlordId?.email && (
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                                  {flat.landlordId.email}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              router.push(
                                `/dashboard/tenant?tab=messages&propertyId=${flat._id}&otherUserId=${flat.landlordId?._id}`
                              );
                            }}
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <MessageSquare className="h-4 w-4" />
                            Message Landlord
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'negotiations' && (
          <div className="space-y-4">
            {negotiations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <BadgeDollarSign className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-bold text-slate-800">No rent bids submitted yet</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Browse available flats, chat with the owner, and submit your negotiated monthly
                  rent offer directly on the property page.
                </p>
              </div>
            ) : (
              negotiations.map((neg) => (
                <div
                  key={neg._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {neg.propertyId?.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          neg.status === 'accepted'
                            ? 'bg-emerald-100 text-emerald-700'
                            : neg.status === 'rejected'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {neg.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Owner: {neg.landlordId?.name} ({neg.landlordId?.phone}) &bull;{' '}
                      {neg.propertyId?.area}, {neg.propertyId?.city}
                    </p>
                    <p className="mt-2 text-xs text-slate-700">
                      Asking Offer: <span className="line-through">{formatBDT(neg.askingRent)}</span>{' '}
                      &rarr; Your Bid:{' '}
                      <strong className="text-sm text-emerald-700">
                        {formatBDT(neg.offeredRent)} / month
                      </strong>
                    </p>
                    {neg.message && (
                      <p className="mt-1 text-xs italic text-slate-500">&ldquo;{neg.message}&rdquo;</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {neg.tenantDocumentUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveProof({
                            name: neg.tenantDocumentName || 'Submitted Tenant Document',
                            proofUrl: neg.tenantDocumentUrl,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5 text-emerald-600" />
                        My Document
                      </button>
                    )}
                    {neg.ownerDocumentUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveProof({
                            name: neg.ownerDocumentName || 'Owner Agreement Document',
                            proofUrl: neg.ownerDocumentUrl,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Owner Doc
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'invoices' && (
          <div className="space-y-4">
            {loadingData ? (
              <p className="text-sm text-slate-500">Loading your invoices...</p>
            ) : invoices.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <Receipt className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-bold text-slate-800">No invoices yet</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Your itemized monthly rent &amp; utility bills will appear here once your
                  landlord generates them.
                </p>
              </div>
            ) : (
              invoices.map((inv) => (
                <div
                  key={inv._id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {inv.billingMonth}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {inv.propertyId?.title} &bull; {inv.propertyId?.area},{' '}
                        {inv.propertyId?.city}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                        inv.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : inv.status === 'overdue'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Fixed Monthly Rent</span>
                      <span className="font-semibold text-slate-900">
                        {formatBDT(inv.baseRent)}
                      </span>
                    </div>

                    {inv.utilities?.map((u, idx) => (
                      <div key={idx} className="flex items-center justify-between text-slate-600">
                        <div className="flex items-center gap-2.5">
                          <span>{u.name}</span>
                          {u.proofUrl && (
                            <button
                              type="button"
                              onClick={() => setActiveProof(u)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View Proof
                            </button>
                          )}
                        </div>
                        <span className="font-semibold text-slate-900">{formatBDT(u.amount)}</span>
                      </div>
                    ))}

                    <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
                      <span>Total Amount</span>
                      <span className="text-emerald-700">{formatBDT(inv.totalAmount)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <ChatPanel
            initialPropertyId={initialPropertyId}
            initialOtherUserId={initialOtherUserId}
          />
        )}
      </div>

      {/* Bill Proof Modal */}
      <BillProofModal proof={activeProof} onClose={() => setActiveProof(null)} />
    </div>
  );
}

export default function TenantDashboardPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading...</div>}>
      <TenantDashboardContent />
    </Suspense>
  );
}
