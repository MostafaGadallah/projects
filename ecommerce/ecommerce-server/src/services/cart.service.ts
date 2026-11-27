import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';

export class CartService {
  static async getCart(userId: string) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                imageUrl: true,
                stock: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  price: true,
                  imageUrl: true,
                  stock: true,
                },
              },
            },
          },
        },
      });
    }

    const itemsWithSubtotal = cart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      product: item.product,
      unitPrice: item.product.price,
      subtotal: Number((item.product.price * item.quantity).toFixed(2)),
      isAvailable: item.product.stock >= item.quantity,
    }));

    const totalAmount = Number(
      itemsWithSubtotal.reduce((acc, item) => acc + item.subtotal, 0).toFixed(2)
    );

    const totalItems = itemsWithSubtotal.reduce((acc, item) => acc + item.quantity, 0);

    return {
      id: cart.id,
      userId: cart.userId,
      items: itemsWithSubtotal,
      totalItems,
      totalAmount,
    };
  }

  static async addItem(userId: string, productId: string, quantity: number) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    if (product.stock < 1) {
      throw ApiError.badRequest('This product is currently out of stock');
    }

    let cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId } });
    }

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    const newQuantity = existingItem ? existingItem.quantity + quantity : quantity;

    if (newQuantity > product.stock) {
      throw ApiError.badRequest(
        `Cannot add ${quantity} item(s). Total requested (${newQuantity}) exceeds available stock (${product.stock})`
      );
    }

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
        },
      });
    }

    return this.getCart(userId);
  }

  static async updateItemQuantity(userId: string, cartItemId: string, quantity: number) {
    const cartItem = await prisma.cartItem.findUnique({
      where: { id: cartItemId },
      include: { cart: true, product: true },
    });

    if (!cartItem || cartItem.cart.userId !== userId) {
      throw ApiError.notFound('Cart item not found');
    }

    if (quantity > cartItem.product.stock) {
      throw ApiError.badRequest(
        `Requested quantity (${quantity}) exceeds available stock (${cartItem.product.stock})`
      );
    }

    await prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
    });

    return this.getCart(userId);
  }

  static async removeItem(userId: string, cartItemId: string) {
    const cartItem = await prisma.cartItem.findUnique({
      where: { id: cartItemId },
      include: { cart: true },
    });

    if (!cartItem || cartItem.cart.userId !== userId) {
      throw ApiError.notFound('Cart item not found');
    }

    await prisma.cartItem.delete({
      where: { id: cartItemId },
    });

    return this.getCart(userId);
  }

  static async clearCart(userId: string) {
    const cart = await prisma.cart.findUnique({ where: { userId } });
    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    }
    return this.getCart(userId);
  }
}
