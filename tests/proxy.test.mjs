import test from 'node:test';
import assert from 'node:assert/strict';
import {proxy,PUBLIC_ALIAS} from '../lib/workspace.js';
import {GET} from '../api/config.js';
const endpoint='https://script.google.com/macros/s/TEST_DEPLOYMENT_123456789/exec';
process.env.SKOOL_GOOGLE_URL=endpoint;
const req=(body,origin='https://skool-test.vercel.app')=>new Request('https://skool-test.vercel.app/api/workspace',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
test('config is not cached and does not disclose backend URL',async()=>{const r=GET();assert.equal((await r.json()).url,PUBLIC_ALIAS);assert.match(r.headers.get('cache-control'),/no-store/)});
test('relay forwards exact packet to configured endpoint and follows Google response redirect using GET',async()=>{let calls=[];const packet={action:'sync',token:'test-token'};const r=await proxy(req(packet),async(url,options)=>{calls.push([url,options]);return calls.length===1?new Response(null,{status:302,headers:{location:'https://script.googleusercontent.com/macros/echo?test=1'}}):Response.json({ok:true,tasks:[]})});assert.deepEqual(await r.json(),{ok:true,tasks:[]});assert.equal(calls[0][0],endpoint);assert.equal(calls[0][1].body,JSON.stringify(packet));assert.equal(calls[1][1].method,'GET');assert.equal(calls[1][1].body,undefined)});
test('rejects cross-origin, external redirects, bootstrap and malformed requests',async()=>{let count=0;let mock=async()=>{count++;return new Response(null,{status:302,headers:{location:'https://example.com/evil'}})};assert.equal((await proxy(req({action:'sync'},'https://evil.example'),mock)).status,403);assert.equal((await proxy(req({action:'bootstrap'}),mock)).status,403);assert.equal((await proxy(req({action:'sync'}),mock)).status,502);assert.equal(count,1);assert.equal((await proxy(req({}),mock)).status,400)});
test('unconfigured environment fails safely',async()=>{process.env.SKOOL_GOOGLE_URL='';try{assert.equal(GET().status,503);assert.equal((await proxy(req({action:'sync'}),()=>assert.fail('must not fetch'))).status,503)}finally{process.env.SKOOL_GOOGLE_URL=endpoint}});
test('rejects oversized result and retains backend business errors',async()=>{let r=await proxy(req({action:'sync'}),async()=>Response.json({ok:false,error:'Invalid session',code:'unauthorized'}));assert.equal((await r.json()).code,'unauthorized');r=await proxy(req({action:'sync'}),async()=>Response.json({ok:true,data:'x'.repeat(4000001)}));assert.equal(r.status,413)});

