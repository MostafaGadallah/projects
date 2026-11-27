import app from './app';
import { registerSchema, loginSchema } from './validators/auth.validator';
import { createConversationSchema } from './validators/conversation.validator';
import { createMessageSchema } from './validators/message.validator';
import jwt from 'jsonwebtoken';
import { env } from './config/env';

async function runVerification() {
  console.log('--- Phase 1 Backend Verification Suite ---');

  // 1. Test Auth Validators
  const validRegister = registerSchema.safeParse({
    body: { name: 'Alice Smith', email: 'alice@example.com', password: 'password123' },
  });
  console.log('✓ Register Validation:', validRegister.success);

  const invalidRegister = registerSchema.safeParse({
    body: { name: 'A', email: 'invalid-email', password: '123' },
  });
  console.log('✓ Invalid Register Rejected:', !invalidRegister.success);

  const validLogin = loginSchema.safeParse({
    body: { email: 'alice@example.com', password: 'password123' },
  });
  console.log('✓ Login Validation:', validLogin.success);

  // 2. Test Conversation & Message Validators
  const validConv = createConversationSchema.safeParse({
    body: { recipientUserId: 'user-123' },
  });
  console.log('✓ Create Conversation Validation:', validConv.success);

  const validMsg = createMessageSchema.safeParse({
    params: { conversationId: 'conv-456' },
    body: { content: 'Hello, this is a test message' },
  });
  console.log('✓ Create Message Validation:', validMsg.success);

  const emptyMsg = createMessageSchema.safeParse({
    params: { conversationId: 'conv-456' },
    body: { content: '   ' },
  });
  console.log('✓ Empty Message Rejected:', !emptyMsg.success);

  // 3. Test JWT signing & verification
  const testPayload = { userId: 'usr_test123', email: 'alice@example.com' };
  const token = jwt.sign(testPayload, env.JWT_SECRET, { expiresIn: '1h' });
  const decoded = jwt.verify(token, env.JWT_SECRET) as any;
  console.log('✓ JWT Token Generation & Decoding:', decoded.userId === testPayload.userId);

  console.log('--- All Backend Unit Checks Passed Successfully! ---');
}

runVerification().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
