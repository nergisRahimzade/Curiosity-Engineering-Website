// W1D5-BE: seed script. Fills the database with the first officer account and,
// only when SEED_SAMPLE_DATA=true, some sample data so pages have something to show.
// W3D5-BE: more realistic projects, events and activities, plus a sample project
// lead and member account (when SEED_SAMPLE_PASSWORD is set) so every role can be
// tested, for example with scripts/check-roles.mjs.
//
// Run it with:  npx prisma db seed
// (prisma.config.ts tells Prisma to run this file.)
//
// Needs Node 22.18+ from nodejs.org or nvm (not Ubuntu's apt package): it loads
// Prisma's generated client, which is TypeScript, and only official Node builds
// can run .ts files directly.
//
// Safe to run more than once: every step looks for an existing row first, so a
// second run doesn't create duplicates. If an officer already exists, it's
// reused, so later runs (for example, just to add sample data) don't need
// SEED_OFFICER_PASSWORD.

import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { databaseConnectionOptions } from "../src/lib/database-ssl.js";

// Set in main() once the client has loaded.
let prisma;

// A setup problem the person can fix (wrong Node, missing .env value...).
// These print as one clear message instead of a stack trace.
class SetupError extends Error {}

// Load Prisma's generated client. If that fails, explain the two usual causes
// instead of showing a long stack trace.
async function loadPrismaClient() {
  try {
    const { PrismaClient } = await import("../src/generated/prisma/client.ts");
    // Same connection setup as src/lib/db.js. This script runs outside Next.js,
    // so it can't use the "@/lib/db" shortcut and makes its own client.
    // Backend 1: the same encryption settings too (Supabase's certificate).
    return new PrismaClient({
      adapter: new PrismaPg(databaseConnectionOptions(process.env.DATABASE_URL)),
    });
  } catch (error) {
    if (error.code === "ERR_UNKNOWN_FILE_EXTENSION") {
      throw new SetupError(
        `This Node (${process.version} at ${process.execPath}) can't run TypeScript files.\n` +
          "The seed needs Node 22.18+ from nodejs.org or nvm, not Ubuntu's apt package.\n" +
          'Check with: node -p "process.features.typescript"  (it should print "strip").',
      );
    }
    // Only when the generated client file itself is missing. A package missing
    // *inside* the client (say, after a partial `npm ci`) is a different problem,
    // so it falls through and keeps its full error.
    const clientFileMissing = /Cannot find module '[^']*generated[\\/]prisma[\\/]client\.ts'/.test(error.message);
    if (error.code === "ERR_MODULE_NOT_FOUND" && clientFileMissing) {
      throw new SetupError("Prisma's client hasn't been generated yet. Run `npx prisma generate`, then seed again.");
    }
    throw error;
  }
}

// bcrypt "cost": how much work each hash takes. 10 is the common default:
// fast enough for login, slow enough to make guessing passwords expensive.
const BCRYPT_ROUNDS = 10;

// ---------------------------------------------------------------------------
// 1. First officer (architecture, "Role rules": created once by a seed script)
// ---------------------------------------------------------------------------

async function seedFirstOfficer() {
  const name = process.env.SEED_OFFICER_NAME?.trim();
  // Lowercase so "Alex@School.edu" and "alex@school.edu" are the same account.
  const email = process.env.SEED_OFFICER_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_OFFICER_PASSWORD;

  // The seed only ever creates the *first* officer. If one exists, reuse it:
  // more officers are added by promoting members (officer members page, W5D4),
  // which re-checks permissions. So no password is needed on later runs.
  const existingOfficer = await prisma.user.findFirst({
    where: { role: "officer" },
    orderBy: { id: "asc" },
  });
  if (existingOfficer) {
    console.log(`An officer already exists: ${existingOfficer.email} (id ${existingOfficer.id}). Not creating another one.`);
    if (email && email !== existingOfficer.email) {
      console.log("SEED_OFFICER_EMAIL is ignored: promote members to officer from the officer members page instead.");
    }
    return existingOfficer;
  }

  // No officer yet, so we need their details. They live in .env, never in
  // this file, so no real person's email or password is committed to GitHub.
  if (!name || !email || !password) {
    throw new SetupError(
      "No officer exists yet. Set SEED_OFFICER_NAME, SEED_OFFICER_EMAIL and SEED_OFFICER_PASSWORD in .env first (see .env.example).",
    );
  }
  if (password.length < 12) {
    throw new SetupError("SEED_OFFICER_PASSWORD must be at least 12 characters.");
  }

  // Never turn an existing member into an officer here: that would skip the
  // role-change flow. Stop and let the person pick a different email.
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new SetupError(
      `${email} already belongs to a member account (id ${existingUser.id}). Use a different SEED_OFFICER_EMAIL for the first officer.`,
    );
  }

  const officer = await prisma.user.create({
    data: {
      name,
      email,
      // Store only the bcrypt hash, never the password itself.
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      role: "officer",
    },
  });

  console.log(`First officer created: ${officer.email} (id ${officer.id})`);
  return officer;
}

// ---------------------------------------------------------------------------
// 2. Sample data (opt-in with SEED_SAMPLE_DATA=true, so seeding the production
//    database in W6D3 creates only the first officer by default)
// ---------------------------------------------------------------------------

// Every sample title ends in "(sample)". That makes sample rows obvious on the
// pages, and it means findOrCreate below can never match (and attach sample
// data to) a real project or event that happens to have the same name.
const sample = (text) => `${text} (sample)`;

// For tables without a unique column (projects, events...), find a row by a
// field like its title, and create it only if it's missing.
async function findOrCreate(model, where, data) {
  const existing = await model.findFirst({ where });
  return existing ?? model.create({ data });
}

// W3D5-BE: two sample accounts so pages and routes can be tried as a project lead
// and as a plain member, not only as the officer. Their emails use example.com,
// a domain reserved for examples, so they can never be a real student's address.
// The password comes from .env (never from this file); without it the accounts
// are skipped. An existing account is reused as it is: its password isn't changed.
const SAMPLE_LEAD_EMAIL = "sample.lead@example.com";
const SAMPLE_MEMBER_EMAIL = "sample.member@example.com";

async function seedSampleAccounts() {
  const password = process.env.SEED_SAMPLE_PASSWORD;
  if (!password) {
    console.log("Skipping the sample lead and member accounts (set SEED_SAMPLE_PASSWORD in .env to add them).");
    return {};
  }
  const account = async (name, email) => {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return existing;
    // Checked only when an account is really created: reusing one needs no password.
    if (password.length < 12) throw new SetupError("SEED_SAMPLE_PASSWORD must be at least 12 characters.");
    return prisma.user.create({
      // role "member": the lead is a lead only inside one project (project_members),
      // which is how the plan lets a regular member lead a project.
      data: { name, email, passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS), role: "member" },
    });
  };
  return {
    lead: await account("Sample Lead", SAMPLE_LEAD_EMAIL),
    member: await account("Sample Member", SAMPLE_MEMBER_EMAIL),
  };
}

// Adds a person to a project, or leaves an existing membership as it is.
async function addMember(projectId, userId, projectRole) {
  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId, userId } },
    update: {},
    create: { projectId, userId, projectRole },
  });
}

async function seedSampleData(officer, accounts = {}) {
  // Projects. Status is free text until the team agrees on values (W1D3 handoff).
  const robot = await findOrCreate(
    prisma.project,
    { title: sample("Line-Following Robot") },
    {
      title: sample("Line-Following Robot"),
      summary: "A small robot that follows a black line using infrared sensors.",
      status: "completed",
      startDate: new Date("2026-09-08"),
      endDate: new Date("2026-11-14"),
      isPublic: true,
    },
  );

  const weather = await findOrCreate(
    prisma.project,
    { title: sample("Campus Weather Station") },
    {
      title: sample("Campus Weather Station"),
      summary: "Sensors on the engineering building roof that log temperature and wind.",
      status: "active",
      startDate: new Date("2026-10-01"),
      isPublic: true,
    },
  );

  const website = await findOrCreate(
    prisma.project,
    { title: sample("Club Website") },
    {
      title: sample("Club Website"),
      summary: "This website: projects, calendar and officer tools.",
      status: "active",
      startDate: new Date("2026-11-16"),
      // Left private to show that new projects start hidden.
      isPublic: false,
    },
  );

  // W3D5-BE: more projects, so the projects page shows a realistic mix.
  const solar = await findOrCreate(
    prisma.project,
    { title: sample("Solar Phone Charger") },
    {
      title: sample("Solar Phone Charger"),
      summary: "A portable charger that stores solar power in a small battery pack for the quad's picnic tables.",
      status: "active",
      startDate: new Date("2026-10-20"),
      isPublic: true,
    },
  );

  await findOrCreate(
    prisma.project,
    { title: sample("Balsa Bridge Team") },
    {
      title: sample("Balsa Bridge Team"),
      summary: "Designed and tested a 30 cm balsa wood bridge for the spring bridge-loading contest.",
      status: "completed",
      startDate: new Date("2026-02-02"),
      endDate: new Date("2026-04-18"),
      isPublic: true,
    },
  );

  // Archived: shows that an archived project disappears from public pages and
  // can't be given new events.
  await findOrCreate(
    prisma.project,
    { title: sample("Drone Mapping") },
    {
      title: sample("Drone Mapping"),
      summary: "Paused: mapping the campus garden with a small drone camera.",
      status: "paused",
      startDate: new Date("2026-03-01"),
      isPublic: true,
      archived: true,
    },
  );

  // The officer leads the robot project, so lead-only pages have data to test with.
  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: robot.id, userId: officer.id } },
    update: {},
    create: { projectId: robot.id, userId: officer.id, projectRole: "lead" },
  });

  await prisma.projectOverview.upsert({
    where: { projectId: robot.id },
    update: {},
    create: {
      projectId: robot.id,
      goals: "Finish a lap of the test track in under 30 seconds.",
      plan: "Build the chassis, tune the sensors, then tune the steering.",
      budgetNotes: "Sensors and motors came from the fall budget.",
      risks: "Sensors are sensitive to room lighting.",
    },
  });

  // The officer is also a regular member of the website project, so the task
  // below is assigned to someone on that project (tasks are for project members,
  // and show on /projects/[id]/tasks for "a project I'm on").
  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: website.id, userId: officer.id } },
    update: {},
    create: { projectId: website.id, userId: officer.id, projectRole: "member" },
  });

  await findOrCreate(
    prisma.task,
    { title: sample("Write the setup guide"), projectId: website.id },
    {
      projectId: website.id,
      title: sample("Write the setup guide"),
      description: "Steps for a new teammate to run the site locally.",
      status: "todo",
      dueDate: new Date("2026-12-11"),
      assigneeId: officer.id,
      createdById: officer.id,
    },
  );

  // Events: one of each of the plan's four types. Times are written in Pacific
  // time (-08:00); Postgres stores them in UTC, as the data rules require.
  const generalMeeting = await findOrCreate(
    prisma.event,
    { title: sample("Winter General Meeting") },
    {
      title: sample("Winter General Meeting"),
      type: "general_meeting",
      startsAt: new Date("2026-12-02T18:00:00-08:00"),
      endsAt: new Date("2026-12-02T19:00:00-08:00"),
      location: "Engineering Building, Room 101",
    },
  );

  await findOrCreate(
    prisma.event,
    { title: sample("Weather Station Check-in") },
    {
      title: sample("Weather Station Check-in"),
      type: "project_meeting",
      startsAt: new Date("2026-12-04T16:00:00-08:00"),
      endsAt: new Date("2026-12-04T17:00:00-08:00"),
      location: "Makerspace",
      projectId: weather.id,
    },
  );

  await findOrCreate(
    prisma.event,
    { title: sample("Regional Robotics Challenge") },
    {
      title: sample("Regional Robotics Challenge"),
      type: "competition",
      startsAt: new Date("2027-01-23T09:00:00-08:00"),
      endsAt: new Date("2027-01-23T17:00:00-08:00"),
      location: "Convention Center",
    },
  );

  await findOrCreate(
    prisma.event,
    { title: sample("Student Engineering Conference") },
    {
      title: sample("Student Engineering Conference"),
      type: "conference",
      startsAt: new Date("2027-02-12T09:00:00-08:00"),
      endsAt: new Date("2027-02-13T16:00:00-08:00"),
      // No location yet: location is optional.
    },
  );

  // W3D5-BE: more events across the winter, so the calendar has something in
  // every month and every type. Pacific time, written as -08:00 (winter, no DST).
  const moreEvents = [
    { title: "Finals Week Study Night", type: "general_meeting", startsAt: "2026-12-09T18:00:00-08:00", endsAt: "2026-12-09T20:30:00-08:00", location: "Library, Group Study Room 3" },
    // A private project's meeting: shows on the calendar without the project's name.
    { title: "Website Sprint Review", type: "project_meeting", startsAt: "2026-12-11T20:00:00-08:00", endsAt: "2026-12-11T21:00:00-08:00", location: "Online", projectId: website.id },
    { title: "Solar Charger Build Session", type: "project_meeting", startsAt: "2027-01-13T16:00:00-08:00", endsAt: "2027-01-13T18:00:00-08:00", location: "Makerspace", projectId: solar.id },
    { title: "Spring Kickoff Meeting", type: "general_meeting", startsAt: "2027-01-20T18:00:00-08:00", endsAt: "2027-01-20T19:30:00-08:00", location: "Engineering Building, Room 101" },
    // Runs across a month boundary (Jan 31 to Feb 1), so the calendar shows it in both months.
    { title: "Hardware Hackathon", type: "competition", startsAt: "2027-01-31T10:00:00-08:00", endsAt: "2027-02-01T16:00:00-08:00", location: "Student Union Ballroom" },
    { title: "Women in Engineering Panel", type: "conference", startsAt: "2027-03-05T12:00:00-08:00", endsAt: "2027-03-05T13:30:00-08:00", location: "Online" },
  ];
  for (const event of moreEvents) {
    const title = sample(event.title);
    await findOrCreate(prisma.event, { title }, {
      ...event,
      title,
      startsAt: new Date(event.startsAt),
      endsAt: new Date(event.endsAt),
    });
  }

  // An RSVP form for the general meeting. eventId is unique, so upsert by it.
  await prisma.rsvpForm.upsert({
    where: { eventId: generalMeeting.id },
    update: {},
    create: {
      eventId: generalMeeting.id,
      title: sample("Winter General Meeting RSVP"),
      questions: [
        { label: "Will you attend?", type: "choice", options: ["Going", "Not going"] },
        { label: "Dietary needs?", type: "text" },
      ],
      closesAt: new Date("2026-12-01T23:59:00-08:00"),
    },
  });

  // Past activities.
  await findOrCreate(
    prisma.activity,
    { title: sample("Soldering Workshop") },
    {
      title: sample("Soldering Workshop"),
      description: "Members learned to solder by building a small LED badge.",
      date: new Date("2026-10-15"),
    },
  );

  await findOrCreate(
    prisma.activity,
    { title: sample("Robot Demo Day") },
    {
      title: sample("Robot Demo Day"),
      description: "The line-following robot ran laps for visitors at the campus fair.",
      date: new Date("2026-11-14"),
    },
  );

  // W3D5-BE: more past activities.
  const moreActivities = [
    { title: "Arduino Basics Workshop", description: "Twelve new members wired their first circuits and made an LED blink with an Arduino Uno.", date: "2026-09-24" },
    { title: "Engineering Lab Tour", description: "Members toured the university's materials testing lab and watched a concrete cylinder break test.", date: "2026-10-08" },
    { title: "3D Printing Night", description: "Members designed key chains in Tinkercad and printed them on the makerspace printers.", date: "2026-11-05" },
  ];
  for (const activity of moreActivities) {
    const title = sample(activity.title);
    await findOrCreate(prisma.activity, { title }, { ...activity, title, date: new Date(activity.date) });
  }

  // Budget for the term, and one expense against it. Money is in whole cents.
  // The term label stays "2026-fall" (no suffix) because it names a real term;
  // update is empty, so a real budget for that term is never changed.
  await prisma.budget.upsert({
    where: { term: "2026-fall" },
    update: {},
    create: { term: "2026-fall", totalCents: 50000 }, // $500.00
  });

  await findOrCreate(
    prisma.expense,
    { description: sample("Infrared sensors for the line-following robot") },
    {
      date: new Date("2026-09-20"),
      amountCents: 4599, // $45.99
      category: "parts",
      description: sample("Infrared sensors for the line-following robot"),
      projectId: robot.id,
      recordedById: officer.id,
    },
  );

  // W3D5-BE: the sample lead leads the weather station (a regular member leading a
  // project), and the sample member works on the weather station and the website.
  if (accounts.lead && accounts.member) {
    await addMember(weather.id, accounts.lead.id, "lead");
    await addMember(weather.id, accounts.member.id, "member");
    await addMember(website.id, accounts.member.id, "member");
    await prisma.projectOverview.upsert({
      where: { projectId: weather.id },
      update: {},
      create: {
        projectId: weather.id,
        goals: "Log temperature, humidity and wind every 10 minutes for a full term.",
        plan: "Mount the sensors in December, build the data dashboard in January.",
        budgetNotes: "Waiting on the spring budget for a rain gauge.",
        risks: "Roof access needs facilities approval each visit.",
      },
    });
  }

  console.log(
    "Sample data ready: 6 projects (1 archived), 10 events, 1 RSVP form, 5 activities, 1 task, budget + 1 expense" +
      (accounts.lead ? ", plus the sample lead and member accounts." : "."),
  );
}

// ---------------------------------------------------------------------------

async function main() {
  // Without DATABASE_URL the pg driver silently falls back to a local Postgres
  // (localhost:5432) and would seed *that* while reporting success. Stop first.
  if (!process.env.DATABASE_URL?.trim()) {
    throw new SetupError("Set DATABASE_URL in .env first (see .env.example).");
  }

  prisma = await loadPrismaClient();
  const officer = await seedFirstOfficer();

  // Sample data is opt-in: forgetting the setting is then the safe mistake.
  // Production never gets sample data, even if the setting is left on.
  if (process.env.NODE_ENV === "production") {
    console.log("NODE_ENV is production: sample data is never added here.");
    return;
  }
  if (process.env.SEED_SAMPLE_DATA !== "true") {
    console.log("Skipping sample data (set SEED_SAMPLE_DATA=true in .env to add it).");
    return;
  }
  await seedSampleData(officer, await seedSampleAccounts());
}

main()
  .catch((error) => {
    // Setup problems print just the message; anything unexpected keeps its full details.
    console.error(error instanceof SetupError ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma?.$disconnect());
