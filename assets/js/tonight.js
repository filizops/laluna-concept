/* "Tonight at Laluna": local time, today's sunset and the moon phase over Grenada.
   Everything is worked out here, no outside service. Laluna: 12.02 N, 61.76 W, UTC-4 all year. */
(() => {
  const box = document.querySelector('.tonight');
  if (!box) return;
  const T = window.LALUNA_T;
  const TZ = 'America/Grenada', LAT = 12.02, LON = -61.76;
  const rad = Math.PI / 180, DAY = 86400000;
  const fmtTime = d => d.toLocaleTimeString(T.locale, { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: T.hour12 });
  const fmtDate = d => d.toLocaleDateString(T.locale, { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'long' });

  // sunset, NOAA-style solar equations for today's date in Grenada
  function sunset(now) {
    const localNoonUTC = Date.UTC(...new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
      .format(now).split('-').map((v, i) => i === 1 ? v - 1 : +v), 16);   // 12:00 in Grenada = 16:00 UTC
    const n = Math.round(localNoonUTC / DAY + 2440587.5 - 2451545.0 + 0.0008);
    const Js = n - LON / 360;
    const M = (357.5291 + 0.98560028 * Js) % 360;
    const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    const L = (M + C + 180 + 102.9372) % 360;
    const Jt = 2451545 + Js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
    const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad));
    const w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * Math.sin(dec)) / (Math.cos(LAT * rad) * Math.cos(dec)));
    return new Date((Jt + w / (2 * Math.PI) - 2440587.5) * DAY);
  }

  // moon phase from the mean synodic month, counted from the new moon of 6 Jan 2000, 18:14 UTC
  const SYN = 29.530588853, REF = Date.UTC(2000, 0, 6, 18, 14);
  function moon(now) {
    const age = (((now - REF) / DAY) % SYN + SYN) % SYN;
    const p = age / SYN;                                   // 0 new, .5 full
    const lit = (1 - Math.cos(2 * Math.PI * p)) / 2;
    const idx = Math.floor((p * 8) + .5) % 8;
    let nextFull = REF + (Math.floor((now - REF) / DAY / SYN) + .5) * SYN * DAY;
    if (nextFull < now - DAY * .5) nextFull += SYN * DAY;
    return { p, lit, name: T.phases[idx], nextFull: new Date(nextFull) };
  }

  // draw the lit part: a half disc plus the terminator ellipse
  function draw(p) {
    const r = 50, rx = Math.abs(Math.cos(2 * Math.PI * p)) * r;
    const waxing = p < .5, crescent = (p < .25 || p > .75);
    const half = waxing ? 'M60 10A50 50 0 0 1 60 110' : 'M60 10A50 50 0 0 0 60 110';
    const sweep = waxing ? (crescent ? 0 : 1) : (crescent ? 1 : 0);
    document.getElementById('moonLit').setAttribute('d', `${half}A${rx.toFixed(2)} ${r} 0 0 ${sweep} 60 10Z`);
  }

  function update() {
    const now = new Date(), m = moon(now);
    document.getElementById('tnTime').textContent = fmtTime(now);
    document.getElementById('tnSunset').textContent = fmtTime(sunset(now));
    const days = Math.round((m.nextFull - now) / DAY);
    document.getElementById('tnFull').textContent =
      days <= 0 ? T.fullTonight : days === 1 ? T.fullTomorrow : `${fmtDate(m.nextFull)} (${T.inDays(days)})`;
    document.getElementById('moonLine').textContent = T.moonLine(m.name, Math.round(m.lit * 100));
    draw(m.p);
  }
  update();
  setInterval(update, 30000);
})();
