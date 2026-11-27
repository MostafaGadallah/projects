import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { Role } from '../types/index.js';

export class ReviewService {
  static async getProductReviews(productId: string) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    return prisma.review.findMany({
      where: { productId },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createReview(
    userId: string,
    productId: string,
    data: { rating: number; comment: string }
  ) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    const existingReview = await prisma.review.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    if (existingReview) {
      throw ApiError.conflict('You have already submitted a review for this product');
    }

    return prisma.review.create({
      data: {
        userId,
        productId,
        rating: data.rating,
        comment: data.comment,
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });
  }

  static async updateReview(
    userId: string,
    reviewId: string,
    data: { rating?: number; comment?: string }
  ) {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw ApiError.notFound('Review not found');
    }

    if (review.userId !== userId) {
      throw ApiError.forbidden('You can only edit your own reviews');
    }

    return prisma.review.update({
      where: { id: reviewId },
      data,
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });
  }

  static async deleteReview(userId: string, userRole: Role, reviewId: string) {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw ApiError.notFound('Review not found');
    }

    if (userRole !== 'ADMIN' && review.userId !== userId) {
      throw ApiError.forbidden('You do not have permission to delete this review');
    }

    return prisma.review.delete({
      where: { id: reviewId },
    });
  }
}
