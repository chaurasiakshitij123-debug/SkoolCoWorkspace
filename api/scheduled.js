import {timingSafeEqual} from "node:crypto";
import {settings,SupabaseStore} from "../lib/supabase.js";
import {execute,json} from "../lib/workspace.js";
export async function GET(request){
 const token=process.env.CRON_SECRET||"",auth=request.headers.get("authorization")||"";
 const expected=Buffer.from("Bearer "+token),actual=Buffer.from(auth);
 if(!token||expected.length!==actual.length||!timingSafeEqual(expected,actual))return json({ok:false},401);
 const c=settings();if(!c)return json({ok:false},503);
 try{const result=await execute(new SupabaseStore(c),c.secret,{}, {scheduledOnly:true});return json(result,result.ok?200:503)}catch{return json({ok:false},503)}
}
