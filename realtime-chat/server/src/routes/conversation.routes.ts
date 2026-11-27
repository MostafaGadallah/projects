import { Router } from 'express';
import { conversationController } from '../controllers/conversation.controller';
import { messageController } from '../controllers/message.controller';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { createConversationSchema, getConversationParamsSchema } from '../validators/conversation.validator';
import { createMessageSchema, getMessagesSchema } from '../validators/message.validator';

const router = Router();

router.use(authenticate);

router.post('/', validate(createConversationSchema), conversationController.createConversation);
router.get('/', conversationController.getConversations);
router.get('/:id', validate(getConversationParamsSchema), conversationController.getConversationById);

// Message nested routes
router.post('/:conversationId/messages', validate(createMessageSchema), messageController.createMessage);
router.get('/:conversationId/messages', validate(getMessagesSchema), messageController.getMessages);

export default router;
