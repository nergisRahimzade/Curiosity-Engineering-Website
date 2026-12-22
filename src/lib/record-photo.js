// W3D3-BE: Record-specific image access, upload and database attachment.
import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { requireOfficer, requireOfficerOrLead } from "@/lib/permissions";
import { parseProjectId } from "@/lib/projects";
import { container, storedBlob } from "@/lib/blob-storage";
import { readPhoto } from "@/lib/photo-upload";
import { failure } from "@/lib/project-api";
const json=(error,status)=>Response.json({error},{status,headers:{"Cache-Control":"no-store"}});
export function photoHandlers(kind) {
  const model=kind === "projects" ? "project" : "activity";
  const authorize=(id)=> model === "project" ? requireOfficerOrLead(id) : requireOfficer();
  return {
    async GET(request,{params}) {
      await connection();
      const id=parseProjectId((await params).id); if(!id) return json("Invalid ID.",400);
      try {
        const row=await prisma[model].findUnique({where:{id}});
        if(!row || row.archived) return json("Image not found.",404);
        if(model === "project" && !row.isPublic) { const auth=await authorize(id); if(auth.response) return auth.response; }
        if(!row.imageUrl) return json("Image not found.",404);
        const blob=storedBlob(row.imageUrl,kind,id); if(!blob) return json("Image not found.",404);
        const result=await blob.download();
        return new Response(result.readableStreamBody ? (await import("node:stream")).Readable.toWeb(result.readableStreamBody) : null, {headers:{"Content-Type":result.contentType ?? "application/octet-stream","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
          // W5D5-BE: like receipts, a photo opened on its own can never run scripts.
          "Content-Security-Policy":"sandbox"}});
      } catch(error) {if(error?.statusCode===404) return json("Image not found.",404); return failure(error);}
    },
    async POST(request,{params}) {
      const id=parseProjectId((await params).id); if(!id) return json("Invalid ID.",400);
      const auth=await authorize(id); if(auth.response) return auth.response;
      let blob;
      try {
        const row=await prisma[model].findUnique({where:{id}}); if(!row || row.archived) return json("Record not found.",404);
        let photo;
        try {photo=await readPhoto(request);} catch(error) {return json(error instanceof RangeError ? "Image must be at most 5 MiB." : "Send one valid JPEG, PNG or WebP file in the file field.",error instanceof RangeError ? 413 : 400);}
        blob=container().getBlockBlobClient(`${kind}/${id}/${randomUUID()}.${photo.ext}`);
        await blob.uploadData(photo.bytes,{blobHTTPHeaders:{blobContentType:photo.type,blobCacheControl:"private, no-store"}});
        // Database and Blob Storage cannot commit together. Preserve the old link on failure.
        const result=await prisma.$transaction(async(tx)=>{
          const rows=model === "project" ? await tx.$queryRaw`SELECT id, archived FROM projects WHERE id=${id} FOR UPDATE` : await tx.$queryRaw`SELECT id FROM activities WHERE id=${id} FOR UPDATE`;
          if(!rows.length || rows[0].archived) return json("Record not found.",404);
          const user=await tx.user.findUnique({where:{id:auth.user.id},select:{role:true}});
          const membership=model === "project" ? await tx.projectMember.findUnique({where:{projectId_userId:{projectId:id,userId:auth.user.id}},select:{projectRole:true}}) : null;
          if(!user) return json("Not logged in.",401);
          if(user.role!=="officer" && membership?.projectRole!=="lead") return json("Permission changed. Upload not saved.",403);
          await tx[model].update({where:{id},data:{imageUrl:blob.url}});
          return null;
        });
        if(result) {await blob.deleteIfExists();return result;}
        // Keep prior blobs for now: never delete an image that may still be referenced.
        return Response.json({imageUrl:`/api/${kind}/${id}/image`},{status:201,headers:{"Cache-Control":"no-store"}});
      } catch(error) {
        if(blob) {try {await blob.deleteIfExists();} catch(cleanup) {console.error("Photo cleanup failed:",cleanup?.code ?? cleanup?.name);}}
        return failure(error);
      }
    }
  };
}
