export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
  search?: string;
  sortBy?: string;
  sortOrder: "asc" | "desc";
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export function parsePaginationParams(
  query: Record<string, any>,
  allowedSortFields: string[] = ["createdAt", "updatedAt"]
): PaginationParams {
  const page = Math.max(1, parseInt(query.page as string, 10) || 1);
  const rawLimit = parseInt(query.limit as string, 10) || 10;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  const search = typeof query.search === "string" && query.search.trim().length > 0 ? query.search.trim() : undefined;

  let sortBy = typeof query.sortBy === "string" ? query.sortBy : undefined;
  if (sortBy && !allowedSortFields.includes(sortBy)) {
    sortBy = allowedSortFields[0] || "createdAt";
  }

  const sortOrder: "asc" | "desc" = query.sortOrder === "asc" ? "asc" : "desc";

  return {
    page,
    limit,
    skip,
    search,
    sortBy,
    sortOrder,
  };
}

export function buildPaginatedResult<T>(
  data: T[],
  total: number,
  params: PaginationParams
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / params.limit) || 1;
  return {
    data,
    meta: {
      total,
      page: params.page,
      limit: params.limit,
      totalPages,
      hasNextPage: params.page < totalPages,
      hasPrevPage: params.page > 1,
    },
  };
}
