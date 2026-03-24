import fs from 'fs';
try {
  fs.writeFileSync('./test.txt', 'test');
  console.log('Dir is writable');
} catch (e) {
  console.log('Dir is not writable:', e.message);
}