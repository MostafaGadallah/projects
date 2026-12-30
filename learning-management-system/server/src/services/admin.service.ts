import { prisma } from '../config/prisma';
import { containsInsensitive } from '../utils/search';
import { Prisma } from '@prisma/client';
import { Role } from '../domain/enums';
import { ConflictError, NotFoundError } from '../utils/appError';

export class AdminService {
  async getPlatformStats() {
    const [
      totalUsers,
      totalStudents,
      totalInstructors,
      totalCourses,
      publishedCourses,
      totalCategories,
      totalEnrollments,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: Role.STUDENT } }),
      prisma.user.count({ where: { role: Role.INSTRUCTOR } }),
      prisma.course.count(),
      prisma.course.count({ where: { isPublished: true } }),
      prisma.category.count(),
      prisma.enrollment.count(),
    ]);

    return {
      totalUsers,
      totalStudents,
      totalInstructors,
      totalCourses,
      publishedCourses,
      totalCategories,
      totalEnrollments,
    };
  }

  async getUsers(options: { page: number; limit: number; search?: string; role?: Role }) {
    const { page, limit, search, role } = options;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};
    if (role) {
      where.role = role;
    }
    if (search) {
      where.OR = [
        { name: containsInsensitive(search) },
        { email: containsInsensitive(search) },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: { enrollments: true, courses: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateUserRole(userId: string, role: Role) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError('User not found', 'USER_NOT_FOUND');
    }

    // The only admin is what makes the admin routes reachable. Demoting that
    // account leaves nobody able to reach them, and there is no way back in
    // through the API.
    if (user.role === Role.ADMIN && role !== Role.ADMIN) {
      const otherAdmins = await prisma.user.count({
        where: { role: Role.ADMIN, id: { not: user.id } },
      });
      if (otherAdmins === 0) {
        throw new ConflictError(
          'This is the only admin account; make another account an admin first',
          'LAST_ADMIN'
        );
      }
    }

    return prisma.user.update({
      where: { id: userId },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
