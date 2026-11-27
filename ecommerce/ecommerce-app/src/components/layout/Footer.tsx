import React from 'react';
import { ShoppingBag, ShieldCheck, Truck, Headphones, RotateCcw } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer style={{ backgroundColor: 'var(--color-surface)', borderTop: '1px solid var(--color-border)', marginTop: 'auto' }}>
      {/* Value Proposition Highlights */}
      <div style={{ borderBottom: '1px solid var(--color-border)', padding: '2rem 1.5rem' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
            <Truck style={{ width: '2rem', height: '2rem', color: 'var(--color-primary)' }} />
            <div>
              <h5 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-text)' }}>Fast Express Shipping</h5>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>On all orders above $50</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
            <ShieldCheck style={{ width: '2rem', height: '2rem', color: 'var(--color-success)' }} />
            <div>
              <h5 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-text)' }}>Secure Simulated Payment</h5>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Server-validated checkout</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
            <RotateCcw style={{ width: '2rem', height: '2rem', color: 'var(--color-secondary)' }} />
            <div>
              <h5 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-text)' }}>Easy 30-Day Returns</h5>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Hassle-free exchange policy</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
            <Headphones style={{ width: '2rem', height: '2rem', color: 'var(--color-warning)' }} />
            <div>
              <h5 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-text)' }}>24/7 Support</h5>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Dedicated customer care</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '2.5rem 1.5rem 1.5rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '2rem' }}>
          <div style={{ maxWidth: '320px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <ShoppingBag style={{ width: '1.5rem', height: '1.5rem', color: 'var(--color-primary)' }} />
              <span style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--color-text)' }}>APEXSTORE</span>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', lineHeight: 1.6 }}>
              A high-performance full-stack e-commerce platform built with React, TypeScript, Express, and Prisma.
            </p>
          </div>

          <div>
            <h5 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)', textTransform: 'uppercase', marginBottom: '0.875rem' }}>Categories</h5>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
              <li>Electronics</li>
              <li>Fashion & Apparel</li>
              <li>Home & Living</li>
              <li>Books & Stationery</li>
              <li>Sports & Fitness</li>
            </ul>
          </div>

          <div>
            <h5 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)', textTransform: 'uppercase', marginBottom: '0.875rem' }}>Technology Stack</h5>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
              <li>React 19 & TypeScript</li>
              <li>Node.js & Express</li>
              <li>Prisma ORM & PostgreSQL/SQLite</li>
              <li>JWT & Zod Validation</li>
            </ul>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', fontSize: '0.8125rem', color: 'var(--color-text-dim)' }}>
          <p>© {new Date().getFullYear()} ApexStore Platform. All rights reserved.</p>
          <p>Portfolio Software Engineering Demonstration</p>
        </div>
      </div>
    </footer>
  );
};
