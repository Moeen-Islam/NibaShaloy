'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { UserPlus, Home, Building2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import PasswordChecklist, { isStrongPassword } from '@/components/PasswordChecklist';
import PasswordInput from '@/components/PasswordInput';

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

function validatePhoneInput(value) {
  const cleaned = value.trim().replace(/[\s-]/g, '');
  if (!cleaned) return { valid: false, cleaned, message: 'Contact number is required.' };
  if (!/^\d{11}$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      message: 'Phone number must be exactly 11 digits (e.g. 01712345678).',
    };
  }
  if (!BD_PHONE_REGEX.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      message: 'Enter a valid 11-digit Bangladesh mobile number starting with 013–019.',
    };
  }
  return { valid: true, cleaned, message: '' };
}

function RegisterFormContent() {
  const { register } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get('role') === 'landlord' ? 'landlord' : 'tenant';

  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const phoneCheck = validatePhoneInput(phone);
    if (!phoneCheck.valid) {
      setError(phoneCheck.message);
      return;
    }
    if (!isStrongPassword(password)) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const user = await register({
        name,
        email,
        phone: phoneCheck.cleaned,
        password,
        role,
      });
      router.push(user.role === 'landlord' ? '/dashboard/landlord' : '/dashboard/tenant');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-lg flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            Create Your Nibashaloy Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose whether you&apos;re looking to rent or managing properties.
          </p>
        </div>

        {/* Role Selector */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('tenant')}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-4 text-center transition ${
              role === 'tenant'
                ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <Home className="h-5 w-5" />
            <span className="text-sm font-bold">I&apos;m a Tenant</span>
            <span className="text-[11px] opacity-80">Find flats &amp; bid rent</span>
          </button>

          <button
            type="button"
            onClick={() => setRole('landlord')}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-4 text-center transition ${
              role === 'landlord'
                ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <Building2 className="h-5 w-5" />
            <span className="text-sm font-bold">I&apos;m a Landlord</span>
            <span className="text-[11px] opacity-80">List flats &amp; send invoices</span>
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tariqul Islam"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Contact Number (11 digits)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01712345678"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${
                  phone && !validatePhoneInput(phone).valid
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20'
                }`}
              />
              {phone && !validatePhoneInput(phone).valid && (
                <p className="mt-1 text-[11px] font-medium text-red-600">
                  {validatePhoneInput(phone).message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Password (min 8 chars, upper, lower, number &amp; symbol)
            </label>
            <PasswordInput
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="e.g. Dhaka@2026"
              autoComplete="new-password"
            />
            <PasswordChecklist password={password} />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {submitting
              ? 'Creating account...'
              : `Create ${role === 'landlord' ? 'Landlord' : 'Tenant'} Account`}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-emerald-600 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-slate-500">Loading...</div>}>
      <RegisterFormContent />
    </Suspense>
  );
}
