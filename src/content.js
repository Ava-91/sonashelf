(() => {
  const MESSAGE = "SONASHELF_GET_CURRENT_TRACK";
  const SITE_RULES = [
    {
      host: "open.spotify.com",
      source: "Spotify",
      title: ['[data-testid="context-item-info-title"]', '[data-testid="now-playing-widget"] [dir="auto"]'],
      artist: ['[data-testid="context-item-info-artist"] a', '[data-testid="context-item-info-artist"]'],
      artwork: ['[data-testid="cover-art-image"]', 'img[data-testid="cover-art-image"]']
    },
    {
      host: "music.youtube.com",
      source: "YouTube Music",
      title: [".title.ytmusic-player-bar", "ytmusic-player-bar .title"],
      artist: [".byline.ytmusic-player-bar a", "ytmusic-player-bar .byline"],
      artwork: ["img.image.ytmusic-player-bar", "ytmusic-player-bar img"]
    },
    {
      host: "soundcloud.com",
      source: "SoundCloud",
      title: [".playbackSoundBadge__titleLink", ".playbackSoundBadge .playbackSoundBadge__title"],
      artist: [".playbackSoundBadge__lightLink", ".playbackSoundBadge__artist"],
      artwork: [".playbackSoundBadge__avatar img", ".playbackSoundBadge img"]
    }
  ];

  function firstText(selectors) {
    for (const selector of selectors) {
      const node = document.querySelector(selector);
      const value = node?.getAttribute("title") || node?.textContent;
      if (value?.trim()) return value.replace(/\s+/g, " ").trim();
    }
    return "";
  }

  function firstImage(selectors) {
    for (const selector of selectors) {
      const node = document.querySelector(selector);
      const value = node?.currentSrc || node?.src || node?.getAttribute("content");
      if (value && /^https?:\/\//i.test(value)) return value;
    }
    return "";
  }

  function readMeta(selector) {
    return document.querySelector(selector)?.getAttribute("content")?.trim() || "";
  }

  function getTrack() {
    const host = location.hostname.replace(/^www\./, "");
    const rule = SITE_RULES.find(item => host === item.host || host.endsWith("." + item.host));
    if (!rule) return null;

    const title = firstText(rule.title) || readMeta('meta[property="og:title"]');
    const artist = firstText(rule.artist) ||
      readMeta('meta[name="author"]') ||
      readMeta('meta[property="music:musician"]');
    const artworkUrl = firstImage(rule.artwork) ||
      readMeta('meta[property="og:image"]') ||
      readMeta('meta[name="twitter:image"]');

    if (!title) return null;
    return {
      title: title.slice(0, 500),
      artist: artist.slice(0, 500),
      source: rule.source,
      pageUrl: location.href,
      artworkUrl
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== MESSAGE) return false;
    sendResponse({ track: getTrack() });
    return false;
  });
})();
