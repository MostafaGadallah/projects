import { Router } from "express";
import { ticketController } from "../controllers/ticket.controller";
import { messageController } from "../controllers/message.controller";
import { requireAuth, requireRole } from "../middleware/auth";
import { UserRole } from "../types";

const router = Router();

// All ticket endpoints require authentication
router.use(requireAuth);

router.post("/", ticketController.createTicket);
router.get("/", ticketController.getTickets);
router.get("/:id", ticketController.getTicketById);
router.patch("/:id", ticketController.updateTicket);

// Status management
router.patch("/:id/status", ticketController.updateTicketStatus);
router.post("/:id/resolve", ticketController.resolveTicket);
router.post("/:id/close", ticketController.closeTicket);
router.post("/:id/escalate", ticketController.escalateTicket);

// Agent Assignment (Agents and Admins)
router.post("/:id/assign", requireRole(UserRole.AGENT, UserRole.ADMIN), ticketController.assignTicket);
router.post("/:id/unassign", requireRole(UserRole.AGENT, UserRole.ADMIN), ticketController.unassignTicket);

// Ticket Messages & Communication
router.get("/:id/messages", messageController.getMessages);
router.post("/:id/messages", messageController.addMessage);

// Internal Notes (Agents and Admins ONLY)
router.post(
  "/:id/internal-notes",
  requireRole(UserRole.AGENT, UserRole.ADMIN),
  messageController.addInternalNote
);

export default router;
