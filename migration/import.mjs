
import {createHmac,timingSafeEqual} from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {settings,SupabaseStore} from "../lib/supabase.js";
import {TABLES} from "../lib/state.js";

const src = process.argv[2];

if (!src) {
 console.error("Usage: node --env-file=.env.local migration/import.mjs /path/to/extracted-backup");
 process.exit(1);
}

const config = settings();

if (!config) {
 console.error("Missing Supabase server settings or original SKOOL_SECRET in .env.local");
 process.exit(1);
}

const store = new SupabaseStore(config);
const root = path.resolve(src);

async function find(dir) {
 const entries = await fs.readdir(dir, {withFileTypes:true});

 if (entries.some(e => e.isFile() && e.name === "campus-backup.json")) {
  return dir;
 }

 for (const e of entries) {
  if (e.isDirectory()) {
   const found = await find(path.join(dir,e.name));
   if (found) return found;
  }
 }

 return null;
}

try {

 const base = await find(root);

 if (!base) {
  throw Error("No campus-backup.json found. Extract the Google Drive backup zip first.");
 }

 const backup = JSON.parse(
  await fs.readFile(path.join(base,"campus-backup.json"),"utf8")
 );

 if (
  backup.format !== "campus-gas-v1" ||
  !backup.records ||
  !backup.properties
 ) {
  throw Error("Unexpected backup format");
 }

 const expected = Buffer.from(
  createHmac("sha256",config.secret)
   .update("campus-migration-v1")
   .digest("base64url")
 );

 const got = Buffer.from(String(backup.secretCheck || ""));

 if (
  expected.length !== got.length ||
  !timingSafeEqual(expected,got)
 ) {
  throw Error("SKOOL_SECRET does not match the original Apps Script. Check your private environment settings.");
 }

 console.log("Original SKOOL_SECRET verified.");

 const current = await store.snapshot();

 if (
  current.initialized ||
  Object.values(current.records || {}).some(rows => rows.length)
 ) {
  throw Error("Destination already contains Campus data. Import stopped to protect it.");
 }

 const changes = [];
 const seen = new Set();

 for (const t of TABLES) {

  const rows = backup.records[t] || [];

  if (!Array.isArray(rows)) {
   throw Error("Invalid collection: " + t);
  }

  for (const value of rows) {

   if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    !value.id ||
    JSON.stringify(value).length > 49500
   ) {
    throw Error("Invalid row in " + t);
   }

   const id = String(value.id);
   const unique = JSON.stringify([t,id]);

   if (seen.has(unique)) {
    throw Error("Duplicate row in " + t);
   }

   seen.add(unique);

   changes.push({
    collection:t,
    id,
    value
   });
  }
 }

 if (!(backup.records.users || []).some(
  u => u.role === "Admin" && u.active && !u.removed
 )) {
  throw Error("No active admin in backup.");
 }

 const chunks = new Set(
  (backup.records.media || []).flatMap(
   m => (m.chunks || []).filter(Boolean)
  )
 );

 // Automatically resolve files with or without extensions.

 const chunksDir = path.join(base,"chunks");
 const files = chunks.size ? await fs.readdir(chunksDir) : [];
 const resolvedFiles = new Map();

 console.log("Checking attachment files...");

 for (const id of chunks) {

  if (
   typeof id !== "string" ||
   !/^[-_a-zA-Z0-9]{1,200}$/.test(id)
  ) {
   throw Error("Invalid chunk name");
  }

  const matches = files.filter(
   f => f === id || f.startsWith(id + ".")
  );

  if (matches.length === 0) {
   throw Error("Missing attachment: " + id);
  }

  if (matches.length > 1) {
   throw Error("Multiple matching attachments: " + id);
  }

  const filePath = path.join(chunksDir,matches[0]);
  const stat = await fs.stat(filePath);

  if (
   !stat.isFile() ||
   stat.size > 384 * 1024 ||
   stat.size < 1
  ) {
   throw Error("Invalid attachment chunk: " + id);
  }

  resolvedFiles.set(id,filePath);
 }

 console.log("All " + chunks.size + " attachment chunks found.");

 console.log(
  "Importing " + changes.length +
  " private records and " + chunks.size +
  " media chunks."
 );

 await store.ensureBucket();

 let n = 0;

 for (const id of chunks) {

  await store.upload(
   id,
   await fs.readFile(resolvedFiles.get(id)),
   {upsert:true}
  );

  n++;

  console.log(
   "Copied " + n + "/" + chunks.size + " media chunks"
  );
 }

 const properties = {
  SKOOL_REV: String(
   Number(backup.properties.SKOOL_REV || "1") + 1
  )
 };

 for (const key of [
  "SETUP_KSHITIJ",
  "SETUP_KSHITIJ_UNTIL",
  "SETUP_PALAK",
  "SETUP_PALAK_UNTIL"
 ]) {
  if (typeof backup.properties[key] === "string") {
   properties[key] = backup.properties[key];
  }
 }

 console.log("Importing database records...");

 if (!await store.commit({
  p_version:current.version,
  p_changes:changes,
  p_cache:[],
  p_properties:properties,
  p_initialize:true
 })) {
  throw Error("Destination changed; state was not overwritten.");
 }

 console.log("Verifying migrated database...");

 const verify = await store.snapshot();

 if (!verify.initialized) {
  throw Error("Database verification failed");
 }

 for (const t of TABLES) {

  if (
   (verify.records[t] || []).length !==
   (backup.records[t] || []).length
  ) {
   throw Error("Record-count verification failed for " + t);
  }

  console.log(
   "Verified " + t + ": " +
   (verify.records[t] || []).length + " records"
  );
 }

 if (chunks.size) {

  const first = chunks.values().next().value;

  if (!(await store.download(first)).equals(
   await fs.readFile(resolvedFiles.get(first))
  )) {
   throw Error("Storage verification failed");
  }
 }

 console.log("");
 console.log("======================================");
 console.log("SUCCESS: CAMPUS MIGRATION COMPLETED");
 console.log("======================================");
 console.log("All database collection counts verified.");
 console.log("All attachment chunks uploaded.");
 console.log("Existing credentials require the original SKOOL_SECRET.");

} catch (e) {

 console.error("Import stopped: " + e.message);
 process.exitCode = 1;

}
