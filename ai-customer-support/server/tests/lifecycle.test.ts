import "./load-test-env";
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import path from "node:path";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

/**
 * The lifecycle facts a ticket carries after it moves: a reopened ticket must
 * not still look resolved or closed, an escalation must never lower a priority
 * somebody set, and a status the server changes on its own has to be recorded
 * in the history the same way a requested one is.
 */

describe("ticket lifecycle", () => {
  let adminToken = "";
  let agentToken = "";
  let customerToken = "";
  let agentId = "";
  let adminId = "";
  let categoryId = "";

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const createTicket = async (subject: string, priority?: string) => {
    const res = await request(app)
      .post("/api/tickets")
      .set(auth(customerToken))
      .send({
        subject,
        description: "Order tracking question raised by the lifecycle suite.",
        categoryId,
        ...(priority ? { priority } : {}),
      });
    assert.equal(res.status, 201);
    return res.body.data.id as string;
  };

  const setStatus = async (ticketId: string, status: string) => {
    const res = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set(auth(agentToken))
      .send({ status });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    return res.body.data;
  };

  before(async () => {
    execSync("npx prisma db push --skip-generate --force-reset", {
      cwd: path.resolve(__dirname, ".."),
      env: { ...process.env, DATABASE_URL: "file:./test.db" },
      stdio: "pipe",
    });

    await prisma.aIInteraction.deleteMany();
    await prisma.ticketMessage.deleteMany();
    await prisma.ticketStatusHistory.deleteMany();
    await prisma.ticketAssignment.deleteMany();
    await prisma.supportTicket.deleteMany();
    await prisma.knowledgeArticle.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();

    const admin = await request(app).post("/api/auth/register").send({
      name: "Lifecycle Admin",
      email: "life-admin@test.local",
      password: "password123",
      role: "ADMIN",
    });
    adminToken = admin.body.data.token;
    adminId = admin.body.data.user.id;

    const agent = await request(app).post("/api/auth/register").send({
      name: "Lifecycle Agent",
      email: "life-agent@test.local",
      password: "password123",
      role: "AGENT",
    });
    agentToken = agent.body.data.token;
    agentId = agent.body.data.user.id;

    const customer = await request(app).post("/api/auth/register").send({
      name: "Lifecycle Customer",
      email: "life-customer@test.local",
      password: "password123",
      role: "CUSTOMER",
    });
    customerToken = customer.body.data.token;

    const category = await request(app)
      .post("/api/categories")
      .set(auth(adminToken))
      .send({ name: "Lifecycle Category", description: "Category for the lifecycle suite" });
    assert.equal(category.status, 201);
    categoryId = category.body.data.id;

    // With no published article the mock assistant answers with low confidence
    // and escalates every new ticket, which would hide the transitions under
    // test. One published article keeps new tickets at OPEN.
    const article = await request(app)
      .post("/api/knowledge")
      .set(auth(agentToken))
      .send({
        title: "Delivery times and order tracking",
        content: "Orders ship within two working days and the tracking link arrives by email.",
        categoryId,
        status: "DRAFT",
        tags: ["delivery"],
      });
    assert.equal(article.status, 201);
    const published = await request(app)
      .post(`/api/knowledge/${article.body.data.id}/publish`)
      .set(auth(agentToken));
    assert.equal(published.status, 200);
  });

  it("clears resolvedAt when a resolved ticket is reopened", async () => {
    const ticketId = await createTicket("Order tracking ticket that will be resolved and reopened");
    const resolved = await setStatus(ticketId, "RESOLVED");
    assert.ok(resolved.resolvedAt, "resolving should stamp resolvedAt");

    const reopened = await setStatus(ticketId, "OPEN");
    assert.equal(reopened.status, "OPEN");
    assert.equal(
      reopened.resolvedAt,
      null,
      "a reopened ticket must not keep the moment it was resolved"
    );

    const stored = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    assert.equal(stored!.resolvedAt, null);
  });

  it("clears closedAt when a closed ticket is reopened", async () => {
    const ticketId = await createTicket("Order tracking ticket that will be closed and reopened");
    await setStatus(ticketId, "RESOLVED");
    const closed = await setStatus(ticketId, "CLOSED");
    assert.ok(closed.closedAt, "closing should stamp closedAt");

    const reopened = await setStatus(ticketId, "OPEN");
    assert.equal(reopened.status, "OPEN");
    assert.equal(reopened.closedAt, null, "a reopened ticket must not keep the moment it closed");
    assert.equal(reopened.resolvedAt, null);

    const stored = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    assert.equal(stored!.closedAt, null);
  });

  it("keeps an urgent ticket urgent when it is escalated", async () => {
    const ticketId = await createTicket("Urgent order tracking ticket for the senior team", "URGENT");

    const res = await request(app)
      .post(`/api/tickets/${ticketId}/escalate`)
      .set(auth(agentToken))
      .send({ reason: "Customer is waiting on a payment failure" });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.status, "ESCALATED");
    assert.equal(
      res.body.data.priority,
      "URGENT",
      "escalation raises priority, it never lowers it"
    );

    const stored = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    assert.equal(stored!.priority, "URGENT");
  });

  it("raises a medium ticket to high when it is escalated", async () => {
    const ticketId = await createTicket("Medium order tracking ticket for the senior team", "MEDIUM");

    const res = await request(app)
      .post(`/api/tickets/${ticketId}/escalate`)
      .set(auth(agentToken))
      .send({ reason: "No answer from the customer for two days" });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.priority, "HIGH");
  });

  it("records the status change an assignment makes on its own", async () => {
    const ticketId = await createTicket("Order tracking ticket that gets assigned while open");
    const before = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    assert.equal(before!.status, "OPEN");

    const assigned = await request(app)
      .post(`/api/tickets/${ticketId}/assign`)
      .set(auth(adminToken))
      .send({ agentId });
    assert.equal(assigned.status, 200, JSON.stringify(assigned.body));
    assert.equal(assigned.body.data.status, "IN_PROGRESS");

    const history = await prisma.ticketStatusHistory.findMany({
      where: { ticketId },
      orderBy: { createdAt: "asc" },
    });
    const moved = history.find((entry) => entry.newStatus === "IN_PROGRESS");
    assert.ok(
      moved,
      "an assignment that starts work on a ticket has to leave the same history a status change does"
    );
    assert.equal(moved!.previousStatus, "OPEN");
    assert.equal(moved!.changedById, adminId, "the person who assigned is the one who moved it");
  });
});
