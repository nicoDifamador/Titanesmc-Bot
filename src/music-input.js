function parseSeconds(value, max = 24 * 60 * 60) {
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds >= 0 && seconds <= max ? seconds : null;
}

function parseQueuePosition(value, length) {
  const position = Number(value);
  return Number.isInteger(position) && position >= 0 && position < length ? position : null;
}

module.exports = { parseSeconds, parseQueuePosition };
