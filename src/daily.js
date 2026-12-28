import * as THREE from 'three';
import { ensureNotBuried, createTextTexture } from './engine.js';
import { createSeededRng, getLocalDateString, randRange, randPick, shuffle } from './prng.js';

function mat(color, roughness = 0.55, metalness = 0.1) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

/**
 * Generates a deterministic daily 3D puzzle for the given YYYY-MM-DD date string.
 * Uses 6 tricky templates with randomized positions, angles, subtle sizes, and texts.
 * Every player on the same date gets the exact same puzzle, offline, with zero API calls.
 */
export function generateDailyPuzzle(dateStr = getLocalDateString()) {
  const rng = createSeededRng(`mokhak-3d-daily-${dateStr}`);
  const templateIndex = Math.floor(rng() * 6);

  const palettes = [
    { floor: '#eadfcb', main: '#64748b', accent: '#facc15' },
    { floor: '#dbeafe', main: '#334155', accent: '#fb7185' },
    { floor: '#dcfce7', main: '#475569', accent: '#f59e0b' },
    { floor: '#ede9fe', main: '#3f3f46', accent: '#38bdf8' },
  ];
  const pal = randPick(rng, palettes);

  const templates = [
    // Template 0: Tiny sphere hidden behind a rotated 3D blocker
    () => {
      const angle = randRange(rng, 0, Math.PI * 2);
      const radius = randRange(rng, 1.35, 1.85);
      const height = randRange(rng, 0.35, 1.35);
      const tinyScale = randRange(rng, 0.13, 0.19);
      return {
        id: `daily-${dateStr}`,
        isDaily: true,
        dateStr,
        title: 'لغز اليوم: المختبئ الصغير',
        question: 'أين تختبئ الجوهرة المتناهية الصغر اليوم؟',
        hint1: 'ابحث خلف المجسم الكبير، ليس كل شيء أمامك.',
        hint2: 'لفّ الكاميرا 360 درجة حول العمود حتى تلمح نقطة لامعة صغيرة واضغط عليها.',
        setup(engine, api) {
          engine.resetCamera([0, 3.6, 8.2], [0, 1.1, 0]);
          engine.addFloor(7.5, pal.floor);

          const blocker = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.8, 1.6), mat(pal.main, 0.75));
          blocker.position.set(0, 1.4, 0);
          blocker.rotation.y = angle;
          blocker.castShadow = true;
          engine.levelGroup.add(blocker);

          const target = new THREE.Mesh(new THREE.OctahedronGeometry(tinyScale), mat(pal.accent, 0.15, 0.8));
          const dir = new THREE.Vector3(-Math.sin(angle), 0, -Math.cos(angle));
          target.position.copy(dir).multiplyScalar(radius);
          target.position.y = height;
          engine.levelGroup.add(target);
          ensureNotBuried(target, [blocker], dir, 0.18);

          return {
            clickables: [blocker, target],
            onTap(obj) {
              if (obj === target) api.win('لغز اليوم اتحل! عينك حادّة جدًا.');
              else api.wrong('ليس هنا… دوّر الكاميرا أكتر!');
            },
          };
        },
      };
    },

    // Template 1: Subtle visual difference among 4 nearly identical cubes
    () => {
      const targetIdx = Math.floor(rng() * 4);
      const rivetSide = Math.floor(rng() * 4);
      return {
        id: `daily-${dateStr}`,
        isDaily: true,
        dateStr,
        title: 'لغز اليوم: الفرق الخفي',
        question: 'مكعب واحد فقط يحمل علامة دقيقة جدًا… اكتشفه!',
        hint1: 'التشابه مخادع، استخدم التكبير (Zoom) والتدوير.',
        hint2: 'ستجد نقطة ذهبية صغيرة جدًا على جانب واحد من أحد المكعبات الأربعة.',
        setup(engine, api) {
          engine.resetCamera([0, 3.4, 8.4], [0, 0.9, 0]);
          engine.addFloor(7.5, pal.floor);

          const coords = [[-1.9, -1.2], [1.9, -1.2], [-1.9, 1.2], [1.9, 1.2]];
          const cubes = coords.map(([x, z], i) => {
            const g = new THREE.Group();
            g.position.set(x, 0.75, z);
            const b = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), mat('#3b82f6', 0.45));
            b.castShadow = true;
            g.add(b);
            if (i === targetIdx) {
              const mark = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), mat(pal.accent, 0.15, 0.85));
              const offsets = [[0.6, 0.2, 0], [-0.6, -0.2, 0], [0, 0.25, -0.6], [0, -0.2, 0.6]];
              const [ox, oy, oz] = offsets[rivetSide];
              mark.position.set(ox, oy, oz);
              g.add(mark);
            }
            engine.levelGroup.add(g);
            return g;
          });

          return {
            clickables: cubes,
            onTap(obj) {
              if (obj === cubes[targetIdx]) api.win('دقة فائقة! خلّصت لغز اليوم.');
              else api.wrong('المكعب ده مطابق… ركّز وقرّب الكاميرا!');
            },
          };
        },
      };
    },

    // Template 2: Order 3 numbered blocks using a hidden clue in the question
    () => {
      const nums = shuffle(rng, [2, 5, 8]);
      const order = [...nums].sort((a, b) => a - b);
      const wordOrder = order.join(' ← ');
      return {
        id: `daily-${dateStr}`,
        isDaily: true,
        dateStr,
        title: 'لغز اليوم: الترتيب الذكي',
        question: `اضغط على المكعبات بالترتيب التصاعدي من الأصغر للأكبر!`,
        subText: 'انتبه: قد لا تكون كل الأرقام في نفس الاتجاه.',
        hint1: `ابدأ بالرقم الأصغر ثم الأكبر (${order[0]} أولاً).`,
        hint2: `الترتيب الصحيح هو: ${wordOrder}`,
        setup(engine, api) {
          engine.resetCamera([0, 3.6, 8.2], [0, 0.8, 0]);
          engine.addFloor(7.5, pal.floor);

          let step = 0;
          const blocks = nums.map((n, i) => {
            const tex = createTextTexture(String(n), { bg: '#ffffff', color: '#0f172a', font: 'bold 76px Cairo, sans-serif' });
            const m = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 1.25), new THREE.MeshStandardMaterial({ map: tex }));
            m.position.set((i - 1) * 2.2, 0.65, randRange(rng, -0.8, 0.8));
            m.rotation.y = randRange(rng, -0.9, 0.9);
            m.userData.num = n;
            m.castShadow = true;
            engine.levelGroup.add(m);
            return m;
          });

          return {
            clickables: blocks,
            onTap(obj) {
              if (obj.userData.num === order[step]) {
                obj.material.color.set('#86efac');
                step++;
                api.sfx.tap();
                if (step === order.length) api.win('ترتيب ممتاز! لغز اليوم انتهى بنجاح.');
              } else {
                step = 0;
                blocks.forEach((b) => b.material.color.set('#ffffff'));
                api.wrong('الترتيب غلط! بدأنا من الأول.');
              }
            },
          };
        },
      };
    },

    // Template 3: Merge two tiny glowing pieces
    () => {
      const startX = randRange(rng, 1.8, 2.7);
      const startZ = randRange(rng, -1.0, 1.4);
      return {
        id: `daily-${dateStr}`,
        isDaily: true,
        dateStr,
        title: 'لغز اليوم: الدمج السحري',
        question: 'ادمج القطعتين الصغيرتين معًا لتكوين النجمة الذهبية!',
        hint1: 'كل قطعة وحدها لا تكفي.',
        hint2: 'اسحب إحدى القطعتين فوق الأخرى حتى تندمجا معًا.',
        setup(engine, api) {
          engine.resetCamera([0, 4.4, 8.5], [0, 0.5, 0]);
          engine.addFloor(7.5, pal.floor);

          const p1 = new THREE.Mesh(new THREE.TetrahedronGeometry(0.42), mat('#0ea5e9', 0.25, 0.6));
          p1.position.set(-startX, 0.4, startZ);
          p1.userData = { dragPlane: 'xz', lockY: 0.4 };
          p1.castShadow = true;

          const p2 = new THREE.Mesh(new THREE.TetrahedronGeometry(0.42), mat('#f43f5e', 0.25, 0.6));
          p2.position.set(startX, 0.4, -startZ);
          p2.userData = { dragPlane: 'xz', lockY: 0.4 };
          p2.castShadow = true;

          engine.levelGroup.add(p1, p2);
          ensureNotBuried(p2, [p1], new THREE.Vector3(1, 0, 0), 0.5);

          let merged = false;
          return {
            draggables: [p1, p2],
            onDragMove() {
              if (!merged && p1.position.distanceTo(p2.position) < 0.85) {
                merged = true;
                api.sfx.merge();
                api.win('رائع! دمجت القطعتين وحلّيت لغز اليوم.');
              }
            },
          };
        },
      };
    },

    // Template 4: Timing a moving sphere through a gate
    () => {
      const speed = randRange(rng, 2.4, 3.6);
      return {
        id: `daily-${dateStr}`,
        isDaily: true,
        dateStr,
        title: 'لغز اليوم: دقة التوقيت',
        question: 'اضغط في اللحظة التي تلمس فيها الكرة البوابة!',
        hint1: 'راقب سرعة الحركة قبل الضغط.',
        hint2: 'اضغط عندما يتغيّر لون الكرة إلى الأخضر داخل الحلقة.',
        setup(engine, api) {
          engine.resetCamera([0, 3.2, 8.2], [0, 1.2, 0]);
          engine.addFloor(7.5, pal.floor);

          const gate = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.1, 14, 28), mat(pal.accent, 0.2, 0.8));
          gate.position.set(0, 1.4, 0);
          gate.rotation.y = Math.PI / 2;
          engine.levelGroup.add(gate);

          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), mat('#ef4444', 0.25));
          ball.position.set(-2.5, 1.4, 0);
          engine.levelGroup.add(ball);

          return {
            clickables: [ball, gate],
            onTap() {
              if (Math.abs(ball.position.x) < 0.62) api.win('يا سلام على التوقيت!');
              else api.wrong('فاتتك اللحظة! حاول تاني.');
            },
            onUpdate(_, t) {
              ball.position.x = Math.sin(t * speed) * 2.9;
              ball.material.color.set(Math.abs(ball.position.x) < 0.62 ? '#22c55e' : '#ef4444');
            },
          };
        },
      };
    },

    // Template 5: Shake the stubborn box to drop the gem
    () => {
      const boxColor = randPick(rng, ['#a855f7', '#0284c7', '#ea580c', '#16a34a']);
      return {
        id: `daily-${dateStr}`,
        isDaily: true,
        dateStr,
        title: 'لغز اليوم: الصندوق المقفول',
        question: 'أخرج الجوهرة من الصندوق… بدون أن تضغط عليه فقط!',
        hint1: 'الضغط لا يفتحه.',
        hint2: 'اسحب الصندوق يمينًا ويسارًا بسرعة (هزّ الصندوق) حتى تسقط الجوهرة.',
        setup(engine, api) {
          engine.resetCamera([0, 3.3, 7.6], [0, 1.2, 0]);
          engine.addFloor(7.5, pal.floor);

          const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), mat(boxColor, 0.4));
          box.position.set(0, 1.2, 0);
          box.castShadow = true;
          box.userData = { dragPlane: 'xz', lockY: 1.2 };
          engine.levelGroup.add(box);

          let done = false;
          return {
            draggables: [box],
            clickables: [box],
            onTap() {
              if (!done) api.wrong('مقفول! هزّه بدل ما تضغط عليه.');
            },
            onShake(obj, score) {
              if (obj === box && score > 150 && !done) {
                done = true;
                api.win('هزّة ممتازة! حلّيت لغز اليوم.');
              }
            },
            onDragEnd() {
              box.position.set(0, 1.2, 0);
            },
          };
        },
      };
    },
  ];

  return templates[templateIndex]();
}
