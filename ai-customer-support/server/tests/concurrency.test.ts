import "./load-test-env";
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import path from "node:path";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

// The ticket number is allocated by reading the highest number and adding one,
// so two customers submitting at the same moment read the same value. The
// unique index then rejected one of them and the customer got a 500. These
// tests hold the number promise the README makes.

describe("Ticket numbering under concurrent creation", () => {
  let customerToken = "";
  let categoryId = "";

  const createTicket = (subject: string) =>
    request(app)
      .post("/api/tickets")
      .set({ Authorization: `Bearer ${customerToken}` })
      .send({ subject, description: `Body of ${subject}`, categoryId, priority: "MEDIUM" });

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

    const category = await prisma.category.create({ data: { name: "Concurrency", slug: "concurrency" } });
    categoryId = category.id;

    const registered = await request(app).post("/api/auth/register").send({
      name: "Concurrent Customer",
      email: "concurrent@example.com",
      password: "secret123",
      role: "CUSTOMER",
    });
    customerToken = registered.body.data?.token ?? registered.body.token;
  });

  after(async () => {
    await prisma.$disconnect();
  });

  it("answers 201 to six tickets submitted at the same moment", async () => {
    const responses = await Promise.all(
      ["One", "Two", "Three", "Four", "Five", "Six"].map((name) => createTicket(`Simultaneous ${name}`))
    );

    const statuses = responses.map((res) => res.status);
    assert.deepEqual(statuses, [201, 201, 201, 201, 201, 201]);

    const numbers = responses.map((res) => res.body.data.ticketNumber as string);
    assert.equal(new Set(numbers).size, numbers.length, `duplicate numbers: ${numbers.join(", ")}`);
    for (const number of numbers) {
      assert.match(number, /^TKT-\d{4}-\d{6}$/);
    }
  });

  it("survives a burst of twelve at the same moment", async () => {
    const names = Array.from({ length: 12 }, (_, i) => `Burst ${i + 1}`);
    const responses = await Promise.all(names.map((name) => createTicket(name)));

    const statuses = responses.map((res) => res.status);
    assert.deepEqual(
      statuses,
      names.map(() => 201),
      `expected every ticket to be accepted, got ${statuses.join(", ")}`
    );

    const numbers = responses.map((res) => res.body.data.ticketNumber as string);
    assert.equal(new Set(numbers).size, numbers.length, `duplicate numbers: ${numbers.join(", ")}`);
  });

  it("numbers the tickets after that one by one, in order", async () => {
    const first = await createTicket("Sequential first");
    const second = await createTicket("Sequential second");
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);

    const sequence = (number: string) => Number(number.split("-")[2]);
    const a = first.body.data.ticketNumber as string;
    const b = second.body.data.ticketNumber as string;
    assert.equal(sequence(b), sequence(a) + 1);
    assert.equal(a.slice(0, 9), b.slice(0, 9), "the year prefix should not change mid-run");
  });

  it("stores one row per ticket that was accepted", async () => {
    const rows = await prisma.supportTicket.findMany({ select: { ticketNumber: true } });
    const numbers = rows.map((row) => row.ticketNumber);
    assert.equal(numbers.length, 20);
    assert.equal(new Set(numbers).size, 20);
  });
});
