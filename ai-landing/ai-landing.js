/* Tideline AEO landing runtime: Day-0 gclid/UTM persistence + interactive product hooks (runs 100% client-side, zero user entry uploads) */
(function () {
  'use strict';

  var ATTR_KEYS = ['gclid', 'wbraid', 'gbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var pageSlug = document.body.getAttribute('data-page') || 'ai-landing-hub';

  function storageGet(k) {
    try { return localStorage.getItem(k) || sessionStorage.getItem(k); } catch (e) { return null; }
  }
  function storageSet(k, v) {
    try { localStorage.setItem(k, v); } catch (e) {}
    try { sessionStorage.setItem(k, v); } catch (e) {}
  }

  // 1. Capture and persist first-party gclid + UTM parameters into w2a_attr (shared with try.gettideline.app/quiz & /quiz/)
  var qs = new URLSearchParams(window.location.search);
  var attr = {};
  try { attr = JSON.parse(storageGet('w2a_attr') || '{}') || {}; } catch (e) { attr = {}; }
  ATTR_KEYS.forEach(function (k) {
    var val = (qs.get(k) || '').trim();
    if (val) attr[k] = val;
  });
  if (!attr.utm_source) {
    var ref = (document.referrer || '').toLowerCase();
    if (ref.indexOf('chatgpt.com') !== -1 || ref.indexOf('openai.com') !== -1) attr.utm_source = 'chatgpt';
    else if (ref.indexOf('perplexity.ai') !== -1) attr.utm_source = 'perplexity';
    else if (ref.indexOf('claude.ai') !== -1) attr.utm_source = 'claude';
    else if (ref.indexOf('google.') !== -1) attr.utm_source = 'google';
    else attr.utm_source = 'ai-landing';
  }
  if (!attr.utm_medium) attr.utm_medium = 'organic-aeo';
  if (!attr.utm_campaign) attr.utm_campaign = pageSlug;
  storageSet('w2a_attr', JSON.stringify(attr));

  window.dataLayer = window.dataLayer || [];
  function pushEvent(name, extra) {
    var payload = {
      event: name,
      page_slug: pageSlug,
      utm_source: attr.utm_source || '',
      utm_medium: attr.utm_medium || '',
      utm_campaign: attr.utm_campaign || '',
      utm_term: attr.utm_term || '',
      utm_content: attr.utm_content || '',
      gclid: attr.gclid || ''
    };
    if (extra) {
      Object.keys(extra).forEach(function (k) { payload[k] = extra[k]; });
    }
    window.dataLayer.push(payload);
  }

  pushEvent('ai_landing_view');

  // Decorate outbound quiz links with captured gclid/UTM params, and App Store links with campaign token
  function decorateLinks() {
    var quizLinks = document.querySelectorAll('a[data-cta="quiz"]');
    Array.prototype.forEach.call(quizLinks, function (a) {
      try {
        var u = new URL(a.href);
        ATTR_KEYS.forEach(function (k) {
          if (attr[k] && !u.searchParams.get(k)) u.searchParams.set(k, attr[k]);
        });
        a.href = u.toString();
      } catch (e) {}
      a.addEventListener('click', function () {
        pushEvent('cta_quiz_click', { cta_location: a.getAttribute('data-loc') || 'body' });
      });
    });

    var storeLinks = document.querySelectorAll('a[data-cta="appstore"]');
    Array.prototype.forEach.call(storeLinks, function (a) {
      a.addEventListener('click', function () {
        pushEvent('cta_appstore_click', { cta_location: a.getAttribute('data-loc') || 'body' });
      });
    });
  }
  decorateLinks();

  // 2. Interactive Hook A: Hub Tracker Fit Matcher (/ai-landing/)
  var matcher = document.getElementById('tool-fit-matcher');
  if (matcher) {
    var logPref = document.getElementById('fit-log');
    var privPref = document.getElementById('fit-privacy');
    var platPref = document.getElementById('fit-platform');
    var verdictTitle = document.getElementById('fit-title');
    var verdictBody = document.getElementById('fit-body');
    var verdictLink = document.getElementById('fit-guide-link');

    function updateMatcher() {
      var l = logPref.value;
      var p = privPref.value;
      var os = platPref.value;
      var title, body, href, label;

      if (os === 'android') {
        title = 'Android today: compare Clue, Bearable, or our free printable chart';
        body = 'Tideline is iPhone-only today. If you need an Android app for chronic mood and physical symptom correlation, Bearable ($34.99/yr) or Clue (GDPR-protected, $39.99/yr) are stronger fits; if you need a zero-account doctor record, print our 2-cycle DRSP PDF.';
        href = 'belle-clue-bearable-vs-tideline/';
        label = 'Read Belle, Clue & Bearable comparison';
      } else if (l === 'paper') {
        title = 'Paper DRSP chart first, or Tideline when you want phone reminders';
        body = 'If your doctor specifically asks for a 21-item 1-to-6 paper DRSP chart, use our free 2-cycle printable PDF. If paper slips during your worst week, Tideline captures one sentence a day and exports a two-cycle comparison PDF.';
        href = 'pmdd-doctor-report-two-cycles/';
        label = 'See the 2-cycle doctor report guide';
      } else if (p === 'no-account') {
        title = 'Tideline fits: zero account, on-device notes, two-cycle doctor PDF';
        body = 'You type or speak one sentence a day on your iPhone (speech stays on-device). Nothing is stored on our servers, the App Store label lists zero data used to track you, and Plus is $29.99/yr (7-day trial).';
        href = 'flo-alternative-privacy-pmdd/';
        label = 'Compare Tideline vs Flo on privacy';
      } else if (l === 'checklists') {
        title = 'Detailed checklists: compare Belle, PMDD Tracker (Cziko), and Tideline';
        body = 'If you enjoy tapping long customizable symptom checklists, Belle (4.76 stars) and PMDD Tracker by Adam Cziko (4.73 stars) are built around granular lists. If long forms get skipped during your luteal week, Tideline keeps logging to one sentence.';
        href = 'best-pmdd-tracker-iphone/';
        label = 'Compare all 5 iPhone PMDD trackers';
      } else {
        title = 'Tideline fits: one-sentence daily logging built for hard luteal days';
        body = 'Designed for low-energy weeks: type or speak a single sentence, rate how much the day got in the way (0–10), and after two cycles compare the 7 days before your period against days 4 to 10 in a PDF for your appointment.';
        href = 'best-pmdd-tracker-iphone/';
        label = 'See the iPhone PMDD comparison';
      }
      verdictTitle.textContent = title;
      verdictBody.textContent = body;
      verdictLink.setAttribute('href', href);
      verdictLink.textContent = label;
    }

    [logPref, privPref, platPref].forEach(function (el) {
      el.addEventListener('change', function () {
        updateMatcher();
        pushEvent('ai_tool_interact', { tool: 'fit_matcher', value: logPref.value + '|' + privPref.value + '|' + platPref.value });
      });
    });
    updateMatcher();
  }

  // 3. Interactive Hook B: Live One-Sentence Symptom Parser (/ai-landing/best-pmdd-tracker-iphone/)
  var parserBox = document.getElementById('tool-sentence-parser');
  if (parserBox) {
    var input = document.getElementById('sentence-input');
    var slider = document.getElementById('disruption-slider');
    var sliderOut = document.getElementById('disruption-val');
    var listEl = document.getElementById('parsed-list');
    var countEl = document.getElementById('parsed-count');

    var SEVERE_WORDS = ['awful', 'terrible', 'unbearable', 'worst', 'severe', 'really bad', 'so bad', 'crippling', 'extreme', 'brutal', 'wrecked', 'all day', 'nonstop', 'couldn\'t', 'could not'];
    var MILD_WORDS = ['a bit', 'slightly', 'mild', 'a little', 'bit of', 'somewhat', 'manageable', 'not too bad', 'just a'];
    var SYMPTOM_RULES = [
      { label: 'Irritability / rage', re: /\b(snapp(?:ed|ing)|irritab\w*|rage|furious|angry|anger|short fuse|snappy)\b/i },
      { label: 'Low mood / hopelessness', re: /\b(hopeless\w*|depress\w*|cry(?:ing)?|cried|tearful|low mood|empty|worthless|sad\w*)\b/i },
      { label: 'Anxiety / tension', re: /\b(anxious|anxiety|on edge|panic\w*|worried|racing thoughts|restless)\b/i },
      { label: 'Overwhelm / brain fog', re: /\b(overwhelm\w*|brain fog|can't focus|couldn't focus|cannot focus|foggy|too much|scattered)\b/i },
      { label: 'Fatigue / low energy', re: /\b(exhausted|fatigue\w*|so tired|wiped out|drained|no energy|lethargic)\b/i },
      { label: 'Sleep disruption', re: /\b(insomnia|couldn't sleep|bad sleep|woke up at|awake all night|slept badly|restless sleep)\b/i },
      { label: 'Cramps / pelvic pain', re: /\b(cramps?|cramping|pelvic pain|backache|aching)\b/i },
      { label: 'Bloating / physical swelling', re: /\b(bloat(?:ed|ing)?|puffy|puffiness|swollen|tender breasts?|breast pain)\b/i },
      { label: 'Headache / migraine', re: /\b(headache\w*|migraine\w*)\b/i },
      { label: 'Cravings / appetite shift', re: /\b(crav(?:ing|ings)|binge\w*|starving|no appetite|sugar cravings)\b/i }
    ];

    function parseSentence(raw) {
      var clauses = String(raw || '').split(/[,.;!?]+|\band\b|\bbut\b/i).map(function (c) { return c.trim(); }).filter(Boolean);
      var found = {};
      clauses.forEach(function (clause) {
        var lower = clause.toLowerCase();
        var sev = 'Moderate';
        if (SEVERE_WORDS.some(function (w) { return lower.indexOf(w) !== -1; })) sev = 'Severe';
        else if (MILD_WORDS.some(function (w) { return lower.indexOf(w) !== -1; })) sev = 'Mild';

        SYMPTOM_RULES.forEach(function (rule) {
          if (rule.re.test(clause)) {
            found[rule.label] = sev;
          }
        });
      });
      return Object.keys(found).map(function (k) { return { label: k, severity: found[k] }; });
    }

    function renderParsed() {
      var items = parseSentence(input.value);
      sliderOut.textContent = slider.value + ' / 10 day disruption';
      listEl.innerHTML = '';
      if (!items.length) {
        countEl.textContent = '0 symptoms matched yet';
        var empty = document.createElement('li');
        empty.className = 'parsed-item';
        empty.textContent = 'Try mentioning mood, cramps, sleep, rage, fatigue, anxiety, or bloating.';
        listEl.appendChild(empty);
        return;
      }
      countEl.textContent = items.length + (items.length === 1 ? ' symptom' : ' symptoms') + ' · stays in browser';
      items.forEach(function (it) {
        var li = document.createElement('li');
        li.className = 'parsed-item';
        var name = document.createElement('span');
        name.textContent = it.label;
        var badge = document.createElement('span');
        badge.className = 'parsed-sev ' + (it.severity === 'Severe' ? 'sev-severe' : it.severity === 'Mild' ? 'sev-mild' : 'sev-moderate');
        badge.textContent = it.severity;
        li.appendChild(name);
        li.appendChild(badge);
        listEl.appendChild(li);
      });
    }

    input.addEventListener('input', renderParsed);
    slider.addEventListener('input', function () {
      sliderOut.textContent = slider.value + ' / 10 day disruption';
    });
    Array.prototype.forEach.call(parserBox.querySelectorAll('.sample-btn'), function (btn) {
      btn.addEventListener('click', function () {
        Array.prototype.forEach.call(parserBox.querySelectorAll('.sample-btn'), function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        input.value = btn.getAttribute('data-sample') || '';
        slider.value = btn.getAttribute('data-disruption') || '7';
        renderParsed();
        pushEvent('ai_tool_interact', { tool: 'sentence_parser', sample: btn.textContent.trim() });
      });
    });
    renderParsed();
  }

  // 4. Interactive Hook C: Privacy & Flo Switching Audit (/ai-landing/flo-alternative-privacy-pmdd/)
  var switchBox = document.getElementById('tool-privacy-audit');
  if (switchBox) {
    var checks = switchBox.querySelectorAll('input[type="checkbox"]');
    var scoreEl = document.getElementById('audit-score');
    var saveEl = document.getElementById('audit-savings');
    var stepsEl = document.getElementById('audit-steps');

    function updateAudit() {
      var selected = [];
      Array.prototype.forEach.call(checks, function (c) {
        if (c.checked) selected.push(c.value);
      });
      var hasHealth = selected.indexOf('apple-health') !== -1;
      var hasPartner = selected.indexOf('partner') !== -1;
      var wantsDelete = selected.indexOf('delete-flo') !== -1;

      scoreEl.textContent = selected.length + ' / 5 privacy priorities checked';
      saveEl.textContent = 'Save $30/yr vs Flo ($59.99) · $10/yr vs Clue ($39.99)';
      var steps = [];
      if (hasHealth) steps.push('Import past period start dates straight from Apple Health on-device (previewed before saving).');
      else steps.push('Tap your last 2–3 period start dates by hand in Tideline (under 30 seconds, no email required).');
      if (hasPartner) steps.push('Create a 45-day partner heads-up link: sends cycle timing only, never your daily sentences or symptoms.');
      if (wantsDelete) steps.push('Before deleting Flo, request your data copy and deletion via Flo\'s privacy policy (support@flo.health).');
      steps.push('Keep iCloud or encrypted computer backup enabled so your on-device Tideline history transfers to a new iPhone.');

      stepsEl.innerHTML = '';
      steps.forEach(function (txt) {
        var li = document.createElement('li');
        li.textContent = txt;
        stepsEl.appendChild(li);
      });
    }

    Array.prototype.forEach.call(checks, function (c) {
      c.addEventListener('change', function () {
        updateAudit();
        pushEvent('ai_tool_interact', { tool: 'privacy_audit', key: c.value });
      });
    });
    updateAudit();
  }

  // 5. Interactive Hook D: Two-Cycle Doctor Window Calculator (/ai-landing/pmdd-doctor-report-two-cycles/)
  var calcBox = document.getElementById('tool-cycle-calc');
  if (calcBox) {
    var dateInput = document.getElementById('calc-last-period');
    var lenInput = document.getElementById('calc-cycle-len');
    var outLuteal = document.getElementById('calc-luteal');
    var outFoll = document.getElementById('calc-follicular');
    var outReady = document.getElementById('calc-ready');
    var outDays = document.getElementById('calc-days');

    function addDays(d, n) {
      var x = new Date(d.getTime());
      x.setUTCDate(x.getUTCDate() + n);
      return x;
    }
    function fmt(d) {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    }
    function fmtFull(d) {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    }

    if (!dateInput.value) {
      var def = new Date();
      def.setDate(def.getDate() - 10);
      dateInput.value = def.toISOString().slice(0, 10);
    }

    function updateCalc() {
      var raw = dateInput.value;
      var len = Math.max(21, Math.min(45, parseInt(lenInput.value, 10) || 28));
      var parts = raw.split('-');
      if (parts.length !== 3) return;
      var start = new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2]));
      if (isNaN(start.getTime())) return;

      var nextPeriod = addDays(start, len);
      var lutealStart = addDays(nextPeriod, -7);
      var lutealEnd = addDays(nextPeriod, -1);
      var follStart = addDays(nextPeriod, 3); // Day 4 of next cycle
      var follEnd = addDays(nextPeriod, 9);   // Day 10 of next cycle
      var twoCycleReady = addDays(start, len * 2);

      outLuteal.textContent = fmt(lutealStart) + ' – ' + fmt(lutealEnd);
      outFoll.textContent = fmt(follStart) + ' – ' + fmt(follEnd);
      outReady.textContent = fmtFull(twoCycleReady);
      outDays.textContent = (len * 2) + ' daily one-sentence entries';
    }

    [dateInput, lenInput].forEach(function (el) {
      el.addEventListener('change', function () {
        updateCalc();
        pushEvent('ai_tool_interact', { tool: 'two_cycle_calc', len: lenInput.value });
      });
      el.addEventListener('input', updateCalc);
    });
    updateCalc();
  }

  // 6. Interactive Hook E: Logging Friction & Cost Estimator (/ai-landing/belle-clue-bearable-vs-tideline/)
  var costBox = document.getElementById('tool-cost-estimator');
  if (costBox) {
    var energyEl = document.getElementById('est-energy');
    var rivalEl = document.getElementById('est-rival');
    var metricTime = document.getElementById('est-time');
    var metricCost = document.getElementById('est-cost');
    var noteEl = document.getElementById('est-note');

    var RIVALS = {
      belle: { name: 'Belle', price: 39.99, range: '$39.99–$79.99/yr listed IAPs', sec: 95, note: 'Belle offers rich customizable checklists and self-care prompts with an account. If you skip long checklists on bad days, Tideline\'s single-sentence log cuts effort to ~20 seconds.' },
      clue: { name: 'Clue Plus', price: 39.99, range: '$39.99/yr ($9.99/mo)', sec: 65, note: 'Clue excels at general cycle science and GDPR protection on iOS + Android, but does not ship a dedicated two-cycle PMDD luteal-vs-follicular PDF report.' },
      bearable: { name: 'Bearable Premium', price: 34.99, range: '$34.99/yr', sec: 110, note: 'Bearable is unbeatable if you track multiple chronic conditions alongside mood on Android or iOS. If your only goal is a clean 2-cycle PMDD doctor record on iPhone without an account, Tideline is faster and simpler.' },
      flo: { name: 'Flo Premium', price: 59.99, range: 'up to $59.99/yr', sec: 70, note: 'Flo is built for general cycle, TTC, pregnancy, and perimenopause, and its App Store privacy label lists Data Used to Track You. Tideline has zero account and focuses squarely on PMS/PMDD.' }
    };

    function updateEst() {
      var r = RIVALS[rivalEl.value] || RIVALS.belle;
      var mult = energyEl.value === 'crashed' ? 1.5 : energyEl.value === 'low' ? 1.2 : 1.0;
      var rivalSec = Math.round(r.sec * mult);
      var tideSec = energyEl.value === 'crashed' ? 18 : 25;
      var diff = (r.price - 29.99).toFixed(2);
      metricTime.textContent = '~' + tideSec + 's vs ~' + rivalSec + 's / day';
      metricCost.textContent = '$29.99/yr vs ' + r.range;
      noteEl.textContent = 'Estimated annual difference: save ~$' + diff + '/yr vs ' + r.name + '\'s standard annual tier. ' + r.note;
    }

    [energyEl, rivalEl].forEach(function (el) {
      el.addEventListener('change', function () {
        updateEst();
        pushEvent('ai_tool_interact', { tool: 'cost_estimator', rival: rivalEl.value, energy: energyEl.value });
      });
    });
    updateEst();
  }

  // 7. Interactive Hook F: 28-Day Cycle Symptom Timing Visualizer (/ai-landing/luteal-phase-mood-pms-vs-pmdd/)
  var timingBox = document.getElementById('tool-timing-viz');
  if (timingBox) {
    var pathEl = document.getElementById('timing-curve-path');
    var titleEl = document.getElementById('timing-verdict-title');
    var descEl = document.getElementById('timing-verdict-desc');

    var PROFILES = {
      luteal: {
        d: 'M 20 130 C 65 128, 120 126, 175 122 C 215 116, 255 82, 295 52 C 335 42, 365 50, 390 70',
        title: 'Classic luteal-phase rise (Days -7 to -1) with follicular relief (Days 4–10)',
        desc: 'In clinical C-PASS / DRSP evaluations, clinicians look for a sharp rise in the week before bleeding that clearly lifts during days 4 to 10. Logging one sentence a day for two full cycles shows whether this timing repeats. Only a clinician can diagnose PMDD.'
      },
      pme: {
        d: 'M 20 88 C 70 84, 125 86, 180 82 C 230 76, 275 56, 320 44 C 355 42, 378 52, 390 62',
        title: 'Baseline symptoms all month that intensify before your period',
        desc: 'When mood or anxiety never fully clears in days 4 to 10 but spikes premenstrually, clinicians often explore Premenstrual Exacerbation (PME) of an underlying condition alongside PMDD. A two-cycle record helps your doctor see your baseline versus luteal spike.'
      },
      mild: {
        d: 'M 20 132 C 80 130, 160 130, 235 124 C 285 114, 330 98, 365 96 C 378 98, 385 104, 390 110',
        title: 'Mild pre-period dip in the final 2–4 days',
        desc: 'Noticeable fatigue, cravings, or shorter patience right before bleeding that rarely disrupts work or relationships commonly aligns with typical PMS. Tracking still helps you plan around low-energy days and spot shifts over time.'
      }
    };

    function setTiming(key) {
      var p = PROFILES[key] || PROFILES.luteal;
      pathEl.setAttribute('d', p.d);
      titleEl.textContent = p.title;
      descEl.textContent = p.desc;
      Array.prototype.forEach.call(timingBox.querySelectorAll('.sample-btn'), function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-timing') === key));
      });
    }

    Array.prototype.forEach.call(timingBox.querySelectorAll('.sample-btn'), function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-timing') || 'luteal';
        setTiming(k);
        pushEvent('ai_tool_interact', { tool: 'timing_viz', profile: k });
      });
    });
    setTiming('luteal');
  }
})();
