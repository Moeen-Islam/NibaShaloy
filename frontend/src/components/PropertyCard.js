import Link from 'next/link';
import { BedDouble, Bath, MapPin, ArrowUpRight } from 'lucide-react';
import { formatBDT, resolveAssetUrl } from '@/lib/api';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80';

export default function PropertyCard({ property }) {
  const coverImage =
    property.images && property.images.length > 0
      ? resolveAssetUrl(property.images[0])
      : FALLBACK_IMAGE;

  return (
    <Link
      href={`/properties/${property._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={coverImage}
          alt={property.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {property.city}
          </span>
          <span className="rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
            {property.status}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-base font-bold text-slate-900 group-hover:text-emerald-700">
            {property.title}
          </h3>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-emerald-600" />
        </div>

        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-emerald-600" />
          {property.area}, {property.city}
        </p>

        <div className="mt-4 flex items-center gap-4 border-y border-slate-100 py-2.5 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <BedDouble className="h-4 w-4 text-slate-400" />
            {property.bedrooms} {property.bedrooms === 1 ? 'Bed' : 'Beds'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bath className="h-4 w-4 text-slate-400" />
            {property.bathrooms} {property.bathrooms === 1 ? 'Bath' : 'Baths'}
          </span>
        </div>

        {property.amenities?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {property.amenities.slice(0, 3).map((amenity) => (
              <span
                key={amenity}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {amenity}
              </span>
            ))}
            {property.amenities.length > 3 && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                +{property.amenities.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-baseline justify-between pt-4">
          <div>
            <span className="text-lg font-extrabold text-emerald-700">
              {formatBDT(property.monthlyRent)}
            </span>
            <span className="text-xs font-medium text-slate-500"> / month</span>
          </div>
          <span className="text-xs font-semibold text-emerald-600 group-hover:underline">
            View Details
          </span>
        </div>
      </div>
    </Link>
  );
}
