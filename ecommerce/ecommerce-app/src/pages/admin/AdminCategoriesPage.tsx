import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { Category } from '../../types';
import { categoryService } from '../../services/category.service';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';

export const AdminCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryService.getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openCreateModal = () => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setDescription('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (c: Category) => {
    setEditingCategory(c);
    setName(c.name);
    setSlug(c.slug);
    setDescription(c.description || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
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
    try {
      setSubmitting(true);
      setFormError(null);

      if (editingCategory) {
        await categoryService.updateCategory(editingCategory.id, { name, slug, description });
      } else {
        await categoryService.createCategory({ name, slug, description });
      }

      setIsModalOpen(false);
      fetchCategories();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deleting a category will remove associated products. Continue?')) return;
    try {
      await categoryService.deleteCategory(id);
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Failed to delete category');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text)' }}>Category Management</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Manage store product categories and taxonomies.</p>
        </div>

        <button onClick={openCreateModal} className="btn btn-primary">
          <Plus style={{ width: '1.125rem', height: '1.125rem' }} /> Add Category
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading categories..." />
      ) : (
        <div className="card" style={{ padding: '1rem', overflowX: 'auto' }}>
          <table className="admin-table admin-table--categories" style={{ width: '100%', minWidth: '760px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                <th style={{ padding: '0.75rem' }}>Category Name</th>
                <th style={{ padding: '0.75rem' }}>Slug</th>
                <th style={{ padding: '0.75rem' }}>Description</th>
                <th style={{ padding: '0.75rem' }}>Products Count</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--color-text)' }}>{c.name}</td>
                  <td style={{ padding: '0.75rem', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>{c.slug}</td>
                  <td style={{ padding: '0.75rem', color: 'var(--color-text-muted)' }}>{c.description || '—'}</td>
                  <td style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--color-link)' }}>{c._count?.products || 0} items</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                    <button onClick={() => openEditModal(c)} style={{ width: '44px', height: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', marginRight: '0.25rem' }}>
                      <Edit2 style={{ width: '1rem', height: '1rem' }} />
                    </button>
                    <button onClick={() => handleDelete(c.id)} style={{ width: '44px', height: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }}>
                      <Trash2 style={{ width: '1rem', height: '1rem' }} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Dialog */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingCategory ? 'Edit Category' : 'Add Category'}>
        {formError && <p className="input-error" style={{ marginBottom: '1rem' }}>{formError}</p>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="admincategoriespage-category-name" className="input-label">Category Name</label>
            <input id="admincategoriespage-category-name" type="text" value={name} onChange={(e) => handleNameChange(e.target.value)} required className="input-field" />
          </div>

          <div>
            <label htmlFor="admincategoriespage-slug" className="input-label">Slug</label>
            <input id="admincategoriespage-slug" type="text" value={slug} onChange={(e) => setSlug(e.target.value)} required className="input-field" />
          </div>

          <div>
            <label htmlFor="admincategoriespage-description-optional" className="input-label">Description (Optional)</label>
            <textarea id="admincategoriespage-description-optional" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="input-field" />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
            {submitting ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
