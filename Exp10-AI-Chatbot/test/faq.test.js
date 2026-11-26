const test = require("node:test");
const assert = require("node:assert/strict");
const { buildDemoReply, findTopic, getTopicId } = require("../src/faq");

const config = {
  assistantName: "Medha AI",
  collegeName: "RGUKT RK Valley",
  contactEmail: "help@example.edu"
};

test("demo mode recognizes the main helpdesk topics", () => {
  const examples = [
    ["How do I apply?", "admissions"],
    ["What courses are offered?", "courses"],
    ["Where can I pay fees?", "fees"],
    ["Tell me about the hostel", "hostels"],
    ["What facilities are on campus?", "facilities"],
    ["How do placements work?", "placements"],
    ["When are exams?", "examinations"],
    ["How do I contact the office?", "contact"]
  ];

  for (const [message, expectedTopic] of examples) {
    assert.equal(findTopic(message), expectedTopic);
    const reply = buildDemoReply(message, [], config);
    assert.match(reply, /help@example\.edu/);
    assert.ok(reply.split(/\s+/).length < 120);
  }
});

test("demo follow-up questions use the last matching user topic", () => {
  const history = [{ role: "user", content: "How do I apply for admission?" }];
  assert.equal(getTopicId("Can you tell me more?", history), "admissions");
  assert.match(buildDemoReply("Can you tell me more?", history, config), /RGUKT RK Valley/);
});

test("fee and exam answers direct visitors to official sources instead of guessing", () => {
  const fees = buildDemoReply("What are the exact fees and payment deadline?", [], config);
  const exams = buildDemoReply("What is the exact exam schedule?", [], config);

  assert.match(fees, /can't confirm current fee amounts/i);
  assert.match(exams, /official RGUKT RK Valley notices/i);
  assert.doesNotMatch(fees, /\b₹\s?\d|\$\s?\d/);
});
