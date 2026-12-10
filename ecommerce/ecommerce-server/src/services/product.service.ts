import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { Prisma } from '@prisma/client';

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'price-asc' | 'price-desc' | 'newest' | 'name';
}

export class ProductService {
  static async getAll(params: ProductQueryParams) {
    const page = params.page && params.page > 0 ? params.page : 1;
    // A page size beyond this is not a real request; clamp it like the other
    // listings do instead of asking the database for everything.
    const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 100) : 12;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (params.search) {
      where.OR = [
        { name: { contains: params.search } },
        { description: { contains: params.search } },
      ];
    }

    if (params.category) {
      where.category = {
        OR: [{ slug: params.category }, { id: params.category }],
      };
    }

    if (params.minPrice !== undefined || params.maxPrice !== undefined) {
      where.price = {};
      if (params.minPrice !== undefined) where.price.gte = params.minPrice;
      if (params.maxPrice !== undefined) where.price.lte = params.maxPrice;
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    if (params.sortBy === 'price-asc') orderBy = { price: 'asc' };
    else if (params.sortBy === 'price-desc') orderBy = { price: 'desc' };
    else if (params.sortBy === 'name') orderBy = { name: 'asc' };
    else if (params.sortBy === 'newest') orderBy = { createdAt: 'desc' };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
          reviews: {
            select: { rating: true },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    const formattedProducts = products.map((product) => {
      const avgRating =
        product.reviews.length > 0
          ? Number(
              (
                product.reviews.reduce((acc, r) => acc + r.rating, 0) /
                product.reviews.length
              ).toFixed(1)
            )
          : 0;

      const { reviews, ...rest } = product;
      return {
        ...rest,
        rating: avgRating,
        reviewCount: reviews.length,
      };
    });

    return {
      products: formattedProducts,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getById(idOrSlug: string) {
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        reviews: {
          include: {
            user: {
              select: { id: true, name: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    const avgRating =
      product.reviews.length > 0
        ? Number(
            (
              product.reviews.reduce((acc, r) => acc + r.rating, 0) /
              product.reviews.length
            ).toFixed(1)
          )
        : 0;

    return {
      ...product,
      rating: avgRating,
      reviewCount: product.reviews.length,
    };
  }

  static async create(data: {
    name: string;
    slug: string;
    description: string;
    price: number;
    stock: number;
    imageUrl: string;
    categoryId: string;
  }) {
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });
    if (!category) {
      throw ApiError.badRequest('Invalid category ID provided');
    }

    const existingSlug = await prisma.product.findUnique({
      where: { slug: data.slug },
    });
    if (existingSlug) {
      throw ApiError.conflict('Product slug already exists');
    }

    return prisma.product.create({
      data,
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  static async update(
    id: string,
    data: Partial<{
      name: string;
      slug: string;
      description: string;
      price: number;
      stock: number;
      imageUrl: string;
      categoryId: string;
    }>
  ) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw ApiError.notFound('Product not found');
    }

    if (data.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: data.categoryId },
      });
      if (!category) {
        throw ApiError.badRequest('Invalid category ID provided');
      }
    }

    if (data.slug && data.slug !== existing.slug) {
      const duplicateSlug = await prisma.product.findUnique({
        where: { slug: data.slug },
      });
      if (duplicateSlug) {
        throw ApiError.conflict('Product slug is already taken');
      }
    }

    return prisma.product.update({
      where: { id },
      data,
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  static async delete(id: string) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw ApiError.notFound('Product not found');
    }

    // OrderItem points at the product with onDelete: Restrict, so deleting a
    // product that was ever ordered fails at the database level. Answer with a
    // clear conflict instead of a 500, and point at the safe alternative.
    const ordered = await prisma.orderItem.count({ where: { productId: id } });
    if (ordered > 0) {
      throw ApiError.conflict(
        'This product appears in past orders, so it cannot be deleted. Set its stock to 0 to stop selling it.'
      );
    }

    return prisma.product.delete({ where: { id } });
  }
}
