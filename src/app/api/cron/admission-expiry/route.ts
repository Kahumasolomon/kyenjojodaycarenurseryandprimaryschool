import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request:Request){
  const secret=process.env.CRON_SECRET;
  if(!secret)return NextResponse.json({error:"Cron authentication is not configured."},{status:500});
  if(request.headers.get("authorization")!==`Bearer ${secret}`)return NextResponse.json({error:"Unauthorized."},{status:401});
  const expired=await prisma.admissionApplication.findMany({
    where:{status:"PENDING",expiresAt:{lte:new Date()}},
    select:{id:true,photoUrl:true,applicationNo:true},
    take:500,
  });
  let removed=0;
  const failures:string[]=[];
  for(const item of expired){
    try{
      await del(item.photoUrl);
      const result=await prisma.admissionApplication.deleteMany({where:{id:item.id,status:"PENDING",expiresAt:{lte:new Date()}}});
      removed+=result.count;
    }catch(error){
      failures.push(item.applicationNo);
      console.error("Expired admission application cleanup failed",item.applicationNo,error);
    }
  }
  return NextResponse.json({checked:expired.length,deleted:removed,cleanupFailures:failures});
}
