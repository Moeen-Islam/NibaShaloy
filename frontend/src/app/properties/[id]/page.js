'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  BedDouble,
  Bath,
  MapPin,
  Phone,
  Mail,
  MessageSquare,
  CheckCircle2,
  User as UserIcon,
  BadgeDollarSign,
  Upload,
  ShieldCheck,
} from 'lucide-react';
import api, { formatBDT, resolveAssetUrl } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [property, setProperty] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isOccupiedBlocked, setIsOccupiedBlocked] = useState(false);

  // Rent Negotiation / Bid state
  const [offeredRent, setOfferedRent] = useState('');
  const [bidMessage, setBidMessage] = useState('');
  const [bidDocument, setBidDocument] = useState(null);
  const [bidSubmitting, setBidSubmitting] = useState(false);
  const [bidSuccess, setBidSuccess] = useState('');
  const [bidError, setBidError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    const fetchProperty = async () => {
      try {
        const { data } = await api.get(`/properties/${id}`);
        setProperty(data);
        setIsOccupiedBlocked(false);
      } catch (err) {
        if (err.response?.status === 403) {
          setIsOccupiedBlocked(true);
          setError(
            err.response?.data?.message ||
              'This property is already rented/occupied and is no longer open for visits.'
          );
        } else {
          setError('Property not found or unavailable.');
        }
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchProperty();
  }, [id, authLoading, user]);

  const handleSubmitBid = async (e) => {
    e.preventDefault();
    setBidError('');
    setBidSuccess('');

    if (!bidDocument) {
      setBidError('Please upload your NID or a valid government-verified document (required).');
      return;
    }

    setBidSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('propertyId', property._id);
      formData.append('offeredRent', offeredRent);
      formData.append('message', bidMessage);
      formData.append('document', bidDocument);
      await api.post('/negotiations', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBidSuccess('Your negotiated rent bid has been sent to the flat owner!');
      setBidMessage('');
      setBidDocument(null);
    } catch (err) {
      setBidError(err.response?.data?.message || 'Failed to submit bid');
    } finally {
      setBidSubmitting(false);
    }
  };

  const handleChatWithOwner = () => {
    if (!property?.landlordId) return;

    if (!user) {
      router.push(`/login?redirect=/properties/${property._id}`);
      return;
    }

    const ownerId = property.landlordId._id;
    if (user.id === ownerId) {
      router.push('/dashboard/landlord?tab=messages');
      return;
    }

    const baseDashboard =
      user.role === 'landlord' ? '/dashboard/landlord' : '/dashboard/tenant';
    router.push(
      `${baseDashboard}?tab=messages&propertyId=${property._id}&otherUserId=${ownerId}`
    );
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase ${
              isOccupiedBlocked
                ? 'bg-amber-100 text-amber-800'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isOccupiedBlocked ? 'Rented / Occupied' : 'Unavailable'}
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            {isOccupiedBlocked ? 'This Flat Has Already Been Rented' : error || 'Not Found'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isOccupiedBlocked
              ? 'This property is currently occupied and cannot be visited by other tenants.'
              : 'The listing you requested could not be found.'}
          </p>
          <Link
            href="/properties"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Available Flats
          </Link>
        </div>
      </div>
    );
  }

  const images =
    property.images && property.images.length > 0
      ? property.images.map(resolveAssetUrl)
      : [FALLBACK_IMAGE];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/properties"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all properties
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Left: Gallery + Description */}
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="relative aspect-[16/10] w-full bg-slate-100">
              <img
                src={images[activeImage] || FALLBACK_IMAGE}
                alt={property.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-4 top-4 flex items-center gap-2">
                <span className="rounded-full bg-slate-900/80 px-3.5 py-1 text-xs font-semibold text-white">
                  {property.city}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                    property.status === 'available'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-500 text-white'
                  }`}
                >
                  {property.status}
                </span>
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto border-t border-slate-100 p-3">
                {images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      activeImage === idx
                        ? 'border-emerald-600'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`View ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {property.title}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <MapPin className="h-4 w-4 text-emerald-600" />
              {property.address} ({property.area}, {property.city})
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4 rounded-2xl bg-slate-50 p-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Monthly Rent</p>
                <p className="mt-1 text-lg font-extrabold text-emerald-700">
                  {formatBDT(property.monthlyRent)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Bedrooms</p>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-slate-900">
                  <BedDouble className="h-5 w-5 text-slate-500" />
                  {property.bedrooms}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Bathrooms</p>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-slate-900">
                  <Bath className="h-5 w-5 text-slate-500" />
                  {property.bathrooms}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-base font-bold text-slate-900">About this property</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {property.description}
              </p>
            </div>

            {property.amenities?.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="text-base font-bold text-slate-900">Amenities &amp; Features</h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {property.amenities.map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Landlord Card & Chat CTA */}
        <div className="space-y-6">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="border-b border-slate-100 pb-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Base Monthly Rent
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-emerald-700">
                  {formatBDT(property.monthlyRent)}
                </span>
                <span className="text-sm text-slate-500">/ month</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Utilities billed transparently each month with proof attachments.
              </p>
            </div>

            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Property Owner
              </p>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <UserIcon className="h-5 w-5" />
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    {property.landlordId?.name || 'Property Owner'}
                    {property.landlordId?.verificationStatus === 'verified' && (
                      <span
                        title="Admin checked this owner's government ID (NID, Passport, or Driving License)"
                        className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        ID Verified
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-emerald-600">Direct Landlord &bull; Zero Broker</p>
                </div>
              </div>

              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                {property.landlordId?.verificationStatus === 'verified'
                  ? 'Identity verified by Admin using a government-issued ID (NID, Passport, or Driving License). Properties are not physically inspected.'
                  : 'Owner identity verification is pending Admin document review.'}
              </p>

              <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                {property.landlordId?.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <a
                      href={`tel:${property.landlordId.phone.replace(/[^\d+]/g, '')}`}
                      className="font-medium text-slate-700 transition hover:text-emerald-700 hover:underline"
                    >
                      {property.landlordId.phone}
                    </a>
                  </p>
                )}
                {property.landlordId?.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <a
                      href={`mailto:${property.landlordId.email}`}
                      className="truncate font-medium text-slate-700 transition hover:text-emerald-700 hover:underline"
                    >
                      {property.landlordId.email}
                    </a>
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={handleChatWithOwner}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <MessageSquare className="h-4 w-4" />
              Chat with Owner
            </button>

            {!user && (
              <p className="mt-2.5 text-center text-[11px] text-slate-500">
                You&apos;ll be asked to log in before starting a conversation or bidding.
              </p>
            )}

            {/* Negotiated Rent Bid Section */}
            {property.status === 'available' && user?.role === 'tenant' && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <BadgeDollarSign className="h-4 w-4 text-emerald-600" />
                  Place Negotiated Rent Bid
                </h3>
                {user.verificationStatus !== 'verified' ? (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                    <p className="font-bold">Profile Verification Required</p>
                    <p className="mt-1">
                      You must verify your profile with a valid government document (and get Admin
                      approval) before bidding or renting a flat.
                    </p>
                    <Link
                      href="/profile"
                      className="mt-2 inline-block font-bold text-emerald-700 underline"
                    >
                      Go to Profile &amp; Verify &rarr;
                    </Link>
                  </div>
                ) : (
                  <>
                    <p className="mt-1 text-[11px] text-slate-500">
                      After negotiating with the owner, submit your agreed rent offer (BDT/month) and
                      attach your NID or valid government-verified document (required).
                    </p>

                    {bidError && (
                      <div className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                        {bidError}
                      </div>
                    )}
                    {bidSuccess && (
                      <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                        {bidSuccess}{' '}
                        <Link href="/dashboard/tenant?tab=negotiations" className="font-bold underline">
                          Track bid
                        </Link>
                      </div>
                    )}

                    <form onSubmit={handleSubmitBid} className="mt-3 space-y-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Negotiated Rent Bid (BDT / month)
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={offeredRent}
                          onChange={(e) => setOfferedRent(e.target.value)}
                          placeholder={`e.g. ${Math.max(1000, property.monthlyRent - 4000)}`}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Note for Owner (optional)
                        </label>
                        <input
                          type="text"
                          value={bidMessage}
                          onChange={(e) => setBidMessage(e.target.value)}
                          placeholder="e.g. Agreed after chat for 22,000/month"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Necessary Document (NID / Valid Govt. Verified Document){' '}
                          <span className="text-rose-600">*</span>
                        </label>
                        <label
                          className={`flex cursor-pointer items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-xs hover:border-emerald-500 ${
                            bidDocument
                              ? 'border-emerald-400 bg-emerald-50/50 text-emerald-800'
                              : 'border-slate-300 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <Upload className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="truncate">
                            {bidDocument ? bidDocument.name : 'Upload NID or Govt. Verified Doc (Required)'}
                          </span>
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => setBidDocument(e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={bidSubmitting}
                        className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                      >
                        {bidSubmitting ? 'Submitting Bid...' : 'Submit Negotiated Bid'}
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
