'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  Search,
  User as UserIcon,
  ShieldCheck,
  BellRing,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, logout, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const dashboardHref =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'landlord'
      ? '/dashboard/landlord'
      : '/dashboard/tenant';

  const isVerified = user?.verificationStatus === 'verified';
  const needsVerificationNotice =
    user && user.role !== 'admin' && user.verificationStatus !== 'verified';

  const navLinkClass = (href) =>
    `text-sm font-medium transition-colors ${
      pathname === href
        ? 'text-emerald-600'
        : 'text-slate-600 hover:text-emerald-600'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Nibashaloy
            </span>
            <span className="hidden text-[11px] font-medium text-emerald-600 sm:block">
              Bangladesh Rentals &amp; Billing
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          <Link href="/" className={navLinkClass('/')}>
            Home
          </Link>
          <Link
            href="/properties"
            className={`${navLinkClass('/properties')} inline-flex items-center gap-1.5`}
          >
            <Search className="h-4 w-4" />
            Browse Flats
          </Link>
          {user && (
            <>
              <Link
                href={dashboardHref}
                className={`${navLinkClass(dashboardHref)} inline-flex items-center gap-1.5`}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <Link
                href="/profile"
                className={`${navLinkClass('/profile')} inline-flex items-center gap-1.5`}
              >
                <UserIcon className="h-4 w-4" />
                Profile
              </Link>
            </>
          )}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-100" />
          ) : user ? (
            <div className="flex items-center gap-3">
              {needsVerificationNotice && (
                <Link
                  href="/profile"
                  title="Profile verification required"
                  className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200"
                >
                  <BellRing className="h-4 w-4 animate-pulse" />
                  <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-600" />
                </Link>
              )}

              <Link href="/profile" className="text-right hover:opacity-80">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold text-slate-800">
                  {user.name}
                  {isVerified && (
                    <span
                      title="Identity Verified: Admin checked your government ID (NID, Passport, or Driving License)"
                      className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      ID Verified
                    </span>
                  )}
                </p>
                <p className="text-[11px] capitalize text-emerald-600">{user.role}</p>
              </Link>

              <Link
                href={dashboardHref}
                className="rounded-lg bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                My Portal
              </Link>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Website-wide Notification Banner for Unverified / Pending Owners & Tenants */}
      {needsVerificationNotice && (
        <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-2">
            <div className="flex items-center gap-2 font-medium">
              <BellRing className="h-4 w-4 shrink-0 text-amber-600" />
              {user.verificationStatus === 'pending' ? (
                <span>
                  <strong>Notification:</strong> Your government document is pending Admin
                  approval. Once verified, your profile will show a Verified badge.
                </span>
              ) : (
                <span>
                  <strong>Notification:</strong> Your profile needs to be verified with a valid
                  government document before{' '}
                  <strong>{user.role === 'landlord' ? 'posting a flat' : 'renting a flat'}</strong>
                  .
                </span>
              )}
            </div>

            {pathname !== '/profile' && (
              <Link
                href="/profile"
                className="rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-amber-700"
              >
                {user.verificationStatus === 'pending' ? 'View Profile' : 'Go to Profile & Verify'}
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Home
            </Link>
            <Link
              href="/properties"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Browse Flats
            </Link>
            {user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <span>My Profile</span>
                  {isVerified ? (
                    <span
                      title="Identity Verified: Admin checked your government ID (NID, Passport, or Driving License)"
                      className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                    >
                      ID Verified
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      Verify Needed
                    </span>
                  )}
                </Link>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700"
                >
                  {user.role === 'admin'
                    ? 'Admin Panel'
                    : user.role === 'landlord'
                    ? 'Landlord Dashboard'
                    : 'Tenant Dashboard'}
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700"
                >
                  Logout ({user.name})
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-slate-200 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-emerald-600 py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
