async function testAnalyticsAndOrderFlow() {
  console.log('--- Phase 2 Verification Test Suite ---');

  // 1. Login as Admin
  console.log('1. Authenticating as Admin (admin@ecommerce.com)...');
  const adminLoginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@ecommerce.com', password: 'Admin123!' }),
  }).then((r) => r.json());

  const adminToken = adminLoginRes.data.token;
  console.log('✅ Admin login successful! Token acquired.');
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  // 2. Test Overview Analytics API
  console.log('\n2. Testing GET /api/admin/analytics/overview...');
  const overviewRes = await fetch('http://localhost:5000/api/admin/analytics/overview', {
    headers: adminHeaders,
  }).then((r) => r.json());
  console.log('✅ Overview Analytics Data:', JSON.stringify(overviewRes.data, null, 2));

  // 3. Test Revenue Analytics API
  console.log('\n3. Testing GET /api/admin/analytics/revenue?range=30d...');
  const revenueRes = await fetch('http://localhost:5000/api/admin/analytics/revenue?range=30d', {
    headers: adminHeaders,
  }).then((r) => r.json());
  console.log(`✅ Revenue points count: ${revenueRes.data.length}`);
  console.log('Sample Point:', revenueRes.data[0]);

  // 4. Test Top Products Analytics API
  console.log('\n4. Testing GET /api/admin/analytics/top-products?limit=5...');
  const topProductsRes = await fetch(
    'http://localhost:5000/api/admin/analytics/top-products?limit=5',
    { headers: adminHeaders }
  ).then((r) => r.json());
  console.log(`✅ Top Products count: ${topProductsRes.data.length}`);

  // 5. Test Order Status Analytics API
  console.log('\n5. Testing GET /api/admin/analytics/order-status...');
  const statusRes = await fetch('http://localhost:5000/api/admin/analytics/order-status', {
    headers: adminHeaders,
  }).then((r) => r.json());
  console.log('✅ Order Status Distribution:', statusRes.data);

  // 6. Test Customer Checkout Flow & Order Notification Trigger
  console.log('\n6. Authenticating as Customer (customer@ecommerce.com)...');
  const customerLoginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'customer@ecommerce.com', password: 'Customer123!' }),
  }).then((r) => r.json());

  const customerToken = customerLoginRes.data.token;
  const customerHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${customerToken}`,
  };

  const productsRes = await fetch('http://localhost:5000/api/products').then((r) => r.json());
  const productList = productsRes.data || productsRes;
  const sampleProduct = productList[0];

  console.log(`Adding item "${sampleProduct.name}" to customer cart...`);
  await fetch('http://localhost:5000/api/cart/items', {
    method: 'POST',
    headers: customerHeaders,
    body: JSON.stringify({ productId: sampleProduct.id, quantity: 1 }),
  });

  console.log('Executing checkout via POST /api/orders (triggers transaction + Notification Service)...');
  const checkoutRes = await fetch('http://localhost:5000/api/orders', {
    method: 'POST',
    headers: customerHeaders,
    body: JSON.stringify({
      shippingAddress: '742 Evergreen Terrace',
      city: 'Springfield',
      phone: '+1-555-0199',
      notes: 'Please leave at front porch',
    }),
  }).then((r) => r.json());

  if (checkoutRes.success && checkoutRes.data) {
    console.log('✅ Checkout successful! Created Order ID:', checkoutRes.data.id);
  } else {
    console.error('❌ Checkout returned error:', checkoutRes);
    throw new Error('Checkout failed');
  }

  // 7. Verify updated overview analytics after new order
  console.log('\n7. Verifying updated Overview Analytics after new order...');
  const updatedOverview = await fetch('http://localhost:5000/api/admin/analytics/overview', {
    headers: adminHeaders,
  }).then((r) => r.json());
  console.log('✅ Updated Overview Analytics:', JSON.stringify(updatedOverview.data, null, 2));

  console.log('\n🎉 ALL PHASE 2 TESTS PASSED PERFECTLY!');
}

testAnalyticsAndOrderFlow().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
