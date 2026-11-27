import app from './app';
import { env } from './config/env';

const server = app.listen(env.PORT, () => {
  console.log(`=================================================`);
  console.log(`🚀 Event Management Platform API is running!`);
  console.log(`📡 Server listening on http://localhost:${env.PORT}`);
  console.log(`🏥 Health check: http://localhost:${env.PORT}/api/health`);
  console.log(`=================================================`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received. Closing HTTP server...');
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
});
