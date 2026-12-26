import { prisma } from "../config/prisma";

export async function generateTicketNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `TKT-${currentYear}-`;

  // The highest number for this year, not the newest row: the numbers are
  // zero-padded to a fixed width, so they sort as strings, while createdAt
  // ties when two tickets are created in the same millisecond.
  const latestTicket = await prisma.supportTicket.findFirst({
    where: {
      ticketNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      ticketNumber: "desc",
    },
    select: {
      ticketNumber: true,
    },
  });

  if (!latestTicket) {
    return `${prefix}000001`;
  }

  const parts = latestTicket.ticketNumber.split("-");
  const sequenceStr = parts[2];
  const nextSeq = sequenceStr ? parseInt(sequenceStr, 10) + 1 : 1;
  const paddedSeq = nextSeq.toString().padStart(6, "0");

  return `${prefix}${paddedSeq}`;
}
