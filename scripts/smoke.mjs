import assert from "node:assert/strict";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

assert.equal(process.env.MAIL_MODE, "preview");
assert.equal(process.env.MONGODB_URI, "mongodb://127.0.0.1:27017/email_sender_local");
const tenantId = "test-" + randomUUID();
const email = tenantId + "@example.invalid";
const password = randomUUID();
const cookies = new Map();
async function api(path, body, status = 200, method = body ? "POST" : "GET") {
  const form = body instanceof URLSearchParams;
  const upload = body instanceof FormData;
  const res = await fetch("http://127.0.0.1:3000/api/" + path, {
    method, redirect: "manual",
    headers: { Cookie: [...cookies.values()].join("; "), "X-Auth-Return-Redirect": "1",
      ...(upload ? {} : { "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json" }) },
    body: form || upload ? body : JSON.stringify(body),
  });
  for (const cookie of res.headers.getSetCookie()) cookies.set(cookie.split("=")[0], cookie.split(";")[0]);
  assert.equal(res.status, status, path + " returned " + res.status);
  return res.json();
}

await mongoose.connect(process.env.MONGODB_URI);
try {
  await api("contacts", undefined, 401);
  await api("auth/register", { name:"Test", email, password, tenantId }, 201);
  await api("auth/register", { name:"Other", email:"other@example.invalid", password, tenantId }, 409);
  const { csrfToken } = await api("auth/csrf");
  await api("auth/callback/credentials", new URLSearchParams({ csrfToken, email, password }));
  assert.equal((await api("auth/session")).user.tenantId, tenantId);
  console.log("Login and tenant checks passed");
  const campaign = { subject:"Preview", name:"Test", body:"Hello {{name}}", senderName:"Test", senderEmail:email };
  await api("campaigns", campaign, 400);
  await api("contacts", { email, name:"Local Test" }, 201);
  const csv = new FormData();
  csv.set("file", new Blob(["Email,Name\n" + email.toUpperCase() + ",Local Test\nbad,Skipped"]), "contacts.csv");
  assert.deepEqual(await api("contacts/import", csv), { imported: 1, skipped: 1 });
  assert.equal((await api("contacts")).total, 1);
  await api("campaigns", { ...campaign, scheduledAt: "2000-01-01T00:00:00Z" }, 400);
  await api("webhooks/test", {}, 400);
  await api("settings/test-smtp", { testEmail:email }, 409);
  await api("settings", {smtpPass:password}, 200, "PUT");
  await api("settings", {smtpPass:""}, 200, "PUT");
  assert.equal((await api("settings")).smtpPass, undefined);
  const saved = await mongoose.connection.collection("tenantsettings").findOne({tenantId});
  assert.ok(saved.smtpPass && saved.smtpPass !== password);
  const scheduledAt = new Date(Date.now()+6000).toISOString();
  const task = await api("campaigns", { ...campaign, scheduledAt }, 201);
  assert.equal(task.status, "scheduled");
  await delay(2800);
  assert.equal((await api("campaigns/"+task._id)).status, "scheduled");
  for (let i=0; i<20; i++) {
    await delay(1000);
    if ((await api("campaigns/"+task._id)).status === "preview") break;
  }
  const result = await api("campaigns/"+task._id);
  assert.equal(result.previewCount, 1);
  assert.equal(result.sentCount, 0);
  assert.equal((await api("analytics")).stats.preview, 1);
  console.log("Contacts, settings, scheduling, preview and analytics passed");
} finally {
  for (const collection of ["users","contacts","tenantsettings","campaigns","emaillogs"]) {
    await mongoose.connection.collection(collection).deleteMany({tenantId});
  }
  await mongoose.disconnect();
}
