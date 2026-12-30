'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Filter, RotateCcw, Search, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import api, { AMENITY_OPTIONS, DISTRICTS } from '@/lib/api';
import PropertyCard from '@/components/PropertyCard';

const PRICE_PRESETS = [
  { label: 'Any Price', min: '', max: '' },
  { label: 'Under ৳15k', min: '', max: '15000' },
  { label: '৳15k – ৳25k', min: '15000', max: '25000' },
  { label: '৳25k – ৳40k', min: '25000', max: '40000' },
  { label: '৳40k+', min: '40000', max: '' },
];

function PropertiesCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [city, setCity] = useState(searchParams.get('city') || '');
  const [area, setArea] = useState(searchParams.get('area') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [minRent, setMinRent] = useState(searchParams.get('minRent') || '');
  const [maxRent, setMaxRent] = useState(searchParams.get('maxRent') || '');
  const [bedrooms, setBedrooms] = useState(searchParams.get('bedrooms') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Sync URL query params (e.g. clicking footer district links while already on /properties)
  useEffect(() => {
    setCity(searchParams.get('city') || '');
    setArea(searchParams.get('area') || '');
    setSearch(searchParams.get('search') || '');
    setMinRent(searchParams.get('minRent') || '');
    setMaxRent(searchParams.get('maxRent') || '');
    setBedrooms(searchParams.get('bedrooms') || '');
    setSort(searchParams.get('sort') || 'newest');
  }, [searchParams]);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (city) params.set('city', city);
      if (area.trim()) params.set('area', area.trim());
      if (search.trim()) params.set('search', search.trim());
      if (minRent) params.set('minRent', minRent);
      if (maxRent) params.set('maxRent', maxRent);
      if (bedrooms) params.set('bedrooms', bedrooms);
      if (sort && sort !== 'newest') params.set('sort', sort);
      if (selectedAmenities.length > 0) {
        params.set('amenities', selectedAmenities.join(','));
      }

      const { data } = await api.get(`/properties?${params.toString()}`);
      setProperties(data);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [city, area, search, minRent, maxRent, bedrooms, sort, selectedAmenities]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProperties();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchProperties]);

  const toggleAmenity = (amenity) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const resetFilters = () => {
    setCity('');
    setArea('');
    setSearch('');
    setMinRent('');
    setMaxRent('');
    setBedrooms('');
    setSort('newest');
    setSelectedAmenities([]);
    router.replace('/properties');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Browse Available Properties
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter available flats across all 64 districts of Bangladesh by area and monthly rent
            budget. Landlords are identity-verified via Admin review of their NID, Passport, or
            Driving License.
          </p>
        </div>

        <button
          onClick={() => setShowMobileFilters((p) => !p)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {showMobileFilters ? 'Hide Filters' : 'Show Filters'}
        </button>
      </div>

      {/* Quick Top Filter Bar (District + Area + Price Sort) */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
            District / Area (64 Districts)
          </label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-emerald-500"
          >
            <option value="">All 64 Districts</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Neighborhood / Sub-area
          </label>
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="e.g. Zindabazar, Dhanmondi"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Max Price (BDT / Month)
          </label>
          <input
            type="number"
            min="0"
            value={maxRent}
            onChange={(e) => setMaxRent(e.target.value)}
            placeholder="e.g. 25000"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Sort Results
          </label>
          <div className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm font-medium text-slate-800 outline-none focus:border-emerald-500"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-4">
        {/* Filter Sidebar */}
        <aside
          className={`${
            showMobileFilters ? 'block' : 'hidden'
          } space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:block lg:self-start`}
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Filter className="h-4 w-4 text-emerald-600" />
              Detailed Filters
            </h2>
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Search Keyword
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Title, road, or keyword..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              District (All 64 Districts)
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
            >
              <option value="">All 64 Districts</option>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Price Filter (Monthly Rent BDT)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                value={minRent}
                onChange={(e) => setMinRent(e.target.value)}
                placeholder="Min ৳"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <input
                type="number"
                min="0"
                value={maxRent}
                onChange={(e) => setMaxRent(e.target.value)}
                placeholder="Max ৳"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((preset) => {
                const isSelected = minRent === preset.min && maxRent === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMinRent(preset.min);
                      setMaxRent(preset.max);
                    }}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Bedrooms
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {[
                { label: 'Any', val: '' },
                { label: '1', val: '1' },
                { label: '2', val: '2' },
                { label: '3', val: '3' },
                { label: '4+', val: '4' },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setBedrooms(opt.val)}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                    bedrooms === opt.val
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Amenities
            </label>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((amenity) => {
                const active = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>
              {loading
                ? 'Searching flats...'
                : `${properties.length} available ${
                    properties.length === 1 ? 'property' : 'properties'
                  } found${city ? ` in ${city}` : ''}`}
            </span>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : properties.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-bold text-slate-800">
                No matching properties found{city ? ` in ${city}` : ''}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try choosing another district or widening your monthly rent price range.
              </p>
              <button
                onClick={resetFilters}
                className="mt-4 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {properties.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PropertiesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
          Loading listings...
        </div>
      }
    >
      <PropertiesCatalog />
    </Suspense>
  );
}
