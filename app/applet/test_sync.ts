import axios from 'axios';
async function test() {
  await axios.post('http://localhost:3000/api/sync/longhu');
  console.log('Sync complete');
}
test();