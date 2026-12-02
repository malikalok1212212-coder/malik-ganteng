// Daily Streak & Coin Rewards. Semua hitungan di server: hari dihitung menurut WIB (UTC+7), sama seperti statistik online.
//   - Aktivitas harian = "Klaim streak" sekali per hari (butuh login). Melewatkan satu hari penuh -> streak kembali ke 0.
//   - Reward koin bertingkat: dasar naik menurut panjang streak + bonus milestone. Koin masuk ke saldo lewat credits.add() (sistem koin lama).
//   - Anti klaim ganda: kunci per akun per hari (SET NX) diambil dulu, jadi refresh / request paralel / replay tidak bisa klaim dua kali.
const R = require('./_redis');
const store = require('./_store');
const credits = require('./_credits');

const WIB = 7 * 3600e3, DAY = 86400e3;
const dayNum = (t) => Math.floor((t + WIB) / DAY);
const dayStr = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const REC = 'mt:sk:rec';
const daysKey = (s) => 'mt:sk:days:' + s, histKey = (s) => 'mt:sk:hist:' + s, lockKey = (s, d) => 'mt:sk:lock:' + s + ':' + d;

// Bonus milestone (hari ke-N). Setelah 365 hari: bonus tiap kelipatan 100 hari.
const MILE = { 3: 2, 7: 5, 14: 10, 30: 25, 50: 40, 100: 100, 200: 200, 365: 500 };
const MILE_LIST = Object.keys(MILE).map(Number).sort((a, b) => a - b);
const base = (n) => (n >= 60 ? 5 : n >= 30 ? 4 : n >= 14 ? 3 : n >= 7 ? 2 : 1);
function reward(n) {
  const bonus = MILE[n] || (n > 365 && n % 100 === 0 ? 200 : 0), b = base(n);
  return { day: n, base: b, bonus, coins: b + bonus, milestone: bonus > 0 };
}
const nextMile = (cur) => MILE_LIST.find((m) => m > cur) || (Math.floor(cur / 100) + 1) * 100;

const parse = (raw) => { try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; } };
const blank = () => ({ cur: 0, best: 0, total: 0, coins: 0, last: 0 });

// Bentuk tampilan dari catatan tersimpan. cur otomatis 0 bila kemarin terlewat.
function view(rec, now) {
  rec = rec || blank();
  const today = dayNum(now), claimedToday = rec.last === today, alive = claimedToday || rec.last === today - 1;
  const cur = alive ? rec.cur : 0;
  const nm = nextMile(cur + 1 > 0 ? cur : 0);
  return {
    streak: cur, best: Math.max(rec.best || 0, cur), total: rec.total || 0, coinsEarned: rec.coins || 0,
    claimedToday, canClaim: !claimedToday, today: dayStr(today), last: rec.last ? dayStr(rec.last) : null,
    next: reward(cur + 1), nextMilestone: { day: nm, bonus: MILE[nm] || (nm > 365 ? 200 : 0), left: Math.max(0, nm - cur) },
    ladder: MILE_LIST.map((m) => ({ day: m, bonus: MILE[m], reached: cur >= m }))
  };
}

// month = 'YYYY-MM' (WIB). Mengembalikan hari yang diklaim di bulan itu.
async function calendar(sub, month, now) {
  let y, m;
  const mm = /^(\d{4})-(\d{2})$/.exec(String(month || ''));
  if (mm && +mm[2] >= 1 && +mm[2] <= 12 && +mm[1] >= 2024 && +mm[1] <= 2100) { y = +mm[1]; m = +mm[2]; }
  else { const d = new Date(now + WIB); y = d.getUTCFullYear(); m = d.getUTCMonth() + 1; }
  const first = Date.UTC(y, m - 1, 1) / DAY, next = Date.UTC(m === 12 ? y + 1 : y, m === 12 ? 0 : m, 1) / DAY;
  const [r] = await R.run([['ZRANGEBYSCORE', daysKey(sub), first, next - 1]]);
  return { month: y + '-' + String(m).padStart(2, '0'), first: new Date(first * DAY).getUTCDay(), length: next - first, claimed: (r || []).map((s) => Number(String(s).slice(8, 10))) };
}

async function status(sub, now = Date.now(), month) {
  const [raw] = await R.run([['HGET', REC, sub]]);
  return { ...view(parse(raw), now), calendar: await calendar(sub, month, now) };
}

async function history(sub, limit = 30) {
  const [l] = await R.run([['LRANGE', histKey(sub), 0, limit - 1]]);
  return (l || []).map(parse).filter(Boolean);
}

// Hasil: { ok, already?, reward?, ...status }. Melempar error hanya bila Redis / penyimpanan gagal (kunci hari dibatalkan agar bisa dicoba lagi).
async function claim(me, now = Date.now()) {
  const sub = me.sub, today = dayNum(now);
  const [got] = await R.run([['SET', lockKey(sub, today), '1', 'NX', 'EX', 172800]]);
  if (got !== 'OK') return { ok: false, already: true, ...(await status(sub, now)) };
  const [raw] = await R.run([['HGET', REC, sub]]);
  const old = parse(raw) || blank();
  try {
    if (old.last === today) { return { ok: false, already: true, ...(await status(sub, now)) }; }
    const cur = old.last === today - 1 ? old.cur + 1 : 1, rw = reward(cur);
    const nw = { cur, best: Math.max(old.best || 0, cur), total: (old.total || 0) + 1, coins: (old.coins || 0) + rw.coins, last: today };
    const entry = { d: dayStr(today), n: cur, coins: rw.coins, bonus: rw.bonus, ts: now };
    await R.run([['HSET', REC, sub, JSON.stringify(nw)], ['ZADD', daysKey(sub), today, dayStr(today)], ['ZREMRANGEBYSCORE', daysKey(sub), 0, today - 800], ['LPUSH', histKey(sub), JSON.stringify(entry)], ['LTRIM', histKey(sub), 0, 199]]);
    try {
      await store.mutateUser(sub, (r) => { r = r || { firstSeen: now, logins: 0, email: me.email, name: me.name }; credits.add(r, rw.coins); return r; });
    } catch (e) { // koin gagal masuk: batalkan catatan streak supaya pengguna bisa klaim lagi
      await R.run([old.last || old.cur ? ['HSET', REC, sub, JSON.stringify(old)] : ['HDEL', REC, sub], ['ZREM', daysKey(sub), dayStr(today)], ['LPOP', histKey(sub)]]).catch(() => {});
      throw e;
    }
    return { ok: true, reward: rw, ...(await status(sub, now)) };
  } catch (e) {
    await R.run([['DEL', lockKey(sub, today)]]).catch(() => {});
    throw e;
  }
}

module.exports = { dayNum, dayStr, reward, view, status, claim, history, calendar, MILE };
