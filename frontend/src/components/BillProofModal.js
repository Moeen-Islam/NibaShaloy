'use client';

import { X, ExternalLink } from 'lucide-react';
import { resolveAssetUrl } from '@/lib/api';

export default function BillProofModal({ proof, onClose }) {
  if (!proof) return null;

  const fullUrl = resolveAssetUrl(proof.proofUrl);
  const isPdf = fullUrl.toLowerCase().endsWith('.pdf');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Utility Bill Proof: {proof.name}
            </h3>
            <p className="text-xs text-slate-500">Attached receipt or meter photo</p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={fullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open
            </a>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="max-h-[75vh] overflow-auto bg-slate-100 p-4 text-center">
          {isPdf ? (
            <iframe
              src={fullUrl}
              title={proof.name}
              className="h-[65vh] w-full rounded-xl border border-slate-200 bg-white"
            />
          ) : (
            <img
              src={fullUrl}
              alt={`${proof.name} proof`}
              className="mx-auto max-h-[68vh] rounded-xl object-contain shadow-sm"
            />
          )}
        </div>
      </div>
    </div>
  );
}
