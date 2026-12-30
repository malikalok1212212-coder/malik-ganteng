// Klien Upstash Redis lewat REST (tanpa dependensi). Env otomatis dari Vercel Marketplace (KV_REST_API_*) atau Upstash langsung.
const URL_ = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').replace(/\/$/, '');
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
const configured = () => !!(URL_ && TOKEN);

// cmds = [['HGET','k','f'], ...] -> array hasil, urutan sama. Error jaringan/perintah dilempar.
async function send(cmds) {
  const r = await fetch(URL_ + '/pipeline', {
    method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds), cache: 'no-store', signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) {
    const why = await r.json().then((j) => String(j && j.error || '')).catch(() => '');
    throw new Error('redis http ' + r.status + (why ? ': ' + why.slice(0, 160) : ''));
  }
  return r.json();
}
// Perintah baca aman diulang; perintah tulis tidak diulang supaya tidak tercatat dua kali.
const READS = new Set(['PING', 'GET', 'EXISTS', 'HGET', 'HMGET', 'HGETALL', 'LRANGE', 'ZCOUNT', 'ZSCORE', 'ZRANGEBYSCORE', 'PFCOUNT']);
const transient = (e) => /fetch failed|timeout|aborted|ECONNRESET|redis http (429|5\d\d)/i.test(String(e && (e.name + ' ' + e.message)));
async function run(cmds) {
  let out;
  try {
    out = await send(cmds);
  }
  catch (e) {
    if (!transient(e) || !cmds.every((c) => READS.has(String(c[0]).toUpperCase()))) throw e;
    await new Promise((r) => setTimeout(r, 300));
    out = await send(cmds);
  }
  return out.map((x) => {
    if (x && x.error) throw new Error('redis: ' + x.error);
    return x.result;
  });
}
// Seperti run(), tetapi error per perintah tidak menggagalkan yang lain: [{ result } | { error }]
module.exports = { configured, run, runSoft: send };
