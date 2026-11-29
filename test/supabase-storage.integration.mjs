import { execFileSync } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = new URL("../", import.meta.url);
const envText = await readFile(new URL(".env.local", root), "utf8");
const projectRef = (await readFile(new URL("supabase/.temp/project-ref", root), "utf8")).trim();

function readEnvValue(name) {
  const line = envText.split(/\r?\n/).find((entry) => new RegExp(`^\\s*${name}\\s*=`).test(entry));
  if (!line) throw new Error(`Missing ${name} in .env.local`);

  let value = line.replace(new RegExp(`^\\s*${name}\\s*=\\s*`), "").trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  if (!value) throw new Error(`${name} is empty`);
  return value;
}

const supabaseUrl = readEnvValue("NEXT_PUBLIC_SUPABASE_URL");
const anonKey = readEnvValue("NEXT_PUBLIC_SUPABASE_ANON_KEY");
const serviceRoleKey = readEnvValue("SUPABASE_SERVICE_ROLE_KEY");
const configuredHost = new URL(supabaseUrl).hostname;
if (configuredHost !== `${projectRef}.supabase.co`) {
  throw new Error("Supabase URL does not match the linked project ref");
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});
const anonymous = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});
const runId = randomUUID();
const password = randomBytes(32).toString("base64url");
const userEmail = `dbtest-storage-${runId}@example.invalid`;
const technicianEmail = `dbtest-storage-tech-${runId}@example.invalid`;
const objects = [];
const users = [];
const passed = [];
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r+cAAAAASUVORK5CYII=",
  "base64",
);

function assert(condition, message) {
  if (!condition) throw new Error(message);
  passed.push(message);
}

async function createTestUser(email, username) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      tipe_akun: "pengguna",
      username,
      jenis_kelamin: "laki_laki",
    },
  });
  if (error || !data.user) throw error ?? new Error("Supabase Auth returned no test user");
  users.push(data.user.id);
  return data.user;
}

async function setTechnicianRole(userId) {
  const rootPath = fileURLToPath(root);
  const sqlFile = join(rootPath, "test", `.supabase-storage-role-${runId}.sql`);
  const cliFile = relative(rootPath, sqlFile);
  const sql = `do $$
begin
  update public.pengguna set peran = 'teknisi' where id = '${userId}';
  if not found then
    raise exception 'Test user profile was not found';
  end if;
end;
$$;`;

  await writeFile(sqlFile, sql, "utf8");
  try {
    execFileSync(
      process.env.ComSpec ?? "cmd.exe",
      ["/d", "/s", "/c", `supabase.cmd db query --linked --file ${cliFile}`],
      {
        cwd: rootPath,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
  } finally {
    await rm(sqlFile, { force: true });
  }
}

async function signIn(email) {
  const client = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
}

async function upload(client, bucket, path, body, contentType) {
  const { error } = await client.storage.from(bucket).upload(path, body, {
    contentType,
    upsert: false,
  });
  return error;
}

let failure;
try {
  const member = await createTestUser(userEmail, `dbtest_storage_${runId.slice(0, 8)}`);
  const technician = await createTestUser(
    technicianEmail,
    `dbtest_storage_tech_${runId.slice(0, 8)}`,
  );

  await setTechnicianRole(technician.id);

  const memberClient = await signIn(userEmail);
  const technicianClient = await signIn(technicianEmail);
  const memberPhoto = `${member.id}/${runId}-member.png`;
  const technicianPhoto = `${technician.id}/${runId}-tutorial.png`;
  const crossFolderPhoto = `${member.id}/${runId}-cross.png`;
  const invalidMimePhoto = `${member.id}/${runId}-invalid.txt`;

  objects.push(["listing-photos", memberPhoto]);
  const memberUploadError = await upload(
    memberClient,
    "listing-photos",
    memberPhoto,
    png,
    "image/png",
  );
  assert(!memberUploadError, "Member can upload own listing photo");

  objects.push(["tutorial-media", technicianPhoto]);
  const technicianUploadError = await upload(
    technicianClient,
    "tutorial-media",
    technicianPhoto,
    png,
    "image/png",
  );
  assert(!technicianUploadError, "Technician can upload own tutorial image");

  objects.push(["tutorial-media", `${member.id}/${runId}-member-denied.png`]);
  const memberTutorialError = await upload(
    memberClient,
    "tutorial-media",
    `${member.id}/${runId}-member-denied.png`,
    png,
    "image/png",
  );
  assert(Boolean(memberTutorialError), "Member cannot upload tutorial image");

  objects.push(["listing-photos", crossFolderPhoto]);
  const crossFolderError = await upload(
    technicianClient,
    "listing-photos",
    crossFolderPhoto,
    png,
    "image/png",
  );
  assert(Boolean(crossFolderError), "User cannot upload into another account folder");

  objects.push(["listing-photos", invalidMimePhoto]);
  const invalidMimeError = await upload(
    memberClient,
    "listing-photos",
    invalidMimePhoto,
    Buffer.from("not an image"),
    "text/plain",
  );
  assert(Boolean(invalidMimeError), "Bucket rejects disallowed MIME type");

  const { error: crossDeleteError } = await technicianClient.storage
    .from("listing-photos")
    .remove([memberPhoto]);
  const { error: memberObjectError } = await admin.storage
    .from("listing-photos")
    .download(memberPhoto);
  assert(
    !memberObjectError,
    crossDeleteError
      ? "User cannot delete another account photo"
      : "Cross-account delete leaves owner photo intact",
  );

  const { error: publicReadError } = await anonymous.storage
    .from("tutorial-media")
    .download(technicianPhoto);
  assert(!publicReadError, "Public tutorial bucket allows anonymous image read");
} catch (error) {
  failure = error;
} finally {
  const cleanupErrors = [];
  for (const [bucket, path] of objects) {
    const { error } = await admin.storage.from(bucket).remove([path]);
    if (error) cleanupErrors.push(error);
  }
  for (const id of users) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) cleanupErrors.push(error);
  }
  if (failure && cleanupErrors.length) {
    failure = new AggregateError([failure, ...cleanupErrors], "Storage tests and cleanup failed");
  } else if (!failure && cleanupErrors.length) {
    failure = new AggregateError(cleanupErrors, "Storage test cleanup failed");
  }
}

if (failure) throw failure;
console.log(JSON.stringify({ passed: passed.length, tests: passed }, null, 2));
