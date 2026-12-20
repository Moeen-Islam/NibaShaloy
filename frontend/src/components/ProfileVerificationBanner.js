'use client';

import { useState } from 'react';
import { ShieldAlert, Clock, Upload, CheckCircle2, Eye } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import BillProofModal from '@/components/BillProofModal';

const GOVT_DOC_TYPES = [
  'National ID (NID)',
  'Passport',
  'Driving License',
  'Govt. Birth Certificate',
];

export default function ProfileVerificationBanner({ roleLabel = 'account' }) {
  const { user, refreshUser } = useAuth();
  const [docType, setDocType] = useState('National ID (NID)');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  if (!user || user.role === 'admin' || user.verificationStatus === 'verified') {
    return null;
  }

  const isPending = user.verificationStatus === 'pending';
  const isRejected = user.verificationStatus === 'rejected';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!file) {
      setError('Please select your valid government-verified document (image or PDF).');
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
      setSuccess(data.message || 'Verification document submitted for Admin review.');
      setFile(null);
      await refreshUser();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload verification document');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`mt-6 rounded-2xl border p-5 shadow-sm ${
        isPending
          ? 'border-amber-200 bg-amber-50/80'
          : isRejected
          ? 'border-rose-200 bg-rose-50/80'
          : 'border-amber-300 bg-amber-50'
      }`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            {isPending ? (
              <Clock className="h-5 w-5 text-amber-600" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-rose-600" />
            )}
            <h2 className="text-base font-extrabold text-slate-900">
              {isPending
                ? 'Profile Verification Pending Admin Approval'
                : isRejected
                ? 'Profile Verification Rejected — Please Re-upload'
                : 'Verify Your Profile With a Valid Government Document'}
            </h2>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
            {isPending ? (
              <>
                Your <strong>{user.govtDocType || 'government document'}</strong> has been submitted
                to the Admin team. Once approved, you will be able to{' '}
                {user.role === 'landlord' ? 'post and manage flat listings' : 'bid and rent flats'}.
              </>
            ) : (
              <>
                Every {roleLabel} must be verified by an Admin using a valid government-issued
                document (NID, Passport, or Driving License) before{' '}
                {user.role === 'landlord' ? 'posting flats' : 'renting or bidding on a flat'}.
              </>
            )}
          </p>

          {isRejected && user.verificationNote && (
            <p className="mt-2 rounded-lg bg-white/80 px-3 py-1.5 text-xs font-semibold text-rose-700">
              Admin Note: {user.verificationNote}
            </p>
          )}

          {isPending && user.govtDocUrl && (
            <button
              type="button"
              onClick={() =>
                setPreviewDoc({
                  name: `${user.govtDocType || 'Govt Document'} (${user.govtDocName || 'Uploaded'})`,
                  proofUrl: user.govtDocUrl,
                })
              }
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-amber-100/50"
            >
              <Eye className="h-3.5 w-3.5 text-emerald-600" />
              View Submitted Document
            </button>
          )}
        </div>

        {/* Upload / Re-upload Form */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          {success && (
            <p className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {success}
            </p>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500"
            >
              {GOVT_DOC_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-600 hover:border-emerald-500">
              <Upload className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="truncate">{file ? file.name : 'Choose NID / Doc'}</span>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting
              ? 'Uploading Document...'
              : isPending
              ? 'Replace Submitted Document'
              : 'Submit Govt. Document for Verification'}
          </button>
        </form>
      </div>

      <BillProofModal proof={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
