'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User as UserIcon,
  Mail,
  Phone,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Upload,
  CheckCircle2,
  Eye,
  LayoutDashboard,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import BillProofModal from '@/components/BillProofModal';

const GOVT_DOC_TYPES = [
  'National ID (NID)',
  'Passport',
  'Driving License',
  'Govt. Birth Certificate',
];

export default function ProfilePage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();

  const [docType, setDocType] = useState('National ID (NID)');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login?redirect=/profile');
    }
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return <div className="py-20 text-center text-sm text-slate-500">Loading profile...</div>;
  }

  const vStatus = user.verificationStatus || 'unverified';
  const isVerified = vStatus === 'verified';
  const isPending = vStatus === 'pending';
  const isRejected = vStatus === 'rejected';

  const dashboardHref =
    user.role === 'admin'
      ? '/dashboard/admin'
      : user.role === 'landlord'
      ? '/dashboard/landlord'
      : '/dashboard/tenant';

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!file) {
      setError('Please choose a valid government document (image or PDF).');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('govtDocType', docType);
      formData.append('document', file);

      const { data } = await api.post('/auth/submit-verification', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess(
        data.message || 'Document uploaded! Admin will verify your profile shortly.'
      );
      setFile(null);
      await refreshUser();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit document');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Account Profile
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            My Profile &amp; Verification
          </h1>
        </div>
        <Link
          href={dashboardHref}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <LayoutDashboard className="h-4 w-4 text-emerald-600" />
          Back to Dashboard
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 text-2xl font-extrabold text-white shadow-sm">
              {user.name?.charAt(0)?.toUpperCase() || <UserIcon className="h-7 w-7" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900">{user.name}</h2>
                {isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Verified
                  </span>
                ) : isPending ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                    <Clock className="h-3.5 w-3.5" />
                    Pending Verification
                  </span>
                ) : isRejected ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Rejected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Unverified
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {user.role === 'landlord'
                  ? 'Flat Owner (Landlord)'
                  : user.role === 'admin'
                  ? 'System Admin'
                  : 'Tenant (Renter)'}
              </p>
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Mail className="h-3.5 w-3.5 text-emerald-600" />
              Email Address
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">{user.email}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Phone className="h-3.5 w-3.5 text-emerald-600" />
              Contact Number
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">{user.phone}</p>
          </div>
        </div>
      </div>

      {/* Verification Section (Owners & Tenants) */}
      {user.role !== 'admin' && (
        <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Government Document Verification
          </h3>

          {isVerified ? (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 text-sm font-extrabold text-emerald-900">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    Your profile is verified!
                  </p>
                  <p className="mt-1 text-xs text-emerald-800">
                    {user.role === 'landlord'
                      ? 'You can now post flat listings, review tenant bids, and issue invoices.'
                      : 'You can now place negotiated rent bids and rent flats across all 64 districts.'}
                  </p>
                  {user.govtDocType && (
                    <p className="mt-2 text-xs text-emerald-700">
                      Verified Document: <strong>{user.govtDocType}</strong>
                      {user.verifiedAt
                        ? ` • Approved ${new Date(user.verifiedAt).toLocaleDateString()}`
                        : ''}
                    </p>
                  )}
                </div>

                {user.govtDocUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        name: `${user.govtDocType || 'Govt Document'}`,
                        proofUrl: user.govtDocUrl,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/50"
                  >
                    <Eye className="h-4 w-4" />
                    View Verified Document
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              <div
                className={`rounded-2xl border p-4 text-xs ${
                  isPending
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : isRejected
                    ? 'border-rose-200 bg-rose-50 text-rose-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {isPending ? (
                  <p>
                    <strong>Pending Admin Approval:</strong> Your{' '}
                    <strong>{user.govtDocType || 'government document'}</strong> has been submitted.
                    Once an Admin verifies it, your profile will show a <strong>Verified</strong>{' '}
                    badge and unlock{' '}
                    {user.role === 'landlord' ? 'flat posting' : 'renting & bidding'}.
                  </p>
                ) : isRejected ? (
                  <div>
                    <p className="font-bold">Verification Rejected — Please Upload Again</p>
                    {user.verificationNote && <p className="mt-1">Reason: {user.verificationNote}</p>}
                  </div>
                ) : (
                  <p>
                    <strong>Action Required:</strong> Upload a valid government-verified document
                    (such as NID, Passport, or Driving License). You will be allowed to{' '}
                    <strong>{user.role === 'landlord' ? 'post flats' : 'rent flats'}</strong> as
                    soon as an Admin approves your verification.
                  </p>
                )}

                {user.govtDocUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        name: `${user.govtDocType || 'Govt Document'}`,
                        proofUrl: user.govtDocUrl,
                      })
                    }
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    <Eye className="h-3.5 w-3.5 text-emerald-600" />
                    View Submitted Document ({user.govtDocName || 'Uploaded'})
                  </button>
                )}
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}
              {success && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {success}
                </div>
              )}

              <form onSubmit={handleUpload} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Valid Govt. Document Type
                    </label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                    >
                      {GOVT_DOC_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Upload Document (Image or PDF)
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 hover:border-emerald-500">
                      <Upload className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate">
                        {file ? file.name : 'Choose NID / Passport / License'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" />
                  {submitting
                    ? 'Uploading Document...'
                    : isPending
                    ? 'Update Submitted Document'
                    : 'Upload & Request Verification'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      <BillProofModal proof={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
