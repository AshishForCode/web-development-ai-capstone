const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const router = express.Router();
const editableFields = ["name", "description", "category", "price", "quantity", "inStock"];
const sortFields = new Set(["name", "category", "price", "quantity", "inStock", "createdAt", "updatedAt"]);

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
    throw badRequest("Request contains unsupported fields.", { fields: unknownFields });
  }
}

function validateId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw badRequest("Product ID is invalid.", { id: "Must be a valid ObjectId." });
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
  const filter = {};
  const { category, inStock, search } = req.query;

  if (category !== undefined) {
    if (typeof category !== "string" || !["electronics", "apparel", "books", "home"].includes(category)) {
      throw badRequest("Category must be electronics, apparel, books, or home.");
    }
    filter.category = category;
  }

  if (inStock !== undefined) {
    if (inStock !== "true" && inStock !== "false") {
      throw badRequest("inStock must be true or false.");
    }
    filter.inStock = inStock === "true";
  }

  if (search !== undefined) {
    if (typeof search !== "string") {
      throw badRequest("Search must be a string.");
    }
    const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (escapedSearch) {
      const matcher = new RegExp(escapedSearch, "i");
      filter.$or = [{ name: matcher }, { description: matcher }];
    }
  }

  const page = parsePositiveInteger(req.query.page, "Page", 1);
  const limit = parsePositiveInteger(req.query.limit, "Limit", 20, 100);
  const sortValue = req.query.sort === undefined ? "-createdAt" : req.query.sort;
  if (typeof sortValue !== "string") {
    throw badRequest("Sort must be a whitelisted product field, optionally prefixed with '-'.");
  }
  const descending = sortValue.startsWith("-");
  const sortField = descending ? sortValue.slice(1) : sortValue;
  if (!sortFields.has(sortField)) {
    throw badRequest("Sort must be one of name, category, price, quantity, inStock, createdAt, or updatedAt, optionally prefixed with '-'.");
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ [sortField]: descending ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter)
  ]);

  res.json({
    data: products,
    meta: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}));

router.post("/", asyncHandler(async (req, res) => {
  validateBody(req.body);
  const product = await Product.create(req.body);
  res.location(`/api/products/${product.id}`).status(201).json({ data: product });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found." });
  }
  res.json({ data: product });
}));

router.put("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  validateBody(req.body);
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found." });
  }

  const replacementDefaults = { description: "", quantity: 0, inStock: true };
  const replacement = Object.fromEntries(editableFields.map((field) => [
    field,
    Object.prototype.hasOwnProperty.call(req.body, field)
      ? req.body[field]
      : replacementDefaults[field]
  ]));
  product.set(replacement);
  await product.save();
  res.json({ data: product });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  validateBody(req.body);
  if (Object.keys(req.body).length === 0) {
    throw badRequest("Provide at least one product field to update.");
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found." });
  }
  product.set(req.body);
  await product.save();
  res.json({ data: product });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found." });
  }
  res.status(204).end();
}));

module.exports = router;
