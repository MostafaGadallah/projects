'use strict';

const app = require('./app');
const config = require('./config');
const db = require('./db/connection');

const server = app.listen(config.port, () => {
  console.log(`Gadallah School API listening on http://localhost:${config.port} (${config.nodeEnv})`);
  console.log(`Database: ${config.databaseFile}`);
});

function shutdown(signal) {
  console.log(`\n${signal} received, shutting down.`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

module.exports = server;
