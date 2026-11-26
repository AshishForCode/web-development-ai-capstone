const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { app } = require("../server");
const Product = require("../src/models/Product");

let database;
let server;
let baseUrl;

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
  await mongoose.disconnect();
  if (database) await database.stop();
});

test("product CRUD, defaults, search escaping, and validation responses", async () => {
  const createResponse = await fetch(`${baseUrl}/api/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Literal [product]", category: "books", price: 0 })
  });
  assert.equal(createResponse.status, 201);
  const created = (await createResponse.json()).data;
  assert.equal(created.quantity, 0);
  assert.equal(created.inStock, true);
  assert.equal(created.description, "");
  assert.equal(createResponse.headers.get("location"), `/api/products/${created._id}`);

  const searchResponse = await fetch(`${baseUrl}/api/products?search=%5Bproduct%5D`);
  assert.equal(searchResponse.status, 200);
  const searchBody = await searchResponse.json();
  assert.equal(searchBody.data.length, 1);
  assert.deepEqual(searchBody.meta, { page: 1, limit: 20, total: 1, pages: 1 });

  const invalidSort = await fetch(`${baseUrl}/api/products?sort=price;drop`);
  assert.equal(invalidSort.status, 400);
  assert.equal(typeof (await invalidSort.json()).error, "string");

  const invalidId = await fetch(`${baseUrl}/api/products/not-an-object-id`);
  assert.equal(invalidId.status, 400);
  assert.equal(typeof (await invalidId.json()).error, "string");

  const replaceResponse = await fetch(`${baseUrl}/api/products/${created._id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Replacement", category: "home", price: 10 })
  });
  assert.equal(replaceResponse.status, 200);
  const replaced = (await replaceResponse.json()).data;
  assert.equal(replaced.quantity, 0);
  assert.equal(replaced.inStock, true);
  assert.equal(replaced.description, "");

  const patchResponse = await fetch(`${baseUrl}/api/products/${created._id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity: 3 })
  });
  assert.equal(patchResponse.status, 200);
  const patched = (await patchResponse.json()).data;
  assert.equal(patched.quantity, 3);
  assert.equal(patched.price, 10);

  const deleteResponse = await fetch(`${baseUrl}/api/products/${created._id}`, { method: "DELETE" });
  assert.equal(deleteResponse.status, 204);
  assert.equal(await deleteResponse.text(), "");
  assert.equal(await Product.countDocuments(), 0);
});
