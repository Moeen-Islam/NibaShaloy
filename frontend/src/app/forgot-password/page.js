'use client';

import { useState } from 'react';
import Link from 'next/link';
import { KeyRound, Mail, ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '@/lib/api';
import PasswordChecklist, { isStrongPassword } from '@/components/PasswordChecklist';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1); // 1 = enter email, 2 = enter 6-digit email code & new password, 3 = success
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setInfoMsg(data.message);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send verification email');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (!isStrongPassword(newPassword)) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email,
        code,
        newPassword,
      });
      setInfoMsg(data.message);
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            {step === 3 ? 'Password Reset Complete' : 'Recover Your Account'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {step === 1
              ? 'Enter your registered email address to receive a 6-digit verification code.'
              : step === 2
              ? 'Check your email inbox for the 6-digit code and set a new password.'
              : 'Your account password has been updated.'}
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleRequestCode} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <Mail className="h-4 w-4" />
              {submitting ? 'Sending Email Code...' : 'Send 6-Digit Email Code'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
              {infoMsg}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                pattern="\d{6}"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-center font-mono text-xl font-bold tracking-[0.4em] outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                New Password (min 8 chars, upper, lower, number &amp; symbol)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="e.g. Dhaka@2026"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
              <PasswordChecklist password={newPassword} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || code.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting ? 'Verifying & Saving...' : 'Verify Code & Reset Password'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setCode('');
                  setError('');
                }}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change Email
              </button>
              <button
                type="button"
                onClick={() => handleRequestCode()}
                disabled={submitting}
                className="font-semibold text-emerald-600 hover:underline disabled:opacity-50"
              >
                Resend 6-digit code
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div className="mt-6 space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              {infoMsg}
            </div>
            <Link
              href="/login"
              className="block w-full rounded-xl bg-emerald-600 py-3 text-center text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Go to Login
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-slate-600">
          Remembered your password?{' '}
          <Link href="/login" className="font-semibold text-emerald-600 hover:underline">
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}
