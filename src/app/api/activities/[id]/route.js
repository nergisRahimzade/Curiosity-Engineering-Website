// W3D3-BE: Public activity reads and officer-only activity writes.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { parseProjectId } from "@/lib/projects";
import { getActivities, activityUpdateSchema, activitySelect, toActivity } from "@/lib/activities";
import { readBody, failure, invalid } from "@/lib/project-api";
const json = (body,status=200) => Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(request, { params }) {
  await connection();
  const id=parseProjectId((await params).id); if(!id) return invalid([{path:["id"],message:"Invalid activity ID."}]);
  try { const data=await getActivities(id); return data ? json({activity:data}) : json({error:"Activity not found."},404); } catch(error) {return failure(error);}
}
export async function PATCH(request, { params }) {
 const auth=await requireOfficer(); if(auth.response) return auth.response;
 const id=parseProjectId((await params).id); if(!id) return invalid([{path:["id"],message:"Invalid activity ID."}]);
 const body=await readBody(request,activityUpdateSchema); if(body.response) return body.response;
 const data={...body.data}; if(data.date) data.date=new Date(data.date+"T00:00:00.000Z");
 try { const row=await prisma.activity.update({where:{id},data,select:activitySelect}); return json({activity:toActivity(row)},200); } catch(error) { if(error?.code==="P2025") return json({error:"Activity not found."},404); return failure(error); }
}
