import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { Product, Category } from '../../types';
import { productService } from '../../services/product.service';
import { categoryService } from '../../services/category.service';
import { formatCurrency } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [stock, setStock] = useState<number | ''>('');
  const [imageUrl, setImageUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchProductsAndCategories = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        productService.getProducts({ limit: 100, search: search || undefined }),
        categoryService.getCategories(),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes);
    } catch (err) {
      console.error('Failed to fetch admin products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductsAndCategories();
  }, [search]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setName('');
    setSlug('');
    setDescription('');
    setPrice('');
    setStock('');
    setImageUrl('');
    setCategoryId(categories.length > 0 ? categories[0].id : '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setSlug(p.slug);
    setDescription(p.description);
    setPrice(p.price);
    setStock(p.stock);
    setImageUrl(p.imageUrl);
    setCategoryId(p.categoryId);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingProduct) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      setFormError('Please select a product category');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);

      const payload = {
        name,
        slug,
        description,
        price: Number(price),
        stock: Number(stock),
        imageUrl,
        categoryId,
      };

      if (editingProduct) {
        await productService.updateProduct(editingProduct.id, payload);
      } else {
        await productService.createProduct(payload);
      }

      setIsModalOpen(false);
      fetchProductsAndCategories();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await productService.deleteProduct(id);
      fetchProductsAndCategories();
    } catch (err: any) {
      alert(err.message || 'Failed to delete product');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text)' }}>Product Management</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Create, update, and manage inventory items.</p>
        </div>

        <button onClick={openCreateModal} className="btn btn-primary">
          <Plus style={{ width: '1.125rem', height: '1.125rem' }} /> Add New Product
        </button>
      </div>

      {/* Search Input */}
      <div className="card" style={{ padding: '0.875rem 1.25rem', maxWidth: '400px', display: 'flex', position: 'relative' }}>
        <input
          type="text"
          placeholder="Filter products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field"
          style={{ paddingLeft: '2.5rem', height: '2.25rem' }}
        />
        <Search style={{ position: 'absolute', left: '1.875rem', top: '50%', transform: 'translateY(-50%)', width: '1rem', height: '1rem', color: 'var(--color-text-dim)' }} />
      </div>

      {/* Product List Table */}
      {loading ? (
        <LoadingSpinner message="Loading products list..." />
      ) : (
        <div className="card" style={{ padding: '1rem', overflowX: 'auto' }}>
          <table className="admin-table admin-table--products" style={{ width: '100%', minWidth: '760px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                <th style={{ padding: '0.75rem' }}>Product</th>
                <th style={{ padding: '0.75rem' }}>Category</th>
                <th style={{ padding: '0.75rem' }}>Price</th>
                <th style={{ padding: '0.75rem' }}>Stock</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img src={p.imageUrl} alt={p.name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
                    <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>{p.name}</span>
                  </td>
                  <td style={{ padding: '0.75rem', color: 'var(--color-text-muted)' }}>{p.category?.name || 'N/A'}</td>
                  <td style={{ padding: '0.75rem', fontWeight: 700, color: 'var(--color-link)' }}>{formatCurrency(p.price)}</td>
                  <td style={{ padding: '0.75rem' }}>
                    <span style={{ fontWeight: 600, color: p.stock <= 0 ? 'var(--color-danger)' : 'var(--color-text)' }}>
                      {p.stock} units
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                    <button onClick={() => openEditModal(p)} style={{ width: '44px', height: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', marginRight: '0.25rem' }} title="Edit">
                      <Edit2 style={{ width: '1rem', height: '1rem' }} />
                    </button>
                    <button onClick={() => handleDelete(p.id)} style={{ width: '44px', height: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }} title="Delete">
                      <Trash2 style={{ width: '1rem', height: '1rem' }} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingProduct ? 'Edit Product' : 'Add New Product'}>
        {formError && <p className="input-error" style={{ marginBottom: '1rem' }}>{formError}</p>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="adminproductspage-product-name" className="input-label">Product Name</label>
            <input id="adminproductspage-product-name" type="text" value={name} onChange={(e) => handleNameChange(e.target.value)} required className="input-field" />
          </div>

          <div>
            <label htmlFor="adminproductspage-slug" className="input-label">Slug</label>
            <input id="adminproductspage-slug" type="text" value={slug} onChange={(e) => setSlug(e.target.value)} required className="input-field" />
          </div>

          <div>
            <label htmlFor="adminproductspage-category" className="input-label">Category</label>
            <select id="adminproductspage-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required className="input-field">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="adminproductspage-price" className="input-label">Price ($)</label>
              <input id="adminproductspage-price" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value ? parseFloat(e.target.value) : '')} required className="input-field" />
            </div>
            <div>
              <label htmlFor="adminproductspage-stock-quantity" className="input-label">Stock Quantity</label>
              <input id="adminproductspage-stock-quantity" type="number" value={stock} onChange={(e) => setStock(e.target.value ? parseInt(e.target.value, 10) : '')} required className="input-field" />
            </div>
          </div>

          <div>
            <label htmlFor="adminproductspage-image-url" className="input-label">Image URL</label>
            <input id="adminproductspage-image-url" type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://images.unsplash.com/..." required className="input-field" />
          </div>

          <div>
            <label htmlFor="adminproductspage-description" className="input-label">Description</label>
            <textarea id="adminproductspage-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} required className="input-field" />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
            {submitting ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
