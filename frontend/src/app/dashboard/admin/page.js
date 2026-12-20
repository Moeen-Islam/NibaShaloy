'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shield,
  Building2,
  Users,
  Receipt,
  UserPlus,
  Plus,
  Edit3,
  Trash2,
  Eye,
  KeyRound,
  ToggleLeft,
  ToggleRight,
  UserMinus,
  CheckCircle2,
  Search,
  Wallet,
  PlusCircle,
  Upload,
  BadgeDollarSign,
  FileDown,
  XCircle,
  BellRing,
  ShieldCheck,
} from 'lucide-react';
import api, { CITIES, formatBDT, resolveAssetUrl } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import PropertyFormModal from '@/components/PropertyFormModal';
import BillProofModal from '@/components/BillProofModal';
import PasswordChecklist, { isStrongPassword } from '@/components/PasswordChecklist';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=80';

function AdminPanelContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('listings');
  const [overview, setOverview] = useState(null);
  const [properties, setProperties] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [owners, setOwners] = useState([]);
  const [renters, setRenters] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [verificationHistory, setVerificationHistory] = useState([]);
  const [rejectReasonById, setRejectReasonById] = useState({});
  const [negotiations, setNegotiations] = useState([]);
  const [downloadingVoucherId, setDownloadingVoucherId] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [banner, setBanner] = useState('');

  // Filters
  const [propSearch, setPropSearch] = useState('');
  const [propCityFilter, setPropCityFilter] = useState('');
  const [propStatusFilter, setPropStatusFilter] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Modals
  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [assignModalProp, setAssignModalProp] = useState(null);
  const [tenantEmailInput, setTenantEmailInput] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);
  const [activeProof, setActiveProof] = useState(null);

  // Reset Password Modal
  const [resetTargetUser, setResetTargetUser] = useState(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // Add Admin Form
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminSubmitting, setAdminSubmitting] = useState(false);
  const [adminError, setAdminError] = useState('');

  // Invoice Generator Form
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

  // Role Guard - Strictly Admin Only
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace('/login?redirect=/dashboard/admin');
      } else if (user.role !== 'admin') {
        router.replace(user.role === 'landlord' ? '/dashboard/landlord' : '/dashboard/tenant');
      }
    }
  }, [user, authLoading, router]);

  const fetchAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    try {
      const [ovRes, propRes, invRes, userRes, negRes, verRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/properties'),
        api.get('/admin/invoices'),
        api.get('/admin/users'),
        api.get('/negotiations'),
        api.get('/admin/verifications'),
      ]);
      setOverview(ovRes.data);
      setProperties(propRes.data);
      setInvoices(invRes.data);
      setOwners(userRes.data.owners || []);
      setRenters(userRes.data.renters || []);
      setAdmins(userRes.data.admins || []);
      setNegotiations(negRes.data || []);
      setPendingVerifications(verRes.data.pending || []);
      setVerificationHistory(verRes.data.history || []);

      const firstOccupied = propRes.data.find((p) => p.currentTenantId);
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
    fetchAdminData();
  }, [fetchAdminData]);

  const showToast = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(''), 4000);
  };

  const handleVerifyUser = async (targetUserId, action) => {
    try {
      const note = rejectReasonById[targetUserId] || '';
      const { data } = await api.patch(`/admin/users/${targetUserId}/verify`, {
        action,
        note,
      });
      await fetchAdminData();
      showToast(data.message || 'Verification status updated.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update verification');
    }
  };

  // Property Actions
  const handleToggleStatus = async (propId) => {
    try {
      await api.patch(`/properties/${propId}/toggle-status`);
      await fetchAdminData();
      showToast('Listing status toggled.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleDeleteProperty = async (propId) => {
    if (!confirm('Delete this property listing permanently?')) return;
    try {
      await api.delete(`/properties/${propId}`);
      await fetchAdminData();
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
      await fetchAdminData();
      showToast('Renter assigned & listing marked occupied.');
    } catch (err) {
      setAssignError(err.response?.data?.message || 'Failed to assign renter');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleUnassignTenant = async (propId) => {
    try {
      await api.patch(`/properties/${propId}/assign-tenant`, { tenantEmail: null });
      await fetchAdminData();
      showToast('Renter unassigned & listing marked available.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to unassign renter');
    }
  };

  // User Actions
  const handleDeleteUser = async (targetUser) => {
    if (!confirm(`Delete ${targetUser.role} "${targetUser.name}" (${targetUser.email})?`)) return;
    try {
      await api.delete(`/admin/users/${targetUser._id}`);
      await fetchAdminData();
      showToast(`Deleted user ${targetUser.email}.`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    setResetError('');
    if (!isStrongPassword(newPasswordInput)) {
      setResetError(
        'Password must be at least 8 characters with uppercase, lowercase, number, and symbol.'
      );
      return;
    }
    setResetLoading(true);
    try {
      await api.patch(`/admin/users/${resetTargetUser._id}/password`, {
        password: newPasswordInput,
      });
      setResetTargetUser(null);
      setNewPasswordInput('');
      await fetchAdminData();
      showToast(`Password updated for ${resetTargetUser.email}.`);
    } catch (err) {
      setResetError(err.response?.data?.message || 'Failed to update password');
    } finally {
      setResetLoading(false);
    }
  };

  // Add Multiple Admins
  const handleAddAdmin = async (e) => {
    e.preventDefault();
    setAdminError('');
    if (!isStrongPassword(adminPassword)) {
      setAdminError(
        'Password must be at least 8 characters with uppercase, lowercase, number, and symbol.'
      );
      return;
    }
    setAdminSubmitting(true);
    try {
      await api.post('/admin/users', {
        name: adminName,
        email: adminEmail,
        phone: adminPhone,
        password: adminPassword,
        role: 'admin',
      });
      setAdminName('');
      setAdminEmail('');
      setAdminPhone('');
      setAdminPassword('');
      await fetchAdminData();
      showToast('New admin account created successfully!');
    } catch (err) {
      setAdminError(err.response?.data?.message || 'Failed to create admin');
    } finally {
      setAdminSubmitting(false);
    }
  };

  // Invoice Actions
  const occupiedWithTenants = properties.filter((p) => p.currentTenantId);
  const selectedProperty = properties.find((p) => p._id === selectedPropId);
  const baseRent = selectedProperty ? Number(selectedProperty.monthlyRent) : 0;
  const utilitiesTotal = utilities.reduce((sum, u) => sum + (Number(u.amount) || 0), 0);
  const calculatedTotal = baseRent + utilitiesTotal;

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    setInvoiceError('');
    if (!selectedPropId) {
      setInvoiceError('Please select an occupied property.');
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
          if (u.file) formData.append(proofField, u.file);
          return { name: u.name.trim(), amount: Number(u.amount) || 0, proofField };
        });
      formData.append('utilities', JSON.stringify(cleanMeta));

      await api.post('/invoices', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUtilities([
        { name: 'Electricity (DESCO/BPDB)', amount: '', file: null },
        { name: 'Water & Service Charge', amount: '', file: null },
      ]);
      await fetchAdminData();
      showToast('Invoice generated successfully!');
    } catch (err) {
      setInvoiceError(err.response?.data?.message || 'Failed to generate invoice');
    } finally {
      setInvoiceSubmitting(false);
    }
  };

  const handleInvoiceStatusChange = async (invoiceId, status) => {
    try {
      await api.patch(`/invoices/${invoiceId}/status`, { status });
      await fetchAdminData();
      showToast(`Invoice marked as ${status}.`);
    } catch {
      showToast('Failed to update invoice status.');
    }
  };

  const handleDeleteInvoice = async (invoiceId) => {
    if (!confirm('Delete this invoice?')) return;
    try {
      await api.delete(`/invoices/${invoiceId}`);
      await fetchAdminData();
      showToast('Invoice deleted.');
    } catch {
      showToast('Failed to delete invoice.');
    }
  };

  const handleDownloadVoucher = async (negId) => {
    setDownloadingVoucherId(negId);
    try {
      const response = await api.get(`/negotiations/${negId}/voucher`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Nibashaloy-Negotiation-Voucher-${negId.slice(-6).toUpperCase()}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('Negotiation voucher PDF downloaded.');
    } catch {
      showToast('Failed to generate negotiation voucher PDF.');
    } finally {
      setDownloadingVoucherId(null);
    }
  };

  const handleAdminAcceptNeg = async (negId) => {
    try {
      await api.patch(`/negotiations/${negId}/accept`);
      await fetchAdminData();
      showToast('Negotiation marked accepted & tenant assigned.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to accept negotiation');
    }
  };

  const handleAdminRejectNeg = async (negId) => {
    try {
      await api.patch(`/negotiations/${negId}/reject`);
      await fetchAdminData();
      showToast('Negotiation rejected.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reject negotiation');
    }
  };

  if (authLoading || !user || user.role !== 'admin') {
    return <div className="py-20 text-center text-sm text-slate-500">Loading Admin Panel...</div>;
  }

  const filteredProperties = properties.filter((p) => {
    if (propCityFilter && p.city !== propCityFilter) return false;
    if (propStatusFilter && p.status !== propStatusFilter) return false;
    if (propSearch.trim()) {
      const q = propSearch.toLowerCase();
      const hay = `${p.title} ${p.area} ${p.city} ${p.landlordId?.name || ''} ${
        p.currentTenantId?.name || ''
      }`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filterUsers = (list) => {
    if (!userSearch.trim()) return list;
    const q = userSearch.toLowerCase();
    return list.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
    );
  };

  const renderUserTable = (title, badgeColor, list, type) => {
    const filtered = filterUsers(list);
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeColor}`}>
              {type}
            </span>
            <h3 className="text-base font-extrabold text-slate-900">
              {title} ({filtered.length})
            </h3>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Admin User Directory
          </span>
        </div>

        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No {type.toLowerCase()} users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Profile Verification</th>
                  <th className="px-4 py-3">
                    {type === 'Owners' ? 'Properties' : 'Active Rental'}
                  </th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => {
                  const vStatus = u.verificationStatus || 'unverified';
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        <div>{u.name}</div>
                        <div className="text-[10px] font-normal text-slate-400">
                          Joined {new Date(u.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{u.email}</td>
                      <td className="px-4 py-3 text-slate-700">{u.phone}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              vStatus === 'verified'
                                ? 'bg-emerald-100 text-emerald-700'
                                : vStatus === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : vStatus === 'rejected'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {vStatus}
                          </span>
                          {u.govtDocUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveProof({
                                  name: `${u.name} — ${u.govtDocType || 'Govt Document'}`,
                                  proofUrl: u.govtDocUrl,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50"
                            >
                              <Eye className="h-3 w-3" />
                              Doc
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {type === 'Owners' ? (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold">
                            {u.propertiesCount} listing(s)
                          </span>
                        ) : u.activeRentals?.length > 0 ? (
                          <span className="font-semibold text-emerald-700">
                            {u.activeRentals[0].title}
                          </span>
                        ) : (
                          <span className="text-slate-400">Not assigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setResetTargetUser(u);
                              setNewPasswordInput('');
                              setResetError('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <KeyRound className="h-3 w-3" />
                            Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
            <Shield className="h-3.5 w-3.5" />
            Super Admin Control Panel
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Nibashaloy Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Full access to all listings, rentals, invoices, owner/renter user database, and admin
            accounts.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingProperty(null);
            setPropertyModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Add Property Listing
        </button>
      </div>

      {banner && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          {banner}
        </div>
      )}

      {/* Pending Verification Reminder Notification */}
      {pendingVerifications.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-white">
              <BellRing className="h-5 w-5 animate-pulse" />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white">
                {pendingVerifications.length}
              </span>
            </span>
            <div>
              <p className="text-sm font-extrabold text-amber-950">
                Verification Reminder: {pendingVerifications.length} user{' '}
                {pendingVerifications.length === 1 ? 'request' : 'requests'} waiting for approval
              </p>
              <p className="text-xs text-amber-800">
                Review submitted government documents so verified owners and tenants can access
                posting and renting.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('verifications')}
            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
          >
            Review Verification Requests
          </button>
        </div>
      )}

      {/* Overview Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">All Listings</span>
            <Building2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {overview?.totalProperties ?? properties.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overview?.availableProperties ?? 0} available &bull;{' '}
            {overview?.occupiedProperties ?? 0} occupied
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Registered Users</span>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {(overview?.totalOwners ?? owners.length) + (overview?.totalRenters ?? renters.length)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overview?.totalOwners ?? owners.length} Owners &bull;{' '}
            {overview?.totalRenters ?? renters.length} Renters
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Pending Rent / Bills</span>
            <Wallet className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-rose-600">
            {formatBDT(overview?.pendingBDT ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Collected: {formatBDT(overview?.paidBDT ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Admin Team</span>
            <Shield className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {overview?.totalAdmins ?? admins.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Multi-admin enabled</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-slate-200 pb-px">
        {[
          { id: 'listings', label: 'All Listings & Rentals', icon: Building2 },
          {
            id: 'verifications',
            label: 'User Verification',
            icon: BellRing,
            badge: pendingVerifications.length,
          },
          {
            id: 'negotiations',
            label: `Negotiations & Vouchers (${negotiations.length})`,
            icon: BadgeDollarSign,
          },
          { id: 'users', label: 'User Database (Owners & Renters)', icon: Users },
          { id: 'invoices', label: 'All Invoices & Billing', icon: Receipt },
          { id: 'admins', label: 'Manage Admins', icon: Shield },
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
              <Icon
                className={`h-4 w-4 ${
                  tab.badge > 0 ? 'text-rose-600 animate-pulse' : ''
                }`}
              />
              {tab.label}
              {tab.badge > 0 && (
                <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {/* TAB 1: ALL LISTINGS & RENTALS */}
        {activeTab === 'listings' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="relative min-w-[220px] flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={propSearch}
                  onChange={(e) => setPropSearch(e.target.value)}
                  placeholder="Search by title, area, owner, or renter..."
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <select
                value={propCityFilter}
                onChange={(e) => setPropCityFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                <option value="">All 64 Districts</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={propStatusFilter}
                onChange={(e) => setPropStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                <option value="">All Statuses</option>
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
              </select>
            </div>

            {loadingData ? (
              <p className="text-sm text-slate-500">Loading all listings...</p>
            ) : filteredProperties.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                No listings match the current filters.
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {filteredProperties.map((prop) => {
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
                          className="h-24 w-28 shrink-0 rounded-xl bg-slate-100 object-cover"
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
                          <p className="mt-1 text-xs text-slate-600">
                            <strong>Owner:</strong> {prop.landlordId?.name || 'Admin'} (
                            {prop.landlordId?.email || '—'})
                          </p>
                          <p className="mt-1.5 text-base font-extrabold text-emerald-700">
                            {formatBDT(prop.monthlyRent)}
                            <span className="text-xs font-normal text-slate-500"> / month</span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                        {prop.currentTenantId ? (
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-slate-700">Renter: </span>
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
                            <span className="text-slate-500">Vacant (no renter assigned)</span>
                            <button
                              onClick={() => {
                                setAssignModalProp(prop);
                                setTenantEmailInput('');
                                setAssignError('');
                              }}
                              className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Assign Renter
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                        <button
                          onClick={() => handleToggleStatus(prop._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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

        {/* TAB: USER VERIFICATION REQUESTS */}
        {activeTab === 'verifications' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    Pending Profile Verifications ({pendingVerifications.length})
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Inspect each user&apos;s submitted government-verified document before approving
                    flat posting or renting access.
                  </p>
                </div>
              </div>

              {pendingVerifications.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                  No pending verification requests right now.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {pendingVerifications.map((u) => (
                    <div
                      key={u._id}
                      className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900">{u.name}</h3>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                u.role === 'landlord'
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {u.role === 'landlord' ? 'Flat Owner' : 'Tenant'}
                            </span>
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                              Pending Review
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            Email: <strong>{u.email}</strong> &bull; Contact:{' '}
                            <strong>{u.phone}</strong>
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            Document Type: <strong>{u.govtDocType || 'Govt. Document'}</strong>{' '}
                            {u.verificationSubmittedAt && (
                              <span className="text-slate-400">
                                &bull; Submitted{' '}
                                {new Date(u.verificationSubmittedAt).toLocaleString()}
                              </span>
                            )}
                          </p>
                        </div>

                        {u.govtDocUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveProof({
                                name: `${u.name} — ${u.govtDocType || 'Govt Document'}`,
                                proofUrl: u.govtDocUrl,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
                          >
                            <Eye className="h-4 w-4 text-emerald-600" />
                            View Govt. Document
                          </button>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-amber-200/70 pt-3.5">
                        <input
                          type="text"
                          value={rejectReasonById[u._id] || ''}
                          onChange={(e) =>
                            setRejectReasonById((prev) => ({ ...prev, [u._id]: e.target.value }))
                          }
                          placeholder="Optional rejection reason (if rejecting)..."
                          className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleVerifyUser(u._id, 'reject')}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyUser(u._id, 'approve')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve &amp; Verify User
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {verificationHistory.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Reviewed Verifications ({verificationHistory.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Document</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {verificationHistory.map((u) => (
                        <tr key={u._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">{u.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {u.email} &bull; {u.phone}
                            </p>
                          </td>
                          <td className="px-4 py-3 capitalize text-slate-700">
                            {u.role === 'landlord' ? 'Flat Owner' : 'Tenant'}
                          </td>
                          <td className="px-4 py-3">
                            {u.govtDocUrl ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveProof({
                                    name: `${u.name} — ${u.govtDocType || 'Govt Document'}`,
                                    proofUrl: u.govtDocUrl,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                              >
                                <Eye className="h-3 w-3" />
                                {u.govtDocType || 'View Doc'}
                              </button>
                            ) : (
                              <span className="text-slate-400">{u.govtDocType || 'Pre-verified'}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                u.verificationStatus === 'verified'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {u.verificationStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {u.verificationStatus === 'rejected' ? (
                              <button
                                type="button"
                                onClick={() => handleVerifyUser(u._id, 'approve')}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleVerifyUser(u._id, 'reject')}
                                className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                Revoke
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: NEGOTIATIONS & VOUCHER PDF */}
        {activeTab === 'negotiations' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900">
                Completed &amp; Active Rent Negotiations ({negotiations.length})
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                View flat owner details, tenant details, submitted verification documents, negotiated
                rent, and generate an official PDF voucher.
              </p>
            </div>

            {negotiations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                No rent negotiations submitted yet.
              </div>
            ) : (
              <div className="space-y-4">
                {negotiations.map((neg) => (
                  <div
                    key={neg._id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h3 className="text-lg font-extrabold text-slate-900">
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
                          {neg.propertyId?.address}, {neg.propertyId?.area}, {neg.propertyId?.city}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {neg.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleAdminRejectNeg(neg._id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminAcceptNeg(neg._id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Accept Bid
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDownloadVoucher(neg._id)}
                          disabled={downloadingVoucherId === neg._id}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <FileDown className="h-4 w-4" />
                          {downloadingVoucherId === neg._id
                            ? 'Generating PDF...'
                            : 'Generate Voucher PDF'}
                        </button>
                      </div>
                    </div>

                    {/* Rent Summary */}
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <div className="rounded-xl bg-slate-50 p-3.5">
                        <p className="text-[11px] font-semibold uppercase text-slate-500">
                          Original Asking Rent
                        </p>
                        <p className="mt-1 text-base font-bold text-slate-700 line-through">
                          {formatBDT(neg.askingRent)} / mo
                        </p>
                      </div>
                      <div className="rounded-xl bg-emerald-50 p-3.5">
                        <p className="text-[11px] font-semibold uppercase text-emerald-700">
                          Negotiated Flat Rent
                        </p>
                        <p className="mt-1 text-lg font-extrabold text-emerald-700">
                          {formatBDT(neg.offeredRent)} / mo
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3.5">
                        <p className="text-[11px] font-semibold uppercase text-slate-500">
                          Tenant Remarks
                        </p>
                        <p className="mt-1 text-xs text-slate-700">
                          {neg.message || 'No note provided'}
                        </p>
                      </div>
                    </div>

                    {/* Flat Owner & Tenant Details + Documents */}
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Flat Owner Details
                        </p>
                        <p className="mt-1.5 text-sm font-bold text-slate-900">
                          {neg.landlordId?.name}
                        </p>
                        <p className="text-xs text-slate-600">
                          Email: {neg.landlordId?.email} &bull; Phone: {neg.landlordId?.phone}
                        </p>
                        <div className="mt-3">
                          {neg.ownerDocumentUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveProof({
                                  name: neg.ownerDocumentName || 'Flat Owner Document',
                                  proofUrl: neg.ownerDocumentUrl,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                            >
                              <Eye className="h-3.5 w-3.5 text-emerald-600" />
                              View Owner Document ({neg.ownerDocumentName || 'Attached'})
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              No owner document uploaded
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                          Tenant Details
                        </p>
                        <p className="mt-1.5 text-sm font-bold text-slate-900">
                          {neg.tenantId?.name}
                        </p>
                        <p className="text-xs text-slate-600">
                          Email: {neg.tenantId?.email} &bull; Phone: {neg.tenantId?.phone}
                        </p>
                        <div className="mt-3">
                          {neg.tenantDocumentUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveProof({
                                  name: neg.tenantDocumentName || 'Tenant Document',
                                  proofUrl: neg.tenantDocumentUrl,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              <Eye className="h-3.5 w-3.5 text-emerald-600" />
                              View Tenant Document ({neg.tenantDocumentName || 'Attached'})
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              No tenant document uploaded
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TWO-PART USER DATABASE (OWNERS & RENTERS) */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  User Database (Owners &amp; Renters)
                </h2>
                <p className="text-xs text-slate-500">
                  Strictly restricted to Admins. View emails, contact numbers, and passwords.
                </p>
              </div>
              <div className="relative min-w-[240px]">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, or phone..."
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {renderUserTable(
              'Part 1: Owner Users (Landlords)',
              'bg-slate-900 text-white',
              owners,
              'Owners'
            )}

            {renderUserTable(
              'Part 2: Renter Users (Tenants)',
              'bg-emerald-100 text-emerald-800',
              renters,
              'Renters'
            )}
          </div>
        )}

        {/* TAB 3: ALL INVOICES & BILLING */}
        {activeTab === 'invoices' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Receipt className="h-5 w-5 text-emerald-600" />
                  Generate Invoice for Any Occupied Flat
                </h2>

                {occupiedWithTenants.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-amber-50 p-4 text-xs text-amber-800">
                    No occupied properties with assigned renters right now.
                  </p>
                ) : (
                  <form onSubmit={handleGenerateInvoice} className="mt-4 space-y-4">
                    {invoiceError && (
                      <div className="rounded-xl bg-red-50 px-3.5 py-2 text-xs text-red-700">
                        {invoiceError}
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Occupied Property
                      </label>
                      <select
                        value={selectedPropId}
                        onChange={(e) => setSelectedPropId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                      >
                        {occupiedWithTenants.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.title} (Renter: {p.currentTenantId?.name})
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
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Base Rent
                        </label>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800">
                          {formatBDT(baseRent)}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">Utilities</label>
                        <button
                          type="button"
                          onClick={() =>
                            setUtilities((prev) => [...prev, { name: '', amount: '', file: null }])
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add Row
                        </button>
                      </div>

                      <div className="space-y-2">
                        {utilities.map((u, idx) => (
                          <div
                            key={idx}
                            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                          >
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={u.name}
                                onChange={(e) =>
                                  setUtilities((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, name: e.target.value } : row
                                    )
                                  )
                                }
                                placeholder="Utility name"
                                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                              />
                              <input
                                type="number"
                                min="0"
                                value={u.amount}
                                onChange={(e) =>
                                  setUtilities((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, amount: e.target.value } : row
                                    )
                                  )
                                }
                                placeholder="BDT"
                                className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                              />
                            </div>
                            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-600">
                              <Upload className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="truncate">
                                {u.file ? u.file.name : 'Attach proof (optional)'}
                              </span>
                              <input
                                type="file"
                                accept="image/*,application/pdf"
                                onChange={(e) => {
                                  const f = e.target.files?.[0] || null;
                                  setUtilities((prev) =>
                                    prev.map((row, i) => (i === idx ? { ...row, file: f } : row))
                                  );
                                }}
                                className="hidden"
                              />
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
                      <span className="text-xs font-bold uppercase text-emerald-800">Total</span>
                      <span className="text-xl font-extrabold text-emerald-700">
                        {formatBDT(calculatedTotal)}
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={invoiceSubmitting}
                      className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {invoiceSubmitting ? 'Sending...' : 'Generate Invoice'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-extrabold text-slate-900">
                  All Platform Invoices ({invoices.length})
                </h2>

                {invoices.length === 0 ? (
                  <p className="mt-6 text-center text-sm text-slate-500">No invoices yet.</p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {invoices.map((inv) => (
                      <div key={inv._id} className="rounded-2xl border border-slate-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {inv.billingMonth} &mdash; {inv.propertyId?.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Owner: {inv.landlordId?.name} &bull; Renter: {inv.tenantId?.name}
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
                            <button
                              onClick={() => handleDeleteInvoice(inv._id)}
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                              title="Delete invoice"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-xs">
                          <div className="flex justify-between text-slate-600">
                            <span>Base Rent</span>
                            <span className="font-semibold">{formatBDT(inv.baseRent)}</span>
                          </div>
                          {inv.utilities?.map((u, idx) => (
                            <div key={idx} className="flex items-center justify-between text-slate-600">
                              <span className="flex items-center gap-2">
                                {u.name}
                                {u.proofUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setActiveProof(u)}
                                    className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700"
                                  >
                                    <Eye className="h-3 w-3" />
                                    Proof
                                  </button>
                                )}
                              </span>
                              <span className="font-semibold">{formatBDT(u.amount)}</span>
                            </div>
                          ))}
                          <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900">
                            <span>Total</span>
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

        {/* TAB 4: ADD MULTIPLE ADMINS */}
        {activeTab === 'admins' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <UserPlus className="h-5 w-5 text-emerald-600" />
                  Add New Admin
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Grant full Admin Panel access to another team member.
                </p>

                {adminError && (
                  <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {adminError}
                  </div>
                )}

                <form onSubmit={handleAddAdmin} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="e.g. Ayesha Siddiqua"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Admin Email
                    </label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin2@nibashaloy.com"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      required
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      placeholder="+880 17XX-XXXXXX"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Password (min 8 chars, upper, lower, number &amp; symbol)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="e.g. Admin@2026"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                    <PasswordChecklist password={adminPassword} />
                  </div>

                  <button
                    type="submit"
                    disabled={adminSubmitting}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {adminSubmitting ? 'Creating Admin...' : 'Create Admin Account'}
                  </button>
                </form>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Active Admins ({admins.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Contact</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {admins.map((a) => {
                        const isSelf = a._id === user.id;
                        return (
                          <tr key={a._id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-bold text-slate-900">
                              {a.name}{' '}
                              {isSelf && (
                                <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-700">
                                  You
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{a.email}</td>
                            <td className="px-4 py-3 text-slate-700">{a.phone}</td>
                            <td className="px-4 py-3">
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                                Active Admin
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(a)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Remove
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Property Modal */}
      <PropertyFormModal
        isOpen={propertyModalOpen}
        onClose={() => setPropertyModalOpen(false)}
        onSaved={fetchAdminData}
        editingProperty={editingProperty}
        ownersList={owners}
      />

      {/* Assign Renter Modal */}
      {assignModalProp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Assign Registered Renter</h3>
            <p className="mt-1 text-xs text-slate-500">
              Enter a registered tenant email for <strong>{assignModalProp.title}</strong>.
            </p>
            {assignError && (
              <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs text-red-700">
                {assignError}
              </div>
            )}
            <form onSubmit={handleAssignTenant} className="mt-4 space-y-4">
              <input
                type="email"
                required
                value={tenantEmailInput}
                onChange={(e) => setTenantEmailInput(e.target.value)}
                placeholder="tenant@nibashaloy.com"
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
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {assignLoading ? 'Assigning...' : 'Assign & Mark Occupied'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset User Password Modal */}
      {resetTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Reset User Password</h3>
            <p className="mt-1 text-xs text-slate-500">
              Set a new password for <strong>{resetTargetUser.name}</strong> ({resetTargetUser.email}
              ).
            </p>
            {resetError && (
              <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs text-red-700">
                {resetError}
              </div>
            )}
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <div>
                <input
                  type="text"
                  required
                  minLength={8}
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="New strong password (e.g. User@2026)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
                <PasswordChecklist password={newPasswordInput} />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTargetUser(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {resetLoading ? 'Updating...' : 'Save Password'}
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

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading...</div>}>
      <AdminPanelContent />
    </Suspense>
  );
}
