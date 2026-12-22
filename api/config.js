import {settings} from "../lib/supabase.js";
import {PUBLIC_ALIAS,json,unconfigured} from "../lib/workspace.js";
export function GET(){return settings()?json({url:PUBLIC_ALIAS,key:"",provider:"google",mode:"supabase"}):unconfigured()}
