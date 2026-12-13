// W4D3-BE: An expense's receipt (officers only): open it, or upload a new one.
// Receipts are JPEG, PNG, WebP or PDF up to 5 MiB (Nergis, Dec 13, 2026), kept
// in the same private Blob Storage container as photos, under receipts/<id>/.
// The blob's address never leaves the server; this route checks the role first.
import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { container, storedBlob } from "@/lib/blob-storage";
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
    const blob = row.receiptUrl ? storedBlob(row.receiptUrl, "receipts", id) : null;
    if (!blob) return receiptNotFound();
    const file = await blob.download();
    const type = file.contentType ?? "application/octet-stream";
    const name = `receipt-${id}.${row.receiptUrl.split(".").pop()}`;
    return new Response(file.readableStreamBody ? Readable.toWeb(file.readableStreamBody) : null, {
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
    if (error?.statusCode === 404) return receiptNotFound();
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

  let blob;
  try {
    // Check first, so nobody uploads a file for an expense that doesn't exist.
    if (!(await prisma.expense.findUnique({ where: { id }, select: { id: true } }))) return expenseNotFound();

    let receipt;
    try { receipt = await readReceipt(request); } catch (error) {
      return error instanceof RangeError
        ? respond({ error: "The receipt must be at most 5 MiB." }, 413)
        : respond({ error: "Send one JPEG, PNG, WebP or PDF file in the file field." }, 400);
    }

    blob = container().getBlockBlobClient(`receipts/${id}/${randomUUID()}.${receipt.ext}`);
    await blob.uploadData(receipt.bytes, { blobHTTPHeaders: { blobContentType: receipt.type, blobCacheControl: "private, no-store" } });

    // The database and Blob Storage can't save together: if the database step
    // refuses, delete the file just uploaded so no orphan is left.
    const reply = await prisma.$transaction(async (tx) => {
      const problem = (await lockExpense(tx, id)) ?? (await recheckOfficer(tx, auth.user.id));
      if (problem) return { problem };
      const row = await tx.expense.update({ where: { id }, data: { receiptUrl: blob.url }, select: expenseSelect });
      return { row };
    });
    if (reply.problem) { await blob.deleteIfExists(); return reply.problem; }
    return respond({ expense: toExpense(reply.row) }, 201);
  } catch (error) {
    if (blob) { try { await blob.deleteIfExists(); } catch (cleanup) { console.error("Receipt cleanup failed:", cleanup?.code ?? cleanup?.name); } }
    return expenseFailure(error);
  }
}
