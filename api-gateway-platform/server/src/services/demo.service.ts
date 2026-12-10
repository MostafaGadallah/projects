/**
 * The demo upstream takes whatever the caller sends. A non-numeric price used to
 * become NaN and blow up the insert, which the gateway could only report as a
 * 500, so anything unreadable falls back to the documented default.
 */
const toFiniteNumber = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

import { DemoRepository } from '../repositories/demo.repository';

export class DemoService {
  private demoRepository: DemoRepository;

  constructor() {
    this.demoRepository = new DemoRepository();
  }

  async handleDemoRequest(subPath: string, method: string, body?: any) {
    const cleanPath = subPath.replace(/^\/+/, ''); // trim leading slashes

    if (cleanPath.startsWith('demo-api/products') || cleanPath === 'products') {
      const parts = cleanPath.split('/');
      const id = parts[parts.length - 1];

      if (method === 'GET') {
        if (id && id !== 'products' && id !== 'demo-api') {
          const product = await this.demoRepository.getProductById(id);
          return { statusCode: product ? 200 : 404, data: product || { message: 'Product not found' } };
        }
        const products = await this.demoRepository.getProducts();
        return { statusCode: 200, data: products };
      }

      if (method === 'POST') {
        const newProduct = await this.demoRepository.createProduct({
          name: body?.name || 'Demo Gadget',
          description: body?.description || 'A demo product routed via Gateway',
          price: toFiniteNumber(body?.price, 49.99),
          category: body?.category || 'Electronics',
          stock: toFiniteNumber(body?.stock, 100),
        });
        return { statusCode: 201, data: newProduct };
      }
    }

    if (cleanPath.startsWith('demo-api/users') || cleanPath === 'users') {
      const parts = cleanPath.split('/');
      const id = parts[parts.length - 1];

      if (method === 'GET') {
        if (id && id !== 'users' && id !== 'demo-api') {
          const user = await this.demoRepository.getUserById(id);
          return { statusCode: user ? 200 : 404, data: user || { message: 'User not found' } };
        }
        const users = await this.demoRepository.getUsers();
        return { statusCode: 200, data: users };
      }

      if (method === 'POST') {
        const newUser = await this.demoRepository.createUser({
          name: body?.name || 'Demo User',
          email: body?.email || `user_${Date.now()}@example.com`,
          department: body?.department || 'Engineering',
        });
        return { statusCode: 201, data: newUser };
      }
    }

    if (cleanPath.startsWith('demo-api/orders') || cleanPath === 'orders') {
      const parts = cleanPath.split('/');
      const id = parts[parts.length - 1];

      if (method === 'GET') {
        if (id && id !== 'orders' && id !== 'demo-api') {
          const order = await this.demoRepository.getOrderById(id);
          return { statusCode: order ? 200 : 404, data: order || { message: 'Order not found' } };
        }
        const orders = await this.demoRepository.getOrders();
        return { statusCode: 200, data: orders };
      }

      if (method === 'POST') {
        const newOrder = await this.demoRepository.createOrder({
          userId: body?.userId || 'demo-user-1',
          totalAmount: Number(body?.totalAmount || 120.0),
          status: body?.status || 'COMPLETED',
        });
        return { statusCode: 201, data: newOrder };
      }
    }

    // Default echo endpoint for arbitrary demo paths
    return {
      statusCode: 200,
      data: {
        message: 'Successfully routed through API Gateway',
        path: subPath,
        method,
        receivedBody: body || null,
        timestamp: new Date().toISOString(),
      },
    };
  }
}
