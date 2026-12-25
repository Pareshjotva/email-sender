import mongoose from "mongoose";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const { MongoClient, BSON } = mongoose.mongo;
const source = new MongoClient("mongodb://127.0.0.1:27017/email_sender_local");
const test = process.argv.includes("--test");
const targetUri = test ? "mongodb://127.0.0.1:27017/" : process.env.ATLAS_URI;
const dbName = test ? "migration_test_" + randomUUID().replaceAll("-", "") : "email_sender";
const collections = ["users","contacts","senderemails","tenantsettings","campaigns","emaillogs","webhooklogs"];
let target;
let created = false;
try {
  if (!targetUri || (!test && (new URL(targetUri).protocol !== "mongodb+srv:" || new URL(targetUri).hostname !== process.env.ATLAS_HOST))) throw Error("Check ATLAS_URI");
  target = new MongoClient(targetUri, {serverSelectionTimeoutMS:12000});
  const db = target.db(dbName);
  await db.command({ping:1});
  assert.equal((await db.listCollections().toArray()).length,0,"Destination must be empty");
  for (const name of collections) {
    const from = source.db().collection(name);
    const to = await db.createCollection(name);
    created = true;
    const indexes = await from.indexes();
    for (const index of indexes) {
      if (index.name === "_id_") continue;
      const options = {...index};
      delete options.key;
      delete options.v;
      await to.createIndex(index.key,options);
    }
    assert.equal((await to.indexes()).length,indexes.length);
    for await (const document of from.find()) {
      await to.insertOne(document);
      const copy = await to.findOne({_id:document._id});
      assert.deepEqual(BSON.serialize(copy),BSON.serialize(document));
    }
    assert.equal(await to.countDocuments(),await from.countDocuments());
    console.log(name,await to.countDocuments(),"verified");
  }
} catch (err) {
  console.error("Migration stopped",err.name,err.code || "",err instanceof assert.AssertionError ? "Verification failed or target not empty" : "");
  process.exitCode=1;
} finally {
  if (test && created) await target.db(dbName).dropDatabase();
  await Promise.all([source.close(),target?.close()]);
}
