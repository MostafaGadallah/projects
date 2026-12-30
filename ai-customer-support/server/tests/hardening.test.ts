import "./load-test-env";
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import path from "node:path";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

describe("Ticket listing and status transitions", () => {
  let adminToken = "";
  let agentToken = "";
  let customerToken = "";
  let categoryId = "";

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const createTicket = async (subject: string) => {
    const res = await request(app)
      .post("/api/tickets")
      .set(auth(customerToken))
      .send({ subject, description: "A ticket created by the hardening suite.", categoryId });
    assert.equal(res.status, 201);
    return res.body.data.id as string;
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
      name: "Hardening Admin",
      email: "hard-admin@test.local",
      password: "password123",
      role: "ADMIN",
    });
    adminToken = admin.body.data.token;

    const agent = await request(app).post("/api/auth/register").send({
      name: "Hardening Agent",
      email: "hard-agent@test.local",
      password: "password123",
      role: "AGENT",
    });
    agentToken = agent.body.data.token;

    const customer = await request(app).post("/api/auth/register").send({
      name: "Hardening Customer",
      email: "hard-customer@test.local",
      password: "password123",
      role: "CUSTOMER",
    });
    customerToken = customer.body.data.token;

    const category = await request(app)
      .post("/api/categories")
      .set(auth(adminToken))
      .send({ name: "Hardening Category", description: "Category for the hardening suite" });
    assert.equal(category.status, 201);
    categoryId = category.body.data.id;
  });

  it("refuses to delete a category that tickets still point at, instead of a 500", async () => {
    await createTicket("Ticket that keeps its category in use");

    const res = await request(app)
      .delete(`/api/categories/${categoryId}`)
      .set(auth(adminToken));

    assert.equal(res.status, 409, `expected 409, got ${res.status}`);
    assert.equal(res.body.code, "CONFLICT");

    const still = await request(app).get(`/api/categories/${categoryId}`).set(auth(adminToken));
    assert.equal(still.status, 200);
  });

  it("closes a ticket sent with no body instead of crashing", async () => {
    const id = await createTicket("Ticket closed with no body at all");
    const res = await request(app).post(`/api/tickets/${id}/close`).set(auth(agentToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "CLOSED");
  });

  it("resolves a ticket sent with no body too", async () => {
    const id = await createTicket("Ticket resolved with no body at all");
    const res = await request(app).post(`/api/tickets/${id}/resolve`).set(auth(agentToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "RESOLVED");
  });

  it("refuses to escalate a closed ticket", async () => {
    const id = await createTicket("Ticket closed before escalation");
    await request(app).post(`/api/tickets/${id}/close`).set(auth(agentToken)).send({ reason: "Closing it" });

    const res = await request(app)
      .post(`/api/tickets/${id}/escalate`)
      .set(auth(agentToken))
      .send({ reason: "Trying to escalate a closed ticket" });
    assert.equal(res.status, 400);

    const detail = await request(app).get(`/api/tickets/${id}`).set(auth(agentToken));
    assert.equal(detail.body.data.status, "CLOSED");
  });

  it("still escalates a ticket that is waiting on the customer", async () => {
    const id = await createTicket("Ticket waiting on the customer");
    await request(app)
      .patch(`/api/tickets/${id}/status`)
      .set(auth(agentToken))
      .send({ status: "WAITING_FOR_CUSTOMER", reason: "Asked the customer a question" });

    const res = await request(app)
      .post(`/api/tickets/${id}/escalate`)
      .set(auth(agentToken))
      .send({ reason: "Customer has not answered for three days" });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "ESCALATED");
  });

  it("rejects an unknown sort field with a 400 instead of a database error", async () => {
    const res = await request(app).get("/api/tickets?sortBy=banana").set(auth(agentToken));
    assert.equal(res.status, 400);
    assert.equal(res.body.code, "VALIDATION_ERROR");
  });

  it("rejects an unknown sort direction", async () => {
    const res = await request(app).get("/api/tickets?sortOrder=banana").set(auth(agentToken));
    assert.equal(res.status, 400);
  });

  it("rejects an unknown status and priority filter instead of returning an empty list", async () => {
    const status = await request(app).get("/api/tickets?status=BANANA").set(auth(agentToken));
    assert.equal(status.status, 400);

    const priority = await request(app).get("/api/tickets?priority=BANANA").set(auth(agentToken));
    assert.equal(priority.status, 400);
  });

  it("rejects a non-numeric page", async () => {
    const res = await request(app).get("/api/tickets?page=abc").set(auth(agentToken));
    assert.equal(res.status, 400);
  });

  it("refuses a non-numeric page on the admin user list and the knowledge list", async () => {
    // Both read their paging with parseInt, so ?page=-1 reached Prisma as NaN
    // and answered 500 with the ORM message in the body.
    const adminUsers = await request(app).get("/api/admin/users?page=-1").set(auth(adminToken));
    assert.equal(adminUsers.status, 400);
    assert.equal(adminUsers.body.code, "VALIDATION_ERROR");

    const adminUsersWord = await request(app).get("/api/admin/users?page=abc").set(auth(adminToken));
    assert.equal(adminUsersWord.status, 400);

    const knowledge = await request(app).get("/api/knowledge?page=abc");
    assert.equal(knowledge.status, 400);

    // The agent/admin article list read its paging the same way.
    const adminArticles = await request(app).get("/api/knowledge/admin/all?page=-1").set(auth(adminToken));
    assert.equal(adminArticles.status, 400);

    const badStatus = await request(app).get("/api/knowledge/admin/all?status=NOPE").set(auth(adminToken));
    assert.equal(badStatus.status, 400);
  });

  it("still lists users and articles with a real page, and caps the page size", async () => {
    const users = await request(app).get("/api/admin/users?page=1&limit=10000").set(auth(adminToken));
    assert.equal(users.status, 200);
    assert.ok(Array.isArray(users.body.data));

    const articles = await request(app).get("/api/knowledge?page=1&limit=5");
    assert.equal(articles.status, 200);
  });

  it("caps an oversized page size at 100", async () => {
    const res = await request(app).get("/api/tickets?limit=9999").set(auth(agentToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.meta.limit, 100);
  });

  it("keeps a real sort and page working", async () => {
    const res = await request(app)
      .get("/api/tickets?sortBy=priority&sortOrder=asc&page=1&limit=5")
      .set(auth(agentToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.meta.page, 1);
    assert.equal(res.body.meta.limit, 5);
    assert.ok(Array.isArray(res.body.data));
  });
});
