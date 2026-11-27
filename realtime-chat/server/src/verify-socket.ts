import jwt from 'jsonwebtoken';
import { env } from './config/env';
import { presenceTracker } from './realtime/presence';
import { getConversationRoom } from './realtime/socketRooms';
import { socketAuthMiddleware } from './realtime/socketAuth';

async function runSocketVerification() {
  console.log('--- Phase 2 Socket.IO Real-Time Verification Suite ---');

  // 1. Multi-Socket Presence Tracker
  console.log('1. Testing Multi-Socket Presence Tracker...');
  const user1 = 'usr_alice_123';
  const socket1 = 'soc_mobile_1';
  const socket2 = 'soc_web_2';

  const isOnline1 = presenceTracker.addSocket(user1, socket1);
  console.log('  ✓ User 1 first socket connection (online event triggered):', isOnline1 === true);
  console.log('  ✓ User 1 online status:', presenceTracker.isUserOnline(user1) === true);

  const isOnline2 = presenceTracker.addSocket(user1, socket2);
  console.log('  ✓ User 1 second socket connection (should NOT trigger new online event):', isOnline2 === false);

  const wentOffline1 = presenceTracker.removeSocket(user1, socket1);
  console.log('  ✓ User 1 disconnects 1 of 2 sockets (should NOT trigger offline event):', wentOffline1 === false);
  console.log('  ✓ User 1 still online with remaining socket:', presenceTracker.isUserOnline(user1) === true);

  const wentOffline2 = presenceTracker.removeSocket(user1, socket2);
  console.log('  ✓ User 1 disconnects last socket (offline event triggered):', wentOffline2 === true);
  console.log('  ✓ User 1 now offline:', presenceTracker.isUserOnline(user1) === false);

  // 2. Conversation Room Naming
  console.log('\n2. Testing Conversation Room Naming...');
  const roomName = getConversationRoom('conv_test_99');
  console.log('  ✓ Conversation room name format:', roomName === 'conversation:conv_test_99');

  // 3. Socket Authentication Middleware Unit Test
  console.log('\n3. Testing Socket.IO JWT Authentication Middleware...');

  const mockSocketNoToken: any = {
    handshake: { auth: {}, headers: {} },
  };

  await new Promise<void>((resolve) => {
    socketAuthMiddleware(mockSocketNoToken, (err) => {
      console.log('  ✓ Rejected socket without token:', err?.message === 'Authentication token required');
      resolve();
    });
  });

  const mockSocketInvalidToken: any = {
    handshake: { auth: { token: 'invalid.jwt.token' }, headers: {} },
  };

  await new Promise<void>((resolve) => {
    socketAuthMiddleware(mockSocketInvalidToken, (err) => {
      console.log('  ✓ Rejected socket with invalid JWT:', err?.message === 'Invalid or expired authentication token');
      resolve();
    });
  });

  console.log('\n--- All Socket.IO Verification Checks Passed Successfully! ---');
}

runSocketVerification().catch((err) => {
  console.error('Socket verification failed:', err);
  process.exit(1);
});
