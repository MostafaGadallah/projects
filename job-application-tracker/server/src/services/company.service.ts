import { prisma } from "../config/prisma";
import { AppError } from "../utils/appError";
import { parsePaginationParams, buildPaginatedResult } from "../utils/pagination";
import { CreateCompanyInput, UpdateCompanyInput } from "../validators/company.validator";
import { logActivity } from "./activity.service";

export async function createCompany(userId: string, input: CreateCompanyInput) {
  const company = await prisma.company.create({
    data: {
      userId,
      name: input.name,
      website: input.website || null,
      industry: input.industry || null,
      location: input.location || null,
      description: input.description || null,
    },
  });

  await logActivity({
    userId,
    action: "COMPANY_CREATED",
    entityType: "Company",
    entityId: company.id,
    metadata: { name: company.name },
  });

  return company;
}

export async function getCompanies(userId: string, query: Record<string, any>) {
  const params = parsePaginationParams(query, ["name", "createdAt", "updatedAt"]);

  const where: any = {
    userId,
  };

  if (params.search) {
    where.OR = [
      { name: { contains: params.search } },
      { industry: { contains: params.search } },
      { location: { contains: params.search } },
    ];
  }

  const orderBy = params.sortBy ? { [params.sortBy]: params.sortOrder } : { createdAt: "desc" as const };

  const [data, total] = await Promise.all([
    prisma.company.findMany({
      where,
      skip: params.skip,
      take: params.limit,
      orderBy,
      include: {
        _count: {
          select: { jobApplications: true },
        },
      },
    }),
    prisma.company.count({ where }),
  ]);

  return buildPaginatedResult(data, total, params);
}

export async function getCompanyById(userId: string, companyId: string) {
  const company = await prisma.company.findFirst({
    where: { id: companyId, userId },
    include: {
      jobApplications: {
        orderBy: { createdAt: "desc" },
      },
      contacts: true,
      notes: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!company) {
    throw AppError.notFound("Company not found");
  }

  return company;
}

export async function updateCompany(userId: string, companyId: string, input: UpdateCompanyInput) {
  const company = await prisma.company.findFirst({
    where: { id: companyId, userId },
  });

  if (!company) {
    throw AppError.notFound("Company not found");
  }

  const updated = await prisma.company.update({
    where: { id: companyId },
    data: {
      ...input,
      website: input.website !== undefined ? input.website || null : undefined,
    },
  });

  return updated;
}

export async function deleteCompany(userId: string, companyId: string) {
  const company = await prisma.company.findFirst({
    where: { id: companyId, userId },
  });

  if (!company) {
    throw AppError.notFound("Company not found");
  }

  // Applications cascade with the company, so deleting one would quietly take
  // the user's whole pipeline for that employer with it.
  const applicationCount = await prisma.jobApplication.count({
    where: { companyId, userId },
  });

  if (applicationCount > 0) {
    throw AppError.conflict(
      `Company still has ${applicationCount} application${applicationCount === 1 ? "" : "s"}; delete those first`
    );
  }

  await prisma.company.delete({
    where: { id: companyId },
  });

  return { message: "Company deleted successfully" };
}
