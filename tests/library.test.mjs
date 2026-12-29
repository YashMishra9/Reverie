import test from 'node:test';
import assert from 'node:assert/strict';
import {identity,related,resumeList,filtered,moveNext,albumGroups} from '../docs/play/library.js';
const file=(folder,name)=>({name,webkitRelativePath:folder+'/'+name,size:500,lastModified:42});
const a={file:file('Pink','First.mp3'),title:'First',artist:'The Sky',album:'Lilac',key:'a'};
const b={file:file('Blue','First.mp3'),title:'First',artist:'The Lake',key:'b'};
const c={file:file('Blue','Last.mp3'),title:'Last',artist:'The Lake',key:'c'};
test('match an LRC beside the right track even when two albums share filenames',()=>{
  const lrc=file('Pink','FIRST.LRC');
  assert.ok(related(a.file,lrc));
  assert.ok(!related(b.file,lrc));
  assert.notEqual(identity(a.file),identity(b.file));
});
test('play next moves an existing item, leaving the current track intact',()=>{
  const order=[a,b,c];
  assert.deepEqual(moveNext(order,b,a),[b,a,c]);
  assert.deepEqual(moveNext(order,a,c),[a,c,b]);
  assert.deepEqual(moveNext(order,a,a),order);
  assert.deepEqual(moveNext([b],b,c),[b,c]);
  assert.deepEqual(order,[a,b,c]);
});
test('resume skips missing copies and never applies the wrong position',()=>{
  const library=new Map([['a',a],['c',c]]);
  const session={order:['c','b','a'],at:30,key:'a'};
  assert.deepEqual(resumeList(library,session),{list:[c,a],current:a,at:30});
  assert.deepEqual(resumeList(library,{...session,key:'b'}),{list:[c,a],current:c,at:0});
  assert.deepEqual(resumeList(library,{}),{list:[a,c],current:a,at:0});
});
test('library search combines fields and albums fall back to folders',()=>{
  assert.deepEqual(filtered([a,b,c],'lilac sky'),[a]);
  assert.deepEqual(filtered([a,b,c],'Lake first'),[b]);
  assert.deepEqual(albumGroups([a,b,c]).get('Blue'),[b,c]);
});
