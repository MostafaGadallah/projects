import { userRepository } from "../repositories/user.repository";
import { prisma } from "../config/prisma";
import { AuthenticatedUser, UserRole, UserStatus } from "../types";
import { ConflictError, ForbiddenError, NotFoundError } from "../utils/errors";

export class AdminService {
  public async getUsers(user: AuthenticatedUser, params: { page?: number; limit?: number; role?: UserRole; search?: string }) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators can view user management lists");
    }
    return userRepository.findAll(params);
  }

  public async getUserById(user: AuthenticatedUser, userId: string) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators can view user profile details");
    }
    const targetUser = await userRepository.findById(userId);
    if (!targetUser) {
      throw new NotFoundError("User not found");
    }
    const { passwordHash, ...safeUser } = targetUser;
    return safeUser;
  }

  /**
   * The system needs one account that can still administer it. Nothing checked
   * that, so an admin could demote or suspend themselves and leave a support
   * desk nobody could get back into.
   */
  private async assertAnAdminRemains(target: { role: UserRole; status: UserStatus }, stillActiveAdmin: boolean) {
    if (stillActiveAdmin) {
      return;
    }

    if (target.role !== UserRole.ADMIN || target.status !== UserStatus.ACTIVE) {
      return;
    }

    const activeAdmins = await prisma.user.count({
      where: { role: UserRole.ADMIN, status: UserStatus.ACTIVE },
    });

    if (activeAdmins <= 1) {
      throw new ConflictError(
        "This is the last active administrator; the system would be left with nobody able to administer it"
      );
    }
  }

  public async updateUserStatus(user: AuthenticatedUser, userId: string, status: UserStatus) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators can update user account status");
    }
    const targetUser = await userRepository.findById(userId);
    if (!targetUser) {
      throw new NotFoundError("User not found");
    }

    await this.assertAnAdminRemains(
      { role: targetUser.role as UserRole, status: targetUser.status as UserStatus },
      status === UserStatus.ACTIVE
    );

    return userRepository.updateUser(userId, { status });
  }

  public async updateUserRole(user: AuthenticatedUser, userId: string, role: UserRole) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators can change user roles");
    }
    const targetUser = await userRepository.findById(userId);
    if (!targetUser) {
      throw new NotFoundError("User not found");
    }

    await this.assertAnAdminRemains(
      { role: targetUser.role as UserRole, status: targetUser.status as UserStatus },
      role === UserRole.ADMIN
    );

    return userRepository.updateUser(userId, { role });
  }

  public async getAIUsageStats(user: AuthenticatedUser) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators can view AI usage analytics");
    }

    const [totalInteractions, successful, failed, escalations, aggregateLatency] = await Promise.all([
      prisma.aIInteraction.count(),
      prisma.aIInteraction.count({ where: { success: true } }),
      prisma.aIInteraction.count({ where: { success: false } }),
      prisma.aIInteraction.count({ where: { escalationTriggered: true } }),
      prisma.aIInteraction.aggregate({
        _avg: { latencyMs: true },
        _sum: { promptTokens: true, responseTokens: true },
      }),
    ]);

    const recentInteractions = await prisma.aIInteraction.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        provider: true,
        model: true,
        promptTokens: true,
        responseTokens: true,
        latencyMs: true,
        success: true,
        escalationTriggered: true,
        createdAt: true,
      },
    });

    return {
      summary: {
        totalInteractions,
        successfulResponses: successful,
        failedResponses: failed,
        escalationsTriggered: escalations,
        escalationRatePercent: totalInteractions > 0 ? parseFloat(((escalations / totalInteractions) * 100).toFixed(2)) : 0,
        averageLatencyMs: Math.round(aggregateLatency._avg.latencyMs || 0),
        totalPromptTokens: aggregateLatency._sum.promptTokens || 0,
        totalResponseTokens: aggregateLatency._sum.responseTokens || 0,
      },
      recentInteractions,
    };
  }

  public async getSystemAnalytics(user: AuthenticatedUser) {
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.AGENT) {
      throw new ForbiddenError("Only agents and admins can access system support analytics");
    }

    const [
      totalTickets,
      openTickets,
      inProgressTickets,
      waitingCustomerTickets,
      resolvedTickets,
      closedTickets,
      escalatedTickets,
      categoriesCount,
      articlesCount,
      usersByRole,
    ] = await Promise.all([
      prisma.supportTicket.count(),
      prisma.supportTicket.count({ where: { status: "OPEN" } }),
      prisma.supportTicket.count({ where: { status: "IN_PROGRESS" } }),
      prisma.supportTicket.count({ where: { status: "WAITING_FOR_CUSTOMER" } }),
      prisma.supportTicket.count({ where: { status: "RESOLVED" } }),
      prisma.supportTicket.count({ where: { status: "CLOSED" } }),
      prisma.supportTicket.count({ where: { status: "ESCALATED" } }),
      prisma.category.count(),
      prisma.knowledgeArticle.count(),
      prisma.user.groupBy({
        by: ["role"],
        _count: { _all: true },
      }),
    ]);

    const ticketsByCategory = await prisma.supportTicket.groupBy({
      by: ["categoryId"],
      _count: { id: true },
    });

    const categoryMap = await prisma.category.findMany({ select: { id: true, name: true } });
    const formattedByCategory = ticketsByCategory.map((tc) => {
      const cat = categoryMap.find((c) => c.id === tc.categoryId);
      return {
        categoryId: tc.categoryId,
        categoryName: cat ? cat.name : "Unknown",
        ticketCount: tc._count.id,
      };
    });

    return {
      overview: {
        totalTickets,
        openTickets,
        inProgressTickets,
        waitingCustomerTickets,
        resolvedTickets,
        closedTickets,
        escalatedTickets,
        totalCategories: categoriesCount,
        totalKnowledgeArticles: articlesCount,
      },
      userBreakdown: usersByRole.map((u) => ({ role: u.role, count: u._count._all })),
      ticketsByCategory: formattedByCategory,
    };
  }
}

export const adminService = new AdminService();
