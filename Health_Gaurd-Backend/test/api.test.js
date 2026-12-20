import { test } from "node:test";
import assert from "node:assert/strict";
import User from "../models/user.model.js";
import Record from "../models/record.model.js";
import { request, report, python, sign, user } from "./helpers.js";

async function expectStatus(status, path, body, token) {
  const result = await request(path, body, token);
  assert.equal(result.status, status, path);
}

const account = { first_name: "Test", email: user.email, password: "sample-password" };
const record = { type: "symptom", inputData: { message: "test" } };

test("signup hashes the password and login returns a usable token", async t => {
  let saved;
  t.mock.method(User.collection, "findOne", async () => saved);
  t.mock.method(User.collection, "insertOne", async doc => {
    saved = { ...doc, _id: user._id };
    return { insertedId: user._id };
  });

  const signup = await request("/auth/signup", account, null);
  assert.equal(signup.status, 200);
  assert.notEqual(saved.password, account.password);
  assert.equal(signup.body.user.password, undefined);

  await expectStatus(400, "/auth/login", { ...account, password: "wrong" }, null);
  const login = await request("/auth/login", account, null);
  assert.ok(login.body.token);
  const me = await request("/auth/me", undefined, login.body.token);
  assert.equal(me.body.user._id, user.id);
  assert.equal(me.body.user.password, undefined);
});

test("duplicate emails are rejected before or during signup", async t => {
  const exists = t.mock.method(User, "exists", async () => user);
  const create = t.mock.method(User, "create", async () => {
    throw Object.assign(new Error("Duplicate key"), { keyPattern: { email: 1 } });
  });
  const expected = { status: 400, body: { message: "Email already registered" } };
  assert.deepEqual(await request("/auth/signup", account, null), expected);
  assert.equal(create.mock.callCount(), 0);
  exists.mock.mockImplementation(async () => null);
  assert.deepEqual(await request("/auth/signup", account, null), expected);
});

const protectedRoutes = [
  ["/auth/me"], ["/records/me"], ["/records", record],
  ["/ai/symptom-checker", {}], ["/ai/lifestyle-enhancer", {}], ["/ai/upload-report", {}],
];

test("protected routes reject missing and invalid tokens", async () => {
  for (const [path, body] of protectedRoutes) {
    await expectStatus(401, path, body, null);
    await expectStatus(401, path, body, "invalid");
  }
});

test("inactive, expired and deleted-user tokens fail", async () => {
  await expectStatus(401, "/auth/me", undefined, sign(user.id, { notBefore: "1h" }));
  await expectStatus(401, "/auth/me", undefined, sign(user.id, { expiresIn: -1 }));
  await expectStatus(401, "/auth/me", undefined, sign("deleted"));
});

test("records belong to the logged-in user and list newest first", async t => {
  t.mock.method(Record, "create", async data => data);
  const saved = await request("/records", { ...record, user: "other" });
  assert.equal(saved.status, 201);
  assert.equal(saved.body.user, user.id);

  const find = t.mock.method(Record.collection, "find", () => ({
    toArray: async () => [saved.body],
  }));
  const profile = await request("/records/me");
  assert.deepEqual(profile.body.records, [saved.body]);
  const [filter, options] = find.mock.calls[0].arguments;
  assert.deepEqual(filter, { user: user._id });
  assert.deepEqual(options.sort, { createdAt: -1 });
  assert.equal(options.limit, 50);
});

test("AI routes forward the correct data to Python", async () => {
  for (const [url, body] of [["/symptom-checker", { message: "test" }],
    ["/lifestyle-enhancer", { inputData: { age: 21 } }]]) {
    const result = await request("/ai" + url, body);
    assert.deepEqual(result.body, { baseURL: process.env.PYTHON_SERVER_URL, url, body });
  }
  const upload = await request("/ai/upload-report", report());
  assert.equal(upload.body.url, "/upload-report");
  assert.match(upload.body.body, /test report/);
});

test("invalid input stops before Python", async () => {
  const before = python.mock.callCount();
  for (const path of ["symptom-checker", "lifestyle-enhancer", "upload-report"]) {
    await expectStatus(400, "/ai/" + path, {});
  }
  await expectStatus(400, "/ai/upload-report", report("wrongField"));
  assert.equal(python.mock.callCount(), before);
});

test("invalid records return 400", async () => {
  await expectStatus(400, "/records", { type: "unknown" });
});

test("database failures hide private details", async t => {
  t.mock.method(Record, "create", async () => { throw new Error("Private details"); });
  const result = await request("/records", record);
  assert.deepEqual(result, { status: 500, body: { message: "Server error" } });
});

test("Python validation failures return 400", async () => {
  python.mock.mockImplementationOnce(async () => {
    throw Object.assign(new Error("Invalid input"), { response: { status: 422 } });
  });
  await expectStatus(400, "/ai/symptom-checker", { message: "test" });
});
