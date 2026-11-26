const Student = require("./models/Student");

const demoStudents = [
  { name: "Aarav Sharma", rollNo: "CSE-2024-01", email: "aarav.sharma@example.edu", course: "CSE", year: 2, gpa: 8.7 },
  { name: "Ananya Iyer", rollNo: "ECE-2023-02", email: "ananya.iyer@example.edu", course: "ECE", year: 3, gpa: 9.1 },
  { name: "Rohan Mehta", rollNo: "ME-2024-03", email: "rohan.mehta@example.edu", course: "ME", year: 2, gpa: 7.8 },
  { name: "Diya Patel", rollNo: "CE-2022-04", email: "diya.patel@example.edu", course: "CE", year: 4, gpa: 8.4 },
  { name: "Kabir Nair", rollNo: "CSE-2022-05", email: "kabir.nair@example.edu", course: "CSE", year: 4, gpa: 9.4 },
  { name: "Meera Rao", rollNo: "ECE-2024-06", email: "meera.rao@example.edu", course: "ECE", year: 2, gpa: 8.2 }
];

async function seedStudents() {
  for (const student of demoStudents) {
    await Student.updateOne(
      { rollNo: student.rollNo },
      { $setOnInsert: student },
      { upsert: true, runValidators: true }
    );
  }
}

module.exports = { demoStudents, seedStudents };
