import { z } from 'zod';

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Product name is required').max(100),
    slug: z.string().min(2).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    price: z.number().positive('Price must be greater than 0'),
    stock: z.number().int().min(0, 'Stock cannot be negative'),
    imageUrl: z.string().url('Product image URL must be a valid URL'),
    categoryId: z.string().uuid('Valid Category ID is required'),
  }),
});

export const updateProductSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    slug: z.string().min(2).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
    description: z.string().min(10).optional(),
    price: z.number().positive().optional(),
    stock: z.number().int().min(0).optional(),
    imageUrl: z.string().url().optional(),
    categoryId: z.string().uuid().optional(),
  }),
});

export const getProductsQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    category: z.string().optional(),
    // A non-numeric price used to reach Prisma as NaN and crash the endpoint
    // with a 500, so the shape is checked here instead.
    minPrice: z
      .string()
      .regex(/^\d+(\.\d+)?$/, 'minPrice must be a non-negative number')
      .optional(),
    maxPrice: z
      .string()
      .regex(/^\d+(\.\d+)?$/, 'maxPrice must be a non-negative number')
      .optional(),
    sortBy: z.enum(['price-asc', 'price-desc', 'newest', 'name']).optional(),
  }),
});
