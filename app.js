(function () {
  'use strict';

  var CHANNEL_ID = 'UCK-QQu0W1U_NoOExleMQNRQ';
  var SUFFIX = 'K-QQu0W1U_NoOExleMQNRQ';
  var FEEDS = {
    uploads: 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID,
    shorts: 'https://www.youtube.com/feeds/videos.xml?playlist_id=UUSH' + SUFFIX,
    longform: 'https://www.youtube.com/feeds/videos.xml?playlist_id=UULF' + SUFFIX
  };
  var PROXIES = [
    function (u) { return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); },
    function (u) { return 'https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(u); },
    function (u) { return 'https://corsproxy.io/?url=' + encodeURIComponent(u); }
  ];
  var CACHE_KEY = 'kora-basata.v1';
  var TTL = 15 * 60 * 1000;
  var MAX_VIDEOS = 12;
  var MAX_SHORTS = 12;

  var seed = window.KB_DATA || { uploads: [], shorts: [], longform: [] };
  var player, frame, lastFocus;

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var nf = null;
  try { nf = new Intl.NumberFormat('ar-EG-u-nu-latn'); } catch (e) { nf = null; }
  function num(n) { return nf ? nf.format(n) : String(n); }

  function viewsText(v) {
    var n = Number(v) || 0;
    if (n >= 1000000) return num(Math.round(n / 100000) / 10) + ' مليون مشاهدة';
    if (n >= 1000) return num(Math.round(n / 100) / 10) + ' ألف مشاهدة';
    if (n === 1) return 'مشاهدة واحدة';
    return num(n) + ' مشاهدة';
  }

  function unit(n, one, two, few) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return num(n) + ' ' + few;
    return num(n) + ' ' + one;
  }

  function since(iso) {
    var t = Date.parse(iso);
    if (!t) return '';
    var s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 90) return 'دلوقتي';
    var m = Math.round(s / 60);
    if (m < 60) return 'قبل ' + unit(m, 'دقيقة', 'دقيقتين', 'دقايق');
    var h = Math.round(m / 60);
    if (h < 24) return 'قبل ' + unit(h, 'ساعة', 'ساعتين', 'ساعات');
    var d = Math.round(h / 24);
    if (d < 30) return 'قبل ' + unit(d, 'يوم', 'يومين', 'أيام');
    var mo = Math.round(d / 30);
    if (mo < 12) return 'قبل ' + unit(mo, 'شهر', 'شهرين', 'شهور');
    return 'قبل ' + unit(Math.round(mo / 12), 'سنة', 'سنتين', 'سنين');
  }

  function thumb(v, vertical) {
    var img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = '';
    img.src = 'https://i.ytimg.com/vi/' + v.id + '/' + (vertical ? 'oar2' : 'hq720') + '.jpg';
    img.addEventListener('load', function () {
      if (img.dataset.fb) return;
      if (img.naturalWidth && img.naturalWidth < 300) {
        img.dataset.fb = '1';
        img.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
      }
    });
    img.addEventListener('error', function () {
      if (img.dataset.fb) return;
      img.dataset.fb = '1';
      img.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
    });
    return img;
  }

  function metaLine(v) {
    var p = make('p', 'card__meta');
    p.appendChild(make('span', null, since(v.published)));
    p.appendChild(make('span', 'dot'));
    p.appendChild(make('span', null, viewsText(v.views)));
    return p;
  }

  function openPlayer(v, vertical) {
    player.classList.toggle('player--vertical', !!vertical);
    frame.innerHTML = '';
    var ifr = document.createElement('iframe');
    ifr.src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
    ifr.title = v.title || 'فيديو';
    ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    ifr.setAttribute('allowfullscreen', '');
    frame.appendChild(ifr);
    lastFocus = document.activeElement;
    player.hidden = false;
    document.body.style.overflow = 'hidden';
    var btn = qs('.player__close', player);
    if (btn) btn.focus();
  }

  function closePlayer() {
    if (player.hidden) return;
    player.hidden = true;
    frame.innerHTML = '';
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function videoCard(v) {
    var a = make('a', 'card reveal');
    a.href = 'https://www.youtube.com/watch?v=' + v.id;
    var media = make('div', 'card__media');
    media.appendChild(thumb(v, false));
    var body = make('div', 'card__body');
    body.appendChild(make('h3', 'card__title', v.title));
    body.appendChild(metaLine(v));
    a.appendChild(media);
    a.appendChild(body);
    a.addEventListener('click', function (e) {
      e.preventDefault();
      openPlayer(v, false);
    });
    return a;
  }

  function shortCard(v) {
    var a = make('a', 'short reveal');
    a.href = 'https://www.youtube.com/shorts/' + v.id;
    var media = make('div', 'short__media');
    media.appendChild(thumb(v, true));
    media.appendChild(make('span', 'short__badge', 'شورت'));
    a.appendChild(media);
    a.appendChild(make('h3', 'short__title', v.title));
    a.addEventListener('click', function (e) {
      e.preventDefault();
      openPlayer(v, true);
    });
    return a;
  }

  function featuredCard(v) {
    var a = make('a', 'featured reveal');
    a.href = 'https://www.youtube.com/watch?v=' + v.id;
    var media = make('div', 'featured__media');
    media.appendChild(thumb(v, false));
    var play = make('span', 'play');
    play.appendChild(make('span', 'play__btn'));
    media.appendChild(play);
    var body = make('div', 'featured__body');
    body.appendChild(make('span', 'featured__tag', 'حلقة الأسبوع'));
    body.appendChild(make('h3', 'featured__title', v.title));
    var meta = make('p', 'featured__meta');
    meta.appendChild(make('span', null, since(v.published)));
    meta.appendChild(make('span', 'dot'));
    meta.appendChild(make('span', null, viewsText(v.views)));
    body.appendChild(meta);
    a.appendChild(media);
    a.appendChild(body);
    a.addEventListener('click', function (e) {
      e.preventDefault();
      openPlayer(v, false);
    });
    return a;
  }

  function observe() {
    var items = document.querySelectorAll('.reveal:not(.is-in)');
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(items, function (n) { n.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    Array.prototype.forEach.call(items, function (n) { io.observe(n); });
  }

  function pickFeatured(data) {
    var long = data.longform || [];
    var ups = data.uploads || [];
    var i;
    for (i = 0; i < long.length; i++) {
      if (/الحلقة/.test(long[i].title || '')) return long[i];
    }
    return long[0] || ups[0] || null;
  }

  function render(data) {
    var ups = data.uploads || [];
    var shorts = data.shorts || [];
    var long = data.longform || [];
    var shortIds = {};
    var i;

    for (i = 0; i < shorts.length; i++) shortIds[shorts[i].id] = 1;

    var feature = pickFeatured(data);
    var fEl = qs('#featured');
    if (fEl) {
      fEl.innerHTML = '';
      if (feature) fEl.appendChild(featuredCard(feature));
    }

    var vids = [];
    var seen = {};
    for (i = 0; i < long.length; i++) {
      if (feature && long[i].id === feature.id) continue;
      if (seen[long[i].id]) continue;
      seen[long[i].id] = 1;
      vids.push(long[i]);
    }
    for (i = 0; i < ups.length && vids.length < 6; i++) {
      var u = ups[i];
      if (shortIds[u.id] || seen[u.id] || (feature && u.id === feature.id)) continue;
      seen[u.id] = 1;
      vids.push(u);
    }
    vids = vids.slice(0, MAX_VIDEOS);

    var vEl = qs('#videos');
    if (vEl) {
      vEl.innerHTML = '';
      vids.forEach(function (v) { vEl.appendChild(videoCard(v)); });
      if (!vids.length) vEl.appendChild(make('p', 'footer__note', 'مفيش فيديوهات طويلة لسه.'));
    }

    var sEl = qs('#shorts');
    if (sEl) {
      sEl.innerHTML = '';
      shorts.slice(0, MAX_SHORTS).forEach(function (v) { sEl.appendChild(shortCard(v)); });
    }

    observe();
  }

  function skeleton() {
    var vEl = qs('#videos');
    if (vEl && !vEl.children.length) {
      for (var i = 0; i < 3; i++) vEl.appendChild(make('div', 'skel skel--card'));
    }
    var sEl = qs('#shorts');
    if (sEl && !sEl.children.length) {
      for (var j = 0; j < 4; j++) sEl.appendChild(make('div', 'skel skel--short'));
    }
  }

  function fetchText(url) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: 'no-store', referrerPolicy: 'no-referrer' })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
  }

  function fetchFeed(url) {
    var i = 0;
    function attempt() {
      if (i >= PROXIES.length) return Promise.reject(new Error('feed unavailable'));
      var proxied = PROXIES[i++](url);
      return fetchText(proxied).catch(attempt);
    }
    return attempt();
  }

  function parseFeed(xml) {
    var doc = new DOMParser().parseFromString(xml, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('bad xml');
    var nodes = doc.getElementsByTagName('entry');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var e = nodes[i];
      var id = e.getElementsByTagName('yt:videoId')[0];
      var title = e.getElementsByTagName('title')[0];
      var pub = e.getElementsByTagName('published')[0];
      var stats = e.getElementsByTagName('media:statistics')[0];
      if (!id || !id.textContent) continue;
      out.push({
        id: id.textContent.trim(),
        title: title ? title.textContent.trim() : '',
        published: pub ? pub.textContent.trim() : '',
        views: stats ? stats.getAttribute('views') : null
      });
    }
    return out;
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || !c.t || !c.data) return null;
      return c;
    } catch (e) {
      return null;
    }
  }

  function refresh() {
    var keys = ['uploads', 'shorts', 'longform'];
    var got = {};
    return Promise.all(keys.map(function (k) {
      return fetchFeed(FEEDS[k]).then(function (txt) {
        got[k] = parseFeed(txt);
      }).catch(function () {
        got[k] = null;
      });
    })).then(function () {
      if (!got.uploads && !got.shorts && !got.longform) return;
      var data = {
        uploads: got.uploads && got.uploads.length ? got.uploads : (seed.uploads || []),
        shorts: got.shorts && got.shorts.length ? got.shorts : (seed.shorts || []),
        longform: got.longform && got.longform.length ? got.longform : (seed.longform || [])
      };
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), data: data }));
      } catch (e) { /* storage full or blocked */ }
      render(data);
    });
  }

  function init() {
    player = qs('#player');
    frame = qs('#player-frame');

    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-close]')) closePlayer();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && player && !player.hidden) closePlayer();
    });

    skeleton();

    var cache = readCache();
    var data = cache && cache.data ? cache.data : seed;
    render(data);

    if (!cache || Date.now() - cache.t > TTL) refresh();

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      var c = readCache();
      if (!c || Date.now() - c.t > TTL) refresh();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
