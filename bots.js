'use strict';
// Simple random players, for practice and for the test suite. They only see what a real player would see.
const pick = a => a[Math.floor(Math.random() * a.length)];
function decide(v) {
  const s = v.step; if (!s?.mine) return null;
  const a = x => ({ step: s.id, ...x });
  switch (s.type) {
    case 'deal': case 'lovers': return s.ready ? null : a({});
    case 'seen': case 'sniff': return a({});
    case 'sister': return s.ready ? null : a({});
    case 'scapegoat': return a({ targets: s.targets.filter((_, i) => !i || Math.random() < 0.6) });
    case 'fox': case 'raven': case 'white': return a({ target: s.targets.length && Math.random() < 0.7 ? pick(s.targets) : null });
    case 'guard': case 'bigbad': return s.targets.length ? a({ target: pick(s.targets) }) : null;
    case 'thief': return a({ card: s.must ? pick([0, 1]) : pick([-1, 0, 1]) });
    case 'cupid': { const x = pick(s.targets); return a({ targets: [x, pick(s.targets.filter(t => t !== x))] }); }
    case 'wolves': {
      const others = Object.entries(s.picks).filter(([w]) => w !== v.me.id).map(([, t]) => t).filter(t => s.targets.includes(t));
      if (s.picks[v.me.id] && (!others.length || others.includes(s.picks[v.me.id]))) return null;
      return s.targets.length ? a({ target: others[0] || pick(s.targets) }) : null;
    }
    case 'girl': return !s.open && !s.glimpse && Date.now() >= s.cool && Math.random() < 0.3 ? a({ peek: true }) : null;
    case 'witch': return a({ heal: Math.random() < 0.6 ? s.victims[0] : null, poison: s.poison && Math.random() < 0.25 ? pick(s.targets) : null });
    case 'debate': return s.ready.includes(v.me.id) ? null : a({});
    case 'ballot': return s.chose || !s.targets.length ? null : a({ target: pick(s.targets) });
    case 'seer': case 'hunter': case 'successor': return a({ target: pick(s.targets) });
  }
  return null;
}
module.exports = { decide };
