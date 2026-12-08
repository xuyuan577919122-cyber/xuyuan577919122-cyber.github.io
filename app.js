/* ============================================================
   Bingo Card Pack — bingo card generator (pure front-end)
   ------------------------------------------------------------
   PAID UNLOCK (v1 placeholder): each pack tier uses a
   FRONT-END SOFT UNLOCK. After Creem checkout, Creem redirects
   back to this page with ?paid=starter, ?paid=1 (Event), or
   ?paid=party, unlocking the pack's card limit and perks. The
   highest unlocked tier is remembered in localStorage.
   This is intentionally simple for v1 — anyone technical could
   bypass it. Replace with server-side verification (signed
   return token / webhook-checked session) before scaling ads.
   ============================================================ */
'use strict';

/* ---------------- Built-in word themes ---------------- */
var THEMES = {
  christmas: {
    label: 'Christmas',
    words: ['Santa','reindeer','snowman','elf','sleigh','jingle bells','stocking','chimney','mistletoe','holly',
      'ornament','tinsel','star','angel','candle','wreath','gingerbread','candy cane','nutcracker','carols',
      'snowflake','icicle','fireplace','hot cocoa','presents','ribbon','bow','North Pole','Rudolph','Frosty',
      'December','winter','sled','mittens','scarf','eggnog','fruitcake','poinsettia','garland','twinkle lights']
  },
  classroom: {
    label: 'Classroom Words',
    words: ['pencil','book','desk','teacher','school','read','write','count','apple','globe',
      'ruler','paper','crayon','story','music','science','math','history','question','answer',
      'friend','learn','listen','share','draw','paint','sing','play','lunch','recess',
      'homework','library','alphabet','number','letter','word','sentence','picture','clock','calendar']
  },
  animals: {
    label: 'Animals',
    words: ['dog','cat','elephant','lion','tiger','bear','zebra','giraffe','monkey','panda',
      'rabbit','turtle','frog','snake','horse','cow','pig','sheep','goat','chicken',
      'duck','owl','eagle','shark','whale','dolphin','penguin','kangaroo','koala','fox',
      'wolf','deer','mouse','bee','butterfly','ant','spider','fish','bird','donkey']
  },
  babyShower: {
    label: 'Baby Shower',
    words: ['bottle','diaper','stroller','crib','blanket','pacifier','rattle','onesie','bib','lullaby',
      'rocking chair','nursery','teddy bear','booties','bassinet','swaddle','milestone','babbling','giggles','nap time',
      'story time','rubber duck','mobile','highchair','teething','first steps','crawling','peekaboo','lullaby star','moon',
      'cloud','rainbow','stork','bundle of joy','tiny toes','tiny fingers','sweet dreams','cuddle','snuggle','bedtime story']
  },
  birthday: {
    label: 'Birthday Party',
    words: ['cake','candles','balloons','presents','party hat','confetti','streamers','banner','cupcakes','ice cream',
      'pinata','party favors','birthday song','wish','blow out candles','gift wrap','ribbon','bow','invitation','guest list',
      'games','music','dancing','photo booth','sparklers','chocolate','sprinkles','frosting','party popper','surprise',
      'cheers','toast','celebration','fun','friends','family','laughter','memories','another year','make a wish']
  },
  food: {
    label: 'Food & Drink',
    words: ['pizza','burger','sushi','pasta','salad','soup','taco','sandwich','pancakes','waffles',
      'cheese','bread','butter','eggs','bacon','chicken','steak','salmon','shrimp','rice',
      'noodles','chocolate','cookies','cake','pie','ice cream','coffee','tea','lemonade','smoothie',
      'apple','banana','grapes','strawberry','avocado','carrot','broccoli','popcorn','pretzel','honey']
  },
  halloween: {
    label: 'Halloween',
    words: ['ghost','pumpkin','witch','vampire','zombie','skeleton','mummy','werewolf','bat','black cat',
      'spider web','haunted house','graveyard','tombstone','cauldron','broomstick','spell','potion','candy','trick or treat',
      'costume','mask','monster','goblin','phantom','cobweb','full moon','owl','crow','scarecrow',
      'jack-o-lantern','bonfire','spooky','eerie','howl','scream','fog','midnight','october','boo']
  }
};

/* ---------------- Core generation logic (pure, testable) ---------------- */

function shuffle(arr, rng) {
  rng = rng || Math.random;
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function sample(arr, n, rng) {
  return shuffle(arr, rng).slice(0, n);
}

/* Number pool for a card.
   Classic 5x5 with range exactly 1..75 uses per-column ranges (B/I/N/G/O).
   Returns an array of `needed` numbers for one card, in cell order (row-major),
   or null if the pool is too small. */
function drawNumbers(size, min, max, needed, rng) {
  if (size === 5 && min === 1 && max === 75) {
    var cols = [];
    for (var c = 0; c < 5; c++) {
      var lo = c * 15 + 1, hi = lo + 14;
      var col = sample(range(lo, hi), 5, rng);
      cols.push(col);
    }
    var out = [];
    for (var r = 0; r < 5; r++) for (var k = 0; k < 5; k++) out.push(cols[k][r]);
    return out; // includes center cell value; caller replaces with FREE if needed
  }
  var pool = range(min, max);
  if (pool.length < needed) return null;
  return sample(pool, needed, rng);
}

function range(a, b) {
  var out = [];
  for (var i = a; i <= b; i++) out.push(i);
  return out;
}

/* Build one card: returns { size, cells: [..] } where cells is row-major,
   and the center cell is the string 'FREE' when freeSpace applies. */
function buildCard(opts, rng) {
  var size = opts.size;
  var total = size * size;
  var hasFree = !!opts.freeSpace && size % 2 === 1;
  var center = Math.floor(total / 2);
  var needed = hasFree ? total - 1 : total;
  var values;
  if (opts.mode === 'numbers') {
    values = drawNumbers(size, opts.min, opts.max, needed, rng);
    if (!values) return null;
    if (size === 5 && opts.min === 1 && opts.max === 75) {
      // drawNumbers returned all 25 cells; drop center if free space
      if (hasFree) values.splice(center, 1);
    }
  } else {
    if (!opts.pool || opts.pool.length < needed) return null;
    values = sample(opts.pool, needed, rng);
  }
  var cells = [];
  var vi = 0;
  for (var i = 0; i < total; i++) {
    if (hasFree && i === center) cells.push('FREE');
    else cells.push(values[vi++]);
  }
  return { size: size, cells: cells };
}

/* Generate a set of unique cards. Returns { cards, error } */
function generateSet(opts, count, rng) {
  var seen = {};
  var cards = [];
  var attempts = 0;
  var maxAttempts = count * 300 + 500;
  while (cards.length < count && attempts < maxAttempts) {
    attempts++;
    var card = buildCard(opts, rng);
    if (!card) return { cards: [], error: 'pool-too-small' };
    var sig = card.cells.join('|');
    if (seen[sig]) continue;
    seen[sig] = true;
    cards.push(card);
  }
  if (cards.length < count) return { cards: cards, error: 'not-enough-unique' };
  return { cards: cards, error: null };
}

/* Caller sheet: the full pool in random draw order. */
function buildCallerList(opts, rng) {
  if (opts.mode === 'numbers') return shuffle(range(opts.min, opts.max), rng);
  return shuffle(opts.pool || [], rng);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { THEMES: THEMES, shuffle: shuffle, sample: sample, range: range,
    buildCard: buildCard, generateSet: generateSet, buildCallerList: buildCallerList };
}

/* ---------------- Browser UI ---------------- */
if (typeof document !== 'undefined') {
  (function () {
    var FREE_LIMIT = 4;
    var TIERS = {
      starter: { limit: 30,  caller: false, label: 'Starter Pack' },
      event:   { limit: 100, caller: true,  label: 'Event Pack' },
      party:   { limit: 300, caller: true,  label: 'Party Pack' }
    };

    /* Soft unlock (v1 placeholder — see header comment). */
    var tier = null;
    try {
      var stored = localStorage.getItem('bcp_tier');
      if (Object.prototype.hasOwnProperty.call(TIERS, stored)) tier = stored;
      else if (stored === null && localStorage.getItem('bcp_unlocked') === '1') tier = 'event';
    } catch (e) {}
    var paid = new URLSearchParams(window.location.search).get('paid');
    var granted = paid === '1' ? 'event' : paid === 'starter' || paid === 'party' ? paid : null;
    if (granted) {
      if (TIERS[granted].limit > paidLimit()) tier = granted;
      try {
        localStorage.setItem('bcp_tier', tier);
        localStorage.setItem('bcp_unlocked', '1');
      } catch (e) {}
    }

    function currentTier() { return tier; }
    function paidLimit() { return currentTier() ? TIERS[currentTier()].limit : FREE_LIMIT; }

    var unlocked = currentTier() !== null;

    var els = {};
    ['controls','freeSpace','rangeMin','rangeMax','themeSelect','customWords','wordCountHint',
     'cardCount','countHint','dupHint','generateBtn','printBtn','preview','previewStatus','perPage',
     'numberOpts','wordOpts','upsellBox','upsellTeaser','unlockedNote','printArea'].forEach(function (id) {
      els[id] = document.getElementById(id);
    });

    // Populate theme dropdown
    Object.keys(THEMES).forEach(function (key) {
      var o = document.createElement('option');
      o.value = key; o.textContent = THEMES[key].label;
      els.themeSelect.appendChild(o);
    });

    var currentCards = [];
    var currentOpts = null;
    var userGenerates = 0;   // generate runs triggered by the visitor (not first paint)
    var wantMore = false;    // visitor asked for more cards than the free plan gives

    /* Pack chooser stays out of the way until the visitor has made cards
       or asked for more than the free 4 — no selling before the first win. */
    function refreshUpsell() {
      if (unlocked) {
        els.upsellBox.hidden = true;
        els.upsellTeaser.hidden = true;
        return;
      }
      var show = userGenerates > 0 || wantMore;
      els.upsellBox.hidden = !show;
      els.upsellTeaser.hidden = show;
      if (wantMore || userGenerates >= 2) els.dupHint.hidden = false;
    }

    function getMode() {
      return document.querySelector('input[name="mode"]:checked').value;
    }
    function getSize() {
      return parseInt(document.querySelector('input[name="size"]:checked').value, 10);
    }

    function parseCustomWords() {
      var raw = els.customWords.value || '';
      var parts = raw.split(/[\n,]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      var seen = {}, out = [];
      parts.forEach(function (w) { var k = w.toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(w); } });
      return out;
    }

    function currentPool() {
      var custom = parseCustomWords();
      if (custom.length) return custom;
      var t = THEMES[els.themeSelect.value];
      return t ? t.words.slice() : [];
    }

    function readOpts() {
      var mode = getMode();
      var size = getSize();
      var opts = { size: size, mode: mode, freeSpace: els.freeSpace.checked && size % 2 === 1 };
      if (mode === 'numbers') {
        var min = parseInt(els.rangeMin.value, 10);
        var max = parseInt(els.rangeMax.value, 10);
        if (isNaN(min) || isNaN(max) || max <= min) { min = 1; max = 75; }
        opts.min = min; opts.max = max;
      } else {
        opts.pool = currentPool();
      }
      return opts;
    }

    function neededCells(opts) {
      var total = opts.size * opts.size;
      return opts.freeSpace ? total - 1 : total;
    }

    function updateWordHint() {
      if (getMode() !== 'words') return;
      var opts = readOpts();
      var need = neededCells(opts);
      var have = opts.pool.length;
      els.wordCountHint.textContent = 'Word pool: ' + have + ' words · a ' + opts.size + ' × ' + opts.size +
        ' card needs ' + need + '.';
      els.wordCountHint.classList.toggle('error', have < need);
    }

    function updateCountHint() {
      var max = paidLimit();
      els.cardCount.max = max;
      els.countHint.textContent = unlocked
        ? TIERS[currentTier()].label + ': up to ' + max + ' unique cards, no watermark.'
        : 'Free plan: up to ' + FREE_LIMIT + ' cards with a small watermark.';
      if (parseInt(els.cardCount.value, 10) > max) els.cardCount.value = max;
    }

    function cardHTML(card, watermark) {
      var size = card.size;
      var isWords = typeof card.cells[0] === 'string' && card.cells[0] !== 'FREE' ||
                    card.cells.some(function (c) { return typeof c === 'string' && c !== 'FREE'; });
      var letters = ['B','I','N','G','O'];
      var html = '<div class="bingo-card">';
      if (size === 5) {
        html += '<div class="card-title">' + letters.join(' ') + '</div>';
      } else {
        html += '<div class="card-title">BINGO</div>';
      }
      html += '<table>';
      for (var r = 0; r < size; r++) {
        html += '<tr>';
        for (var c = 0; c < size; c++) {
          var v = card.cells[r * size + c];
          if (v === 'FREE') html += '<td class="free">★ FREE</td>';
          else html += '<td class="' + (typeof v === 'string' ? 'word' : '') + '">' + escapeHTML(String(v)) + '</td>';
        }
        html += '</tr>';
      }
      html += '</table>';
      if (watermark) html += '<div class="wm"><span>FREE PREVIEW<br>bingocardpack.com</span></div>';
      html += '</div>';
      return html;
    }

    function escapeHTML(s) {
      return s.replace(/[&<>"']/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
      });
    }

    function generate() {
      var opts = readOpts();
      var max = paidLimit();
      var count = parseInt(els.cardCount.value, 10);
      if (isNaN(count) || count < 1) count = 1;
      if (!unlocked && count > FREE_LIMIT) wantMore = true;
      if (count > max) {
        count = max;
        els.cardCount.value = max;
        if (!unlocked) {
          els.countHint.textContent = 'Free plan is capped at ' + max +
            ' cards — the packs unlock up to 30, 100 or 300 cards.';
          els.countHint.classList.add('error');
          setTimeout(function () { els.countHint.classList.remove('error'); updateCountHint(); }, 4000);
        }
      }
      var need = neededCells(opts);
      if (opts.mode === 'words' && opts.pool.length < need) {
        els.previewStatus.textContent = 'Not enough words';
        els.preview.innerHTML = '<p class="hint error">Your word pool has ' + opts.pool.length +
          ' words, but a ' + opts.size + ' × ' + opts.size + ' card needs ' + need +
          '. Pick a theme or paste more words.</p>';
        currentCards = []; currentOpts = opts;
        return;
      }
      if (opts.mode === 'numbers' && (opts.max - opts.min + 1) < need) {
        els.previewStatus.textContent = 'Range too small';
        els.preview.innerHTML = '<p class="hint error">Your number range has ' + (opts.max - opts.min + 1) +
          ' numbers, but a card needs ' + need + '. Widen the range.</p>';
        currentCards = []; currentOpts = opts;
        return;
      }
      var res = generateSet(opts, count);
      if (res.error === 'not-enough-unique') {
        els.previewStatus.textContent = 'Could only make ' + res.cards.length + ' unique cards';
      } else {
        els.previewStatus.textContent = res.cards.length + (res.cards.length === 1 ? ' card' : ' cards') +
          (unlocked ? ' · ' + TIERS[currentTier()].label : ' · free preview');
      }
      currentCards = res.cards;
      currentOpts = opts;
      els.preview.innerHTML = currentCards.map(function (c) { return cardHTML(c, !unlocked); }).join('');
      refreshUpsell();
    }

    function userGenerate() {
      userGenerates++;
      generate();
    }

    function buildPrintArea() {
      if (!currentCards.length) generate();
      if (!currentCards.length) return false;
      var per = parseInt(els.perPage.value, 10) || 2;
      var html = '';
      for (var i = 0; i < currentCards.length; i += per) {
        html += '<div class="print-page"><div class="print-grid pp' + per + '">';
        for (var j = i; j < Math.min(i + per, currentCards.length); j++) {
          html += cardHTML(currentCards[j], !unlocked);
        }
        html += '</div></div>';
      }
      if (currentTier() && TIERS[currentTier()].caller) {
        var list = buildCallerList(currentOpts);
        html += '<div class="print-page caller-sheet"><h2>Caller Sheet — draw list</h2>' +
          '<p>Read down the list in order, or cut along the lines and draw from a hat. ' +
          list.length + ' entries total.</p><div class="caller-list">' +
          list.map(function (v, idx) { return '<div>' + (idx + 1) + '. ' + escapeHTML(String(v)) + '</div>'; }).join('') +
          '</div></div>';
      }
      els.printArea.innerHTML = html;
      return true;
    }

    // Events
    els.generateBtn.addEventListener('click', userGenerate);
    els.printBtn.addEventListener('click', function () {
      if (buildPrintArea()) window.print();
    });
    document.querySelectorAll('input[name="mode"]').forEach(function (r) {
      r.addEventListener('change', function () {
        var words = getMode() === 'words';
        els.numberOpts.hidden = words;
        els.wordOpts.hidden = !words;
        updateWordHint();
        userGenerate();
      });
    });
    document.querySelectorAll('input[name="size"]').forEach(function (r) {
      r.addEventListener('change', function () { updateWordHint(); userGenerate(); });
    });
    ['freeSpace','rangeMin','rangeMax','themeSelect','customWords','cardCount'].forEach(function (id) {
      els[id].addEventListener('input', function () {
        updateWordHint();
        if (id === 'cardCount' && !unlocked &&
            parseInt(els.cardCount.value, 10) > FREE_LIMIT) { wantMore = true; refreshUpsell(); }
      });
      els[id].addEventListener('change', userGenerate);
    });

    /* First-screen shortcuts: word themes and ready-made setups.
       They only set the same controls a visitor would set by hand. */
    function setMode(mode) {
      var radio = document.querySelector('input[name="mode"][value="' + mode + '"]');
      if (radio && !radio.checked) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        return true; // the change handler regenerates
      }
      return false;
    }
    function pickTheme(key) {
      els.themeSelect.value = key;
      els.customWords.value = '';
      var regenerated = setMode('words'); // its change handler regenerates with the theme already set
      updateWordHint();
      if (!regenerated) userGenerate();
      document.getElementById('generator').scrollIntoView({ behavior: 'smooth' });
    }
    document.querySelectorAll('[data-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () { pickTheme(btn.getAttribute('data-theme')); });
    });
    document.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var preset = btn.getAttribute('data-preset');
        if (preset === 'class30') {
          els.cardCount.value = 30;
          pickTheme('classroom');
        } else if (preset === 'party20') {
          els.cardCount.value = 20;
          if (!setMode('numbers')) userGenerate();
        } else if (preset === 'senior') {
          els.cardCount.value = 10;
          els.perPage.value = '1'; // one big card per printed page
          if (!setMode('numbers')) userGenerate();
        }
        document.getElementById('generator').scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Unlock UI state
    if (unlocked) {
      var pack = TIERS[currentTier()];
      els.upsellBox.hidden = true;
      els.upsellTeaser.hidden = true;
      els.unlockedNote.textContent = '✅ ' + pack.label + ' unlocked on this device — up to ' +
        paidLimit() + ' cards, no watermark' + (pack.caller ? ', caller sheet included' : '') + '. Thank you!';
      els.unlockedNote.hidden = false;
    }
    updateCountHint();
    updateWordHint();
    generate(); // first paint: 4 free 5x5 number cards
    refreshUpsell();
  })();
}
