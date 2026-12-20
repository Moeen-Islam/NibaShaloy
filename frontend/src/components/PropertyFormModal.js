'use client';

import { useEffect, useState } from 'react';
import { X, Upload } from 'lucide-react';
import api, { AMENITY_OPTIONS, CITIES } from '@/lib/api';

const EMPTY_OWNERS = [];

export default function PropertyFormModal({ isOpen, onClose, onSaved, editingProperty, ownersList = EMPTY_OWNERS }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [bedrooms, setBedrooms] = useState('2');
  const [bathrooms, setBathrooms] = useState('2');
  const [amenities, setAmenities] = useState([]);
  const [status, setStatus] = useState('available');
  const [imageUrlsText, setImageUrlsText] = useState('');
  const [files, setFiles] = useState([]);
  const [selectedOwnerId, setSelectedOwnerId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingProperty) {
      setTitle(editingProperty.title || '');
      setDescription(editingProperty.description || '');
      setCity(editingProperty.city || 'Dhaka');
      setArea(editingProperty.area || '');
      setAddress(editingProperty.address || '');
      setMonthlyRent(String(editingProperty.monthlyRent ?? ''));
      setBedrooms(String(editingProperty.bedrooms ?? '2'));
      setBathrooms(String(editingProperty.bathrooms ?? '2'));
      setAmenities(editingProperty.amenities || []);
      setStatus(editingProperty.status || 'available');
      setImageUrlsText('');
      setFiles([]);
      setSelectedOwnerId(editingProperty.landlordId?._id || editingProperty.landlordId || '');
    } else {
      setTitle('');
      setDescription('');
      setCity('Dhaka');
      setArea('');
      setAddress('');
      setMonthlyRent('');
      setBedrooms('2');
      setBathrooms('2');
      setAmenities([]);
      setStatus('available');
      setImageUrlsText('');
      setFiles([]);
      setSelectedOwnerId(ownersList.length > 0 ? ownersList[0]._id : '');
    }
    setError('');
  }, [editingProperty, isOpen, ownersList]);

  if (!isOpen) return null;

  const toggleAmenity = (item) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('city', city);
      formData.append('area', area);
      formData.append('address', address);
      formData.append('monthlyRent', monthlyRent);
      formData.append('bedrooms', bedrooms);
      formData.append('bathrooms', bathrooms);
      formData.append('amenities', JSON.stringify(amenities));
      if (!editingProperty && selectedOwnerId) {
        formData.append('landlordId', selectedOwnerId);
      }

      if (editingProperty) {
        formData.append('status', status);
        formData.append('existingImages', JSON.stringify(editingProperty.images || []));
      }

      if (imageUrlsText.trim()) {
        const urls = imageUrlsText
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean);
        formData.append('imageUrls', JSON.stringify(urls));
      }

      for (const file of files) {
        formData.append('images', file);
      }

      if (editingProperty) {
        await api.put(`/properties/${editingProperty._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/properties', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save property');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {editingProperty ? 'Edit Property' : 'Add New Property'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {!editingProperty && ownersList.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Assign Property Owner (Landlord)
              </label>
              <select
                value={selectedOwnerId}
                onChange={(e) => setSelectedOwnerId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              >
                {ownersList.map((owner) => (
                  <option key={owner._id} value={owner._id}>
                    {owner.name} ({owner.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Property Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sunlit 3-Bed Family Flat in Dhanmondi"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                District (All 64 Districts)
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Area / Neighborhood
              </label>
              <input
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Uttara, Khulshi, Sonadanga"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Address</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House/Plot, Road, Block, Postal Code"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Monthly Rent (BDT)
              </label>
              <input
                type="number"
                required
                min="0"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                placeholder="25000"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Bedrooms</label>
              <input
                type="number"
                required
                min="0"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Bathrooms</label>
              <input
                type="number"
                required
                min="0"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {editingProperty && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Flat Availability Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              >
                <option value="available">Available (Open for Tenants)</option>
                <option value="occupied">Rented / Occupied (Hide from Other Tenants)</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe floor level, natural light, family/bachelor preference, water/gas setup..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">Amenities</label>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((item) => {
                const selected = amenities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAmenity(item)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Upload Photos (JPG/PNG)
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-600 hover:border-emerald-500">
                <Upload className="h-4 w-4 text-emerald-600" />
                <span>
                  {files.length > 0 ? `${files.length} file(s) selected` : 'Choose property images'}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Or Image URLs (comma-separated)
              </label>
              <input
                type="text"
                value={imageUrlsText}
                onChange={(e) => setImageUrlsText(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : editingProperty
                ? 'Save Changes'
                : 'Publish Property'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
