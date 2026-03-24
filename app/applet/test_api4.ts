import axios from 'axios';
async function test() {
  const url = 'https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_BILLBOARD_DAILYDETAILSSELL&columns=ALL&pageNumber=1&pageSize=5&sortTypes=-1,1&sortColumns=TRADE_DATE,SECURITY_CODE';
  try {
    const res = await axios.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    console.log(JSON.stringify(res.data?.result?.data, null, 2));
  } catch(e) { console.log(e.message); }
}
test();