import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const source = await readFile(new URL("../src/content.js", import.meta.url), "utf8");
const MESSAGE = "SONASHELF_GET_CURRENT_TRACK";

function loadContentScript(hostname, href, nodes = {}) {
  let listener;
  const location = { hostname, href };
  const document = {
    querySelector(selector) {
      const value = nodes[selector];
      if (!value) return null;
      return typeof value === "string"
        ? { textContent: value, getAttribute: () => null }
        : value;
    }
  };
  const chrome = {
    runtime: {
      onMessage: {
        addListener(callback) { listener = callback; }
      }
    }
  };
  runInNewContext(source, { document, location, chrome });
  return {
    location,
    setNodes(next) { Object.assign(nodes, next); },
    readTrack() {
      let response;
      listener({ type: MESSAGE }, {}, value => { response = value; });
      return response.track;
    }
  };
}

test("detects visible Spotify metadata and artwork", () => {
  const page = loadContentScript("open.spotify.com", "https://open.spotify.com/track/abc", {
    '[data-testid="context-item-info-title"]': { textContent: "Blue", getAttribute: () => null },
    '[data-testid="context-item-info-artist"] a': "Billie Eilish",
    '[data-testid="cover-art-image"]': { currentSrc: "https://cdn.example/cover.jpg" }
  });
  assert.deepEqual(JSON.parse(JSON.stringify(page.readTrack())), {
    title: "Blue",
    artist: "Billie Eilish",
    source: "Spotify",
    pageUrl: "https://open.spotify.com/track/abc",
    artworkUrl: "https://cdn.example/cover.jpg"
  });
});

test("supports YouTube Music and SoundCloud metadata selectors", () => {
  const youtube = loadContentScript("music.youtube.com", "https://music.youtube.com/watch?v=abc", {
    ".title.ytmusic-player-bar": "Song title",
    ".byline.ytmusic-player-bar a": "Artist name",
    "img.image.ytmusic-player-bar": { currentSrc: "https://cdn.example/youtube.png" }
  });
  assert.equal(youtube.readTrack().source, "YouTube Music");
  assert.equal(youtube.readTrack().artist, "Artist name");

  const soundcloud = loadContentScript("soundcloud.com", "https://soundcloud.com/artist/track", {
    ".playbackSoundBadge__titleLink": { textContent: "A song", getAttribute: () => "A song" },
    ".playbackSoundBadge__lightLink": "Björk & friends",
    ".playbackSoundBadge__avatar img": { src: "https://cdn.example/soundcloud.jpg" }
  });
  assert.equal(soundcloud.readTrack().source, "SoundCloud");
  assert.equal(soundcloud.readTrack().artist, "Björk & friends");
  assert.equal(soundcloud.readTrack().artworkUrl, "https://cdn.example/soundcloud.jpg");
});

test("uses visible Open Graph fallbacks when page-specific metadata is absent", () => {
  const page = loadContentScript("open.spotify.com", "https://open.spotify.com/track/fallback", {
    'meta[property="og:title"]': { getAttribute: () => "Track — Artist" },
    'meta[name="author"]': { getAttribute: () => "Artist, featuring Someone" },
    'meta[property="og:image"]': { getAttribute: () => "https://cdn.example/fallback.jpg" }
  });
  const track = page.readTrack();
  assert.equal(track.title, "Track — Artist");
  assert.equal(track.artist, "Artist, featuring Someone");
  assert.equal(track.artworkUrl, "https://cdn.example/fallback.jpg");
});

test("returns null for missing titles and unsupported hosts", () => {
  assert.equal(loadContentScript("open.spotify.com", "https://open.spotify.com/").readTrack(), null);
  assert.equal(loadContentScript("example.com", "https://example.com/").readTrack(), null);
});

test("reads updated metadata after in-page navigation without reloading the content script", () => {
  const page = loadContentScript("open.spotify.com", "https://open.spotify.com/track/first", {
    '[data-testid="context-item-info-title"]': "First track",
    '[data-testid="context-item-info-artist"] a': "First artist"
  });
  assert.equal(page.readTrack().title, "First track");
  page.location.href = "https://open.spotify.com/track/second";
  page.setNodes({
    '[data-testid="context-item-info-title"]': "Second track",
    '[data-testid="context-item-info-artist"] a': "Zoë & The Band"
  });
  assert.equal(page.readTrack().title, "Second track");
  assert.equal(page.readTrack().artist, "Zoë & The Band");
  assert.equal(page.readTrack().pageUrl, "https://open.spotify.com/track/second");
});
