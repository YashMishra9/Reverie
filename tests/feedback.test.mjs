import test from 'node:test';
import assert from 'node:assert/strict';
import { handler } from '../api/feedback.js';

const origin='https://reverieplayer.vercel.app';
const sample={platform:'Android',motion:'Just right',lyrics:'  नभ में  ',suggestion:''};
async function run({method='POST',site=origin,body=sample,fail=false,ip='local',type='application/json'}={}) {
  const result={headers:{},writes:[]};
  const endpoint=handler(async (...args)=>{
    if(fail) throw new Error('Unavailable');
    result.writes.push(args);
  });
  await endpoint({method,body,headers:{origin:site,'content-type':type,'x-vercel-forwarded-for':ip}},{
    setHeader(k,v){result.headers[k]=v;},status(s){result.status=s;return this;},
    json(data){result.data=data;},end(){}
  });
  return result;
}
test('both deployment origins can preflight',async()=>{
  for (const site of [origin,'https://yashmishra9.github.io']) {
    const response=await run({site,method:'OPTIONS'});
    assert.equal(response.status,204);
    assert.equal(response.headers['Access-Control-Allow-Origin'],site);
    assert.equal(response.writes.length,0);
  }
});
test('only selected fields are stored in a private object',async()=>{
  const response=await run({body:{...sample,url:'omit'}});
  assert.deepEqual(response.data,{ok:true});
  assert.equal(response.status,201);
  const [[path,body,options]]=response.writes;
  assert.match(path,/^feedback\/\d{4}-\d\d-\d\d\/[a-f0-9-]+\.json$/);
  assert.equal(options.access,'private');
  assert.equal(JSON.parse(body).lyrics,'नभ में');
  assert.ok(!body.includes('omit'));
});
test('invalid origin, method, content, length and empty notes are rejected',async()=>{
  for(const args of [{site:'https://invalid.example'},{method:'GET'},{type:'text/plain'},{body:'{'},{body:null},
      {body:{...sample,website:'spam'}},{body:{...sample,lyrics:'a'.repeat(1001)}},
      {body:{...sample,platform:'other'}},{body:{...sample,motion:'Unsure',lyrics:'  '}}]){
    const response=await run(args);
    assert.ok(response.status>=400);
    assert.equal(response.writes.length,0);
  }
});
test('no false success when storage is down', async()=>{
  const response=await run({fail:true});
  assert.equal(response.status,503);
  assert.equal(response.data.ok,false);
});
test('per-instance burst guard',async()=>{
  for(let i=0;i<6;i++)assert.equal((await run({ip:'burst'})).status,i<5?201:429);
});
