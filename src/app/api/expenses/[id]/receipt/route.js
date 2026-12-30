// W4D3-BE: An expense's receipt (officers only): open it, or upload a new one.
// Receipts are JPEG, PNG, WebP or PDF up to 4 MB (Backend 2: Vercel refuses bigger
// requests), kept in the same private storage bucket as photos, under
// receipts/<id>/. The file's address never leaves the server; this route checks the role first.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { deleteFile, downloadFile, storedPath, uploadFile } from "@/lib/blob-storage";
import { readReceipt } from "@/lib/photo-upload";
import { requireOfficer } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import {
  expenseSelect, toExpense, respond, badExpenseId, expenseNotFound, expenseFailure, lockExpense, recheckOfficer,
} from "@/lib/expenses";

const receiptNotFound = () => respond({ error: "Receipt not found." }, 404);

// GET /api/expenses/[id]/receipt → the file. PDFs download instead of opening in
// the site, so a crafted PDF can never run inside the club's web address.
export async function GET(request, { params }) {
  await connection();
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return badExpenseId();

  try {
    const row = await prisma.expense.findUnique({ where: { id }, select: { receiptUrl: true } });
    if (!row) return expenseNotFound();
    const path = storedPath(row.receiptUrl, "receipts", id);
    const file = path ? await downloadFile(path) : null;
    if (!file) return receiptNotFound();
    const { type } = file;
    const name = `receipt-${id}.${path.split(".").pop()}`;
    return new Response(file.body, {
      headers: {
        "Content-Type": type,
        "Content-Disposition": `${type === "application/pdf" ? "attachment" : "inline"}; filename="${name}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        // Even an image opened on its own can't run scripts.
        "Content-Security-Policy": "sandbox",
      },
    });
  } catch (error) {
    return expenseFailure(error);
  }
}

// POST /api/expenses/[id]/receipt: multipart form with one "file" field →
// 201 { expense }. A new receipt replaces the link; the old file is kept, as
// for photos, so nothing that might still be referenced is deleted.
export async function POST(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return badExpenseId();

  let path;
  try {
    // Check first, so nobody uploads a file for an expense that doesn't exist.
    if (!(await prisma.expense.findUnique({ where: { id }, select: { id: true } }))) return expenseNotFound();

    let receipt;
    try { receipt = await readReceipt(request); } catch (error) {
      return error instanceof RangeError
        ? respond({ error: "The receipt must be at most 4 MB." }, 413)
        : respond({ error: "Send one JPEG, PNG, WebP or PDF file in the file field." }, 400);
    }

    path = await uploadFile("receipts", id, receipt);

    // The database and file storage can't save together: if the database step
    // refuses, delete the file just uploaded so no orphan is left.
    const reply = await prisma.$transaction(async (tx) => {
      const problem = (await lockExpense(tx, id)) ?? (await recheckOfficer(tx, auth.user.id));
      if (problem) return { problem };
      const row = await tx.expense.update({ where: { id }, data: { receiptUrl: path }, select: expenseSelect });
      return { row };
    });
    if (reply.problem) { await deleteFile(path); return reply.problem; }
    return respond({ expense: toExpense(reply.row) }, 201);
  } catch (error) {
    if (path) { try { await deleteFile(path); } catch (cleanup) { console.error("Receipt cleanup failed:", cleanup?.code ?? cleanup?.name); } }
    return expenseFailure(error);
  }
}
