import { mock } from "node:test";
import { Readable } from "node:stream";
import { ServerResponse } from "node:http";
import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import axios from "axios";
import FormData from "form-data";
import User from "../models/user.model.js";

process.env.JWT_SECRET = "test-only";
process.env.MONGO_URI = "mongodb://localhost/unused";
process.env.PYTHON_SERVER_URL = "http://python.test";

export const user = new User({ first_name: "Test", email: "test@example.org" });
export const sign = (id, options) => jwt.sign({ id }, process.env.JWT_SECRET, options);
const token = sign(user.id);

// Run Express in memory without opening a port or connecting to MongoDB.
let app;
mock.method(express.application, "listen", function () { app = this; });
mock.method(mongoose, "connect", async () => {});
mock.method(User, "findById", async id => id === user.id ? user : null);

// Echo the outgoing request so tests can check what Python would receive.
export const python = mock.fn(async ({ baseURL, url, data }) => {
  const body = data instanceof FormData ? data.getBuffer().toString() : JSON.parse(data);
  return { data: { baseURL, url, body } };
});
axios.defaults.adapter = python;
await import("../server.js");

export function report(field = "file") {
  const form = new FormData();
  form.append(field, Buffer.from("test report"), "sample.pdf");
  return form;
}

export function request(path, body, auth = token) {
  const form = body instanceof FormData;
  const buffer = form ? body.getBuffer() : Buffer.from(JSON.stringify(body ?? {}));
  const req = Readable.from([buffer]);
  req.url = "/api" + path;
  req.method = body === undefined ? "GET" : "POST";
  req.headers = form ? body.getHeaders() : { "content-type": "application/json" };
  req.headers["content-length"] = String(buffer.length);
  if (auth) req.headers.authorization = "Bearer " + auth;

  const res = new ServerResponse(req);
  return new Promise(resolve => {
    res.end = data => resolve({ status: res.statusCode, body: JSON.parse(data) });
    app(req, res);
  });
}
