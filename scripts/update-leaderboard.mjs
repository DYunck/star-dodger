// Reads the Smartsheet "High Scores" sheet and writes leaderboard.json (top 10).
// Runs in GitHub Actions; needs the SMARTSHEET_TOKEN repository secret.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const SHEET_ID = '6330624685330308';
const TOP_N = 10;
const MAX_NAME = 16;

const token = process.env.SMARTSHEET_TOKEN;
if (!token) {
  console.error('Missing SMARTSHEET_TOKEN secret. Add it in Settings > Secrets and variables > Actions.');
  process.exit(1);
}

// Must match checkCode() in index.html.
function checkCode(score, seconds) {
  let h = 5381;
  const s = score + '|' + seconds + '|star-dodger';
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

const res = await fetch(`https://api.smartsheet.com/2.0/sheets/${SHEET_ID}`, {
  headers: { Authorization: `Bearer ${token}` },
});
if (!res.ok) {
  console.error(`Smartsheet returned ${res.status}: ${await res.text()}`);
  process.exit(1);
}
const sheet = await res.json();
const colId = Object.fromEntries(sheet.columns.map(c => [c.title, c.id]));

let accepted = 0, rejected = 0;
const scores = [];
for (const row of sheet.rows || []) {
  const get = title => (row.cells.find(c => c.columnId === colId[title]) || {}).value;
  const name = String(get('Player') ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, MAX_NAME);
  const score = Number(get('Score'));
  const seconds = Number(get('Seconds'));
  const code = String(get('Code') ?? '');

  const valid =
    name &&
    Number.isInteger(score) && score >= 0 &&
    Number.isFinite(seconds) && seconds > 0 && seconds <= 7200 &&
    score <= seconds * 45 + 100 &&          // ~10 points/sec plus at most one 50-point star every ~1.5 sec
    code === checkCode(score, seconds);

  if (valid) { scores.push({ name, score }); accepted++; } else { rejected++; }
}

scores.sort((a, b) => b.score - a.score);
const top = scores.slice(0, TOP_N);

// Only rewrite the file when the top scores change, so the repo isn't flooded with commits.
const prev = existsSync('leaderboard.json') ? JSON.parse(readFileSync('leaderboard.json', 'utf8')) : null;
if (prev && JSON.stringify(prev.scores) === JSON.stringify(top)) {
  console.log(`No change (${accepted} valid rows, ${rejected} skipped).`);
} else {
  writeFileSync('leaderboard.json', JSON.stringify({ updated: new Date().toISOString(), scores: top }, null, 2) + '\n');
  console.log(`Leaderboard updated: ${top.length} entries (${accepted} valid rows, ${rejected} skipped).`);
}
