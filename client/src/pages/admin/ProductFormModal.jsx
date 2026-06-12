import { useEffect, useMemo, useRef, useState } from 'react';
import api, { resolveImage } from '../../api/client.js';
import { CATEGORIES } from '../../constants/categories.js';
import { useToast } from '../../context/ToastContext.jsx';

// Add/Edit product modal. When `product` is provided it edits, otherwise
// it creates. Calls onSaved() after a successful save.
export default function ProductFormModal({ product, onClose, onSaved }) {
  const editing = Boolean(product);
  const { toast } = useToast();
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    category: CATEGORIES[0].slug,
  });
  const [file, setFile] = useState(null);
  const [imageUrl, setImageUrl] = useState(''); // pasted link
  const [imageMode, setImageMode] = useState('upload'); // 'upload' | 'url'
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Populate fields when editing.
  useEffect(() => {
    if (product) {
      setForm({
        name: product.name ?? '',
        description: product.description ?? '',
        price: String(product.price ?? ''),
        category: product.category ?? CATEGORIES[0].slug,
      });
      // If the existing image is an external link, prefill URL mode.
      const existing = product.image_url || '';
      if (/^https?:\/\//i.test(existing)) {
        setImageMode('url');
        setImageUrl(existing);
      }
      setPreview(resolveImage(product.image_url));
    }
  }, [product]);

  // Build/cleanup an object URL for the chosen file preview.
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // In URL mode, preview the pasted link as it's typed.
  useEffect(() => {
    if (imageMode === 'url' && imageUrl.trim()) {
      setPreview(imageUrl.trim());
    }
  }, [imageMode, imageUrl]);

  // Lock scroll + close on Escape.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const canSubmit = useMemo(
    () => form.name.trim() && form.price !== '' && Number(form.price) >= 0,
    [form]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) {
      toast.error('Please fill in a name and a valid price.');
      return;
    }
    setSubmitting(true);

    // Always send multipart so the optional image upload works uniformly.
    const data = new FormData();
    data.append('name', form.name.trim());
    data.append('description', form.description);
    data.append('price', form.price);
    data.append('category', form.category);

    // Image: either an uploaded file or a pasted URL, depending on the mode.
    if (imageMode === 'upload' && file) {
      data.append('image', file);
    } else if (imageMode === 'url' && imageUrl.trim()) {
      data.append('image_url', imageUrl.trim());
    }

    try {
      if (editing) {
        await api.put(`/products/${product.id}`, data);
        toast.success('Product updated.');
      } else {
        await api.post('/products', data);
        toast.success('Product created.');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="card max-h-[92vh] w-full max-w-2xl overflow-y-auto p-6 sm:p-8"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-content">
            {editing ? 'Edit product' : 'Add product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-line p-2 text-content-muted transition hover:text-brand"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-content">Name *</label>
            <input className="input" value={form.name} onChange={update('name')} required />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-content">Price (USD) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="input"
              value={form.price}
              onChange={update('price')}
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-content">Category *</label>
            <select className="input" value={form.category} onChange={update('category')}>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-content">Description</label>
            <textarea
              className="input min-h-[110px] resize-y"
              value={form.description}
              onChange={update('description')}
              placeholder="Specs, highlights, what's in the box…"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-content">
              Image {editing && '(leave empty to keep current)'}
            </label>

            {/* Mode toggle: upload a file or paste an image link */}
            <div className="mb-3 inline-flex rounded-lg border border-line p-1">
              <button
                type="button"
                onClick={() => setImageMode('upload')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  imageMode === 'upload'
                    ? 'bg-brand text-white'
                    : 'text-content-muted hover:text-brand'
                }`}
              >
                Upload file
              </button>
              <button
                type="button"
                onClick={() => setImageMode('url')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  imageMode === 'url'
                    ? 'bg-brand text-white'
                    : 'text-content-muted hover:text-brand'
                }`}
              >
                Paste link
              </button>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                {preview ? (
                  <img
                    src={preview}
                    alt="Preview"
                    className="h-full w-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    onLoad={(e) => { e.currentTarget.style.display = 'block'; }}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-content-muted">
                    No image
                  </div>
                )}
              </div>

              {imageMode === 'upload' ? (
                <div className="flex flex-col gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  <button
                    type="button"
                    className="btn-ghost px-4 py-2 text-sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    Choose image…
                  </button>
                  {file && (
                    <span className="text-xs text-content-muted">{file.name}</span>
                  )}
                </div>
              ) : (
                <div className="flex-1">
                  <input
                    type="url"
                    inputMode="url"
                    className="input"
                    placeholder="https://example.com/image.jpg"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                  <p className="mt-1.5 text-xs text-content-muted">
                    Paste a direct image link (right-click an image in your
                    browser → “Copy image address”).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting || !canSubmit}>
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Create product'}
          </button>
        </div>
      </form>
    </div>
  );
}
