import test from 'node:test';
import assert from 'node:assert/strict';
import {parse,verses,serialize,indexAt,envelope,genre} from '../docs/play/timing.js';
import {demos} from '../docs/play/media.js';

test('word timing and companion line survive saving and reopening an LRC',()=>{
  const text='नभ में | Nabh mein\nவானம் | Sky\nవెలుగు | Light';
  const raw=serialize(verses(text),true,[.34,1.12,2.67,61.012]);
  const {cues,source}=parse(raw,66);
  assert.equal(source,text);
  assert.equal(cues[1].text,'में');
  assert.equal(cues[1].sub,'Nabh mein');
  assert.equal(cues[3].sub,'Light');
  assert.equal(indexAt(cues,.339),-1);
  assert.equal(indexAt(cues,61.011),2);
  assert.equal(indexAt(cues,61.012),3);
});
test('line timing, offsets, repeated lines and long rests',()=>{
  const {cues}=parse('[offset:+100]\n[00:00.10][00:12.10]one day\n[00:14.10]end',16);
  assert.equal(cues[0].at,0);
  assert.equal(cues[indexAt(cues,7)].text,'');
  assert.equal(cues[indexAt(cues,12)].text,'one');
  assert.equal(cues[indexAt(cues,14)].text,'end');
  assert.throws(()=>parse('untimed text',0));
});
test('each demo has visible lyrics and a protected break',()=>{
  for(const song of demos){
    const {cues}=parse(song.raw,song.duration);
    assert.ok(cues[0].text);
    assert.equal(cues[indexAt(cues,12)].text,'');
  }
  assert.equal(envelope(2,1),0);
  assert.equal(envelope(2,.32),0);
  assert.equal(envelope(5,.3),0);
  assert.equal(envelope(3,2),1);
  assert.equal(genre('Rock','Ambient'),1);
  assert.equal(genre('','Starlight'),0);
});
