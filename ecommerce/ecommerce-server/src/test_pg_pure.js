const net = require('net');

const passwords = [
  'rootroot',
  'admin123',
  '123456789',
  'pass123',
  'postgres1234',
  'Password123',
  'P@ssword123',
  'Postgresql',
  'postgresql',
  '123',
  '1234567',
  '0000',
  '1111',
  'postgres1',
  'Postgres1',
  'adminadmin',
  'mostafa123'
];

function testPassword(password) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let resolved = false;

    socket.connect(5432, '127.0.0.1', () => {
      const user = 'postgres';
      const database = 'postgres';
      const params = `user\0${user}\0database\0${database}\0\0`;
      const length = 4 + 4 + Buffer.byteLength(params);
      const buf = Buffer.alloc(length);
      buf.writeInt32BE(length, 0);
      buf.writeInt32BE(196608, 4);
      buf.write(params, 8);
      socket.write(buf);
    });

    socket.on('data', (data) => {
      if (resolved) return;
      const type = String.fromCharCode(data[0]);
      if (type === 'R') {
        const authType = data.readInt32BE(5);
        if (authType === 0) {
          console.log(`FOUND_VALID_PASSWORD: "${password}"`);
          resolved = true;
          socket.destroy();
          resolve(password);
          return;
        } else if (authType === 3) {
          const passBuf = Buffer.from(password + '\0');
          const pLen = 4 + passBuf.length;
          const pMsg = Buffer.alloc(pLen + 1);
          pMsg.write('p', 0);
          pMsg.writeInt32BE(pLen, 1);
          passBuf.copy(pMsg, 5);
          socket.write(pMsg);
        } else if (authType === 5) {
          const user = 'postgres';
          const salt = data.slice(9, 13);
          const crypto = require('crypto');
          const md5 = (str) => crypto.createHash('md5').update(str).digest('hex');
          const passHash = md5(password + user);
          const response = 'md5' + md5(Buffer.concat([Buffer.from(passHash), salt]));
          
          const passBuf = Buffer.from(response + '\0');
          const pLen = 4 + passBuf.length;
          const pMsg = Buffer.alloc(pLen + 1);
          pMsg.write('p', 0);
          pMsg.writeInt32BE(pLen, 1);
          passBuf.copy(pMsg, 5);
          socket.write(pMsg);
        }
      } else if (type === 'E') {
        resolved = true;
        socket.destroy();
        resolve(null);
      } else {
        console.log(`FOUND_VALID_PASSWORD: "${password}"`);
        resolved = true;
        socket.destroy();
        resolve(password);
      }
    });

    socket.on('error', () => {
      if (!resolved) {
        resolved = true;
        resolve(null);
      }
    });

    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve(null);
      }
    }, 500);
  });
}

async function run() {
  for (const p of passwords) {
    const res = await testPassword(p);
    if (res !== null) return;
  }
  console.log('No password matched.');
}

run();
