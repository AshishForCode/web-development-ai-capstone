const test = require("node:test");
const assert = require("node:assert/strict");
const { limitReplyWords } = require("../src/reply");

test("reply word limit leaves short replies intact and bounds long replies", () => {
  assert.equal(limitReplyWords("A short answer."), "A short answer.");
  const reply = limitReplyWords(Array.from({ length: 140 }, (_, index) => `word${index}`).join(" "));
  assert.equal(reply.split(/\s+/).length, 119);
  assert.ok(reply.endsWith("…"));
});
