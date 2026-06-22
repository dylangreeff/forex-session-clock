/* ============================================================
   Forex Market Session Clock
   Pure vanilla JS. DST-aware via IANA time zones.
   ============================================================ */

(function () {
  'use strict';

  // Each session = a financial centre, defined by its IANA time zone and
  // local business hours. Using the IANA zone means DST is handled for us.
  var SESSIONS = [
    { name: 'Sydney',   city: 'Australia/Sydney',   open: 7,  close: 16 },
    { name: 'Tokyo',    city: 'Asia/Tokyo',         open: 9,  close: 18 },
    { name: 'London',   city: 'Europe/London',      open: 8,  close: 17 },
    { name: 'New York', city: 'America/New_York',   open: 8,  close: 17 }
  ];

  var DAY_MS = 24 * 60 * 60 * 1000;

  /* ---- Time-zone helpers ---- */

  // Offset (ms) between a zone's wall clock and real UTC at a given instant.
  // local_wall_as_if_utc - real_utc  =>  use to convert wall time <-> UTC.
  function zoneOffsetMs(date, timeZone) {
    var dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone, hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    var p = {};
    dtf.formatToParts(date).forEach(function (part) { p[part.type] = part.value; });
    var hour = p.hour === '24' ? 0 : Number(p.hour);
    var asUTC = Date.UTC(+p.year, p.month - 1, +p.day, hour, +p.minute, +p.second);
    return asUTC - date.getTime();
  }

  // Calendar date (Y/M/D) as seen in a given zone right now.
  function zoneDateParts(date, timeZone) {
    var dtf = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
    });
    var p = {};
    dtf.formatToParts(date).forEach(function (part) { p[part.type] = part.value; });
    return { y: +p.year, m: +p.month, d: +p.day };
  }

  // Real UTC timestamp for a wall-clock hour on the zone's current local day.
  function zonedHourToUtcMs(date, timeZone, hour) {
    var d = zoneDateParts(date, timeZone);
    var offset = zoneOffsetMs(date, timeZone);
    return Date.UTC(d.y, d.m - 1, d.d, hour, 0, 0) - offset;
  }

  /* ---- Formatting ---- */

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function fmtClock(date, timeZone) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timeZone, hour12: false,
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).format(date);
  }

  function fmtCountdown(ms) {
    var totalMin = Math.max(0, Math.round(ms / 60000));
    var h = Math.floor(totalMin / 60);
    var m = totalMin % 60;
    if (h > 0) return h + 'h ' + pad(m) + 'm';
    return m + 'm';
  }

  /* ---- Per-session state ---- */

  function computeSession(now, s) {
    var openMs = zonedHourToUtcMs(now, s.city, s.open);
    var closeMs = zonedHourToUtcMs(now, s.city, s.close);
    var t = now.getTime();

    var isOpen = t >= openMs && t < closeMs;
    var next, label, progress = 0;

    if (isOpen) {
      next = closeMs - t;
      label = 'Closes in';
      progress = (t - openMs) / (closeMs - openMs);
    } else {
      // Next open: today's open if still ahead, otherwise tomorrow's.
      var nextOpen = t < openMs ? openMs : openMs + DAY_MS;
      next = nextOpen - t;
      label = 'Opens in';
    }

    return {
      name: s.name,
      city: s.city.split('/').pop().replace('_', ' '),
      localTime: fmtClock(now, s.city),
      isOpen: isOpen,
      countdownLabel: label,
      countdown: fmtCountdown(next),
      progress: Math.max(0, Math.min(1, progress))
    };
  }

  /* ---- Render ---- */

  var sessionsEl = document.getElementById('sessions');
  var built = false;

  function build() {
    SESSIONS.forEach(function (s, i) {
      var el = document.createElement('article');
      el.className = 'session';
      el.dataset.idx = i;
      el.innerHTML =
        '<div class="session__top">' +
          '<div>' +
            '<div class="session__name">' + s.name + '</div>' +
            '<div class="session__city">' + s.city.split('/').pop().replace('_', ' ') + '</div>' +
          '</div>' +
          '<span class="badge badge--closed" data-role="badge">Closed</span>' +
        '</div>' +
        '<div class="session__meta">' +
          '<span class="session__local">Local: <span class="value" data-role="local">--:--:--</span></span>' +
          '<span class="session__countdown"><span data-role="cdlabel">Opens in</span> <span class="value" data-role="cd">--</span></span>' +
        '</div>' +
        '<div class="bar"><div class="bar__fill" data-role="bar"></div></div>';
      sessionsEl.appendChild(el);
    });
    built = true;
  }

  function paint() {
    var now = new Date();

    // Header clocks
    document.getElementById('utcTime').textContent = fmtClock(now, 'UTC');
    var localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
    document.getElementById('localTime').textContent =
      new Intl.DateTimeFormat('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now);
    document.getElementById('localZone').textContent = localTz.replace('_', ' ');

    if (!built) build();

    var openCount = 0;
    SESSIONS.forEach(function (s, i) {
      var data = computeSession(now, s);
      if (data.isOpen) openCount++;
      var card = sessionsEl.children[i];
      card.classList.toggle('is-open', data.isOpen);

      var badge = card.querySelector('[data-role="badge"]');
      badge.textContent = data.isOpen ? 'Open' : 'Closed';
      badge.className = 'badge ' + (data.isOpen ? 'badge--open' : 'badge--closed');

      card.querySelector('[data-role="local"]').textContent = data.localTime;
      card.querySelector('[data-role="cdlabel"]').textContent = data.countdownLabel;
      card.querySelector('[data-role="cd"]').textContent = data.countdown;
      card.querySelector('[data-role="bar"]').style.width = (data.progress * 100).toFixed(1) + '%';
    });
  }

  paint();
  setInterval(paint, 1000);
})();
