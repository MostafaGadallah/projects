async function testApi() {
  console.log('🧪 Testing API Endpoints...');

  // 1. Health Check
  try {
    const healthRes = await fetch('http://localhost:5000/api/health');
    const healthData = await healthRes.json();
    console.log('✅ GET /api/health:', healthData);
  } catch (err: any) {
    console.error('❌ Health check failed:', err.message);
  }

  // 2. Admin Login
  try {
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@ecommerce.com', password: 'Admin123!' }),
    });
    const loginData: any = await loginRes.json();
    console.log('✅ POST /api/auth/login (Admin):', loginData.success, 'Token:', loginData.data?.token?.slice(0, 20) + '...');
  } catch (err: any) {
    console.error('❌ Admin login failed:', err.message);
  }

  // 3. Customer Login
  try {
    const custRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'customer@ecommerce.com', password: 'Customer123!' }),
    });
    const custData: any = await custRes.json();
    console.log('✅ POST /api/auth/login (Customer):', custData.success, 'User:', custData.data?.user?.name);
  } catch (err: any) {
    console.error('❌ Customer login failed:', err.message);
  }

  // 4. Products List
  try {
    const prodRes = await fetch('http://localhost:5000/api/products');
    const prodData: any = await prodRes.json();
    console.log('✅ GET /api/products:', prodData.success, `Found ${prodData.data?.length} products.`);
  } catch (err: any) {
    console.error('❌ Products list failed:', err.message);
  }
}

testApi();
