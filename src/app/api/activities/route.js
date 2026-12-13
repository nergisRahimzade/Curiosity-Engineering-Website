// W3D3-BE: Public activity reads and officer-only activity writes.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { getActivities, activitySchema, activitySelect, toActivity, invalidActivity, activityFailure } from "@/lib/activities";
import { readBody } from "@/lib/project-api";
const json = (body,status=200) => Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(request) {
  await connection();
  try { const data=await getActivities(); return json({activities:data}); } catch(error) {return activityFailure(error);}
}
export async function POST(request) {
 const auth=await requireOfficer(); if(auth.response) return auth.response;
 const body=await readBody(request,activitySchema,invalidActivity); if(body.response) return body.response;
 const data={...body.data}; if(data.date) data.date=new Date(data.date+"T00:00:00.000Z");
 try { const row=await prisma.activity.create({data,select:activitySelect}); return json({activity:toActivity(row)},201); } catch(error) { if(error?.code==="P2025") return json({error:"Activity not found."},404); return activityFailure(error); }
}
