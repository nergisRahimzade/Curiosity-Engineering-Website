// W3D1-BE: Shared request-time public project reads from PostgreSQL.
import { cache } from "react";
import { isSiteImagePath } from "@/lib/project-images";
import { connection } from "next/server";
import { prisma, databaseUrlMissing } from "@/lib/db";

// Only these columns may leave the server for public pages. Members, leads,
// overviews and the isPublic/archived flags are left out on purpose.
// Pass it as Prisma's `select`, so private data is never even loaded.
export const publicProjectSelect = {
  id: true,
  title: true,
  summary: true,
  status: true,
  imageUrl: true,
  startDate: true,
  endDate: true,
};

// A project is public when an officer published it and it isn't archived.
// Use as Prisma's `where`.
export const publicProjectWhere = { isPublic: true, archived: false };

// W3D1-FE: Lead, Team and "Open to join" were removed from the public pages.
// Nergis: lead and team names come from project_members (memberships and
// people's names, which the plan keeps off public pages), and "open to join"
// isn't a column in the schema. To bring them back: (1) decide which
// membership info is public, (2) backend adds it (e.g. an `openToJoin`
// column via a migration, or `members: { where: { projectRole: "lead" },
// select: { user: { select: { name: true } } } }` in the select above),
// (3) add the field in toProject() and show it in ProjectGrid.js and the
// detail page. The old versions are in git history before W3D1-FE.

// Backend 5: for replies to officers and leads only, never a public page: the
// same project plus whether it's published and archived.
export const managedProjectSelect = { ...publicProjectSelect, isPublic: true, archived: true };
export function toManagedProject(row) {
  return { ...toProject(row), isPublic: row.isPublic, archived: row.archived };
}

// Every public page reads projects through toProject(), so the shape the
// pages use stays the same whatever the database returns.
// W3D2-FE: exported so the dashboard and overview editor (project-editor.js)
// format the same fields the same way. It only reads the columns in
// publicProjectSelect, so it never adds private data.
export function toProject(row) {
  const startDate = toIsoDate(row.startDate);
  const endDate = toIsoDate(row.endDate);
  return {
    id: String(row.id),
    title: row.title,
    summary: row.summary ?? "",
    status: row.status ?? "",
    statusLabel: formatStatus(row.status),
    // W3D3-BE: Stored file paths are served through visibility-checked routes.
    // Backend 9: an uploaded photo is saved as "projects/3/<random>.jpg" since
    // Backend 2 (it was an https:// Azure link before), so look for that.
    // Existing site-relative photos continue to work.
    imageUrl: row.imageUrl?.startsWith(`projects/${row.id}/`) ? `/api/projects/${row.id}/image` : isSiteImagePath(row.imageUrl) ? row.imageUrl : null,
    startDate,
    endDate,
    dateLabel: formatDateRange(startDate, endDate),
  };
}

// Keep Prisma DATE values as YYYY-MM-DD for the page and API.
function toIsoDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

// "2026-03-14" → "Mar 2026". DATE columns have no time zone, so read them
// in UTC; otherwise Pacific time would show the day (and month) before.
export function formatMonth(isoDate) {
  if (!isoDate) return "";
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDateRange(start, end) {
  if (start && end) {
    const a = formatMonth(start);
    const b = formatMonth(end);
    return a === b ? a : `${a} – ${b}`;
  }
  if (start) return `Since ${formatMonth(start)}`;
  if (end) return `Ended ${formatMonth(end)}`;
  return "";
}

// Status is free text until the team agrees on values (W1D3 handoff), so
// just tidy it for display: "in_progress" → "In progress".
function formatStatus(status) {
  if (!status) return "";
  const words = String(status).replace(/[_-]+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function byNewest(a, b) {
  return (Date.parse(b.startDate ?? "") || 0) - (Date.parse(a.startDate ?? "") || 0);
}

// The URL's [id] must be a whole number that fits PostgreSQL's Int
// (1 to 2147483647), the same rule as the backend's projectIdParam.
// Anything else ("abc", "0", "1.5", "solar-tracker") returns null, and the
// page shows "Project not found" without asking the database.
export function parseProjectId(value) {
  if (typeof value !== "string" || !/^[1-9]\d{0,9}$/.test(value)) return null;
  const id = Number(value);
  return id <= 2147483647 ? id : null;
}

// Uncached reads avoid stale public copies after visibility changes.
export async function getPublicProjects() {
  await connection();
  if (databaseUrlMissing("getPublicProjects")) throw new Error("Database unavailable");
  const rows = await prisma.project.findMany({ where: publicProjectWhere, select: publicProjectSelect });
  return rows.map(toProject).sort(byNewest);
}
// Deduplicate metadata/page reads within a render, without caching across requests.
export const getPublicProject = cache(async (id) => {
  await connection();
  if (databaseUrlMissing("getPublicProject")) throw new Error("Database unavailable");
  const row = await prisma.project.findFirst({ where: { id, ...publicProjectWhere }, select: publicProjectSelect });
  return row ? toProject(row) : null;
});
