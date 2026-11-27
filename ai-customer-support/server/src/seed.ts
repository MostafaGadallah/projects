import { prisma } from "./config/prisma";
import bcrypt from "bcryptjs";
import { UserRole, UserStatus, TicketPriority, TicketStatus, SenderType, MessageType, ArticleStatus } from "./types";
import { logger } from "./utils/logger";

async function seed() {
  logger.info("Starting database seeding...");

  // Clean existing database records
  await prisma.activityLog.deleteMany();
  await prisma.aIInteraction.deleteMany();
  await prisma.ticketMessage.deleteMany();
  await prisma.ticketStatusHistory.deleteMany();
  await prisma.ticketAssignment.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.supportTicket.deleteMany();
  await prisma.knowledgeArticle.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  // 1. Create Users
  const admin = await prisma.user.create({
    data: {
      name: "System Admin",
      email: "admin@support.com",
      passwordHash,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  const agent1 = await prisma.user.create({
    data: {
      name: "Sarah Jenkins (Agent)",
      email: "agent.sarah@support.com",
      passwordHash,
      role: UserRole.AGENT,
      status: UserStatus.ACTIVE,
    },
  });

  const agent2 = await prisma.user.create({
    data: {
      name: "Alex Rivera (Agent)",
      email: "agent.alex@support.com",
      passwordHash,
      role: UserRole.AGENT,
      status: UserStatus.ACTIVE,
    },
  });

  const customer1 = await prisma.user.create({
    data: {
      name: "John Doe",
      email: "customer.john@example.com",
      passwordHash,
      role: UserRole.CUSTOMER,
      status: UserStatus.ACTIVE,
    },
  });

  const customer2 = await prisma.user.create({
    data: {
      name: "Alice Smith",
      email: "customer.alice@example.com",
      passwordHash,
      role: UserRole.CUSTOMER,
      status: UserStatus.ACTIVE,
    },
  });

  logger.info("Users seeded successfully.");

  // 2. Create Categories
  const catTech = await prisma.category.create({
    data: {
      name: "Technical Support",
      slug: "technical-support",
      description: "App crashes, error codes, and technical troubleshooting",
      active: true,
    },
  });

  const catBilling = await prisma.category.create({
    data: {
      name: "Billing & Payments",
      slug: "billing-payments",
      description: "Invoices, payment methods, charges, and refunds",
      active: true,
    },
  });

  const catAccount = await prisma.category.create({
    data: {
      name: "Account Management",
      slug: "account-management",
      description: "Passwords, email updates, and security settings",
      active: true,
    },
  });

  logger.info("Categories seeded successfully.");

  // 3. Create Knowledge Base Articles
  const articlePassword = await prisma.knowledgeArticle.create({
    data: {
      title: "How to Reset Your Account Password",
      slug: "how-to-reset-password",
      content: "To reset your password, navigate to the Login page and click 'Forgot Password'. Enter your registered email address, and a secure password reset link will be sent within 2 minutes. Click the link and set a new password containing at least 8 characters.",
      categoryId: catAccount.id,
      status: ArticleStatus.PUBLISHED,
      tags: "password,account,reset,login,security",
      createdById: admin.id,
    },
  });

  const articleRefund = await prisma.knowledgeArticle.create({
    data: {
      title: "Refund Policy and Billing Disputes",
      slug: "refund-policy",
      content: "Customers are eligible for a full refund within 14 days of purchase if the service does not meet expectations. To request a refund, please open a support ticket under Billing & Payments or speak with a human support agent.",
      categoryId: catBilling.id,
      status: ArticleStatus.PUBLISHED,
      tags: "refund,billing,invoice,payment,money",
      createdById: admin.id,
    },
  });

  const articleDraft = await prisma.knowledgeArticle.create({
    data: {
      title: "Internal Support Playbook (Draft)",
      slug: "internal-support-playbook",
      content: "Draft guidelines for support agents handling tier 2 escalations.",
      categoryId: catTech.id,
      status: ArticleStatus.DRAFT,
      tags: "internal,agent,playbook",
      createdById: admin.id,
    },
  });

  logger.info("Knowledge articles seeded successfully.");

  // 4. Create Sample Ticket 1 (John Doe - Password Reset)
  const ticket1 = await prisma.supportTicket.create({
    data: {
      ticketNumber: "TKT-2026-000001",
      customerId: customer1.id,
      subject: "Unable to reset my password",
      description: "I tried requesting a password reset email twice, but I have not received any email in my inbox or spam folder.",
      categoryId: catAccount.id,
      priority: TicketPriority.HIGH,
      status: TicketStatus.OPEN,
      source: "WEB",
    },
  });

  await prisma.ticketMessage.createMany({
    data: [
      {
        ticketId: ticket1.id,
        senderId: customer1.id,
        senderType: SenderType.CUSTOMER,
        content: "I tried requesting a password reset email twice, but I have not received any email in my inbox or spam folder.",
        messageType: MessageType.TEXT,
        isInternal: false,
      },
      {
        ticketId: ticket1.id,
        senderType: SenderType.AI,
        content: `Based on our knowledge base article "${articlePassword.title}":\n\n${articlePassword.content}`,
        messageType: MessageType.AI_RESPONSE,
        isInternal: false,
      },
      {
        ticketId: ticket1.id,
        senderId: agent1.id,
        senderType: SenderType.AGENT,
        content: "Verified email delivery logs for customer. No SMTP blocks found. Resent verification code manually.",
        messageType: MessageType.INTERNAL_NOTE,
        isInternal: true, // INTERNAL NOTE
      },
    ],
  });

  // 5. Create Sample Ticket 2 (Alice Smith - Billing Refund Request)
  const ticket2 = await prisma.supportTicket.create({
    data: {
      ticketNumber: "TKT-2026-000002",
      customerId: customer2.id,
      assignedAgentId: agent1.id,
      subject: "Requesting refund for double charge",
      description: "I noticed my credit card was billed twice for my subscription this month. I would like a refund for the duplicate charge.",
      categoryId: catBilling.id,
      priority: TicketPriority.URGENT,
      status: TicketStatus.IN_PROGRESS,
      source: "WEB",
    },
  });

  await prisma.ticketAssignment.create({
    data: {
      ticketId: ticket2.id,
      agentId: agent1.id,
      assignedById: admin.id,
      status: "ACTIVE",
    },
  });

  await prisma.ticketMessage.createMany({
    data: [
      {
        ticketId: ticket2.id,
        senderId: customer2.id,
        senderType: SenderType.CUSTOMER,
        content: "I noticed my credit card was billed twice for my subscription this month. I would like a refund for the duplicate charge.",
        messageType: MessageType.TEXT,
        isInternal: false,
      },
      {
        ticketId: ticket2.id,
        senderId: agent1.id,
        senderType: SenderType.AGENT,
        content: "Hi Alice, I am processing your refund request right now with our payment gateway.",
        messageType: MessageType.TEXT,
        isInternal: false,
      },
    ],
  });

  logger.info("Sample tickets seeded successfully.");
  logger.info("Database seeding complete!");
}

seed()
  .catch((e) => {
    logger.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
