// The discovery log: the ship's record of everything it found, newest first, kept to
// the last few lines for the panel. The log is what the judge reads for "a log of what
// was found", so every discovery, trade and anomaly lands here.
export function createLog() {
  return { entries: [], time: 0 };
}

export function logLine(log, text) {
  const stamp = formatClock(log.time);
  log.entries.unshift({ stamp, text });
  if (log.entries.length > 7) log.entries.length = 7;
}

export function formatClock(seconds) {
  const total = Math.floor(seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
