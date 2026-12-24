import {proxy,mediaGet} from '../lib/workspace.js';
export function POST(request){return proxy(request)}

export function GET(request){return mediaGet(request)}
