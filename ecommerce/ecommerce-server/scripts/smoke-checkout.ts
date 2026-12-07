async function testCheckoutFlow() {
  console.log('🧪 Testing Full E-Commerce Cart & Checkout Flow...');

  // 1. Customer Login
  const loginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'customer@ecommerce.com', password: 'Customer123!' }),
  });
  const loginData: any = await loginRes.json();
  const token = loginData.data.token;
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  // 2. Fetch Products
  const prodRes = await fetch('http://localhost:5000/api/products');
  const prodData: any = await prodRes.json();
  const product1 = prodData.data[0];
  const product2 = prodData.data[1];

  // 3. Add Items to Cart
  await fetch('http://localhost:5000/api/cart/items', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ productId: product1.id, quantity: 2 }),
  });

  await fetch('http://localhost:5000/api/cart/items', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ productId: product2.id, quantity: 1 }),
  });

  // 4. Fetch Cart Summary
  const cartRes = await fetch('http://localhost:5000/api/cart', { headers: authHeaders });
  const cartData: any = await cartRes.json();
  console.log('✅ Cart Loaded:', `Total Items: ${cartData.data.totalItems}, Amount: $${cartData.data.totalAmount}`);

  // 5. Submit Order Checkout
  const checkoutRes = await fetch('http://localhost:5000/api/orders', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      shippingAddress: '742 Evergreen Terrace',
      city: 'Springfield',
      phone: '+1 555-0199',
      notes: 'Deliver to front door',
    }),
  });
  const orderData: any = await checkoutRes.json();
  console.log('✅ Checkout Successful! Order ID:', orderData.data.id, 'Status:', orderData.data.status, 'Total:', `$${orderData.data.totalAmount}`);

  // 6. Verify Customer Order History
  const historyRes = await fetch('http://localhost:5000/api/orders', { headers: authHeaders });
  const historyData: any = await historyRes.json();
  console.log('✅ Customer Order History:', `Found ${historyData.data.length} order(s).`);
}

testCheckoutFlow();
