const express = require("express");
const mongoose = require("mongoose");
const Student = require("../models/Student");

const router = express.Router();
const editableFields = ["name", "rollNo", "email", "course", "year", "gpa"];
const sortFields = {
  name: "name",
  rollNo: "rollNo",
  course: "course",
  year: "year",
  gpa: "gpa",
  createdAt: "createdAt"
};
const courses = ["CSE", "ECE", "ME", "CE"];

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function badRequest(message, details) {
  const error = new Error(message);
  error.status = 400;
  error.details = details;
  return error;
}

function validateId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw badRequest("Student ID is invalid.", { id: "Must be a valid ObjectId." });
  }
}

function validateBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw badRequest("Request body must be a JSON object.");
  }
  const unknownFields = Object.keys(body).filter((field) => !editableFields.includes(field));
  if (unknownFields.length) {
    throw badRequest("Request contains unsupported fields.", { fields: unknownFields });
  }
}

function parsePositiveInteger(value, name, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw badRequest(`${name} must be a positive integer.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw badRequest(`${name} must be a positive integer.`);
  }
  return Math.min(parsed, maximum);
}

function parseSort(value) {
  const sortValue = value === undefined ? "-createdAt" : value;
  if (typeof sortValue !== "string") {
    throw badRequest("Sort must be a whitelisted student field, optionally prefixed with '-'.");
  }
  const descending = sortValue.startsWith("-");
  const field = descending ? sortValue.slice(1) : sortValue;
  if (!Object.hasOwn(sortFields, field)) {
    throw badRequest("Sort must be one of name, rollNo, course, year, gpa, or createdAt, optionally prefixed with '-'.");
  }
  return { [sortFields[field]]: descending ? -1 : 1 };
}

router.get("/", asyncHandler(async (req, res) => {
  const filter = {};
  const { course, search } = req.query;

  if (course !== undefined) {
    if (typeof course !== "string" || !courses.includes(course)) {
      throw badRequest("Course must be CSE, ECE, ME, or CE.");
    }
    filter.course = course;
  }

  if (search !== undefined) {
    if (typeof search !== "string") {
      throw badRequest("Search must be a string.");
    }
    const literal = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (literal) {
      const matcher = new RegExp(literal, "i");
      filter.$or = [{ name: matcher }, { rollNo: matcher }, { email: matcher }];
    }
  }

  const page = parsePositiveInteger(req.query.page, "Page", 1);
  const limit = parsePositiveInteger(req.query.limit, "Limit", 20, 100);
  const sort = parseSort(req.query.sort);

  const [students, total] = await Promise.all([
    Student.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Student.countDocuments(filter)
  ]);
  res.json({ students, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

router.get("/stats", asyncHandler(async (req, res) => {
  const groups = await Student.aggregate([
    { $group: { _id: "$course", count: { $sum: 1 }, averageGpa: { $avg: "$gpa" } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, course: "$_id", count: 1, averageGpa: { $round: ["$averageGpa", 2] } } }
  ]);
  res.json({
    total: groups.reduce((sum, group) => sum + group.count, 0),
    perCourse: groups
  });
}));

router.post("/", asyncHandler(async (req, res) => {
  validateBody(req.body);
  const student = await Student.create(req.body);
  res.location(`/api/students/${student.id}`).status(201).json({ student });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const student = await Student.findById(req.params.id).lean();
  if (!student) return res.status(404).json({ error: "Student not found." });
  res.json({ student });
}));

router.put("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  validateBody(req.body);
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ error: "Student not found." });
  student.set(Object.fromEntries(editableFields.map((field) => [field, req.body[field]])));
  await student.save();
  res.json({ student });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  validateBody(req.body);
  if (Object.keys(req.body).length === 0) {
    throw badRequest("Provide at least one student field to update.");
  }
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ error: "Student not found." });
  student.set(req.body);
  await student.save();
  res.json({ student });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) return res.status(404).json({ error: "Student not found." });
  res.status(204).end();
}));

module.exports = router;
