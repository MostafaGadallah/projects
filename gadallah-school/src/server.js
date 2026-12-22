'use strict';

const app = require('./app');
const config = require('./config');
const db = require('./db/connection');

// Sessions come from the timetable, so the week that contains today is filled
// in whenever the server starts. Running it again changes nothing.
try {
  const timetable = require('./services/timetable');
  const result = timetable.generateWeek();
  if (result.created > 0) console.log(`Generated ${result.created} sessions from the timetable (${result.from} to ${result.to}).`);
} catch (err) {
  console.error('[timetable] could not generate this week:', err.message);
}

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
