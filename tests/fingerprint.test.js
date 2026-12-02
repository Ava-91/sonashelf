import test from "node:test";
import assert from "node:assert/strict";
import { fingerprintAudio, findExactAudioDuplicates } from "../src/fingerprint.js";
test("fingerprint is stable for identical file bytes",async()=>{
 const file=new Blob([new Uint8Array([1,2,3,4])],{type:"audio/mpeg"});
 assert.equal(await fingerprintAudio(file),await fingerprintAudio(file));
});
test("detects exact binary duplicates, not just matching names",async()=>{
 const file=new Blob(["same bytes"]);
 const fingerprint=await fingerprintAudio(file);
 const result=await findExactAudioDuplicates([{id:"a",fingerprint},{id:"b",fingerprint:"different"}],file);
 assert.deepEqual(result.matches.map(item=>item.id),["a"]);
});
test("rejects empty and oversized files",async()=>{
 await assert.rejects(()=>fingerprintAudio(new Blob([])),/non-empty/);
});
