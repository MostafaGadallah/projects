import "./load-test-env";
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import path from "node:path";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

// The account that administers the desk is also the account that can lock
// itself out. These are the guards that keep one admin reachable.
describe("administrator guards", () => {
  let firstAdmin = "";
  let secondAdminId = "";
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const register = async (name: string, email: string, role: string) => {
    const res = await request(app).post("/api/auth/register").send({ name, email, password: "password123", role });
    assert.equal(res.status, 201);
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

    const first = await register("Guard Admin One", "guard-admin-one@test.local", "ADMIN");
    firstAdmin = first.token;
    const second = await register("Guard Admin Two", "guard-admin-two@test.local", "ADMIN");
    secondAdminId = second.user.id;
  });

  it("lets an admin demote another admin while an admin is left", async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${secondAdminId}/role`)
      .set(auth(firstAdmin))
      .send({ role: "AGENT" });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.role, "AGENT");
  });

  it("refuses to demote the last administrator, which would leave nobody in charge", async () => {
    const me = await request(app).get("/api/auth/me").set(auth(firstAdmin));
    assert.equal(me.status, 200);
    const myId = me.body.data.id;

    const res = await request(app)
      .patch(`/api/admin/users/${myId}/role`)
      .set(auth(firstAdmin))
      .send({ role: "CUSTOMER" });
    assert.equal(res.status, 409);
    assert.match(res.body.message, /last active administrator/i);
  });

  it("refuses to suspend the last administrator", async () => {
    const me = await request(app).get("/api/auth/me").set(auth(firstAdmin));
    const myId = me.body.data.id;

    const res = await request(app)
      .patch(`/api/admin/users/${myId}/status`)
      .set(auth(firstAdmin))
      .send({ status: "SUSPENDED" });
    assert.equal(res.status, 409);
    assert.match(res.body.message, /last active administrator/i);
  });

  it("still suspends an ordinary customer", async () => {
    const customer = await register("Guard Customer", "guard-customer@test.local", "CUSTOMER");
    const res = await request(app)
      .patch(`/api/admin/users/${customer.user.id}/status`)
      .set(auth(firstAdmin))
      .send({ status: "SUSPENDED" });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "SUSPENDED");
  });
});
