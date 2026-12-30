import { prisma } from "../config/prisma";
import { AppError } from "../utils/appError";
import { parsePaginationParams, buildPaginatedResult, buildOrderBy } from "../utils/pagination";
import { CreateContactInput, UpdateContactInput } from "../validators/workflow.validator";

export async function createContact(userId: string, input: CreateContactInput) {
  if (input.companyId) {
    const company = await prisma.company.findFirst({
      where: { id: input.companyId, userId },
    });
    if (!company) {
      throw AppError.badRequest("Company does not belong to user");
    }
  }

  if (input.applicationId) {
    const app = await prisma.jobApplication.findFirst({
      where: { id: input.applicationId, userId },
    });
    if (!app) {
      throw AppError.badRequest("Job application does not belong to user");
    }
  }

  return prisma.contact.create({
    data: {
      userId,
      companyId: input.companyId || null,
      applicationId: input.applicationId || null,
      name: input.name,
      email: input.email || null,
      phone: input.phone || null,
      jobTitle: input.jobTitle || null,
      linkedinUrl: input.linkedinUrl || null,
      notes: input.notes || null,
    },
    include: {
      company: true,
      application: true,
    },
  });
}

export async function getContacts(userId: string, query: Record<string, any>) {
  const params = parsePaginationParams(query, ["name", "createdAt"]);

  const where: any = { userId };

  if (query.companyId) {
    where.companyId = query.companyId as string;
  }

  if (query.applicationId) {
    where.applicationId = query.applicationId as string;
  }

  if (params.search) {
    where.OR = [
      { name: { contains: params.search } },
      { email: { contains: params.search } },
      { jobTitle: { contains: params.search } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.contact.findMany({
      where,
      skip: params.skip,
      take: params.limit,
      orderBy: buildOrderBy(params, { createdAt: "desc" }),
      include: {
        company: true,
        application: true,
      },
    }),
    prisma.contact.count({ where }),
  ]);

  return buildPaginatedResult(data, total, params);
}

export async function getContactById(userId: string, contactId: string) {
  const contact = await prisma.contact.findFirst({
    where: { id: contactId, userId },
    include: {
      company: true,
      application: true,
    },
  });

  if (!contact) {
    throw AppError.notFound("Contact not found");
  }

  return contact;
}

export async function updateContact(userId: string, contactId: string, input: UpdateContactInput) {
  const contact = await prisma.contact.findFirst({
    where: { id: contactId, userId },
  });

  if (!contact) {
    throw AppError.notFound("Contact not found");
  }

  return prisma.contact.update({
    where: { id: contactId },
    data: {
      name: input.name,
      email: input.email !== undefined ? input.email || null : undefined,
      phone: input.phone !== undefined ? input.phone || null : undefined,
      jobTitle: input.jobTitle !== undefined ? input.jobTitle || null : undefined,
      linkedinUrl: input.linkedinUrl !== undefined ? input.linkedinUrl || null : undefined,
      notes: input.notes !== undefined ? input.notes || null : undefined,
    },
  });
}

export async function deleteContact(userId: string, contactId: string) {
  const contact = await prisma.contact.findFirst({
    where: { id: contactId, userId },
  });

  if (!contact) {
    throw AppError.notFound("Contact not found");
  }

  await prisma.contact.delete({
    where: { id: contactId },
  });

  return { message: "Contact deleted successfully" };
}
