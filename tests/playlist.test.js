import test from "node:test";
import assert from "node:assert/strict";
import { parsePlaylist } from "../src/playlist.js";
test("parses extended M3U entries and ignores comments",()=>{
 const entries=parsePlaylist("#EXTM3U\n#EXTINF:123,Artist - Song\nhttps://media.example/song.mp3\n#EXTINF:-1,Other\nrelative/track.ogg","mix.m3u");
 assert.equal(entries.length,2);
 assert.equal(entries[0].title,"Artist - Song");
 assert.equal(entries[1].title,"track.ogg");
});
test("parses PLS entries in numeric order",()=>{
 const entries=parsePlaylist("[playlist]\nFile2=https://x.test/2.mp3\nFile1=https://x.test/1.mp3","list.pls");
 assert.deepEqual(entries.map(x=>x.url),["https://x.test/1.mp3","https://x.test/2.mp3"]);
});
test("rejects unsafe playlist protocols and credentials",()=>{
 const entries=parsePlaylist("#EXTM3U\njavascript:alert(1)\nhttps://user:pass@example.com/a.mp3\nhttps://ok.example/a.mp3","a.m3u");
 assert.equal(entries.length,1);
});
