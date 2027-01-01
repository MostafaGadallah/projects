import React, { useState, useEffect } from 'react';
import { categoriesApi } from '../../api/categories.api';
import { Category } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { Shield, Tag, PlusCircle, Trash2 } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [slugInput, setSlugInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchCategories = async () => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const data = await categoriesApi.list();
      setCategories(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput || !slugInput) return;

    try {
      setIsSubmitting(true);
      await categoriesApi.create({
        name: nameInput,
        slug: slugInput.toLowerCase().trim().replace(/\s+/g, '-'),
        description: descInput || undefined,
      });
      setIsModalOpen(false);
      setNameInput('');
      setSlugInput('');
      setDescInput('');
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Failed to create category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await categoriesApi.delete(id);
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Failed to delete category');
    }
  };

  if (isLoading) return <Spinner label="Loading admin panel..." />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
            <Shield size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Platform Admin Panel</h1>
            <p className="text-sm text-slate-600">Category taxonomy management and platform governance</p>
          </div>
        </div>
        <Button variant="primary" onClick={() => setIsModalOpen(true)}>
          <PlusCircle size={18} /> Add Category
        </Button>
      </div>

      {errorMsg && <ErrorAlert message={errorMsg} />}

      <div className="card p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Tag size={20} className="text-indigo-600" /> Event Categories Taxonomy
          </h3>
          <span className="text-xs font-bold text-slate-500">{categories.length} Categories</span>
        </div>

        <div className="table-container">
          <table className="table data-table--categories">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Slug</th>
                <th>Description</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="font-bold text-slate-900">{c.name}</td>
                  <td className="font-mono text-xs text-indigo-600">{c.slug}</td>
                  <td className="text-slate-600">{c.description || '—'}</td>
                  <td>
                    <button
                      onClick={() => handleDeleteCategory(c.id)}
                      className="btn btn-secondary btn-sm text-danger-strong hover:bg-rose-50"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Category Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Category">
        <form onSubmit={handleCreateCategory} className="flex flex-col gap-4">
          <Input
            label="Category Name"
            placeholder="e.g. Artificial Intelligence"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              setSlugInput(e.target.value.toLowerCase().trim().replace(/\s+/g, '-'));
            }}
            required
          />

          <Input
            label="Slug"
            placeholder="e.g. artificial-intelligence"
            value={slugInput}
            onChange={(e) => setSlugInput(e.target.value)}
            required
          />

          <div className="input-group">
            <label htmlFor="admindashboard-description-optional" className="label">Description (Optional)</label>
            <textarea id="admindashboard-description-optional"
              className="textarea"
              rows={3}
              placeholder="Brief overview of events in this category..."
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)} className="w-full">
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting} className="w-full">
              Save Category
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
