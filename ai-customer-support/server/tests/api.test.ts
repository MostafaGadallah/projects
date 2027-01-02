import "./load-test-env";

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import path from "node:path";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";
import { createServer } from "node:http";
import { initRealtime, ticketRoom, ticketStaffRoom } from "../src/realtime/support";

describe("AI Customer Support Platform API Test Suite", () => {
  let adminToken: string;
  let agentToken: string;
  let customerToken: string;
  let customerId: string;
  let agentId: string;
  let categoryId: string;
  let ticketId: string;
  let articleId: string;

  before(async () => {
    // Build prisma/test.db from the schema so a fresh clone needs no manual step.
    execSync("npx prisma db push --skip-generate --force-reset", {
      cwd: path.resolve(__dirname, ".."),
      env: { ...process.env, DATABASE_URL: "file:./test.db" },
      stdio: "pipe",
    });

    // Reset and setup test database
    await prisma.activityLog.deleteMany();
    await prisma.aIInteraction.deleteMany();
    await prisma.ticketMessage.deleteMany();
    await prisma.ticketStatusHistory.deleteMany();
    await prisma.ticketAssignment.deleteMany();
    await prisma.supportTicket.deleteMany();
    await prisma.knowledgeArticle.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
  });

  after(async () => {
    await prisma.$disconnect();
  });

  describe("Phase 4 & 5: Authentication & Role-Based Access Control", () => {
    it("should register an Admin user", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Test Admin",
        email: "admin.test@support.com",
        password: "password123",
        role: "ADMIN",
      });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.user.role, "ADMIN");
      assert.ok(res.body.data.token);
      adminToken = res.body.data.token;
    });

    it("should register a Support Agent user", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Test Agent",
        email: "agent.test@support.com",
        password: "password123",
        role: "AGENT",
      });

      assert.equal(res.status, 201);
      agentToken = res.body.data.token;
      agentId = res.body.data.user.id;
    });

    it("should register a Customer user", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Test Customer",
        email: "customer.test@example.com",
        password: "password123",
        role: "CUSTOMER",
      });

      assert.equal(res.status, 201);
      customerToken = res.body.data.token;
      customerId = res.body.data.user.id;
    });

    it("should prevent duplicate registration with same email", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Duplicate",
        email: "customer.test@example.com",
        password: "password123",
      });

      assert.equal(res.status, 409);
      assert.equal(res.body.code, "CONFLICT");
    });

    it("should treat one address in any case as one account", async () => {
      const duplicate = await request(app).post("/api/auth/register").send({
        name: "Duplicate In Caps",
        email: "CUSTOMER.TEST@Example.COM",
        password: "password123",
      });
      assert.equal(duplicate.status, 409);

      const login = await request(app).post("/api/auth/login").send({
        email: "Customer.Test@Example.com",
        password: "password123",
      });
      assert.equal(login.status, 200);
      assert.ok(login.body.data.token);
    });

    it("should log in successfully with valid credentials", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "customer.test@example.com",
        password: "password123",
      });

      assert.equal(res.status, 200);
      assert.ok(res.body.data.token);
    });

    it("should reject login with wrong password", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "customer.test@example.com",
        password: "wrongpassword",
      });

      assert.equal(res.status, 401);
    });

    it("should fetch current authenticated user profile via /api/auth/me", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${customerToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.email, "customer.test@example.com");
      assert.equal(res.body.data.role, "CUSTOMER");
      assert.equal(res.body.data.passwordHash, undefined); // Never return password hash
    });
  });

  describe("Phase 15: Support Categories", () => {
    it("should allow Admin to create a support category", async () => {
      const res = await request(app)
        .post("/api/categories")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Billing Support",
          description: "Payment and invoice questions",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.slug, "billing-support");
      categoryId = res.body.data.id;
    });

    it("should prevent Customer from creating a category (RBAC)", async () => {
      const res = await request(app)
        .post("/api/categories")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          name: "Unauthorized Category",
        });

      assert.equal(res.status, 403);
    });
  });

  describe("Phase 9: Knowledge Base", () => {
    it("should allow Agent to create a knowledge base article in DRAFT", async () => {
      const res = await request(app)
        .post("/api/knowledge")
        .set("Authorization", `Bearer ${agentToken}`)
        .send({
          title: "Payment Methods and Invoicing",
          content: "We accept Visa, Mastercard, PayPal, and Apple Pay for all online transactions.",
          categoryId,
          status: "DRAFT",
          tags: ["billing", "payment", "visa"],
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.status, "DRAFT");
      articleId = res.body.data.id;
    });

    it("should NOT return DRAFT article in public endpoint", async () => {
      const res = await request(app).get("/api/knowledge");
      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 0);
    });

    it("should allow Agent to publish the article", async () => {
      const res = await request(app)
        .post(`/api/knowledge/${articleId}/publish`)
        .set("Authorization", `Bearer ${agentToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, "PUBLISHED");
    });

    it("should return PUBLISHED article in public endpoint", async () => {
      const res = await request(app).get("/api/knowledge");
      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].title, "Payment Methods and Invoicing");
    });
  });

  describe("Phase 6: Ticket Management", () => {
    it("should allow Customer to create a support ticket", async () => {
      const res = await request(app)
        .post("/api/tickets")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          subject: "Issue with PayPal payment",
          description: "When I try to pay using PayPal, the payment window shows an error message.",
          categoryId,
          priority: "HIGH",
        });

      assert.equal(res.status, 201);
      assert.ok(res.body.data.ticketNumber.startsWith("TKT-"));
      assert.equal(res.body.data.status, "OPEN");
      ticketId = res.body.data.id;
    });

    it("should list Customer tickets under Customer isolation", async () => {
      const res = await request(app)
        .get("/api/tickets")
        .set("Authorization", `Bearer ${customerToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].id, ticketId);
    });

    it("should allow Agent to assign ticket to themselves", async () => {
      const res = await request(app)
        .post(`/api/tickets/${ticketId}/assign`)
        .set("Authorization", `Bearer ${agentToken}`)
        .send({ agentId });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.assignedAgentId, agentId);
      assert.equal(res.body.data.status, "IN_PROGRESS");
    });

    it("should prevent assigning ticket to a Customer user", async () => {
      const res = await request(app)
        .post(`/api/tickets/${ticketId}/assign`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ agentId: customerId });

      assert.equal(res.status, 400);
    });
  });

  describe("Phase 7: Ticket Messages & Internal Note Privacy", () => {
    it("should allow Agent to post an Internal Note", async () => {
      const res = await request(app)
        .post(`/api/tickets/${ticketId}/internal-notes`)
        .set("Authorization", `Bearer ${agentToken}`)
        .send({
          content: "Investigated PayPal API logs: gateway timeout error 504.",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.isInternal, true);
    });

    it("CRITICAL: Customer MUST NOT see Internal Notes in messages API", async () => {
      const res = await request(app)
        .get(`/api/tickets/${ticketId}/messages`)
        .set("Authorization", `Bearer ${customerToken}`);

      assert.equal(res.status, 200);
      const messages = res.body.data;
      const internalNotes = messages.filter((m: any) => m.isInternal === true || m.messageType === "INTERNAL_NOTE");
      assert.equal(internalNotes.length, 0, "Internal notes leaked to customer!");
    });

    it("Agent SHOULD see Internal Notes in messages API", async () => {
      const res = await request(app)
        .get(`/api/tickets/${ticketId}/messages`)
        .set("Authorization", `Bearer ${agentToken}`);

      assert.equal(res.status, 200);
      const messages = res.body.data;
      const internalNotes = messages.filter((m: any) => m.isInternal === true);
      assert.ok(internalNotes.length > 0);
    });
  });

  describe("Phase 10, 11, 12, 14: AI Foundation, RAG Chat & Escalation", () => {
    it("should process AI chat request using Knowledge Base RAG", async () => {
      const res = await request(app)
        .post("/api/ai/chat")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          message: "What payment methods do you accept?",
          ticketId,
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.response.includes("Visa, Mastercard, PayPal"));
      assert.equal(res.body.data.shouldEscalate, false);
    });

    it("should trigger AI escalation when customer asks for a human", async () => {
      const res = await request(app)
        .post("/api/ai/chat")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          message: "I need to talk to a human agent right now",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.shouldEscalate, true);
      assert.ok(res.body.data.escalationReason);
    });

    it("should allow Admin to view AI Usage telemetry analytics", async () => {
      const res = await request(app)
        .get("/api/admin/ai/usage")
        .set("Authorization", `Bearer ${adminToken}`);

      assert.equal(res.status, 200);
      assert.ok(res.body.data.summary.totalInteractions >= 2);
    });
  });

  describe("Phase 15: Admin System Analytics", () => {
    it("should allow Admin to fetch system analytics overview", async () => {
      const res = await request(app)
        .get("/api/admin/analytics")
        .set("Authorization", `Bearer ${adminToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.overview.totalTickets, 1);
      assert.equal(res.body.data.overview.totalCategories, 1);
    });
  });

  describe("Phase 16: Live ticket conversations over sockets", () => {
    const emitted: Array<{ room: string; event: string; payload: any }> = [];
    let httpServer: ReturnType<typeof createServer>;

    before(() => {
      httpServer = createServer(app);
      const io = initRealtime(httpServer);
      const originalTo = io.to.bind(io);
      (io as any).to = (room: string) => {
        const target = originalTo(room);
        return {
          emit: (event: string, payload: any) => {
            emitted.push({ room, event, payload });
            return target;
          },
        };
      };
    });

    after(() => {
      if (httpServer) httpServer.close();
    });

    it("broadcasts an agent reply to the ticket room", async () => {
      emitted.length = 0;
      const res = await request(app)
        .post(`/api/tickets/${ticketId}/messages`)
        .set("Authorization", `Bearer ${agentToken}`)
        .send({ content: "We are looking into this now." });

      assert.equal(res.status, 201);
      assert.equal(emitted.length, 1);
      assert.equal(emitted[0].room, ticketRoom(ticketId));
      assert.equal(emitted[0].event, "ticket:message");
      assert.equal(emitted[0].payload.content, "We are looking into this now.");
    });

    it("sends an internal note to the staff room only", async () => {
      emitted.length = 0;
      const res = await request(app)
        .post(`/api/tickets/${ticketId}/internal-notes`)
        .set("Authorization", `Bearer ${agentToken}`)
        .send({ content: "Customer is on the enterprise plan, escalate quickly." });

      assert.equal(res.status, 201);
      assert.equal(emitted.length, 1);
      assert.equal(emitted[0].room, ticketStaffRoom(ticketId));
      assert.equal(emitted[0].event, "ticket:internal-note");
      // The customer's room is a different room, so the note cannot leak there.
      assert.notEqual(emitted[0].room, ticketRoom(ticketId));
    });
  });
});
