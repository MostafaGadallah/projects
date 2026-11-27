import { prisma } from '../db/prisma';

export class DemoRepository {
  async getProducts() {
    return prisma.demoProduct.findMany({ orderBy: { name: 'asc' } });
  }

  async getProductById(id: string) {
    return prisma.demoProduct.findUnique({ where: { id } });
  }

  async createProduct(data: { name: string; description?: string; price: number; category: string; stock: number }) {
    return prisma.demoProduct.create({ data });
  }

  async getUsers() {
    return prisma.demoUser.findMany({ orderBy: { name: 'asc' } });
  }

  async getUserById(id: string) {
    return prisma.demoUser.findUnique({ where: { id } });
  }

  async createUser(data: { name: string; email: string; department: string }) {
    return prisma.demoUser.create({ data });
  }

  async getOrders() {
    return prisma.demoOrder.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async getOrderById(id: string) {
    return prisma.demoOrder.findUnique({ where: { id } });
  }

  async createOrder(data: { userId: string; totalAmount: number; status?: string }) {
    return prisma.demoOrder.create({ data });
  }
}
