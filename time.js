// Pure helpers, shared by the page and the tests.
export function formatTime(seconds) {
  const tenths = Math.max(0, Math.round(seconds * 10));
  const h = Math.floor(tenths / 36000);
  const m = Math.floor(tenths / 600) % 60;
  const s = ((tenths % 600) / 10).toFixed(1).padStart(4, '0');
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + s;
}

// Accepts "90", "1:30", "1:02:03.5". Returns seconds, or null if not a time.
export function parseTime(text) {
  const parts = String(text).trim().split(':');
  if (parts.length > 3 || !parts.every(p => /^\d+(\.\d+)?$/.test(p))) return null;
  return parts.reduce((total, p) => total * 60 + Number(p), 0);
}

export function clipName(fileName, index, start, end) {
  const base = fileName.replace(/\.[^.]+$/, '');
  const stamp = t => formatTime(t).replaceAll(':', '-');
  return `${base}_clip${index + 1}_${stamp(start)}_${stamp(end)}.mp4`;
}
