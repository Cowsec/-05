import fs from 'fs';
console.log(fs.statSync('./market_data.db'));
try {
  fs.writeFileSync('./market_data.db', '', { flag: 'a' });
  console.log('Writable');
} catch (e) {
  console.log('Not writable:', e.message);
}