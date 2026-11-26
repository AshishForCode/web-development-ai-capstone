function limitReplyWords(reply, maxWords = 119) {
  const words = reply.trim().split(/\s+/);
  if (words.length <= maxWords) return reply.trim();
  return `${words.slice(0, maxWords).join(" ")}…`;
}

module.exports = { limitReplyWords };
