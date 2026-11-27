const net = require('net');

// Quick TCP test on port 5432
const client = new net.Socket();
client.connect(5432, '127.0.0.1', function() {
	console.log('CONNECTED TO PORT 5432');
	client.destroy();
});
client.on('error', function(err) {
	console.log('PORT 5432 ERROR:', err.message);
});
