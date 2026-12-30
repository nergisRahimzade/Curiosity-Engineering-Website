// Backend 8: download every photo and receipt from the private bucket, to keep with a
// database backup. Steps: docs/setup/backups.md. It only reads; nothing is changed.
//
//   node --env-file=.env.backup scripts/backup-files.mjs "C:\ce-club-backups\2027-01-15\files"
//
// .env.backup (ignored by Git) needs SUPABASE_URL and SUPABASE_SECRET_KEY.
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "club-files";
const PAGE = 100;

function stop(message) {
  console.error(message);
  process.exit(1);
}

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key) stop("Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.backup, and run with --env-file=.env.backup.");
if (!process.argv[2]) stop('Say where to save the files, e.g. node --env-file=.env.backup scripts/backup-files.mjs "C:\\ce-club-backups\\2027-01-15\\files"');

// This repo is public and receipts are private, so never save them inside it.
const target = path.resolve(process.argv[2]);
const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fromRepo = path.relative(repo, target);
if (!fromRepo.startsWith("..") && !path.isAbsolute(fromRepo)) stop("Choose a folder outside this repo: it's public, and receipts are private.");

const bucket = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from(BUCKET);

// Every file's path in a folder and the folders inside it. Supabase lists one page at a time.
async function listFiles(folder = "") {
  const files = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await bucket.list(folder, { limit: PAGE, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw error;
    for (const item of data) {
      const itemPath = folder ? `${folder}/${item.name}` : item.name;
      // Supabase gives folders no id.
      if (item.id === null) files.push(...(await listFiles(itemPath)));
      else files.push(itemPath);
    }
    if (data.length < PAGE) return files;
  }
}

async function main() {
  await mkdir(target, { recursive: true });
  // An old backup's files mixed with new ones would look complete when it isn't.
  if ((await readdir(target)).length) stop(`${target} isn't empty. Use a new folder for each backup.`);

  const files = await listFiles();
  console.log(`Found ${files.length} file(s) in ${BUCKET}.`);
  for (const file of files) {
    const { data, error } = await bucket.download(file);
    if (error) throw new Error(`${file}: ${error.message}`);
    const saveTo = path.join(target, ...file.split("/"));
    await mkdir(path.dirname(saveTo), { recursive: true });
    await writeFile(saveTo, Buffer.from(await data.arrayBuffer()));
  }
  console.log(`Saved ${files.length} file(s) to ${target}.`);
}

main().catch((error) => stop(`Backup stopped, so it's NOT complete: ${error.message}`));
