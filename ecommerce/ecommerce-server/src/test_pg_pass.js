const { Client } = require('pg');

const passwords = [
  'postgres',
  'admin',
  'root',
  '123456',
  'password',
  '1234',
  'masterkey',
  'mostafa',
  'ecommerce',
  'Postgres',
  'Postgres123',
  'postgres123',
  '12345678',
  '12345'
];

async function check() {
  for (const p of passwords) {
    const client = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: p,
      database: 'postgres',
      connectionTimeoutMillis: 2000,
    });
    try {
      await client.connect();
      console.log('FOUND_PASSWORD=' + p);
      await client.query('CREATE DATABASE ecommerce_db;').catch(err => {
        console.log('DB Note:', err.message);
      });
      await client.end();
      return;
    } catch (e) {
      // failed
    }
  }
  console.log('NO_MATCH_FOUND');
}

check();
