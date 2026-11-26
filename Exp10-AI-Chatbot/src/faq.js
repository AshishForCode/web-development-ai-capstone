const topics = [
  {
    id: "admissions",
    pattern: /\b(admissions?|apply|applications?|eligib|enroll|enrol|entry|join)\b/i,
    answer: (college, email) => `For admissions at ${college}, check the official admissions notice and application portal for current eligibility and steps. Requirements and dates can change each year, so I don't want to guess. For help, email ${email}.`
  },
  {
    id: "courses",
    pattern: /\b(courses?|programs?|programmes?|degrees?|branches?|departments?|curricula|subjects?|academics?)\b/i,
    answer: (college, email) => `I can help with course and program questions at ${college}. For the current program list and curriculum, please check the official academic catalog or contact the relevant department. You can also email ${email}.`
  },
  {
    id: "fees",
    pattern: /\b(fee|fees|tuition|payment|pay|scholarship|cost|charge|refund)\b/i,
    answer: (college, email) => `I can't confirm current fee amounts, payment deadlines, or scholarship eligibility. Please check the latest official fee notice or contact the college accounts office. For guidance, email ${email}.`
  },
  {
    id: "hostels",
    pattern: /\b(hostels?|dorms?|accommodations?|mess(?:es)?|rooms?|residences?|wardens?)\b/i,
    answer: (college, email) => `For hostel accommodation, room availability, and mess guidelines at ${college}, please check the latest campus notice or ask the student welfare or hostel office. Details can change by term. You can email ${email} for help finding the right contact.`
  },
  {
    id: "facilities",
    pattern: /\b(facilit(?:y|ies)|libraries|library|labs?|laborator(?:y|ies)|wifi|internet|sports|transport|campus|medical|health)\b/i,
    answer: (college, email) => `${college} can share the latest information about campus facilities, library access, labs, and student services through its official campus pages or administration office. Tell me which facility you need, or email ${email} for help.`
  },
  {
    id: "placements",
    pattern: /\b(placements?|careers?|internships?|recruit|jobs?|employers?|companies|salary|package)\b/i,
    answer: (college, email) => `For current placement activity, internship opportunities, and career support at ${college}, please check official placement-cell updates. Outcomes vary by program and year, so I can't promise specific results. For help, email ${email}.`
  },
  {
    id: "examinations",
    pattern: /\b(exams?|examinations?|hall.?tickets?|hall.?passes?|results?|grades?|timetables?|schedules?)\b/i,
    answer: (college, email) => `Exam schedules, hall-ticket instructions, and results are published through official ${college} notices or student portals. Please use the latest notice for confirmed dates and requirements. If you need help locating it, email ${email}.`
  },
  {
    id: "contact",
    pattern: /\b(contact|email|phone|telephone|address|office|reach|location|directions)\b/i,
    answer: (college, email) => `For help reaching ${college}, email ${email} and mention the department or service you need. Please check the college's official website for current phone numbers, office hours, and campus directions.`
  }
];

function findTopic(message) {
  return topics.find((topic) => topic.pattern.test(message))?.id || null;
}

function getTopicId(message, history = []) {
  const directMatch = findTopic(message);
  if (directMatch) return directMatch;

  if (/\b(it|that|there|them|more|also|what about|and)\b/i.test(message)) {
    for (let index = history.length - 1; index >= 0; index -= 1) {
      if (history[index].role === "user") {
        const previousTopic = findTopic(history[index].content);
        if (previousTopic) return previousTopic;
      }
    }
  }
  return null;
}

function buildDemoReply(message, history = [], config) {
  const topicId = getTopicId(message, history);
  const topic = topics.find((item) => item.id === topicId);
  if (topic) {
    return topic.answer(config.collegeName, config.contactEmail);
  }
  return `Hi! I'm ${config.assistantName}, the virtual helpdesk for ${config.collegeName}. I can help with admissions, courses, fees and scholarships, hostels, campus facilities, placements, exams, and contact information. What would you like to know? For specific details, email ${config.contactEmail}.`;
}

module.exports = { buildDemoReply, findTopic, getTopicId };
