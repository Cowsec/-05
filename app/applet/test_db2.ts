import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function test() {
  try {
    const db = await open({
      filename: './market_data.db',
      driver: sqlite3.Database
    });
    await db.exec('CREATE TABLE IF NOT EXISTS test (id INTEGER PRIMARY KEY)');
    await db.run('INSERT INTO test DEFAULT VALUES');
    console.log('Success');
  } catch (e) {
    console.log('Error:', e.message);
  }
}
test();