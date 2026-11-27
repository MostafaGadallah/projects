import { prisma } from "../config/prisma";

export async function generateTicketNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `TKT-${currentYear}-`;

  // Find latest ticket with current year prefix
  const latestTicket = await prisma.supportTicket.findFirst({
    where: {
      ticketNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      createdAt: "desc",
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
