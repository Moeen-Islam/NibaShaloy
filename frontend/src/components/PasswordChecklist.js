'use client';

import { CheckCircle2, Circle } from 'lucide-react';

export const getPasswordChecks = (password = '') => [
  { label: 'Minimum 8 characters', passed: password.length >= 8 },
  { label: 'At least 1 uppercase letter (A-Z)', passed: /[A-Z]/.test(password) },
  { label: 'At least 1 lowercase letter (a-z)', passed: /[a-z]/.test(password) },
  { label: 'At least 1 number (0-9)', passed: /[0-9]/.test(password) },
  { label: 'At least 1 symbol (!@#$%^&*)', passed: /[^A-Za-z0-9]/.test(password) },
];

export const isStrongPassword = (password = '') =>
  getPasswordChecks(password).every((rule) => rule.passed);

export default function PasswordChecklist({ password = '' }) {
  const checks = getPasswordChecks(password);

  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
      <p className="mb-1.5 text-[11px] font-semibold text-slate-600">
        Password security requirements:
      </p>
      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {checks.map((rule) => (
          <li
            key={rule.label}
            className={`flex items-center gap-1.5 text-[11px] font-medium ${
              rule.passed ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            {rule.passed ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
