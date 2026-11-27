import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck, Zap, Package } from 'lucide-react';
import { Product, Category } from '../../types';
import { productService } from '../../services/product.service';
import { categoryService } from '../../services/category.service';
import { ProductCard } from '../../components/products/ProductCard';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorMessage } from '../../components/common/ErrorMessage';

export const HomePage: React.FC = () => {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [prodRes, catRes] = await Promise.all([
        productService.getProducts({ limit: 8 }),
        categoryService.getCategories(),
      ]);
      setFeaturedProducts(prodRes.products);
      setCategories(catRes);
    } catch (err: any) {
      setError(err.message || 'Failed to load home page content');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3.5rem' }}>
      {/* Hero Section */}
      <section
        style={{
          position: 'relative',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          padding: '4rem 2rem',
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.95)), url("https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          border: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: '1.25rem',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.375rem 0.875rem',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'rgba(99, 102, 241, 0.2)',
            border: '1px solid rgba(99, 102, 241, 0.4)',
            color: '#a5b4fc',
            fontSize: '0.8125rem',
            fontWeight: 600,
          }}
        >
          <Sparkles style={{ width: '1rem', height: '1rem' }} /> New 2026 Collection Released
        </div>

        <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', fontWeight: 800, color: 'var(--color-text)', lineHeight: 1.15, maxWidth: '640px' }}>
          Next-Gen Commerce Built for Engineering Excellence
        </h1>

        <p style={{ fontSize: '1.0625rem', color: 'var(--color-text-muted)', maxWidth: '540px', lineHeight: 1.6 }}>
          Discover curated high-grade electronics, fashion statement pieces, and lifestyle gear with instant simulated checkout.
        </p>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
          <Link to="/products" className="btn btn-primary" style={{ padding: '0.75rem 1.75rem', fontSize: '1rem' }}>
            Explore Catalog <ArrowRight style={{ width: '1.125rem', height: '1.125rem' }} />
          </Link>
          <Link to="/products?category=electronics" className="btn btn-secondary" style={{ padding: '0.75rem 1.5rem', fontSize: '1rem' }}>
            Shop Electronics
          </Link>
        </div>
      </section>

      {/* Category Pills Browser */}
      {categories.length > 0 && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)' }}>Shop by Category</h3>
            <Link to="/products" style={{ fontSize: '0.875rem', color: 'var(--color-primary)', fontWeight: 600 }}>
              View All →
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem' }}>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/products?category=${cat.slug}`}
                className="card card-hover"
                style={{ padding: '1.25rem 1rem', textDecoration: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.5rem' }}
              >
                <div style={{ width: '2.5rem', height: '2.5rem', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                  <Package style={{ width: '1.25rem', height: '1.25rem' }} />
                </div>
                <span style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-text)' }}>{cat.name}</span>
                {cat._count?.products !== undefined && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{cat._count.products} Products</span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products Grid */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--color-text)' }}>Trending Products</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Handpicked bestsellers in stock today</p>
          </div>
          <Link to="/products" className="btn btn-outline">
            Browse All Products
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner message="Fetching featured catalog..." />
        ) : error ? (
          <ErrorMessage message={error} onRetry={fetchData} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.5rem' }}>
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
