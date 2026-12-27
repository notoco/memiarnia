'use strict';

// A source has lists (main page, waiting room...). A list is {label, url(page)} and the source
// parses a downloaded page into {posts, more}.
// A post is {title, link, image}, {title, link, video, image (poster)} or {title, link, text}, optionally with
// gallery (number of pictures behind the link) or film (the video address is on the linked page).

const attr = (node, selector, name) => node.querySelector(selector)?.getAttribute(name) || '';
const text = (node, selector) => node.querySelector(selector)?.textContent.trim() || '';
const resolve = (value, address) => value ? new URL(value, address).href : '';
const parsePage = (body) => new DOMParser().parseFromString(body, 'text/html');
// The votes of a post as a number ("+69", "1,234", "−44"); 0 when the page shows none.
const votes = (value) => Number(String(value || '').replace(/[−–]/g, '-').replace(/[^\d-]/g, '')) || 0;
// "11 godzin temu", "35 minut temu", "2 dni temu" as a time.
function agoTime(value) {
  const found = /(\d+)\s*(min|godz|dni|dzie)/.exec(value || '');
  if (!found) return 0;
  const unit = {min: 60000, godz: 3600000, dni: 86400000, dzie: 86400000}[found[2]];
  return Date.now() - Number(found[1]) * unit;
}

// Text of a story: line breaks only where the page has <br>, other whitespace squeezed.
function storyText(node) {
  if (!node) return '';
  const copy = node.cloneNode(true);
  copy.querySelectorAll('br').forEach((br) => br.replaceWith('\u0001'));
  return copy.textContent.replace(/\s+/g, ' ').replace(/ ?\u0001 ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function htmlSource(lists, selector, read) {
  return {
    lists,
    parse(body, address) {
      const page = parsePage(body);
      const absolute = (value) => resolve(value, address);
      const posts = [...page.querySelectorAll(selector)].map((node) => read(node, absolute)).filter(Boolean);
      return {posts, more: posts.length > 0};
    },
  };
}

// First page at `first`, page N >= 2 at `rest` + N.
const paged = (label, first, rest) => ({label, url: (page) => page === 1 ? first : rest + page});

// Sites where the address of the next page is only known from the current one.
const linked = (label, first) => ({label, url: (page, cursor) => cursor || first});

function linkedSource(lists, selector, nextSelector, read) {
  const source = htmlSource(lists, selector, read);
  return {
    lists,
    parse(body, address) {
      const result = source.parse(body, address);
      const cursor = resolve(attr(parsePage(body), nextSelector, 'href'), address);
      return {...result, more: result.more && Boolean(cursor), cursor};
    },
  };
}

const nineGag = (label, type) => ({label, url: (page, cursor) =>
  'https://9gag.com/v1/group-posts/group/default/type/' + type + (cursor ? '?' + cursor : '')});

const lemmy = (label, community, sort) => linked(label,
  'https://lemmy.world/api/v3/post/list?community_name=' + community + '%40lemmy.world&type_=All&limit=20&sort=' + sort);

// Demotywatory and Mistrzowie run on the same engine.
function demotPost(node, absolute, imageSelector, linkSelector) {
  const image = node.querySelector(imageSelector);
  const video = attr(node, 'video source', 'src');
  const poster = image?.getAttribute('src') || attr(node, 'video', 'poster');
  if (!poster && !video) return null;
  const root = node.closest('article') || node;
  const title = text(root, '.demot-header a') || text(root, 'h2') || (image?.getAttribute('alt') || '').split(' – ')[0].trim();
  const post = {title, link: absolute(attr(node, linkSelector, 'href')).split('#')[0], image: absolute(poster), video: absolute(video),
    score: votes(text(root, '.upvotes') || text(root, '.total_votes_up') || text(root, '.vote_result'))};
  const count = text(root, '.gallery_pics_count').match(/\d+/);
  if (count || node.querySelector('.gallery')) post.gallery = count ? Number(count[0]) : true;
  return post;
}

const jmFilm = (node, absolute) => {
  const link = absolute(attr(node, 'a.movie-image-box', 'href'));
  const image = absolute(attr(node, 'img.movie-image', 'src'));
  if (!link || !image) return null;
  return {title: text(node, '.movie-title'), link, image, film: true};
};

const jmPictures = (node, absolute) => {
  const image = attr(node, 'img.image', 'src');
  const video = attr(node, 'video source', 'src') || attr(node, 'video', 'src');
  if (!image && !video) return null;
  return {title: '', link: absolute(attr(node, 'a.gallery-picture-link', 'href')), image: absolute(image), video: absolute(video)};
};

// A site whose main list holds posts of the last hours, each with the time it was added: Mix keeps those of the last day.
const fresh = (source) => ({...source, fresh: true});

const SOURCES = {
  // Mix: the best posts of the last day from the sites chosen in the settings.
  // Sites whose main list is of the last hours (fresh) give the posts added in the last 24 hours, a few pages deep;
  // the other sites put on their main page what their users or editors chose, often posts added long ago, so their
  // two newest main pages stand for the last day. Every post is ranked by its votes against the usual votes of its
  // own site (600 on Jbzd and 90 on Demotywatory are both very good), and the list is dealt out from the best.
  'Mix': {
    mix: true,
    lists: [{label: 'Mix', url: () => ''}],
    async load(feed) {
      if (!feed.mix) {
        const day = Date.now() - 86400000;
        const names = mixSites();
        if (!names.length) return {posts: [], more: false};
        const results = await Promise.allSettled(names.map(async (name) => {
          const source = SOURCES[name];
          const list = source.lists[source.mixList || 0];
          const found = [];
          let cursor;
          for (let page = 1; page <= (source.fresh ? 5 : 2); page += 1) {
            const result = await loadPage(name, list.url(page, cursor));
            const recent = source.fresh ? result.posts.filter((post) => !post.time || post.time >= day) : result.posts;
            found.push(...recent);
            cursor = result.cursor;
            if (!result.more || (source.fresh && recent.length < result.posts.length / 2)) break;
          }
          const seen = new Set();
          const posts = found.filter((post) => !seen.has(postId(post)) && seen.add(postId(post)));
          const scores = posts.map((post) => post.score || 0).filter((score) => score > 0).sort((x, y) => x - y);
          const usual = scores[Math.floor(scores.length / 2)];
          // Without votes the site's own order counts: the first ones are a little above the usual.
          return posts.map((post, index) => ({...post, site: name,
            rank: usual ? (post.score || 0) / usual : 1.2 - index / Math.max(posts.length, 1) * 0.4}));
        }));
        const groups = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
        if (!groups.length) throw results[0].reason;
        feed.mix = {queue: groups.flat().sort((x, y) => y.rank - x.rank)};
      }
      const posts = feed.mix.queue.splice(0, 15);
      return {posts, more: feed.mix.queue.length > 0};
    },
  },

  '9GAG': {
    fresh: true, // its posts carry the time they were added, and the popular list is of the last hours
    lists: [nineGag('Popularne', 'hot'), nineGag('Nowe', 'fresh')],
    parse(body) {
      const data = JSON.parse(body).data;
      const posts = data.posts.filter((post) => post.type === 'Photo' || post.type === 'Animated').map((post) => ({
        title: parsePage(post.title).body.textContent,
        link: post.url.replace(/^http:/, 'https:'),
        image: post.images.image700?.url,
        video: post.type === 'Animated' ? post.images.image460sv?.url : '',
        score: post.upVoteCount || 0,
        time: post.creationTs * 1000,
      }));
      return {posts, more: Boolean(data.nextCursor), cursor: data.nextCursor};
    },
  },

  'Demoty': htmlSource([
    paged('Główna', 'https://demotywatory.pl/', 'https://demotywatory.pl/page/'),
    paged('Poczekalnia', 'https://demotywatory.pl/poczekalnia', 'https://demotywatory.pl/poczekalnia/page/'),
  ], 'div.demotivator', (node, absolute) => demotPost(node, absolute, 'img.demot', 'a.picwrapper')),

  'Joe Monster': (() => {
    const pictures = htmlSource([], 'div.gallery-picture-container', jmPictures);
    const films = htmlSource([], 'div.small-movie-box', jmFilm);
    return {
      lists: [
        paged('Obrazki', 'https://joemonster.org/mg/lastup/list', 'https://joemonster.org/mg/lastup/list/'),
        paged('Filmy', 'https://joemonster.org/filmy/najnowsze', 'https://joemonster.org/mobile/filmy/najnowsze/'),
        paged('Filmy – poczekalnia', 'https://joemonster.org/filmy/poczekalnia', 'https://joemonster.org/mobile/filmy/poczekalnia/'),
      ],
      parse: (body, address) => (address.includes('/filmy') ? films : pictures).parse(body, address),
    };
  })(),

  'Wiocha': fresh(htmlSource([
    paged('Główna', 'https://wiocha.pl/absurdy', 'https://wiocha.pl/absurdy/'),
    paged('Poczekalnia', 'https://wiocha.pl/poczekalnia', 'https://wiocha.pl/poczekalnia/'),
  ], 'article.feed-card', (node, absolute) => {
    const title = text(node, 'h3');
    const link = absolute(attr(node, 'h3 a', 'href')).split('?')[0];
    const rating = {score: votes(text(node, '[data-vote-count]')), time: agoTime(node.textContent.match(/\d+\s*(minut|godzin|dni|dzie)\S*\s+temu/)?.[0])};
    const player = node.querySelector('[id^="video-player-multi-"]');
    if (player) {
      // The player is set up by an inline script, so the address is read from its arguments.
      const scripts = [...node.ownerDocument.querySelectorAll('script')].map((script) => script.textContent);
      const setup = scripts.find((code) => code.includes("'#" + player.id + "'"));
      const source = setup?.match(/sources:\s*(\[.*?\])/s);
      if (!source) return null;
      const poster = setup.match(/poster:\s*'([^']+)'/);
      return {title, link, video: JSON.parse(source[1])[0]?.src, image: poster?.[1], ...rating};
    }
    const image = attr(node, 'picture img', 'src');
    return image ? {title, link, image: absolute(image), ...rating} : null;
  })),

  'Mistrzowie': htmlSource([
    paged('Główna', 'https://mistrzowie.org/', 'https://mistrzowie.org/page/'),
    paged('Poczekalnia', 'https://mistrzowie.org/poczekalnia', 'https://mistrzowie.org/poczekalnia/page/'),
  ], 'div.pic', (node, absolute) => demotPost(node, absolute, 'img.pic', 'a.pic_wrapper')),

  'Chamsko': htmlSource([
    paged('Główna', 'https://chamsko.pl/', 'https://chamsko.pl/page/'),
    paged('Poczekalnia', 'https://chamsko.pl/poczekalnia/1', 'https://chamsko.pl/poczekalnia/'),
  ], 'div.frame', (node, absolute) => {
    const image = attr(node, 'div.image img', 'src');
    const video = attr(node, 'video source', 'src') || attr(node, 'video', 'src');
    if (!image && !video) return null;
    return {title: text(node, 'h2'), link: absolute(attr(node, 'a', 'href')), image: absolute(image), video: absolute(video)};
  }),

  'Jbzd': fresh(htmlSource([
    paged('Główna', 'https://jbzd.com.pl/', 'https://jbzd.com.pl/str/'),
    paged('Oczekujące', 'https://jbzd.com.pl/oczekujace', 'https://jbzd.com.pl/oczekujace/'),
  ], 'article.article', (node, absolute) => {
    const title = text(node, 'h2 a');
    const link = absolute(attr(node, 'h2 a', 'href'));
    const rating = {score: votes(attr(node, 'vote', ':score')), time: Date.parse(attr(node, '[data-date]', 'data-date').replace(' ', 'T')) || 0};
    const player = node.querySelector('videoplyr');
    if (player) {
      const poster = JSON.parse(player.getAttribute(':options') || '{}').poster;
      return {title, link, video: player.getAttribute('video_url'), image: poster, ...rating};
    }
    const image = attr(node, 'img.article-image', 'src');
    return image ? {title, link, image: absolute(image), ...rating} : null;
  })),

  'Kwejk': linkedSource([
    linked('Główna', 'https://kwejk.pl/'),
    linked('Oczekujące', 'https://kwejk.pl/oczekujace'),
  ], 'div.media-element', 'a[class*="next"][href*="/strona/"]', (node, absolute) => {
    const title = text(node, 'h2 a');
    const link = absolute(attr(node, 'h2 a', 'href'));
    const score = votes(node.getAttribute('data-vote-up') || attr(node, '[data-vote-up]', 'data-vote-up') || text(node, '[dusk="vote-score"]'));
    const video = attr(node, 'player', 'source');
    if (video) return {title, link, video, image: attr(node, 'player', 'poster'), score};
    const image = attr(node, 'img.full-image', 'src') || node.getAttribute('data-image');
    return image ? {title, link, image: absolute(image), score} : null;
  }),

  'Jeja': linkedSource([
    linked('Główna', 'https://memy.jeja.pl/'),
    linked('Poczekalnia', 'https://memy.jeja.pl/poczekalnia.html'),
    linked('Filmy', 'https://memy.jeja.pl/nowe,21,filmy.html'),
  ], 'div.ob-left-box-images', '.pagination a.next-button', (node, absolute) => {
    const title = text(node, 'h2 a');
    const link = absolute(attr(node, 'h2 a', 'href'));
    const video = attr(node, '.ob-left-images video source', 'src');
    if (video) return {title, link, video: absolute(video), image: absolute(attr(node, '.ob-left-images video', 'poster'))};
    const image = attr(node, '.ob-left-images img', 'src');
    return image ? {title, link, image: absolute(image)} : null;
  }),

  // Same engine as Demotywatory; the fact is written on the picture.
  'Faktopedia': htmlSource([
    paged('Główna', 'https://faktopedia.pl/', 'https://faktopedia.pl/page/'),
    paged('Poczekalnia', 'https://faktopedia.pl/poczekalnia', 'https://faktopedia.pl/poczekalnia/page/'),
  ], 'div.pic[data-pic_id]', (node, absolute) => {
    const post = demotPost(node, absolute, 'img.pic', 'a.pic_wrapper');
    return post && {...post, title: text(node, 'h1.picture a')};
  }),

  // The waiting room is drawn by scripts in the browser, so only the main page.
  'Memy.pl': htmlSource([
    paged('Główna', 'https://memy.pl/', 'https://memy.pl/?page='),
  ], 'article', (node, absolute) => {
    const image = attr(node, 'figure img', 'src');
    if (!image) return null;
    return {title: text(node, 'h2 a'), link: absolute(attr(node, 'h2 a', 'href')), image: absolute(image)};
  }),

  // WordPress; pictures load lazily, the real address is in data-lazy-src.
  'Paczaizm': htmlSource([
    paged('Główna', 'https://paczaizm.pl/', 'https://paczaizm.pl/page/'),
  ], 'article[id^="post-"]', (node, absolute) => {
    const picture = node.querySelector('.centerpic img[data-lazy-src]');
    if (!picture) return null;
    const title = picture.getAttribute('alt') || '';
    return {title, link: absolute(attr(node, '.centerpic a', 'href')), image: absolute(picture.getAttribute('data-lazy-src'))};
  }),

  // Text sites: anonymous confessions and stories about rude people.
  'Anonimowe': htmlSource([
    paged('Główna', 'https://anonimowe.pl/', 'https://anonimowe.pl/'),
    paged('Poczekalnia', 'https://anonimowe.pl/poczekalnia', 'https://anonimowe.pl/poczekalnia/'),
  ], 'article.story.on-list', (node, absolute) => {
    const story = storyText(node.querySelector(':scope > section'));
    return story ? {title: text(node, 'h3 a'), link: absolute(attr(node, 'h3 a', 'href')), text: story, score: votes(text(node, '.points'))} : null;
  }),

  'Piekielni': htmlSource([
    paged('Główna', 'https://piekielni.pl/', 'https://piekielni.pl/page/'),
    paged('Poczekalnia', 'https://piekielni.pl/poczekalnia', 'https://piekielni.pl/poczekalnia/page/'),
  ], 'div.pic[id^="pic"]', (node, absolute) => {
    const body = node.querySelector('.pic_image.type_text');
    body?.querySelectorAll('p > span[style*="float"]').forEach((tag) => tag.remove()); // the story's tag
    const story = storyText(body);
    return story ? {title: text(node, 'h1.picture a'), link: absolute(attr(node, 'h1.picture a', 'href')), text: story,
      score: votes(text(node, '.value_plus'))} : null;
  }),

  // Imgflip: the "fun" stream. GIFs come as MP4 films; very tall picture series ("Show More") are skipped.
  'Imgflip': Object.assign(linkedSource([
    linked('Popularne', 'https://imgflip.com/m/fun'),
    linked('Najlepsze dnia', 'https://imgflip.com/m/fun?sort=top-1d'),
    linked('Najnowsze', 'https://imgflip.com/m/fun?sort=latest'),
  ], '.base-unit', 'a.pager-next', (node, absolute) => {
    if (node.querySelector('.base-img-has-more')) return null;
    const title = text(node, '.base-unit-title a');
    const link = absolute(attr(node, '.base-unit-title a', 'href'));
    const score = votes(text(node, '.base-view-count').match(/([\d,]+) upvote/)?.[1]);
    const video = attr(node, 'video source', 'src');
    if (video) return {title, link, video: absolute(video), image: absolute(attr(node, 'video', 'poster')), score};
    const image = attr(node, 'img.base-img', 'src') || attr(node, '.base-img', 'data-src');
    return image ? {title, link, image: absolute(image), score} : null;
  }), {mixList: 1}), // Mix takes the best of the day

  // Lemmy (an open Reddit-like network), through lemmy.world's public API: lemmyshitpost is its busiest meme
  // community (a couple of posts an hour), memes is quieter.
  // Only pictures kept by Lemmy itself (/pictrs/) are shown; the app can save and share only those.
  'Lemmy': {
    fresh: true,
    mixList: 1, // Mix takes the best of the day
    lists: [lemmy('Gorące', 'lemmyshitpost', 'Hot'), lemmy('Najlepsze dnia', 'lemmyshitpost', 'TopDay'), lemmy('Memes', 'memes', 'Hot')],
    parse(body, address) {
      const data = JSON.parse(body);
      const posts = data.posts.filter(({post}) => !post.nsfw && post.url && /^image\//.test(post.url_content_type || '')
        && new URL(post.url).pathname.startsWith('/pictrs/')).map(({post, counts}) => ({
        title: post.name,
        link: post.ap_id || 'https://lemmy.world/post/' + post.id,
        image: post.url,
        score: counts?.score || 0,
        time: Date.parse(post.published) || 0,
      }));
      const first = address.replace(/&page_cursor=.*$/, '');
      return {posts, more: Boolean(data.next_page), cursor: data.next_page ? first + '&page_cursor=' + data.next_page : ''};
    },
  },
};

const FAVORITES = '★';
const SETTINGS = '⚙';

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

const store = (key, value) => localStorage.setItem(key, JSON.stringify(value));

let favorites = load('favorites', []);
const hidden = new Set(load('hidden', []));
// Saved order first; sources added by an app update go to the end.
let order = [...new Set([...load('order', []).filter((name) => SOURCES[name]), ...Object.keys(SOURCES)])];
// Mix came in 1.15: it goes to the top of an order saved before it.
if (load('order', []).length && !load('order', []).includes('Mix')) order = ['Mix', ...order.filter((name) => name !== 'Mix')];
const chosenList = load('lists', {});
// true: separate pages with buttons; false: endless scrolling.
let paging = load('paging', false);

// Everything else the settings screen changes. New options get their default from here.
const DEFAULTS = {
  theme: 'auto', // auto (as Android's dark mode), light, dark, or a look of its own: comic (a light one), comicDark (a darker one)
  accent: 'green', // a key of ACCENTS
  autoUpdate: true, // asks GitHub for a new version once a day
  mixSites: ['9GAG', 'Demoty', 'Jbzd', 'Kwejk', 'Mistrzowie', 'Faktopedia', 'Imgflip', 'Lemmy'], // sites in the Mix list
  textSize: 1, // scale of all the text of the app: 0.9, 1, 1.15 or 1.3 (DESIGN.md)
  storySize: 1, // scale of the text of text posts (Anonimowe, Piekielni); pinching changes this one
  compact: false, // cards without gaps and frames
  seen: 'dim', // what happens to posts already seen: dim, hide, off
  autoplay: false, // films start muted when they come on screen
  words: '', // posts whose title or text has one of these words (comma separated) are not shown
  start: '', // the tab opened at start; '' is the last one used
  swipeRight: 'menu', // what a swipe to the right does: menu (side panel), favorite, share, save, off
  swipeLeft: 'favorite', // what a card swiped to the left does: favorite, share, save, off
  doubleTapZoom: true, // double tap on a picture opens it full screen
  pinchZoom: true, // two fingers on a picture open it full screen and zoom it at once
  pinchText: true, // two fingers on a text post make all text bigger or smaller
  pictures: true, // kinds of posts shown
  films: true,
  stories: true,
  loop: true, // films start again at the end
  keepSound: false, // the sound switch is remembered between starts (otherwise always off at start)
  saveData: true, // on mobile data: no autoplay, films are not fetched ahead
};
// The accents of DESIGN.md, shared by the apps; the key is stored, not the colour.
const ACCENTS = {
  green: 'Zielony', emerald: 'Szmaragdowy', teal: 'Morski', cyan: 'Turkusowy', azure: 'Błękitny', blue: 'Niebieski',
  indigo: 'Indygo', violet: 'Fioletowy', purple: 'Purpurowy', magenta: 'Fuksja', pink: 'Różowy', crimson: 'Malinowy',
  red: 'Czerwony', orange: 'Pomarańczowy', amber: 'Bursztynowy', yellow: 'Żółty', lime: 'Limonkowy', graphite: 'Grafitowy',
};
const knownAccent = (name) => Object.hasOwn(ACCENTS, name) ? name : 'green';
const TEXT_SIZES = [[0.9, 'Mała'], [1, 'Zwykła'], [1.15, 'Duża'], [1.3, 'Bardzo duża']];
// Looks with colours of their own, chosen under the themes in place of them, as in Tuneport.
const OWN_LOOKS = ['comic', 'comicDark'];

const storedOptions = load('options', {});
const options = {...DEFAULTS, ...storedOptions};
// 1.14 test builds had one size for both, changed by pinching text posts: it belongs to the text.
if (storedOptions.textSize && storedOptions.storySize === undefined) {
  options.storySize = storedOptions.textSize;
  options.textSize = 1;
}
// Options of 1.14 test builds, which were on/off switches.
if (options.swipeMenu === false) options.swipeRight = 'off';
if (options.swipeFavorite === false) options.swipeLeft = 'off';
delete options.swipeMenu;
delete options.swipeFavorite;
// Up to 1.16: a separate black theme and title sizes of their own. Black is now the dark theme, and the
// title size is the size of all the text, the nearest of the four.
if (options.theme === 'black') options.theme = 'dark';
// A 1.19 test build had the comic look as a box to tick; it is a look in place of the theme now.
if (options.comic) options.theme = 'comic';
delete options.comic;
if (!['auto', 'light', 'dark', ...OWN_LOOKS].includes(options.theme)) options.theme = 'auto';
options.accent = knownAccent(options.accent);
options.textSize = TEXT_SIZES.map(([size]) => size)
  .reduce((best, size) => Math.abs(size - Number(options.textSize)) < Math.abs(best - Number(options.textSize)) ? size : best, 1);

function setOption(name, value) {
  options[name] = value;
  store('options', options);
  applyOptions();
}

function applyOptions() {
  const night = window.App?.nightMode ? window.App.nightMode() : matchMedia('(prefers-color-scheme: dark)').matches;
  const comic = OWN_LOOKS.includes(options.theme); // the comic looks: on white paper or at night, in graphite
  const theme = options.theme === 'auto' ? (night ? 'dark' : 'light') : comic ? (options.theme === 'comicDark' ? 'dark' : 'light') : options.theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.accent = knownAccent(options.accent);
  document.documentElement.toggleAttribute('data-comic', comic);
  window.App?.bars?.(comic ? options.theme : theme);
  document.body.classList.toggle('compact', options.compact);
  document.body.classList.toggle('no-seen', options.seen !== 'dim');
  document.documentElement.style.setProperty('--text-scale', options.textSize);
  document.documentElement.style.setProperty('--story-scale', options.storySize);
}

// On mobile data with data saving on, films wait for a tap and are not fetched ahead.
const saving = () => options.saveData && !!window.App?.metered?.();

// Kinds of posts: text, film (or a page with a film), picture (galleries too).
const kindShown = (post) => post.text ? options.stories : post.video || post.film ? options.films : options.pictures;

// Posts taken out by the "hide post" swipe; they do not come back.
const removed = new Set(load('removed', []));

// Words of the filter, without case and diacritics; a post matching one is skipped.
const blockedWords = () => options.words.split(',').map((word) => plainText(word.trim())).filter(Boolean);
const plainText = (value) => value.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const siteName = document.getElementById('name');
const drawer = document.getElementById('drawer');
const sites = document.getElementById('sites');
const fixed = document.getElementById('fixed');
const topBar = document.getElementById('top');
const sub = document.getElementById('sub');
const main = document.getElementById('feeds');
const viewer = document.getElementById('viewer');
const feeds = {};
let current = null; // {name, key, feed?}

// Posts that were in the middle of the screen are remembered; they are drawn dimmed the next time.
const seenSet = new Set(load('seen', []));
let seenTimer = 0;
const watched = new IntersectionObserver((entries) => {
  for (const {target, isIntersecting} of entries) {
    if (isIntersecting && !seenSet.has(target.dataset.id)) {
      seenSet.add(target.dataset.id);
      seenTimer ||= setTimeout(() => {
        seenTimer = 0;
        store('seen', [...seenSet].slice(-4000));
      }, 1500);
    }
  }
}, {rootMargin: '-35% 0px -35% 0px'});

// Lists start at the top after the app starts; the place kept by versions up to 1.14 is dropped.
localStorage.removeItem('places');

// Lower case without diacritics, for searching.
const plain = plainText;

// Videos start only on a tap; one that scrolls away is paused.
const offScreen = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) entry.target.pause();
  }
});
// With autoplay on, a film that is mostly on screen starts by itself (with the shared sound setting).
const autoPlayer = new IntersectionObserver((entries) => {
  if (!options.autoplay || bigPlayer || saving()) return;
  for (const {target, intersectionRatio} of entries) {
    if (intersectionRatio >= 0.6 && target.paused) target.play().catch(() => {});
  }
}, {threshold: [0.6]});

// The sound switch is shared by all videos. It is always off when the app starts and is not remembered.
let muted = options.keepSound ? load('muted', true) : true;
document.addEventListener('play', (event) => {
  document.querySelectorAll('video').forEach((video) => { if (video !== event.target) video.pause(); });
}, true);

const nearEnd = new IntersectionObserver((entries) => {
  if (entries.some((entry) => entry.isIntersecting)) loadMore();
}, {rootMargin: '2500px'});

// A Tabler icon (assets/icons, MIT license).
const icon = (name) => element('span', {className: 'ti ti-' + name});
// A round button with only an icon; its name is for the screen reader.
const iconButton = (name, label, onclick, disabled = false, extra = '') => element('button',
  {className: ('icon ' + extra).trim(), title: label, ariaLabel: label, disabled, onclick}, icon(name));
const spinner = () => element('div', {className: 'spinner', role: 'status', ariaLabel: 'Wczytuję'});

function element(tag, properties, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

// Sites whose last page did not load; the side panel marks them.
const broken = new Set();
function markSite(name, works) {
  if (works === !broken.has(name)) return;
  if (works) broken.delete(name);
  else broken.add(name);
  drawTabs();
}

// One page of a site's list, parsed; it also notes whether the site works.
async function loadPage(name, address) {
  try {
    const result = SOURCES[name].parse(await download(address), address);
    markSite(name, true);
    return result;
  } catch (error) {
    markSite(name, false);
    throw error;
  }
}
const mixSites = () => options.mixSites.filter((name) => SOURCES[name] && !SOURCES[name].mix);

async function download(address) {
  const response = await fetch('/fetch?url=' + encodeURIComponent(address));
  const body = await response.text();
  if (!response.ok) throw new Error(body);
  return body;
}

const postId = (post) => post.link || post.video || post.image;

function setMuted(value) {
  muted = value;
  if (options.keepSound) store('muted', muted);
  document.querySelectorAll('video').forEach((video) => { video.muted = muted; });
  document.querySelectorAll('.sound').forEach((button) => button.classList.toggle('off', muted));
}

// Pictures and videos far from the screen are released and fetched again (from the cache) on return.
// The remembered aspect ratio keeps the card height, so the scroll position does not move.
function release(media) {
  const source = media.getAttribute('src');
  const width = media.naturalWidth || media.videoWidth;
  const height = media.naturalHeight || media.videoHeight;
  if (!source || !width) return;
  media.style.aspectRatio = width + ' / ' + height;
  media.dataset.src = source;
  media.removeAttribute('src');
  if (media.tagName === 'VIDEO') media.load();
}

function recycler(root) {
  return new IntersectionObserver((entries) => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) release(target);
      else if (target.dataset.src) {
        target.src = target.dataset.src;
        delete target.dataset.src;
      }
    }
  }, {root, rootMargin: '3000px 0px'});
}

const recyclePage = recycler(null);
const recycleViewer = recycler(viewer);

// Removes cards for good: no observer or decoder keeps holding them.
function drop(node) {
  if (node.matches?.('article')) watched.unobserve(node);
  for (const media of node.querySelectorAll('img, video')) {
    recyclePage.unobserve(media);
    recycleViewer.unobserve(media);
    offScreen.unobserve(media);
    if (media.tagName === 'VIDEO') {
      media.pause();
      autoPlayer.unobserve(media);
    }
    media.removeAttribute('src');
    if (media.tagName === 'VIDEO') media.load();
  }
  node.remove();
}

// Full screen is a fixed black layer in the page (the app hides the system bars), so it survives turning the phone.
let bigPlayer = null;
let anchor = null; // the card that was on screen and where, to come back to the same place
function setBig(player) {
  bigPlayer?.classList.remove('big');
  bigPlayer = player;
  player?.classList.add('big');
  document.body.classList.toggle('big', !!player);
  fetch('/fullscreen?on=' + (player ? 1 : 0)).catch(() => {});
  // The layout may differ now (the phone was turned), so the card is put back where it was, not the old pixel offset.
  if (!player && anchor) {
    const {card, top} = anchor;
    anchor = null;
    for (const delay of [0, 120, 300, 600, 1000]) setTimeout(() => window.scrollBy(0, card.getBoundingClientRect().top - top), delay);
  }
}

function videoElement(source, poster) {
  const video = element('video', {src: source, controls: true, muted, loop: options.loop, playsInline: true,
    preload: poster || saving() ? 'none' : 'metadata'});
  if (poster) video.poster = poster;
  video.addEventListener('play', () => { video.muted = muted; });
  video.setAttribute('controlsList', 'nofullscreen');
  offScreen.observe(video);
  autoPlayer.observe(video);
  const sound = element('button', {className: 'sound' + (muted ? ' off' : ''), title: 'Dźwięk'}, element('span', {className: 'ti'}));
  sound.onclick = () => setMuted(!muted);
  // The player's own mute control switches all videos too.
  video.addEventListener('volumechange', () => { if (video.muted !== muted) setMuted(video.muted); });
  const player = element('div', {className: 'player'}, video, sound);
  const full = element('button', {className: 'full', title: 'Pełny ekran'}, element('span', {className: 'ti'}));
  full.onclick = () => {
    if (bigPlayer) {
      history.back();
      return;
    }
    const card = player.closest('article');
    anchor = card && {card, top: card.getBoundingClientRect().top};
    history.pushState({big: true}, '');
    setBig(player);
  };
  player.append(full);
  return player;
}

// Sends the picture or film itself (or, for an embedded player, the link) through Android.
// Share sends the file itself (or the text with its link); save puts the picture or film in the gallery.
const saveButton = (post) => shareButton(post, 'save');

function shareButton(post, action = 'share') {
  const label = action === 'save' ? 'Zapisz' : 'Udostępnij';
  const button = element('button', {className: action + ' icon', title: label, ariaLabel: label},
    icon(action === 'save' ? 'download' : 'share'));
  button.onclick = async () => {
    button.disabled = true;
    try {
      let media = post.video || post.image;
      let query = media ? '' : 'text=' + encodeURIComponent(post.text.slice(0, 3000) + '\n\n' + post.link);
      if (post.film) {
        const page = parsePage(await download(post.link));
        media = resolve(attr(page, 'video source', 'src') || attr(page, 'video', 'src'), post.link);
        if (!media) query = 'text=' + encodeURIComponent(post.link);
      }
      if (action === 'save' && !media) throw new Error('brak pliku');
      const response = await fetch('/' + action + '?' + (action === 'share' && query ? query : 'url=' + encodeURIComponent(media)));
      const body = await response.text();
      if (!response.ok) throw new Error(body);
      console.log(action + ': ' + body);
      button.classList.remove('failed');
    } catch (error) {
      console.log('udostępnianie: błąd ' + error.message);
      button.classList.add('failed');
    }
    button.disabled = false;
  };
  return button;
}

// Two taps on the same picture within a short time.
function onDoubleTap(node, action) {
  let last = 0;
  node.addEventListener('click', () => {
    if (!options.doubleTapZoom) return;
    const now = Date.now();
    if (now - last < 320) {
      last = 0;
      action();
    } else {
      last = now;
    }
  });
}

// A picture in full screen: pinch or double tap to zoom, drag to move the zoomed picture.
const photo = element('div', {id: 'photo', hidden: true});
document.body.append(photo);
let zoom = null;

function paintZoom() {
  const {picture, scale} = zoom;
  // The zoomed picture may not leave a gap at the screen's edges.
  zoom.x = Math.min(0, Math.max(innerWidth * (1 - scale), zoom.x));
  zoom.y = Math.min(0, Math.max(innerHeight * (1 - scale), zoom.y));
  picture.style.transform = 'translate(' + zoom.x + 'px, ' + zoom.y + 'px) scale(' + scale + ')';
}

function zoomAt(scale, pointX, pointY, from = zoom) {
  const next = Math.min(6, Math.max(1, scale));
  zoom.x = pointX - (pointX - from.x) * next / from.scale;
  zoom.y = pointY - (pointY - from.y) * next / from.scale;
  zoom.scale = next;
  paintZoom();
}

function openPhoto(source) {
  const picture = element('img', {src: source, alt: ''});
  const close = iconButton('arrow-left', 'Wróć', () => history.back());
  photo.replaceChildren(picture, element('header', {}, close, element('span', {className: 'tools'}, saveButton({image: source}), shareButton({image: source}))));
  photo.hidden = false;
  zoom = {picture, scale: 1, x: 0, y: 0};
  paintZoom();
  history.pushState({photo: true}, '');
}

{
  let start = null;
  let lastTap = 0;
  const middle = (touches) => ({x: (touches[0].clientX + touches[1].clientX) / 2, y: (touches[0].clientY + touches[1].clientY) / 2});
  const spread = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  photo.addEventListener('touchstart', (event) => {
    if (event.target.closest('header')) return;
    const touches = event.touches;
    start = {...zoom, moved: false, touchX: touches[0].clientX, touchY: touches[0].clientY};
    if (touches.length === 2) Object.assign(start, {centre: middle(touches), distance: spread(touches)});
  }, {passive: true});
  photo.addEventListener('touchmove', (event) => {
    if (!start) return;
    event.preventDefault();
    const touches = event.touches;
    if (touches.length === 2 && start.distance) {
      const centre = middle(touches);
      start.ratio = spread(touches) / start.distance;
      const scale = start.scale * start.ratio;
      // Zoom around the first centre of the fingers, then follow the fingers as they move.
      zoomAt(scale, start.centre.x, start.centre.y, start);
      zoom.x += centre.x - start.centre.x;
      zoom.y += centre.y - start.centre.y;
      paintZoom();
      start.moved = true;
    } else if (touches.length === 1 && !start.distance) {
      const moveX = touches[0].clientX - start.touchX;
      const moveY = touches[0].clientY - start.touchY;
      if (Math.abs(moveX) + Math.abs(moveY) > 8) start.moved = true;
      zoom.x = start.x + moveX;
      zoom.y = start.y + moveY;
      paintZoom();
    }
  }, {passive: false});
  photo.addEventListener('touchend', (event) => {
    // Fingers closed on a picture that is back to its whole size: the viewer closes, back to the list.
    if (start?.distance && start.ratio < 0.85 && zoom.scale <= 1.01) {
      start = null;
      history.back();
      return;
    }
    if (!start || event.touches.length) return;
    const tap = !start.moved && !start.distance;
    if (tap && Date.now() - lastTap < 320) {
      lastTap = 0;
      if (zoom.scale > 1.05) Object.assign(zoom, {scale: 1, x: 0, y: 0});
      else zoomAt(2.5, start.touchX, start.touchY);
      paintZoom();
    } else if (tap) {
      lastTap = Date.now();
    }
    start = null;
  });
}

// Two fingers on a picture in a list or a gallery: it opens full screen and grows with the fingers
// in the same gesture; it then stays zoomed there, to be moved and zoomed further.
{
  let pinch = null;
  const middle = (touches) => ({x: (touches[0].clientX + touches[1].clientX) / 2, y: (touches[0].clientY + touches[1].clientY) / 2});
  const spread = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  document.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 2 || !options.pinchZoom || !photo.hidden) return;
    const picture = event.target.closest('article img, #viewer img');
    const source = picture?.currentSrc || picture?.src;
    if (!source) return;
    openPhoto(source);
    pinch = {centre: middle(event.touches), distance: spread(event.touches), base: {...zoom}};
  }, {passive: true});
  document.addEventListener('touchmove', (event) => {
    if (!pinch || event.touches.length !== 2) return;
    event.preventDefault();
    const centre = middle(event.touches);
    pinch.ratio = spread(event.touches) / pinch.distance;
    zoomAt(pinch.base.scale * pinch.ratio, pinch.centre.x, pinch.centre.y, pinch.base);
    zoom.x += centre.x - pinch.centre.x;
    zoom.y += centre.y - pinch.centre.y;
    paintZoom();
  }, {passive: false});
  const done = () => {
    // Fingers closed instead of opened: the picture was not wanted bigger, so back to the list.
    if (pinch?.ratio < 0.9 && zoom?.scale <= 1.01 && !photo.hidden) history.back();
    pinch = null;
  };
  document.addEventListener('touchend', (event) => { if (event.touches.length < 2) done(); });
  document.addEventListener('touchcancel', done);
}

function star(post) {
  const saved = () => favorites.some((item) => postId(item) === postId(post));
  // Turned on it shows the accent, not another shape (DESIGN.md).
  const button = element('button', {className: 'star icon', title: 'Ulubione', ariaLabel: 'Ulubione'}, icon('star'));
  const paint = () => {
    button.classList.toggle('on', saved());
    button.ariaPressed = String(saved());
  };
  button.onclick = () => {
    favorites = saved() ? favorites.filter((item) => postId(item) !== postId(post)) : [post, ...favorites];
    store('favorites', favorites);
    paint();
    if (saved() && OWN_LOOKS.includes(options.theme)) burst(button.closest('article'));
    return saved();
  };
  paint();
  return button;
}

// The comic look's joke: a post added to favorites goes off with a sound word.
const SOUNDS = ['BUM!', 'ŁUP!', 'BACH!', 'TRACH!', 'PAF!', 'WOW!', 'BZDYK!', 'CHLAST!'];
function burst(card) {
  if (!card) return;
  const word = element('div', {className: 'burst', ariaHidden: 'true'}, element('span', {textContent: SOUNDS[Math.floor(Math.random() * SOUNDS.length)]}));
  card.append(word);
  setTimeout(() => word.remove(), 900);
}

async function playFilm(post, poster, button) {
  button.textContent = 'Wczytuję…';
  try {
    const page = parsePage(await download(post.link));
    const source = attr(page, 'video source', 'src') || attr(page, 'video', 'src');
    if (!source) {
      // An embedded player (YouTube and the like): only the browser can show it.
      button.replaceWith(element('a', {className: 'button quiet', href: post.link}, icon('external-link'), 'Otwórz film w przeglądarce'));
      return;
    }
    const player = videoElement(resolve(source, post.link), post.image);
    poster.replaceWith(player);
    button.remove();
    player.querySelector('video').play().catch(() => {});
  } catch (error) {
    button.textContent = 'Nie udało się (' + error.message + '). Spróbuj ponownie';
  }
}

function show(post, track = true) {
  const head = element('header', {});
  const heading = element('h2', {});
  if (post.title) heading.append(element('a', {textContent: post.title, href: post.link || '#'}));
  head.append(heading);
  if (post.site) heading.prepend(element('small', {className: 'site', textContent: post.site}));
  // The title has the whole width; the buttons are under the post (DESIGN.md: icons that take the name's room go below it).
  const actions = element('footer', {className: 'actions'}, ...(post.text ? [] : [saveButton(post)]), shareButton(post), star(post));
  const card = element('article', {}, head);
  card.post = post;
  card.dataset.id = postId(post);
  card.dataset.title = plain((post.title || '') + ' ' + (post.text || ''));
  if (track) {
    if (seenSet.has(card.dataset.id)) card.classList.add('seen');
    watched.observe(card);
  }
  if (post.text) {
    card.append(element('p', {className: 'story', textContent: post.text}));
  } else if (post.video) {
    const player = videoElement(post.video, post.image);
    recyclePage.observe(player.firstChild);
    card.append(player);
  } else {
    const image = element('img', {src: post.image, loading: 'lazy', alt: ''});
    recyclePage.observe(image);
    card.append(image);
    if (!post.gallery && !post.film) onDoubleTap(image, () => openPhoto(post.image));
    if (post.gallery) image.onclick = () => openGallery(post);
    if (post.film) {
      const button = element('button', {className: 'button quiet'}, icon('player-play'), 'Odtwórz film');
      image.onclick = button.onclick = () => playFilm(post, image, button);
      card.append(button);
    }
  }
  if (post.gallery) {
    const count = typeof post.gallery === 'number' ? ' (' + post.gallery + ')' : '';
    card.append(element('button', {className: 'button quiet', textContent: 'Pokaż całą galerię' + count, onclick: () => openGallery(post)}));
  }
  card.append(actions);
  return card;
}

async function openGallery(post) {
  const status = element('div', {className: 'status'}, spinner());
  const close = iconButton('arrow-left', 'Wróć', () => history.back());
  const box = element('section', {}, status);
  main.querySelectorAll('video').forEach((video) => video.pause());
  viewer.replaceChildren(element('header', {}, close, element('h2', {textContent: post.title})), box);
  viewer.hidden = false;
  viewer.scrollTop = 0;
  history.pushState({gallery: true}, '');

  let address = post.link;
  let found = 0;
  const seenPages = new Set();
  try {
    while (address && !seenPages.has(address) && box.isConnected) {
      seenPages.add(address);
      const page = parsePage(await download(address));
      for (const slide of page.querySelectorAll('.rsSlideContent')) {
        const source = attr(slide, 'video source', 'src');
        const image = attr(slide, 'img.rsImg', 'src') || attr(slide, 'img', 'src');
        const caption = [...slide.querySelectorAll('h3, p')].map((node) => node.textContent.trim()).filter(Boolean).join('\n');
        if (!source && !image && !caption) continue;
        const item = element('article', {});
        if (source) item.append(videoElement(resolve(source, address), resolve(attr(slide, 'video', 'poster'), address)));
        else if (image) {
          const picture = element('img', {src: resolve(image, address), loading: 'lazy', alt: ''});
          onDoubleTap(picture, () => openPhoto(picture.src));
          item.append(picture);
        }
        item.querySelectorAll('img, video').forEach((media) => recycleViewer.observe(media));
        if (caption) item.append(element('p', {textContent: caption}));
        if (source || image) {
          const media = source ? {video: resolve(source, address)} : {image: resolve(image, address)};
          item.prepend(element('header', {}, element('h2', {textContent: caption ? '' : String(found + 1)}), saveButton(media), shareButton(media)));
        }
        box.insertBefore(item, status);
        found += 1;
      }
      address = resolve(attr(page, '.gall_next_page a', 'href'), address);
    }
    console.log('galeria: ' + found + ' ' + post.link);
    status.textContent = found ? 'Koniec galerii (' + found + ')' : 'Nie rozpoznałem tej galerii.';
  } catch (error) {
    console.log('galeria: błąd ' + error.message);
    status.textContent = 'Nie udało się wczytać (' + error.message + ').';
  }
  if (!found) status.append(element('br'), element('a', {className: 'button quiet', href: post.link}, icon('external-link'), 'Otwórz w przeglądarce'));
}

window.onpopstate = () => {
  if (!sheet.hidden) {
    sheet.hidden = true;
    const then = afterSheet;
    afterSheet = null;
    then?.();
    return;
  }
  if (!photo.hidden) {
    photo.hidden = true;
    photo.replaceChildren();
    return;
  }
  if (!drawer.hidden) {
    drawer.hidden = true;
    if (editingSites) doneEditing();
    return;
  }
  if (bigPlayer) {
    setBig(null);
    return;
  }
  if (!viewer.hidden) {
    viewer.hidden = true;
    [...viewer.children].forEach(drop);
    return;
  }
  // Back from favorites or settings goes to the site they were opened from.
  if (returnTo !== null) {
    const name = returnTo;
    returnTo = null;
    open(SOURCES[name] && !hidden.has(name) ? name : order.find((site) => !hidden.has(site)) || SETTINGS);
  }
};

// The site that favorites or settings were opened from. Not null means a history entry for them exists,
// so Android's "back" returns to that site instead of leaving the app.
let returnTo = null;
function openExtra(name, fromDrawer) {
  if (fromDrawer && returnTo === null) {
    drawer.hidden = true;
    history.replaceState({extra: true}, ''); // the drawer's entry becomes this one
  } else if (fromDrawer) {
    history.back(); // only the drawer's entry goes; its "back" closes the drawer
  } else if (returnTo === null) {
    history.pushState({extra: true}, '');
  }
  if (returnTo === null) returnTo = SOURCES[current?.name] ? current.name : '';
  open(name);
}

async function loadMore() {
  const feed = current?.feed;
  if (!feed || feed.busy || feed.failed || !feed.more || (feed.paging && feed.loaded)) return;
  const source = SOURCES[current.name];
  const name = current.key;
  feed.busy = true;
  feed.status.replaceChildren(spinner());
  try {
    const address = source.mix ? 'mix' : feed.list.url(feed.page, feed.cursors[feed.page]);
    const result = source.mix ? await source.load(feed) : await loadPage(current.name, address);
    const fresh = result.posts.filter((post) => !feed.seen.has(postId(post)));
    const words = blockedWords();
    let shown = 0;
    for (const post of fresh) {
      feed.seen.add(postId(post));
      if (options.seen === 'hide' && seenSet.has(postId(post))) continue;
      if (removed.has(postId(post)) || !kindShown(post)) continue;
      const content = plain((post.title || '') + ' ' + (post.text || ''));
      if (words.some((word) => content.includes(word))) continue;
      feed.box.insertBefore(show(post), feed.status);
      shown += 1;
    }
    console.log(name + ': ' + fresh.length + ' ' + address);
    feed.cursors[feed.page + 1] = result.cursor;
    feed.busy = false;
    if (feed.paging) {
      feed.loaded = true;
      feed.status.textContent = !fresh.length ? 'Nic tu nie ma' : shown ? '' : 'Na tej stronie wszystko już widziane albo odfiltrowane';
      drawPager(feed, result.more);
      return;
    }
    feed.page += 1;
    feed.more = result.more && fresh.length > 0;
    feed.status.textContent = feed.more ? '' : (feed.seen.size ? 'Koniec' : 'Nic tu nie ma');
    // Re-arm: the end may still be close after a short page.
    nearEnd.unobserve(feed.status);
    nearEnd.observe(feed.status);
  } catch (error) {
    console.log(name + ': błąd ' + error.message);
    feed.busy = false;
    feed.failed = true;
    // One sentence about what failed and a button to try again; a tap anywhere on it tries again too.
    feed.status.replaceChildren(element('div', {textContent: 'Nie udało się wczytać (' + error.message + ').'}),
      element('button', {className: 'button', textContent: 'Spróbuj ponownie'}));
  }
}

function drawPager(feed, hasNext) {
  const go = (page) => {
    if (feed.busy) return;
    feed.box.querySelectorAll('article').forEach(drop);
    feed.pager.replaceChildren();
    feed.seen.clear();
    Object.assign(feed, {page, loaded: false, failed: false});
    window.scrollTo(0, 0);
    loadMore();
  };
  feed.pager.replaceChildren(
    element('button', {className: 'button quiet', textContent: 'Wstecz', disabled: feed.page === 1, onclick: () => go(feed.page - 1)}),
    element('span', {textContent: 'Strona ' + feed.page}),
    element('button', {className: 'button quiet', textContent: 'Dalej', disabled: !hasNext, onclick: () => go(feed.page + 1)}));
}

function newFeed(list, key) {
  const status = element('div', {className: 'status'});
  const pager = element('div', {className: 'pager'});
  const feed = {box: element('section', {}, status, pager), status, pager, list, page: 1, cursors: [], more: true,
    paging: key.startsWith('Mix/') ? false : paging, loaded: false, seen: new Set(), scroll: 0, busy: false, failed: false};
  status.onclick = () => { feed.failed = false; loadMore(); };
  return feed;
}

// Drops loaded lists, so they are built again with the current settings.
function forgetFeeds() {
  for (const key of Object.keys(feeds)) {
    nearEnd.unobserve(feeds[key].status);
    drop(feeds[key].box);
    delete feeds[key];
  }
}

function favoritesBox() {
  const box = element('section', {});
  if (!favorites.length) {
    box.append(element('div', {className: 'status empty'}, icon('star'), 'Dotknij gwiazdki przy wpisie, żeby go tu zapisać.'));
    return box;
  }
  const cards = favorites.map((post) => show(post, false));
  const none = element('div', {className: 'status', textContent: 'Nic nie pasuje', hidden: true});
  const search = element('input', {type: 'search', placeholder: 'Szukaj w ulubionych…', ariaLabel: 'Szukaj w ulubionych'});
  search.oninput = () => {
    const query = plain(search.value.trim());
    cards.forEach((card) => { card.hidden = !card.dataset.title.includes(query); });
    none.hidden = cards.some((card) => !card.hidden);
  };
  box.append(element('div', {className: 'search'}, icon('search'), search), ...cards, none);
  return box;
}

// Sizes of the text of text posts; one set by pinching is shown as its percent.
function textSizes(current) {
  const sizes = [['0.9', 'Mały'], ['1', 'Zwykły'], ['1.15', 'Duży'], ['1.3', 'Bardzo duży'], ['1.6', 'Ogromny']];
  if (!sizes.some(([value]) => Number(value) === current)) {
    sizes.push([String(current), Math.round(current * 100) + '%']);
    sizes.sort((a, b) => a[0] - b[0]);
  }
  return sizes;
}

// What a swipe can do to a card.
const CARD_ACTIONS = [['favorite', 'Dodaj do ulubionych'], ['share', 'Udostępnij'], ['save', 'Zapisz w galerii'],
  ['hide', 'Ukryj wpis na zawsze'], ['off', 'Nic']];

const serwisy = (count) => count + (count === 1 ? ' serwis'
  : [2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100) ? ' serwisy' : ' serwisów');

// The accent picker of DESIGN.md: 18 circles, each in its own accent for the theme now on.
function accentPicker(current, change) {
  const box = element('div', {className: 'swatches'});
  for (const [name, label] of Object.entries(ACCENTS)) {
    const swatch = element('button', {className: 'swatch', title: label, ariaLabel: label, ariaPressed: String(name === knownAccent(current)),
      onclick: () => change(name)}, element('i'));
    swatch.dataset.accent = name;
    box.append(swatch);
  }
  return box;
}

// Settings laid out as DESIGN.md says (chapter 6): the shared sections first and last, the app's own between them.
// Each change is stored and works at once; the place on the screen stays.
function settingsBox() {
  const box = element('section', {className: 'settings'});
  const heading = (text) => element('h2', {textContent: text});
  const hint = (text) => element('p', {className: 'hint', textContent: text});
  const check = (label, value, change, more) => {
    const input = element('input', {type: 'checkbox', checked: value});
    input.onchange = () => change(input.checked);
    return element('label', {className: 'tile'}, input,
      element('span', {className: 'words'}, label, ...(more ? [element('small', {textContent: more})] : [])));
  };
  // A tile with the name and the value under it, opening a sheet.
  const opener = (label, value, onclick) => element('button', {className: 'tile', onclick},
    element('span', {className: 'words'}, label, element('small', {textContent: value})), icon('chevron-right'));
  const pick = (label, value, choices, change) => opener(label, choices.find(([key]) => key === value)?.[1] ?? value,
    () => choose(label, choices, value, (chosen) => {
      change(chosen);
      redraw();
    }));
  // What changed in each version; a tap asks GitHub at once.
  const updateTile = () => {
    const text = () => newVersions().length ? 'Jest wersja ' + newVersions()[0].version : load('update', null) ? 'Masz najnowszą wersję' : 'Lista zmian w kolejnych wersjach';
    const tile = opener('Co nowego i aktualizacja', text(), async () => {
      tile.querySelector('small').textContent = 'Sprawdzam…';
      await askForUpdates().catch(console.error);
      tile.querySelector('small').textContent = text();
      updateSheet();
    });
    return tile;
  };
  const chip = (label, onclick, symbol) => element('button', {className: 'chip', onclick}, icon(symbol), label);
  const choiceChip = (on, label, onclick, content) => element('button', {className: (content ? 'chip letter' : 'chip bare') + (on ? ' on' : ''),
    title: label, ariaLabel: label, ariaPressed: String(on), onclick}, content || icon(onclick.symbol));
  const option = (name, value, more) => (change) => {
    setOption(name, value ?? change);
    more?.();
  };

  // The sites in the panel and their order, in a sheet: the same editor as in the side panel.
  const sitesSheet = () => openSheet('Serwisy i kolejność',
    hint('Przeciągnij serwis za trzy kreski, żeby zmienić kolejność; krzyżyk go ukrywa, plus przywraca.'),
    siteEditor(() => {
      redraw();
      drawTabs();
    }));
  const mixSheet = () => openSheet('Mix',
    hint('Lista Mix zbiera najlepiej ocenione wpisy z ostatniej doby z zaznaczonych serwisów. Każdy wpis jest oceniany na tle swojego serwisu. Im więcej serwisów, tym dłużej się wczytuje.'),
    ...order.filter((name) => !SOURCES[name]?.mix).map((name) => check(name, options.mixSites.includes(name), (value) => {
      setOption('mixSites', value ? [...options.mixSites, name] : options.mixSites.filter((site) => site !== name));
      forgetFeeds();
      redraw();
    })));

  const redraw = () => {
    store('order', order);
    store('hidden', [...hidden]);
    const shown = order.filter((name) => !hidden.has(name));
    const words = element('textarea', {rows: 2, value: options.words, placeholder: 'np. polityka, piłka nożna', ariaLabel: 'Filtr słów'});
    words.onchange = () => {
      setOption('words', words.value);
      forgetFeeds();
    };
    const themes = [['auto', 'Jak w telefonie', 'device-mobile'], ['light', 'Jasny', 'sun'], ['dark', 'Ciemny', 'moon']];
    const again = () => {
      forgetFeeds();
      redraw();
    };
    box.replaceChildren(
      element('header', {className: 'head'}, iconButton('arrow-left', 'Wstecz', leaveSettings), element('h1', {textContent: 'Ustawienia'})),
      heading('Wygląd'),
      element('div', {className: 'chips'}, ...themes.map(([value, label, symbol]) => {
        const change = () => {
          setOption('theme', value);
          redraw();
        };
        change.symbol = symbol;
        return choiceChip(options.theme === value, label, change);
      })),
      // A look of its own: a tile with a tick under the themes; a second tap goes back to "as the phone".
      ...[['comic', 'Jak w komiksie', 'Kadry, dymki i BUM! przy ulubionych', 'message-circle'],
        ['comicDark', 'Komiks nocą', 'To samo, w ciemniejszych kolorach', 'moon']].map(([value, label, about, symbol]) =>
        element('button', {className: options.theme === value ? 'choice on' : 'choice', ariaPressed: String(options.theme === value), onclick: () => {
          setOption('theme', options.theme === value ? 'auto' : value);
          redraw();
        }}, icon(symbol), element('span', {}, label, element('small', {textContent: about})), ...(options.theme === value ? [icon('check')] : []))),
      // A look of its own has its own colours, so no accent to choose.
      ...(OWN_LOOKS.includes(options.theme) ? [] : [heading('Kolor akcentu'), accentPicker(options.accent, (name) => {
        setOption('accent', name);
        redraw();
      })]),
      heading('Wielkość tekstu'),
      element('div', {className: 'chips'}, ...TEXT_SIZES.map(([size, label]) => choiceChip(options.textSize === size, label, () => {
        setOption('textSize', size);
        redraw();
      }, element('span', {textContent: 'A'})))),

      heading('Serwisy'),
      opener('Serwisy i kolejność', shown.length + ' z ' + order.length, sitesSheet),
      opener('Mix', serwisy(mixSites().length), mixSheet),
      pick('Po uruchomieniu', options.start, [['', 'Ostatnio otwarty'], ...shown.map((name) => [name, name])], option('start')),
      check('Strony zamiast przewijania bez końca', paging, (value) => {
        paging = value;
        store('paging', paging);
        forgetFeeds();
      }),

      heading('Wpisy'),
      check('Obrazki i galerie', options.pictures, option('pictures', undefined, forgetFeeds)),
      check('Filmy', options.films, option('films', undefined, forgetFeeds)),
      check('Teksty', options.stories, option('stories', undefined, forgetFeeds), 'Anonimowe, Piekielni'),
      check('Kompaktowe karty', options.compact, option('compact'), 'Bez odstępów i zaokrągleń'),
      pick('Już widziane', options.seen, [['dim', 'Przyciemnij tytuł'], ['hide', 'Ukryj'], ['off', 'Bez zmian']],
        option('seen', undefined, forgetFeeds)),
      pick('Rozmiar tekstu wpisów', String(options.storySize), textSizes(options.storySize),
        (value) => setOption('storySize', Number(value))),

      heading('Filtr słów'),
      hint('Wpisy, których tytuł lub tekst zawiera któreś z tych słów, nie będą pokazywane. Oddziel je przecinkami; wielkość liter i polskie znaki nie mają znaczenia.'),
      words,

      heading('Filmy'),
      check('Odtwarzaj same, gdy są na ekranie', options.autoplay, option('autoplay')),
      check('Zapętlaj filmy', options.loop, option('loop')),
      check('Pamiętaj włączony dźwięk', options.keepSound, option('keepSound', undefined, () => store('muted', muted)),
        'Bez tego po uruchomieniu dźwięk jest zawsze wyłączony'),
      check('Oszczędzaj dane komórkowe', options.saveData, option('saveData'), 'Na danych komórkowych filmy tylko po dotknięciu'),

      heading('Gesty'),
      pick('Przesunięcie w prawo', options.swipeRight, [['menu', 'Panel z serwisami'], ...CARD_ACTIONS], option('swipeRight')),
      pick('Przesunięcie w lewo', options.swipeLeft, CARD_ACTIONS, option('swipeLeft')),
      check('Podwójne dotknięcie powiększa obrazek', options.doubleTapZoom, option('doubleTapZoom')),
      check('Rozsuwanie palcami powiększa obrazek', options.pinchZoom, option('pinchZoom')),
      check('Rozsuwanie palcami zmienia rozmiar tekstu wpisów', options.pinchText, option('pinchText')),

      heading('Historia'),
      element('div', {className: 'chips'},
        chip('Wyczyść obejrzane (' + seenSet.size + ')', () => confirmSheet('Wyczyścić historię obejrzanych?',
          'Wszystkie wpisy znów będą wyglądać na nowe.', 'Wyczyść', () => {
            seenSet.clear();
            store('seen', []);
            again();
            say('Historia obejrzanych wyczyszczona');
          }), 'trash'),
        chip('Przywróć ukryte (' + removed.size + ')', () => {
          removed.clear();
          store('removed', []);
          again();
          say('Ukryte wpisy wrócą na listy');
        }, 'arrow-back-up')),

      heading('Kopia zapasowa'),
      hint('Ulubione i wszystkie ustawienia w jednym pliku w Pobranych – na nowy telefon albo po ponownej instalacji.'),
      element('div', {className: 'chips'},
        chip('Zapisz', saveBackup, 'download'),
        chip('Wczytaj', () => {
          ownTrip = Date.now(); // the file picker is a trip out of the app
          window.App?.pick();
        }, 'upload')),

      heading('O aplikacji'),
      element('p', {textContent: 'Memiarnia ' + (window.App?.version() || '?')}),
      hint('Lekki czytnik serwisów z memami, bez reklam i śledzenia. Wpisy pochodzą z serwisów i należą do ich autorów.'),
      ...(window.App?.update ? [updateTile(), check('Sprawdzaj nowe wersje', options.autoUpdate, option('autoUpdate'), 'Raz na dobę pyta GitHuba, nic o Tobie nie wysyła')] : []),
      element('div', {className: 'chips'},
        element('a', {className: 'chip', href: 'https://github.com/notoco/memiarnia'}, icon('external-link'), 'Strona projektu'),
        chip('Źródła i linki', linksSheet, 'link')),
      // At the very bottom (DESIGN.md, chapter 6): a link that always downloads the latest APK (each release has memiarnia.apk), not the file itself.
      element('button', {className: 'tile', onclick: () => fetch('/share?text=' + encodeURIComponent(
        'Memiarnia – lekki czytnik serwisów z memami na Androida, bez reklam i śledzenia\nhttps://github.com/notoco/memiarnia/releases/latest/download/memiarnia.apk'))},
        element('span', {className: 'words'}, 'Udostępnij aplikację', element('small', {textContent: 'Wysyła link do pliku APK z najnowszą wersją'})), icon('share')));
  };
  redraw();
  return box;
}

// The arrow of the settings: back to the site they were opened from.
function leaveSettings() {
  if (returnTo !== null) history.back();
  else open(order.find((name) => SOURCES[name] && !hidden.has(name)) || FAVORITES);
}

// "Źródła i linki" (DESIGN.md, chapter 6): the sites first, then the icons, GitHub last; the same list is in README.md.
const LINKS = [
  ['9GAG', 'Memy z całego świata', 'https://9gag.com/'],
  ['Demotywatory', 'Plakaty z podpisem', 'https://demotywatory.pl/'],
  ['Joe Monster', 'Obrazki i filmy', 'https://joemonster.org/'],
  ['Wiocha', 'Memy', 'https://wiocha.pl/'],
  ['Mistrzowie', 'Obrazki z podpisem', 'https://mistrzowie.org/'],
  ['Chamsko', 'Śmieszne obrazki', 'https://chamsko.pl/'],
  ['Jbzd', 'Memy', 'https://jbzd.com.pl/'],
  ['Kwejk', 'Memy', 'https://kwejk.pl/'],
  ['Jeja', 'Memy i filmy', 'https://memy.jeja.pl/'],
  ['Faktopedia', 'Ciekawostki', 'https://faktopedia.pl/'],
  ['Memy.pl', 'Memy', 'https://memy.pl/'],
  ['Paczaizm', 'Memy', 'https://paczaizm.pl/'],
  ['Anonimowe', 'Historie tekstowe', 'https://anonimowe.pl/'],
  ['Piekielni', 'Historie tekstowe', 'https://piekielni.pl/'],
  ['Imgflip', 'Memy po angielsku', 'https://imgflip.com/'],
  ['Lemmy', 'Memy z otwartej sieci (lemmy.world)', 'https://lemmy.world/'],
  ['Tabler Icons', 'Ikony (licencja MIT)', 'https://tabler.io/icons'],
  ['GitHub', 'Kod źródłowy, wydania i sprawdzanie aktualizacji', 'https://github.com/notoco/memiarnia'],
];

function linksSheet() {
  openSheet('Źródła i linki', ...LINKS.map(([name, about, href]) => element('a', {className: 'tile', href},
    element('span', {className: 'words'}, name, element('small', {textContent: about})), icon('link'))));
}

// New versions, as in Tuneport: GitHub is asked once a day, and one tap downloads and installs the new one (Updates.java).
const RELEASES = 'https://api.github.com/repos/notoco/memiarnia/releases?per_page=10';
let updateNews = null; // shows in the open sheet how the download goes

function newerThan(one, other) {
  const [a, b] = [one, other].map((text) => String(text).split('.').map(Number));
  const at = [0, 1, 2].find((index) => (a[index] || 0) !== (b[index] || 0));
  return at !== undefined && (a[at] || 0) > (b[at] || 0);
}

const newVersions = () => (load('update', null)?.list || []).filter(({version, url}) => url && newerThan(version, window.App?.version() || '999'));

async function askForUpdates() {
  const all = JSON.parse(await download(RELEASES));
  store('update', {at: Date.now(), list: all.filter((release) => !release.draft && !release.prerelease).map((release) => {
    const file = release.assets.find(({name}) => name.endsWith('.apk'));
    return {version: release.tag_name.replace(/^v/, ''), notes: release.body || '', url: file?.browser_download_url, size: file?.size};
  })});
}

// The notes of a release are the lines of CHANGELOG.md: "- " opens a point, an indented line goes on with it.
function notesOf({notes}) {
  const points = [];
  for (const line of notes.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (/^\s+\S/.test(line) && points.length && !/^\s*[-*]\s/.test(line)) points[points.length - 1] += ' ' + line.trim();
    else points.push(line.replace(/^\s*[-*]\s+/, ''));
  }
  return element('ul', {className: 'notes'}, ...points.map((point) => element('li', {textContent: point.replace(/[;,]$/, '')})));
}

function updateSheet() {
  const fresh = newVersions();
  const list = fresh.length ? fresh : (load('update', null)?.list || []).slice(0, 5);
  const told = element('p', {className: 'hint', role: 'status', textContent: 'Memiarnia się zamknie. Potem otwórz ją jeszcze raz.'});
  const content = [];
  if (fresh.length) {
    const size = fresh[0].size ? ' (' + (fresh[0].size / 1e6).toLocaleString('pl-PL', {maximumFractionDigits: 1}) + ' MB)' : '';
    const start = element('button', {className: 'button', textContent: 'Aktualizuj' + size, onclick: () => {
      start.disabled = true;
      told.textContent = 'Pobieram…';
      updateNews = (news) => {
        const percent = Number(news);
        told.textContent = news === 'ask' ? 'Android pyta o zgodę.' : news === 'stopped' ? 'Przerwane, zostaje obecna wersja.'
          : news === 'failed' ? 'Nie udało się. Zostaje obecna wersja.'
          : percent < 100 ? 'Pobieram… ' + percent + '%' : 'Instaluję. Ochrona Google Play może zapytać o zgodę. Gdy Memiarnia się zamknie, otwórz ją jeszcze raz.';
        start.disabled = !['stopped', 'failed'].includes(news);
      };
      window.App.update(fresh[0].url);
    }});
    content.push(element('div', {className: 'updating'}, start, told));
  }
  if (list.length) list.forEach((release) => content.push(...(fresh.length === 1 ? [] : [element('h3', {textContent: release.version})]), notesOf(release)));
  else content.push(element('p', {className: 'hint', textContent: 'Nie udało się zapytać GitHuba. Spróbuj, gdy będzie sieć.'}));
  openSheet(fresh.length ? 'Jest wersja ' + fresh[0].version : 'Co nowego', ...content);
}

window.updateTold = (news) => updateNews?.(news);

// A notice at the bottom with one thing to do, as in Tuneport: it goes away by itself after 6 s.
function updateBar(text, label, action) {
  document.getElementById('update')?.remove();
  const bar = element('div', {id: 'update', role: 'status'}, element('span', {textContent: text}));
  bar.append(element('button', {textContent: label, onclick: () => {
    bar.remove();
    action();
  }}));
  document.body.append(bar);
  setTimeout(() => bar.remove(), 6000);
}

async function watchUpdates() {
  const version = window.App?.version();
  if (!version) return;
  const before = load('version', '');
  if (before !== version) store('version', version);
  const asked = options.autoUpdate && Date.now() - (load('update', null)?.at || 0) > 86400000;
  if (asked) await askForUpdates();
  if (asked && newVersions().length) updateBar('Jest wersja ' + newVersions()[0].version, 'Zobacz', updateSheet);
  else if (before && newerThan(version, before)) updateBar('Memiarnia ma już wersję ' + version, 'Co nowego', updateSheet);
}

const LABELS = {[FAVORITES]: 'Ulubione', [SETTINGS]: 'Ustawienia'};

// A copy of favorites and settings in a file (Downloads), to move them to another phone or a new install.
function saveBackup() {
  window.App?.save(JSON.stringify({app: 'memiarnia', version: 1, favorites, order, hidden: [...hidden], lists: chosenList, paging, options}));
}

// Called by the app with the chosen file's text. Favorites are added to the ones here, settings replaced.
function restoreBackup(body) {
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    data = null;
  }
  if (data?.app !== 'memiarnia' || !Array.isArray(data.favorites)) {
    alertLine('To nie jest plik z kopią Memiarni.');
    return;
  }
  const known = new Set(favorites.map(postId));
  const added = data.favorites.filter((post) => post && !known.has(postId(post)));
  store('favorites', [...favorites, ...added]);
  if (Array.isArray(data.order)) store('order', data.order);
  if (Array.isArray(data.hidden)) store('hidden', data.hidden);
  if (data.lists && typeof data.lists === 'object') store('lists', data.lists);
  if (typeof data.paging === 'boolean') store('paging', data.paging);
  if (data.options && typeof data.options === 'object') store('options', data.options);
  sessionStorage.setItem('restored', String(added.length));
  location.reload();
}

// A message instead of a browser dialog; it stays a little longer than a short one.
function alertLine(text) {
  say(text, 4000);
}

// Drags `row` by `grip` within its list; the other rows make room as the finger passes their middle.
// The touches stop here, so neither the swipes of the app nor the panel's own swipe see them.
function dragBy(grip, row, done) {
  let drag = null;
  const place = (y) => {
    const naturalTop = row.getBoundingClientRect().top - drag.shift;
    drag.shift = y - drag.grab - naturalTop;
    row.style.transform = 'translateY(' + drag.shift + 'px)';
  };
  const end = (event) => {
    if (!drag) return;
    event.stopPropagation();
    row.classList.remove('dragging');
    row.style.transform = '';
    drag = null;
    done();
  };
  grip.addEventListener('touchstart', (event) => {
    event.stopPropagation();
    const y = event.touches[0].clientY;
    drag = {grab: y - row.getBoundingClientRect().top, shift: 0, scroller: row.closest('#sites, #sheet .menu')};
    row.classList.add('dragging');
  }, {passive: true});
  grip.addEventListener('touchmove', (event) => {
    if (!drag) return;
    event.stopPropagation();
    event.preventDefault();
    const y = event.touches[0].clientY;
    // Near the top or the bottom of a list longer than the screen, the list scrolls along.
    const area = drag.scroller?.getBoundingClientRect();
    if (area && y < area.top + 56) drag.scroller.scrollTop -= 10;
    else if (area && y > area.bottom - 56) drag.scroller.scrollTop += 10;
    const middle = (node) => node.getBoundingClientRect().top + node.offsetHeight / 2;
    let next = row.nextElementSibling;
    while (next?.dataset.name && y > middle(next)) {
      next.after(row);
      next = row.nextElementSibling;
    }
    let previous = row.previousElementSibling;
    while (previous?.dataset.name && y < middle(previous)) {
      previous.before(row);
      previous = row.previousElementSibling;
    }
    place(y);
  }, {passive: false});
  grip.addEventListener('touchend', end);
  grip.addEventListener('touchcancel', end);
}

// The sites to show and their order: a row is dragged by its three lines and hidden with its cross; hidden sites
// wait under "Ukryte" with a plus. In the side panel (after holding a finger on a site) and in the settings.
function siteEditor(changed) {
  const box = element('div', {className: 'editor'});
  const save = () => {
    store('order', order);
    store('hidden', [...hidden]);
    changed?.();
  };
  const draw = () => {
    const shown = order.filter((name) => !hidden.has(name));
    const rows = shown.map((name) => {
      const grip = element('span', {className: 'grip', title: 'Przeciągnij', ariaLabel: 'Przeciągnij, żeby zmienić kolejność'}, icon('menu'));
      const row = element('div', {className: 'order'}, grip, element('span', {className: 'words', textContent: name}),
        iconButton('x', 'Ukryj ' + name, () => {
          hidden.add(name);
          save();
          draw();
        }, shown.length === 1));
      row.dataset.name = name;
      dragBy(grip, row, () => {
        const names = [...box.querySelectorAll('.order[data-name]')].map((node) => node.dataset.name);
        order = [...names, ...order.filter((site) => !names.includes(site))];
        save();
      });
      return row;
    });
    const off = order.filter((name) => hidden.has(name)).map((name) => element('div', {className: 'order off'},
      element('span', {className: 'words', textContent: name}),
      iconButton('plus', 'Pokaż ' + name, () => {
        hidden.delete(name);
        save();
        draw();
      })));
    box.replaceChildren(...rows, ...(off.length ? [element('p', {className: 'hint', textContent: 'Ukryte'}), ...off] : []));
  };
  draw();
  return box;
}

// Holding a finger on a site in the side panel turns it into the editor; "Gotowe" or closing the panel ends it.
let editingSites = false;
function editSites() {
  editingSites = true;
  sites.replaceChildren(element('div', {className: 'edit-head'}, element('h2', {textContent: 'Ułóż serwisy'}),
    element('button', {className: 'button quiet', textContent: 'Gotowe', onclick: doneEditing})), siteEditor());
}
function doneEditing() {
  editingSites = false;
  drawTabs();
}
{
  let timer = 0;
  let start = null;
  let held = false;
  sites.addEventListener('touchstart', (event) => {
    held = false;
    if (editingSites || !event.target.closest('#sites > button')) return;
    start = {x: event.touches[0].clientX, y: event.touches[0].clientY};
    timer = setTimeout(() => {
      held = true;
      navigator.vibrate?.(20);
      editSites();
    }, 550);
  }, {passive: true});
  sites.addEventListener('touchmove', (event) => {
    if (start && Math.hypot(event.touches[0].clientX - start.x, event.touches[0].clientY - start.y) > 10) clearTimeout(timer);
  }, {passive: true});
  sites.addEventListener('touchend', () => clearTimeout(timer));
  sites.addEventListener('touchcancel', () => clearTimeout(timer));
  // The finger lifted after holding does not open the site.
  sites.addEventListener('click', (event) => {
    if (!held) return;
    held = false;
    event.stopPropagation();
    event.preventDefault();
  }, true);
}

function drawTabs() {
  // The side panel closes through history, so "back" closes it as well.
  const tab = (name) => element('button', {textContent: name, title: broken.has(name) ? 'Ostatnio nie udało się wczytać' : '',
    className: (name === current?.name ? 'on' : '') + (broken.has(name) ? ' down' : ''), onclick: () => {
    if (!SOURCES[name]) {
      openExtra(name, true);
      return;
    }
    // From favorites or settings their history entry goes too, together with the drawer's.
    if (returnTo !== null) {
      returnTo = null;
      history.go(-2);
    } else {
      history.back();
    }
    open(name);
  }});
  // Settings are in the top bar now, not at the bottom of the panel.
  if (!editingSites) {
    sites.replaceChildren(...order.filter((name) => !hidden.has(name)).map(tab),
      element('p', {className: 'hint', textContent: 'Przytrzymaj serwis, żeby zmienić kolejność albo go ukryć.'}));
  }
  siteName.textContent = LABELS[current?.name] || current?.name || '';
  // Opening the list that is already open reloads it from the first page, at the top.
  // The gear of the settings is always the last on the right, in each of the apps (DESIGN.md).
  fixed.replaceChildren(
    iconButton('star', LABELS[FAVORITES], () => openExtra(FAVORITES), false, current?.name === FAVORITES ? 'on' : ''),
    iconButton('refresh', 'Odśwież', () => open(current.name), !current?.feed),
    iconButton('settings', LABELS[SETTINGS], () => openExtra(SETTINGS)));
}

document.getElementById('menu').onclick = () => openDrawer();
// A tap on the site's name goes back to the top of the list.
siteName.onclick = () => window.scrollTo({top: 0, behavior: 'smooth'});
drawer.onclick = (event) => { if (event.target === drawer) history.back(); };

// Coming back to the app after it was minimized starts again from the top of a freshly loaded list,
// as after starting it. Lists switched within the app keep their places. Trips out of the app that the
// app itself started (sharing, a link opened in the browser) do not count: the place stays.
let ownTrip = 0;
document.addEventListener('click', (event) => {
  if (event.target.closest('a[href^="http"], button.share, [data-trip]')) ownTrip = Date.now();
}, true);
let hiddenSince = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hiddenSince = Date.now();
    return;
  }
  const ours = ownTrip && hiddenSince - ownTrip < 5000;
  ownTrip = 0;
  if (!hiddenSince || ours) return;
  hiddenSince = 0;
  location.replace(location.pathname);
});

// The bar slides away while scrolling down and returns on the way up.
let lastScroll = 0;
let waiting = false;
window.addEventListener('scroll', () => {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => {
    const now = window.scrollY;
    if (now < 120 || now < lastScroll - 6) topBar.classList.remove('away');
    else if (now > lastScroll + 6) topBar.classList.add('away');
    lastScroll = now;
    waiting = false;
  });
}, {passive: true});

// Shows a tab (and one of its lists). Opening what is already open reloads it.
function open(name, listIndex) {
  const source = SOURCES[name];
  const index = source ? (listIndex ?? chosenList[name] ?? 0) % source.lists.length : 0;
  const key = source ? name + '/' + source.lists[index].label : name;
  const again = current?.key === key;
  if (current?.feed) current.feed.scroll = window.scrollY;
  for (const box of main.children) {
    box.hidden = true;
    box.querySelectorAll('video').forEach((video) => video.pause());
  }
  if (again && feeds[key]) {
    nearEnd.unobserve(feeds[key].status);
    drop(feeds[key].box);
    delete feeds[key];
  }
  let box;
  current = {name, key};
  if (source) {
    chosenList[name] = index;
    store('lists', chosenList);
    store('tab', name);
    if (!feeds[key]) {
      feeds[key] = newFeed(source.lists[index], key);
      main.append(feeds[key].box);
      nearEnd.observe(feeds[key].status);
    }
    current.feed = feeds[key];
    box = feeds[key].box;
  } else {
    main.querySelectorAll('.extra').forEach(drop);
    box = name === FAVORITES ? favoritesBox() : settingsBox();
    box.classList.add('extra');
    main.append(box);
  }
  box.hidden = false;
  document.body.classList.toggle('in-settings', name === SETTINGS);
  sub.replaceChildren(...(source?.lists.length > 1 ? source.lists.map((list, position) => element('button', {
    textContent: list.label, className: position === index ? 'chip on' : 'chip', onclick: () => open(name, position)})) : []));
  window.scrollTo(0, current.feed?.scroll || 0);
  topBar.classList.remove('away');
  drawTabs();
  loadMore();
}

// A short message at the bottom of the screen.
const toast = element('div', {id: 'toast', hidden: true});
document.body.append(toast);
let toastTimer = 0;
function say(text, time = 1600) {
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, time);
}

// Holding a finger on a post opens a menu with everything that can be done with it.
const sheet = element('div', {id: 'sheet', hidden: true});
document.body.append(sheet);
sheet.onclick = (event) => { if (event.target === sheet) closeSheet(); };
let afterSheet = null;

// A sheet from the bottom with a title and a cross; Android's "back" closes it too.
function openSheet(title, ...content) {
  sheet.replaceChildren(element('div', {className: 'menu'},
    element('div', {className: 'top'}, element('h2', {textContent: title}), iconButton('x', 'Zamknij', () => closeSheet())), ...content));
  if (sheet.hidden) {
    sheet.hidden = false;
    history.pushState({sheet: true}, '');
  }
}

// Closes the sheet, then does `then` once its history entry is gone.
function closeSheet(then) {
  if (sheet.hidden) {
    then?.();
    return;
  }
  afterSheet = then || null;
  history.back();
}

// Choosing one of several: tiles, the present one on the soft accent with a tick.
function choose(title, choices, current, onchoose) {
  openSheet(title, ...choices.map(([value, label]) => element('button', {className: value === current ? 'choice on' : 'choice',
    onclick: () => closeSheet(() => onchoose(value))}, element('span', {textContent: label}), ...(value === current ? [icon('check')] : []))));
}

// A question before something is deleted: a sheet with one main button.
function confirmSheet(question, text, label, action) {
  openSheet(question, element('p', {textContent: text}),
    element('button', {className: 'button', onclick: () => closeSheet(action)}, icon('check'), label));
}

function postMenu(card) {
  const post = card.post;
  const close = () => { if (!sheet.hidden) history.back(); };
  const item = (symbol, label, action, trip) => {
    const button = element('button', {className: 'choice'}, icon(symbol), element('span', {textContent: label}));
    if (trip) button.dataset.trip = '1';
    button.onclick = () => {
      close();
      action();
    };
    return button;
  };
  const button = (kind) => card.querySelector(':scope > .actions .' + kind);
  const items = [];
  if (button('star')) {
    const on = button('star').classList.contains('on');
    items.push(item('star', on ? 'Usuń z ulubionych' : 'Dodaj do ulubionych',
      () => say(button('star').onclick() ? '★ Dodano do ulubionych' : 'Usunięto z ulubionych')));
  }
  if (button('share')) items.push(item('share', post.text ? 'Udostępnij tekst' : 'Udostępnij obrazek lub film', () => button('share').onclick(), true));
  if (button('save')) items.push(item('download', 'Zapisz w galerii', () => button('save').onclick()));
  if (post.link) {
    items.push(item('link', 'Udostępnij link', () => fetch('/share?text=' + encodeURIComponent((post.title ? post.title + '\n' : '') + post.link)), true));
    items.push(item('copy', 'Kopiuj link', () => {
      window.App?.copy(post.link);
      say('Skopiowano link');
    }));
    const browser = element('a', {className: 'choice', href: post.link}, icon('external-link'), element('span', {textContent: 'Otwórz w przeglądarce'}));
    browser.addEventListener('click', () => setTimeout(close, 0));
    items.push(browser);
  }
  if (post.text) {
    items.push(item('copy', 'Kopiuj tekst', () => {
      window.App?.copy(post.text);
      say('Skopiowano tekst');
    }));
  }
  if (cardButton(card, 'hide')) items.push(item('eye-off', 'Ukryj wpis na zawsze', () => removePost(card)));
  openSheet((post.site ? post.site + ': ' : '') + (post.title || 'Wpis'), ...items);
}
{
  let timer = 0;
  let start = null;
  let fired = false;
  document.addEventListener('touchstart', (event) => {
    clearTimeout(timer);
    fired = false;
    start = null;
    const card = event.target.closest('article');
    if (!card?.post || event.touches.length !== 1 || event.target.closest('button, input, a.button')) return;
    start = {x: event.touches[0].clientX, y: event.touches[0].clientY};
    timer = setTimeout(() => {
      fired = true;
      postMenu(card);
    }, 550);
  }, {passive: true});
  document.addEventListener('touchmove', (event) => {
    if (start && Math.hypot(event.touches[0].clientX - start.x, event.touches[0].clientY - start.y) > 10) clearTimeout(timer);
  }, {passive: true});
  document.addEventListener('touchend', (event) => {
    clearTimeout(timer);
    if (fired) event.preventDefault(); // no click after the menu opened
    fired = false;
  }, {passive: false});
  document.addEventListener('touchcancel', () => clearTimeout(timer));
  document.addEventListener('contextmenu', (event) => { if (event.target.closest('article')) event.preventDefault(); });
}

function openDrawer() {
  if (!drawer.hidden) return;
  drawer.hidden = false;
  history.pushState({drawer: true}, '');
  sites.querySelector('.on')?.scrollIntoView({block: 'nearest'});
}

// The card's own button for what a swipe does (favorite, share, save), if the card has one.
const cardButton = (card, kind) => kind === 'hide' ? card.dataset.id && !card.closest('.extra') && card
  : ['favorite', 'share', 'save'].includes(kind) && card.querySelector(':scope > .actions .' + (kind === 'favorite' ? 'star' : kind));

// Takes the post out of the list for good (it is skipped when the list is loaded again).
function removePost(card) {
  removed.add(card.dataset.id);
  store('removed', [...removed].slice(-3000));
  card.style.transition = 'transform 0.25s, opacity 0.25s';
  card.style.transform = 'translateX(-100%)';
  card.style.opacity = '0';
  setTimeout(() => drop(card), 260);
  say('Wpis ukryty');
}

// Sideways swipes: to the right opens the side panel, a card swiped to the left goes to favorites (or out).
// The panel opens from a swipe that starts in the left half, right from the edge (the app keeps Android's
// "back" gesture off the middle of the left edge); card swipes start away from the edges.
// A swipe must be clearly sideways, so scrolling stays as it was.
{
  const EDGE = 28;
  const DISTANCE = 70;
  let swipe = null;
  document.addEventListener('touchstart', (event) => {
    swipe = null;
    const touch = event.touches[0];
    if (event.touches.length !== 1 || !drawer.hidden || !viewer.hidden || !photo.hidden || bigPlayer) return;
    if (touch.clientX > innerWidth - EDGE) return;
    if (event.target.closest('input, textarea, select, #top')) return;
    // A film's control bar (seeking) at its bottom keeps its own sideways drag.
    const player = event.target.closest('.player');
    if (player && touch.clientY > player.getBoundingClientRect().bottom - 64) return;
    // From the edge only the panel: card actions need the finger away from it.
    const atEdge = touch.clientX < EDGE;
    swipe = {x: touch.clientX, y: touch.clientY, card: atEdge ? null : event.target.closest('article'), sideways: null, moved: 0,
      leftHalf: touch.clientX < innerWidth / 2};
  }, {passive: true});
  document.addEventListener('touchmove', (event) => {
    if (!swipe || event.touches.length !== 1) return;
    const moveX = event.touches[0].clientX - swipe.x;
    const moveY = event.touches[0].clientY - swipe.y;
    if (swipe.sideways === null && Math.abs(moveX) + Math.abs(moveY) > 12) {
      swipe.sideways = Math.abs(moveX) > Math.abs(moveY) * 1.3;
      if (!swipe.sideways) swipe = null;
      return;
    }
    if (!swipe.sideways) return;
    event.preventDefault();
    swipe.moved = moveX;
    const card = swipe.card;
    if (card && cardButton(card, moveX > 0 ? options.swipeRight : options.swipeLeft)) {
      card.classList.add('swiping');
      const limit = innerWidth * 0.5;
      card.style.transform = 'translateX(' + Math.max(-limit, Math.min(limit, moveX)) * 0.7 + 'px)';
      card.classList.toggle('ready', Math.abs(moveX) > DISTANCE);
    }
  }, {passive: false});
  document.addEventListener('touchcancel', () => {
    if (swipe?.card) {
      swipe.card.classList.remove('swiping', 'ready');
      swipe.card.style.transform = '';
    }
    swipe = null;
  });
  document.addEventListener('touchend', () => {
    if (!swipe?.sideways) {
      swipe = null;
      return;
    }
    const {card, moved, leftHalf} = swipe;
    swipe = null;
    if (card) {
      card.classList.remove('swiping', 'ready');
      card.style.transform = '';
    }
    if (Math.abs(moved) <= DISTANCE) return;
    const kind = moved > 0 ? options.swipeRight : options.swipeLeft;
    if (kind === 'menu') {
      if (leftHalf) openDrawer();
      return;
    }
    const button = card && cardButton(card, kind);
    if (!button) return;
    if (kind === 'hide') removePost(card);
    else if (kind === 'favorite') say(button.onclick() ? '★ Dodano do ulubionych' : 'Usunięto z ulubionych');
    else {
      say(kind === 'save' ? 'Zapisuję w galerii…' : 'Udostępniam…');
      button.onclick();
    }
  });
}

// Two fingers on a text post change the size of the text of all text posts (titles keep their size); lines wrap again, so nothing goes off the side.
// The place between the fingers stays where it was.
{
  let pinch = null;
  const spread = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  document.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 2 || !options.pinchText || !viewer.hidden || !photo.hidden) return;
    const card = event.target.closest('article');
    if (!card?.querySelector('p.story')) return;
    pinch = {card, distance: spread(event.touches), scale: options.storySize};
  }, {passive: true});
  document.addEventListener('touchmove', (event) => {
    if (!pinch || event.touches.length !== 2) return;
    const middle = (event.touches[0].clientY + event.touches[1].clientY) / 2;
    const before = pinch.card.getBoundingClientRect();
    const share = (middle - before.top) / before.height;
    const scale = Math.min(2.2, Math.max(0.8, pinch.scale * spread(event.touches) / pinch.distance));
    options.storySize = Math.round(scale * 20) / 20;
    document.documentElement.style.setProperty('--story-scale', options.storySize);
    const after = pinch.card.getBoundingClientRect();
    window.scrollBy(0, after.top + share * after.height - middle);
  }, {passive: true});
  const done = () => {
    if (!pinch) return;
    pinch = null;
    setOption('storySize', options.storySize);
    say('Rozmiar tekstu: ' + Math.round(options.storySize * 100) + '%');
  };
  document.addEventListener('touchend', (event) => { if (event.touches.length < 2) done(); });
  document.addEventListener('touchcancel', done);
}

// A swipe to the left on the open side panel closes it.
{
  let start = null;
  drawer.addEventListener('touchstart', (event) => { start = event.touches[0].clientX; }, {passive: true});
  drawer.addEventListener('touchend', (event) => {
    if (start !== null && event.changedTouches[0].clientX - start < -60 && !drawer.hidden) history.back();
    start = null;
  });
}

// Dragging down while already at the top reloads the list.
const pull = document.getElementById('pull');
const PULL_DISTANCE = 110;
let pullStart = null;
let pulled = 0;
document.addEventListener('touchstart', (event) => {
  const usable = event.touches.length === 1 && window.scrollY <= 0 && viewer.hidden && drawer.hidden && current?.feed;
  pullStart = usable ? {x: event.touches[0].clientX, y: event.touches[0].clientY} : null;
  pulled = 0;
}, {passive: true});
document.addEventListener('touchmove', (event) => {
  if (!pullStart) return;
  const down = event.touches[0].clientY - pullStart.y;
  const aside = Math.abs(event.touches[0].clientX - pullStart.x);
  // A second finger (zoom) or a sideways move is not a pull.
  if (event.touches.length > 1 || aside > Math.abs(down)) pullStart = null;
  pulled = pullStart ? down : 0;
  pull.hidden = pulled < 30;
  pull.textContent = pulled < PULL_DISTANCE ? '↓ Pociągnij, aby odświeżyć' : '↻ Puść, aby odświeżyć';
}, {passive: true});
for (const type of ['touchend', 'touchcancel']) {
  document.addEventListener(type, () => {
    const refresh = type === 'touchend' && pullStart && pulled >= PULL_DISTANCE;
    pullStart = null;
    pull.hidden = true;
    // Opening the list that is already open reloads it.
    if (refresh) open(current.name);
  });
}

const restored = sessionStorage.getItem('restored');
sessionStorage.removeItem('restored');
applyOptions();
const usable = (name) => SOURCES[name] && !hidden.has(name);
const saved = usable(options.start) ? options.start : load('tab', '');
open(restored !== null ? SETTINGS : usable(saved) ? saved : order.find((name) => !hidden.has(name)) || SETTINGS);
setTimeout(() => watchUpdates().catch(console.error), 4000);
if (restored !== null) alertLine('Wczytano kopię. Dodane ulubione: ' + restored + '.');
