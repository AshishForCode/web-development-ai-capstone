const express = require("express");
const mongoose = require("mongoose");
const Task = require("../models/Task");

const router = express.Router();
const editableFields = ["title", "description", "priority", "done"];
const sortFields = new Set(["title", "priority", "done", "createdAt", "updatedAt"]);

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function badRequest(message, details) {
  const error = new Error(message);
  error.status = 400;
  error.details = details;
  return error;
}

function validateBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw badRequest("Request body must be a JSON object.");
  }

  const unknownFields = Object.keys(body).filter((field) => !editableFields.includes(field));
  if (unknownFields.length) {
    throw badRequest("Request contains unsupported fields.", {
      fields: unknownFields
    });
  }
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw badRequest("Task ID is invalid.", { id: "Must be a valid ObjectId." });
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

router.get("/", asyncHandler(async (req, res) => {
  const { search = "", done } = req.query;
  if (typeof search !== "string") {
    throw badRequest("Search must be a string.");
  }

  const filter = {};
  const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (escapedSearch) {
    const matcher = new RegExp(escapedSearch, "i");
    filter.$or = [{ title: matcher }, { description: matcher }];
  }

  if (done !== undefined) {
    if (done !== "true" && done !== "false") {
      throw badRequest("Done must be true or false.");
    }
    filter.done = done === "true";
  }

  const page = parsePositiveInteger(req.query.page, "Page", 1);
  const limit = parsePositiveInteger(req.query.limit, "Limit", 20, 100);
  const sortValue = req.query.sort === undefined ? "-createdAt" : req.query.sort;
  if (typeof sortValue !== "string") {
    throw badRequest("Sort must be a single whitelisted sort key.");
  }
  const descending = sortValue.startsWith("-");
  const sortField = descending ? sortValue.slice(1) : sortValue;
  if (!sortFields.has(sortField)) {
    throw badRequest("Sort must be one of title, priority, done, createdAt, or updatedAt, optionally prefixed with '-'.");
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .sort({ [sortField]: descending ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Task.countDocuments(filter)
  ]);

  res.json({
    tasks,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}));

router.post("/", asyncHandler(async (req, res) => {
  validateBody(req.body);
  const task = await Task.create(req.body);
  res.location(`/api/tasks/${task.id}`).status(201).json({ task });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const task = await Task.findById(req.params.id);
  if (!task) {
    return res.status(404).json({ error: "Task not found." });
  }
  res.json({ task });
}));

router.put("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  validateBody(req.body);
  const task = await Task.findById(req.params.id);
  if (!task) {
    return res.status(404).json({ error: "Task not found." });
  }

  for (const field of editableFields) {
    task[field] = Object.prototype.hasOwnProperty.call(req.body, field)
      ? req.body[field]
      : field === "description" ? "" : field === "priority" ? "medium" : field === "done" ? false : undefined;
  }
  await task.save();
  res.json({ task });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  validateBody(req.body);
  if (Object.keys(req.body).length === 0) {
    throw badRequest("Provide at least one task field to update.");
  }

  const task = await Task.findById(req.params.id);
  if (!task) {
    return res.status(404).json({ error: "Task not found." });
  }
  Object.assign(task, req.body);
  await task.save();
  res.json({ task });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) {
    return res.status(404).json({ error: "Task not found." });
  }
  res.status(204).end();
}));

module.exports = router;
