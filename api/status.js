import {settings,SupabaseStore} from "../lib/supabase.js";
import {json} from "../lib/workspace.js";
export async function GET(){
 const c=settings();if(!c)return json({ready:false,message:"Set the server-only Supabase settings and original SKOOL_SECRET."},503);
 try{const state=await new SupabaseStore(c).snapshot();if(state?.initialized&&state.records?.users?.length)return json({ready:true,provider:"supabase",message:"Campus connected to Supabase. Open the homepage to sign in."});
 return json({ready:false,message:"Run the private data import before opening Campus."},503);
 }catch{return json({ready:false,message:"Run database/setup.sql and check the Supabase server key."},503)}
}
