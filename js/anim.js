'use strict';
// Choreography on top of the vendored GSAP. Every hook is a no-op without GSAP or with reduced motion, and only
// uses from()-tweens that clear their inline styles, so the CSS final state is always what remains on screen.
(function (g) {
  const MQ = g.MQ;
  let ctx = null; // per-screen tweens; reverted on every navigation
  let busyUntil = 0;
  let safety = 0;

  const reduced = () => !!(g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const gs = () => (g.gsap && !reduced() ? g.gsap : null);
  const all = (root, sel) => (root ? Array.from(root.querySelectorAll(sel)) : []);
  const now = () => (g.performance ? g.performance.now() : 0);

  function run(fn) {
    const G = gs();
    if (!G) return;
    if (!ctx) ctx = G.context(() => {});
    ctx.add(() => fn(G));
    // No animation frames (hidden or headless views)? Revert so the complete CSS state shows instead of a stalled from().
    g.clearTimeout(safety);
    safety = g.setTimeout(() => {
      if (ctx && ctx.getTweens().some((tw) => tw.totalDuration() < 30 && tw.progress() < 1)) A.reset();
    }, 6000);
  }

  const ENTER = {
    home(G, root) {
      const letters = all(root, '.logo span');
      const tl = G.timeline();
      tl.from(letters, {
        y: -90,
        opacity: 0,
        rotation: (i) => (i % 2 ? 25 : -25),
        duration: 0.8,
        ease: 'bounce.out',
        stagger: 0.04,
        clearProps: 'transform,opacity',
      })
        .from(all(root, '.hero'), { scale: 0.4, opacity: 0, duration: 0.6, ease: 'back.out(2)', clearProps: 'transform,opacity' }, 0.25)
        .from(all(root, '.pick'), { y: -12, opacity: 0, duration: 0.4, clearProps: 'transform,opacity' }, 0.45)
        .from(
          all(root, '.topic'),
          { y: 70, opacity: 0, rotation: (i) => (i % 2 ? 5 : -5), duration: 0.65, ease: 'back.out(1.6)', stagger: 0.08, clearProps: 'transform,opacity' },
          0.5
        )
        .from(all(root, '.home-foot .big-btn'), { scale: 0.5, opacity: 0, duration: 0.5, ease: 'back.out(2.2)', clearProps: 'transform,opacity' }, '-=0.25')
        // Idle wave on the title once it has landed.
        .add(() => run((G2) => G2.to(letters, { y: -7, duration: 0.7, ease: 'sine.inOut', stagger: { each: 0.08, yoyo: true, repeat: -1 } })));
    },

    levels(G, root) {
      G.timeline()
        .from(all(root, '.top h1, .levels .sub'), { y: -16, opacity: 0, duration: 0.4, stagger: 0.08, clearProps: 'transform,opacity' })
        .from(all(root, '.lvl'), { scale: 0, opacity: 0, duration: 0.55, ease: 'back.out(2)', stagger: 0.09, clearProps: 'transform,opacity' }, 0.1);
      A.levelPath(root.querySelector('.path'), true);
    },

    play(G, root) {
      A.problemIn(root);
      G.from(all(root, '.key'), {
        scale: 0.4,
        opacity: 0,
        duration: 0.4,
        ease: 'back.out(2.2)',
        stagger: { each: 0.025, grid: [4, 3], from: 'center' },
        clearProps: 'transform,opacity',
      });
      G.from(all(root, '.hint-btn'), { y: 24, opacity: 0, duration: 0.4, delay: 0.25, clearProps: 'transform,opacity' });
    },

    end(G, root) {
      const card = root.querySelector('.end-card');
      const tl = G.timeline();
      tl.from(card, { scale: 0.6, opacity: 0, duration: 0.5, ease: 'back.out(1.8)', clearProps: 'transform,opacity' })
        .from(all(root, '.end-buddy-wrap'), { y: -90, opacity: 0, duration: 0.7, ease: 'bounce.out', clearProps: 'transform,opacity' }, 0.15)
        .from(all(root, '.burst'), { opacity: 0, duration: 0.9 }, 0.3);
      // Each earned star slams in with a little thump of the card.
      all(root, '.end-stars .star.on').forEach((star) => {
        tl.from(star, { scale: 0, rotation: -220, y: -90, duration: 0.55, ease: 'back.out(2.4)', clearProps: 'transform' }, '-=0.12')
          .call(() => MQ.sfx && MQ.sfx.play('tap'))
          .fromTo(card, { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)', clearProps: 'transform' }, '<');
      });
      tl.from(all(root, '.end-card h1'), { scale: 0.3, opacity: 0, duration: 0.5, ease: 'back.out(2.5)', clearProps: 'transform,opacity' }, '-=0.2')
        .from(all(root, '.end-card > p'), { y: 12, opacity: 0, duration: 0.35, stagger: 0.1, clearProps: 'transform,opacity' }, '-=0.2')
        .from(
          all(root, '.end-sticker'),
          { rotationY: 100, scale: 0.3, opacity: 0, transformPerspective: 700, duration: 0.8, ease: 'back.out(1.7)', clearProps: 'all' },
          '-=0.1'
        )
        .from(all(root, '.end-actions .big-btn'), { y: 24, opacity: 0, duration: 0.4, stagger: 0.08, ease: 'back.out(2)', clearProps: 'transform,opacity' }, '-=0.3');
    },

    stickers(G, root) {
      G.from(all(root, '.sticker'), { scale: 0, opacity: 0, duration: 0.45, ease: 'back.out(2.2)', stagger: 0.018, clearProps: 'transform,opacity' });
    },
  };

  const A = (MQ.anim = {
    // True while the world wipe covers the screen; the app ignores keys meanwhile.
    blocking: () => now() < busyUntil,

    reset() {
      if (ctx) ctx.revert();
      ctx = null;
    },

    enter(name, root) {
      if (ENTER[name]) run((G) => ENTER[name](G, root));
    },

    // A new problem deals in: the card lifts up, then the equation pieces pop one by one.
    problemIn(root) {
      run((G) => {
        G.from(all(root, '.q-card'), { y: 26, scale: 0.96, opacity: 0, duration: 0.4, ease: 'back.out(1.7)', clearProps: 'transform,opacity' });
        G.from(all(root, '.eq > *, .qtext, .ansrow'), {
          y: 18,
          scale: 0.3,
          opacity: 0,
          duration: 0.45,
          ease: 'back.out(2.5)',
          stagger: 0.06,
          delay: 0.08,
          clearProps: 'transform,opacity',
        });
      });
    },

    correct(root) {
      run((G) => {
        G.to(all(root, '.eq > :not(#slot)'), { y: -16, duration: 0.16, ease: 'power2.out', yoyo: true, repeat: 1, stagger: 0.05, clearProps: 'transform' });
        G.fromTo(
          all(root, '.q-card'),
          { boxShadow: '0 0 0 0 rgba(35, 165, 101, 0.7)' },
          { boxShadow: '0 0 0 26px rgba(35, 165, 101, 0)', duration: 0.8, ease: 'power2.out', clearProps: 'boxShadow' }
        );
      });
    },

    press(btn) {
      run((G) => G.fromTo(btn, { scale: 0.84 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.1, 0.4)', clearProps: 'transform' }));
    },

    // Road between the level stops; redrawn on resize because the stops wrap differently per orientation.
    levelPath(container, draw) {
      const G = gs();
      if (!G || !container) return;
      const old = container.querySelector('.lvl-trail');
      if (old) old.remove();
      const box = container.getBoundingClientRect();
      const pts = all(container, '.lvl-n').map((n) => {
        const r = n.getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
      });
      if (pts.length < 2) return;
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1];
        const [x1, y1] = pts[i];
        const mx = (x0 + x1) / 2;
        d += ` C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
      }
      // The HTML parser puts <svg> in the SVG namespace for us.
      container.insertAdjacentHTML('afterbegin', `<svg class="lvl-trail" viewBox="0 0 ${box.width} ${box.height}" aria-hidden="true"><path d="${d}"/></svg>`);
      const path = container.querySelector('.lvl-trail path');
      if (draw) {
        const len = path.getTotalLength();
        run((G2) =>
          G2.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, delay: 0.35, ease: 'power1.inOut', clearProps: 'strokeDasharray,strokeDashoffset' })
        );
      }
    },

    // A circle in the next world's colour grows from what was tapped, the screen swaps under it, then it melts away.
    // Created outside the per-screen context so the navigation it triggers cannot cancel it halfway.
    worldWipe(origin, color, emoji, swap) {
      const G = gs();
      if (!G || !origin || !origin.getBoundingClientRect) return swap();
      const d = g.document;
      const r = origin.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const R = Math.hypot(Math.max(x, g.innerWidth - x), Math.max(y, g.innerHeight - y));
      const wrap = d.createElement('div');
      wrap.className = 'wipe';
      const circle = d.createElement('div');
      circle.className = 'wipe-circle';
      circle.style.cssText = `width:${2 * R}px;height:${2 * R}px;left:${x - R}px;top:${y - R}px;background:${color}`;
      const badge = d.createElement('div');
      badge.className = 'wipe-emoji';
      badge.textContent = emoji;
      wrap.append(circle, badge);
      d.body.appendChild(wrap);
      busyUntil = now() + 1500;
      let swapped = false;
      const doSwap = () => {
        if (swapped) return;
        swapped = true;
        swap();
      };
      const finish = () => {
        doSwap();
        wrap.remove();
        busyUntil = 0;
      };
      g.setTimeout(finish, 1600); // a tap must always change the screen, even if animation frames stall
      G.timeline({ onComplete: finish })
        .fromTo(circle, { scale: 0 }, { scale: 1, duration: 0.42, ease: 'power2.in' })
        .fromTo(badge, { xPercent: -50, yPercent: -50, scale: 0, rotation: -40 }, { scale: 1.3, rotation: 0, duration: 0.35, ease: 'back.out(2)' }, '-=0.15')
        .add(doSwap)
        .to(badge, { scale: 2.4, opacity: 0, duration: 0.35, ease: 'power1.in' }, '+=0.08')
        .to(circle, { opacity: 0, duration: 0.35, ease: 'power1.out' }, '<');
    },
  });

  // Lets CSS hand its fallback keyframes over to GSAP when GSAP is actually animating.
  if (g.document && gs()) g.document.documentElement.classList.add('gsap');
})(globalThis);
