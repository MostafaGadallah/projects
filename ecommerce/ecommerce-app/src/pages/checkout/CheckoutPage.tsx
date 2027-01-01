import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck, Truck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { orderService } from '../../services/order.service';
import { formatCurrency } from '../../utils/formatters';

const checkoutSchema = z.object({
  shippingAddress: z.string().min(5, 'Street address must be at least 5 characters'),
  city: z.string().min(2, 'City is required'),
  phone: z.string().min(6, 'Valid phone number is required'),
  notes: z.string().optional(),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

export const CheckoutPage: React.FC = () => {
  const { cart, refreshCart } = useCart();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
  });

  const onSubmit = async (data: CheckoutFormData) => {
    try {
      setErrorMsg(null);
      const order = await orderService.checkout({
        shippingAddress: data.shippingAddress,
        city: data.city,
        phone: data.phone,
        notes: data.notes,
      });
      await refreshCart();
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to place order');
    }
  };

  if (!cart || cart.items.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <h2>Your cart is empty</h2>
        <button onClick={() => navigate('/products')} className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Browse Catalog
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text)' }}>Checkout</h1>

      {/* Payment expectation, in the customer's words */}
      <div style={{ backgroundColor: 'var(--color-primary-light)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '0.875rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
        <ShieldCheck style={{ width: '1.25rem', height: '1.25rem', color: 'var(--color-link)', flexShrink: 0 }} />
        <p style={{ fontSize: '0.875rem', color: 'var(--color-text)' }}>
          Cash on delivery. No card needed, and the total is confirmed when the order is placed.
        </p>
      </div>

      {errorMsg && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 'var(--radius-md)', padding: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.625rem', color: 'var(--color-danger)', fontSize: '0.875rem' }}>
          <AlertCircle style={{ width: '1.25rem', height: '1.25rem', flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', alignItems: 'start' }}>
        {/* Shipping Information Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Truck style={{ width: '1.25rem', height: '1.25rem', color: 'var(--color-link)' }} /> Shipping Details
          </h3>

          <div>
            <label htmlFor="checkoutpage-shippingAddress" className="input-label">Street Address</label>
            <input id="checkoutpage-shippingAddress"
              type="text"
              placeholder="14 El-Nasr St, Nasr City"
              {...register('shippingAddress')}
              className="input-field"
            />
            {errors.shippingAddress && <p className="input-error">{errors.shippingAddress.message}</p>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="checkoutpage-city" className="input-label">City / Region</label>
              <input id="checkoutpage-city" type="text" placeholder="Cairo" {...register('city')} className="input-field" />
              {errors.city && <p className="input-error">{errors.city.message}</p>}
            </div>

            <div>
              <label htmlFor="checkoutpage-phone" className="input-label">Phone Number</label>
              <input id="checkoutpage-phone" type="text" placeholder="+20 100 000 0000" {...register('phone')} className="input-field" />
              {errors.phone && <p className="input-error">{errors.phone.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="checkoutpage-notes" className="input-label">Delivery Notes (Optional)</label>
            <textarea id="checkoutpage-notes" rows={2} placeholder="Building, floor or landmark" {...register('notes')} className="input-field" />
          </div>

          <button type="submit" disabled={isSubmitting} className="btn btn-primary" style={{ width: '100%', padding: '0.875rem', fontSize: '1rem', marginTop: '0.5rem' }}>
            <CheckCircle2 style={{ width: '1.25rem', height: '1.25rem' }} />
            {isSubmitting ? 'Processing Order...' : `Complete Order (${formatCurrency(cart.totalAmount)})`}
          </button>
        </form>

        {/* Order Summary Receipt Preview */}
        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-text)' }}>Order Items</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', maxHeight: '300px', overflowY: 'auto' }}>
            {cart.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.875rem' }}>
                <img src={item.product.imageUrl} alt={item.product.name} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
                <div style={{ flex: 1 }}>
                  <h5 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>{item.product.name}</h5>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Qty: {item.quantity} × {formatCurrency(item.unitPrice)}</span>
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)' }}>{formatCurrency(item.subtotal)}</span>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-muted)' }}>
              <span>Subtotal:</span>
              <span>{formatCurrency(cart.totalAmount)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-muted)' }}>
              <span>Shipping:</span>
              <span style={{ color: 'var(--color-success)' }}>FREE</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem', fontSize: '1.125rem', fontWeight: 800, color: 'var(--color-link)' }}>
              <span>Total:</span>
              <span>{formatCurrency(cart.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
