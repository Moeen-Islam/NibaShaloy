'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  Plus,
  Receipt,
  MessageSquare,
  Users,
  Wallet,
  CheckCircle2,
  Edit3,
  Trash2,
  UserPlus,
  UserMinus,
  Eye,
  PlusCircle,
  Upload,
  ToggleLeft,
  ToggleRight,
  BadgeDollarSign,
  XCircle,
} from 'lucide-react';
import api, { formatBDT, resolveAssetUrl } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import PropertyFormModal from '@/components/PropertyFormModal';
import BillProofModal from '@/components/BillProofModal';
import ChatPanel from '@/components/ChatPanel';
import ProfileVerificationBanner from '@/components/ProfileVerificationBanner';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=80';

function LandlordDashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = searchParams.get('tab') || 'properties';
  const initialPropertyId = searchParams.get('propertyId');
  const initialOtherUserId = searchParams.get('otherUserId');

  const [activeTab, setActiveTab] = useState(initialTab);
  const [properties, setProperties] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [ownerDocByNeg, setOwnerDocByNeg] = useState({});
  const [loadingData, setLoadingData] = useState(true);
  const [banner, setBanner] = useState('');

  // Property Modal state
  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);

  // Assign Tenant Modal state
  const [assignModalProp, setAssignModalProp] = useState(null);
  const [tenantEmailInput, setTenantEmailInput] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  // Hybrid Invoice Form state
  const [selectedPropId, setSelectedPropId] = useState('');
  const [billingMonth, setBillingMonth] = useState(
    new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  );
  const [utilities, setUtilities] = useState([
    { name: 'Electricity (DESCO/BPDB)', amount: '', file: null },
    { name: 'Water & Service Charge', amount: '', file: null },
  ]);
  const [invoiceSubmitting, setInvoiceSubmitting] = useState(false);
  const [invoiceError, setInvoiceError] = useState('');

  // Proof modal
  const [activeProof, setActiveProof] = useState(null);

  // Role guard
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace('/login?redirect=/dashboard/landlord');
      } else if (user.role === 'admin') {
        router.replace('/dashboard/admin');
      } else if (user.role !== 'landlord') {
        router.replace('/dashboard/tenant');
      }
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);

  const fetchDashboardData = useCallback(async () => {
    if (!user || user.role !== 'landlord') return;
    try {
      const [propsRes, invRes, negRes] = await Promise.all([
        api.get('/properties/my'),
        api.get('/invoices'),
        api.get('/negotiations'),
      ]);
      setProperties(propsRes.data);
      setInvoices(invRes.data);
      setNegotiations(negRes.data);

      const firstOccupied = propsRes.data.find((p) => p.currentTenantId);
      if (firstOccupied && !selectedPropId) {
        setSelectedPropId(firstOccupied._id);
      }
    } catch {
      // ignore
    } finally {
      setLoadingData(false);
    }
  }, [user, selectedPropId]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const showToast = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(''), 4000);
  };

  const handleToggleStatus = async (propId) => {
    try {
      await api.patch(`/properties/${propId}/toggle-status`);
      await fetchDashboardData();
      showToast('Property availability updated.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDeleteProperty = async (propId) => {
    if (!confirm('Are you sure you want to delete this property?')) return;
    try {
      await api.delete(`/properties/${propId}`);
      await fetchDashboardData();
      showToast('Property deleted.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete property');
    }
  };

  const handleAssignTenant = async (e) => {
    e.preventDefault();
    if (!assignModalProp) return;
    setAssignError('');
    setAssignLoading(true);
    try {
      await api.patch(`/properties/${assignModalProp._id}/assign-tenant`, {
        tenantEmail: tenantEmailInput,
      });
      setAssignModalProp(null);
      setTenantEmailInput('');
      await fetchDashboardData();
      showToast('Tenant assigned & unit marked occupied.');
    } catch (err) {
      setAssignError(err.response?.data?.message || 'Failed to assign tenant');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleUnassignTenant = async (propId) => {
    try {
      await api.patch(`/properties/${propId}/assign-tenant`, { tenantEmail: null });
      await fetchDashboardData();
      showToast('Tenant unassigned & unit marked available.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to unassign tenant');
    }
  };

  // Hybrid Invoicing handlers
  const occupiedWithTenants = properties.filter((p) => p.currentTenantId);
  const selectedProperty = properties.find((p) => p._id === selectedPropId);
  const baseRent = selectedProperty ? Number(selectedProperty.monthlyRent) : 0;
  const utilitiesTotal = utilities.reduce((sum, u) => sum + (Number(u.amount) || 0), 0);
  const calculatedTotal = baseRent + utilitiesTotal;

  const addUtilityRow = () => {
    setUtilities((prev) => [...prev, { name: '', amount: '', file: null }]);
  };

  const removeUtilityRow = (idx) => {
    setUtilities((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateUtilityRow = (idx, field, value) => {
    setUtilities((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    setInvoiceError('');
    if (!selectedPropId) {
      setInvoiceError('Please select an occupied property with an assigned tenant.');
      return;
    }

    setInvoiceSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('propertyId', selectedPropId);
      formData.append('billingMonth', billingMonth);

      const cleanMeta = utilities
        .filter((u) => u.name.trim() !== '')
        .map((u, idx) => {
          const proofField = `proof_${idx}`;
          if (u.file) {
            formData.append(proofField, u.file);
          }
          return {
            name: u.name.trim(),
            amount: Number(u.amount) || 0,
            proofField,
          };
        });

      formData.append('utilities', JSON.stringify(cleanMeta));

      await api.post('/invoices', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setUtilities([
        { name: 'Electricity (DESCO/BPDB)', amount: '', file: null },
        { name: 'Water & Service Charge', amount: '', file: null },
      ]);
      await fetchDashboardData();
      showToast('Monthly hybrid invoice generated & sent to tenant!');
    } catch (err) {
      setInvoiceError(err.response?.data?.message || 'Failed to generate invoice');
    } finally {
      setInvoiceSubmitting(false);
    }
  };

  const handleInvoiceStatusChange = async (invoiceId, status) => {
    try {
      await api.patch(`/invoices/${invoiceId}/status`, { status });
      await fetchDashboardData();
      showToast(`Invoice marked as ${status}.`);
    } catch {
      showToast('Failed to update invoice status.');
    }
  };

  const handleAcceptNegotiation = async (negId) => {
    try {
      const formData = new FormData();
      if (ownerDocByNeg[negId]) {
        formData.append('ownerDocument', ownerDocByNeg[negId]);
      }
      await api.patch(`/negotiations/${negId}/accept`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchDashboardData();
      showToast('Negotiated rent accepted! Tenant assigned and flat marked occupied.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to accept negotiated bid');
    }
  };

  const handleRejectNegotiation = async (negId) => {
    try {
      await api.patch(`/negotiations/${negId}/reject`);
      await fetchDashboardData();
      showToast('Negotiated offer rejected.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reject offer');
    }
  };

  if (authLoading || !user || user.role !== 'landlord') {
    return <div className="py-20 text-center text-sm text-slate-500">Loading Landlord Portal...</div>;
  }

  const totalUnits = properties.length;
  const occupiedUnits = properties.filter((p) => p.status === 'occupied').length;
  const vacantUnits = totalUnits - occupiedUnits;
  const pendingBDT = invoices
    .filter((inv) => inv.status === 'unpaid' || inv.status === 'overdue')
    .reduce((sum, inv) => sum + inv.totalAmount, 0);

  const isVerifiedOwner = user.verificationStatus === 'verified';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Landlord Command Center
            </span>
            {isVerifiedOwner && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                Verified Profile
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Welcome, {user.name}
          </h1>
        </div>
        <button
          onClick={() => {
            if (!isVerifiedOwner) {
              showToast('Please verify your profile with a valid government document first.');
              return;
            }
            setEditingProperty(null);
            setPropertyModalOpen(true);
          }}
          disabled={!isVerifiedOwner}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          title={!isVerifiedOwner ? 'Admin verification required before posting flats' : undefined}
        >
          <Plus className="h-4 w-4" />
          Add Property
        </button>
      </div>

      <ProfileVerificationBanner roleLabel="flat owner" />

      {banner && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          {banner}
        </div>
      )}

      {/* Overview Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Total Units</span>
            <Building2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{totalUnits}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Occupied Units</span>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">{occupiedUnits}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Vacant Units</span>
            <CheckCircle2 className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{vacantUnits}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Pending BDT</span>
            <Wallet className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-rose-600">{formatBDT(pendingBDT)}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-slate-200 pb-px">
        {[
          { id: 'properties', label: 'My Properties', icon: Building2 },
          {
            id: 'negotiations',
            label: `Negotiations & Bids (${negotiations.filter((n) => n.status === 'pending').length})`,
            icon: BadgeDollarSign,
          },
          { id: 'invoices', label: 'Hybrid Invoicing & Ledger', icon: Receipt },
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

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'properties' && (
          <div>
            {loadingData ? (
              <p className="text-sm text-slate-500">Loading your properties...</p>
            ) : properties.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <Building2 className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-bold text-slate-800">No properties added yet</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Publish your first flat to find tenants or manage monthly utility invoices.
                </p>
                <button
                  onClick={() => {
                    setEditingProperty(null);
                    setPropertyModalOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  Add Your First Property
                </button>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {properties.map((prop) => {
                  const thumb =
                    prop.images && prop.images.length > 0
                      ? resolveAssetUrl(prop.images[0])
                      : FALLBACK_IMG;
                  const isAvailable = prop.status === 'available';

                  return (
                    <div
                      key={prop._id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex gap-4">
                        <img
                          src={thumb}
                          alt={prop.title}
                          className="h-24 w-28 shrink-0 rounded-xl object-cover bg-slate-100"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="truncate text-base font-bold text-slate-900">
                              {prop.title}
                            </h3>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                isAvailable
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {isAvailable ? 'available' : 'Rented / Occupied'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {prop.area}, {prop.city} &bull; {prop.bedrooms} Bed / {prop.bathrooms}{' '}
                            Bath
                          </p>
                          <p className="mt-2 text-base font-extrabold text-emerald-700">
                            {formatBDT(prop.monthlyRent)}{' '}
                            <span className="text-xs font-normal text-slate-500">/ month</span>
                          </p>
                        </div>
                      </div>

                      {/* Assigned Tenant Box */}
                      <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                        {prop.currentTenantId ? (
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-slate-700">Tenant: </span>
                              <span className="font-bold text-slate-900">
                                {prop.currentTenantId.name}
                              </span>{' '}
                              <span className="text-slate-500">({prop.currentTenantId.email})</span>
                            </div>
                            <button
                              onClick={() => handleUnassignTenant(prop._id)}
                              className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                              Unassign
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">No tenant assigned</span>
                            <button
                              onClick={() => {
                                setAssignModalProp(prop);
                                setTenantEmailInput('');
                                setAssignError('');
                              }}
                              className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Assign Tenant
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                        <button
                          onClick={() => handleToggleStatus(prop._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          {isAvailable ? (
                            <ToggleLeft className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <ToggleRight className="h-4 w-4 text-amber-600" />
                          )}
                          Mark {isAvailable ? 'Occupied' : 'Available'}
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingProperty(prop);
                              setPropertyModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteProperty(prop._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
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
                <h3 className="mt-3 text-base font-bold text-slate-800">
                  No negotiated bids received yet
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  When tenants negotiate and submit a rent bid on your flats, their offer and
                  documents will appear here for you to accept or reject.
                </p>
              </div>
            ) : (
              negotiations.map((neg) => (
                <div
                  key={neg._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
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
                      <p className="mt-1 text-xs text-slate-600">
                        <strong>Tenant:</strong> {neg.tenantId?.name} ({neg.tenantId?.email} &bull;{' '}
                        {neg.tenantId?.phone})
                      </p>
                      <p className="mt-1.5 text-sm text-slate-700">
                        Original Offer: <span className="line-through">{formatBDT(neg.askingRent)}</span>{' '}
                        &rarr; Tenant Bid:{' '}
                        <strong className="text-emerald-700">
                          {formatBDT(neg.offeredRent)} / month
                        </strong>
                      </p>
                      {neg.message && (
                        <p className="mt-1 text-xs italic text-slate-500">
                          &ldquo;{neg.message}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {neg.tenantDocumentUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveProof({
                              name: neg.tenantDocumentName || 'Tenant Verification Document',
                              proofUrl: neg.tenantDocumentUrl,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          Tenant Document
                        </button>
                      )}
                    </div>
                  </div>

                  {neg.status === 'pending' && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600 hover:border-emerald-500">
                        <Upload className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="max-w-[240px] truncate">
                          {ownerDocByNeg[neg._id]
                            ? ownerDocByNeg[neg._id].name
                            : 'Attach owner document/agreement (optional)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) =>
                            setOwnerDocByNeg((prev) => ({
                              ...prev,
                              [neg._id]: e.target.files?.[0] || null,
                            }))
                          }
                          className="hidden"
                        />
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRejectNegotiation(neg._id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAcceptNegotiation(neg._id)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Accept {formatBDT(neg.offeredRent)} &amp; Assign Tenant
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'invoices' && (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: Hybrid Invoice Generator */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Receipt className="h-5 w-5 text-emerald-600" />
                  Generate Monthly Hybrid Invoice
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Base rent auto-fills from the property. Add variable utilities and optional bill
                  proofs.
                </p>

                {occupiedWithTenants.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                    You don&apos;t have any properties with an assigned tenant yet. Assign a
                    registered tenant to a property in the <strong>My Properties</strong> tab first.
                  </div>
                ) : (
                  <form onSubmit={handleGenerateInvoice} className="mt-5 space-y-4">
                    {invoiceError && (
                      <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                        {invoiceError}
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Select Occupied Property
                      </label>
                      <select
                        value={selectedPropId}
                        onChange={(e) => setSelectedPropId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                      >
                        {occupiedWithTenants.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.title} ({p.currentTenantId?.name})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Billing Month
                        </label>
                        <input
                          type="text"
                          required
                          value={billingMonth}
                          onChange={(e) => setBillingMonth(e.target.value)}
                          placeholder="e.g. November 2026"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Fixed Base Rent
                        </label>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800">
                          {formatBDT(baseRent)}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">
                          Variable Utilities
                        </label>
                        <button
                          type="button"
                          onClick={addUtilityRow}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add Utility
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {utilities.map((u, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2"
                          >
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={u.name}
                                onChange={(e) => updateUtilityRow(idx, 'name', e.target.value)}
                                placeholder="Utility (e.g. Gas)"
                                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                              />
                              <input
                                type="number"
                                min="0"
                                value={u.amount}
                                onChange={(e) => updateUtilityRow(idx, 'amount', e.target.value)}
                                placeholder="BDT"
                                className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                              />
                              {utilities.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeUtilityRow(idx)}
                                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-600">
                              <Upload className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="truncate">
                                {u.file ? u.file.name : 'Attach bill proof image (optional)'}
                              </span>
                              <input
                                type="file"
                                accept="image/*,application/pdf"
                                onChange={(e) =>
                                  updateUtilityRow(idx, 'file', e.target.files?.[0] || null)
                                }
                                className="hidden"
                              />
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
                      <span className="text-xs font-bold uppercase text-emerald-800">
                        Calculated Total
                      </span>
                      <span className="text-xl font-extrabold text-emerald-700">
                        {formatBDT(calculatedTotal)}
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={invoiceSubmitting}
                      className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {invoiceSubmitting ? 'Generating Invoice...' : 'Send Monthly Invoice'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Right: Invoice Ledger */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-extrabold text-slate-900">
                  Invoice Ledger ({invoices.length})
                </h2>

                {invoices.length === 0 ? (
                  <p className="mt-6 text-center text-sm text-slate-500">
                    No invoices generated yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {invoices.map((inv) => (
                      <div
                        key={inv._id}
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-300"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {inv.billingMonth} &mdash; {inv.propertyId?.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Tenant: {inv.tenantId?.name} ({inv.tenantId?.email})
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={inv.status}
                              onChange={(e) => handleInvoiceStatusChange(inv._id, e.target.value)}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-bold uppercase outline-none ${
                                inv.status === 'paid'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : inv.status === 'overdue'
                                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                                  : 'border-amber-200 bg-amber-50 text-amber-800'
                              }`}
                            >
                              <option value="unpaid">Unpaid</option>
                              <option value="paid">Paid</option>
                              <option value="overdue">Overdue</option>
                            </select>
                          </div>
                        </div>

                        <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                          <div className="flex justify-between text-slate-600">
                            <span>Base Monthly Rent</span>
                            <span className="font-semibold text-slate-800">
                              {formatBDT(inv.baseRent)}
                            </span>
                          </div>
                          {inv.utilities?.map((u, idx) => (
                            <div key={idx} className="flex items-center justify-between text-slate-600">
                              <span className="flex items-center gap-2">
                                {u.name}
                                {u.proofUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setActiveProof(u)}
                                    className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50"
                                  >
                                    <Eye className="h-3 w-3" />
                                    Proof
                                  </button>
                                )}
                              </span>
                              <span className="font-semibold text-slate-800">
                                {formatBDT(u.amount)}
                              </span>
                            </div>
                          ))}
                          <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900">
                            <span>Total Payable</span>
                            <span className="text-emerald-700">{formatBDT(inv.totalAmount)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'messages' && (
          <ChatPanel
            initialPropertyId={initialPropertyId}
            initialOtherUserId={initialOtherUserId}
          />
        )}
      </div>

      {/* Add / Edit Property Modal */}
      <PropertyFormModal
        isOpen={propertyModalOpen}
        onClose={() => setPropertyModalOpen(false)}
        onSaved={fetchDashboardData}
        editingProperty={editingProperty}
      />

      {/* Assign Tenant Modal */}
      {assignModalProp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Assign Registered Tenant</h3>
            <p className="mt-1 text-xs text-slate-500">
              Enter the email address of a registered Nibashaloy tenant to link them to{' '}
              <strong>{assignModalProp.title}</strong>.
            </p>

            {assignError && (
              <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {assignError}
              </div>
            )}

            <form onSubmit={handleAssignTenant} className="mt-4 space-y-4">
              <input
                type="email"
                required
                value={tenantEmailInput}
                onChange={(e) => setTenantEmailInput(e.target.value)}
                placeholder="tenant@example.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignModalProp(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignLoading}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {assignLoading ? 'Assigning...' : 'Assign & Mark Occupied'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bill Proof Viewer */}
      <BillProofModal proof={activeProof} onClose={() => setActiveProof(null)} />
    </div>
  );
}

export default function LandlordDashboardPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading...</div>}>
      <LandlordDashboardContent />
    </Suspense>
  );
}
