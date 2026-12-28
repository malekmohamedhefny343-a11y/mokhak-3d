import * as THREE from 'three';
import { ensureNotBuried, createTextTexture } from './engine.js';

function mat(color, roughness = 0.55, metalness = 0.1) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function makeKey(color = '#f59e0b', scale = 1) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, metalness: 0.75, roughness: 0.25 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 10, 20), m);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 10), m);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.36;
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.04), m);
  tooth1.position.set(0.46, -0.07, 0);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.04), m);
  tooth2.position.set(0.54, -0.05, 0);
  g.add(ring, shaft, tooth1, tooth2);
  g.scale.setScalar(scale);
  return g;
}

export const LEVELS = [
  // 1. Tiny key hidden behind a 3D statue (rotate camera)
  {
    id: 1,
    title: 'المفتاح المفقود',
    question: 'أين اختفى المفتاح الذهبي؟',
    hint1: 'من قال إن كل شيء يظهر من الأمام؟',
    hint2: 'لفّ الكاميرا 180 درجة خلف العمود الضخم وستجد مفتاحًا صغيرًا جدًا!',
    setup(engine, api) {
      engine.resetCamera([0, 3.6, 8.2], [0, 1.3, 0]);
      engine.addFloor(7, '#eadfcb');

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 2.2), mat('#64748b', 0.8));
      pillar.position.set(0, 1.6, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      engine.levelGroup.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 2.5), mat('#94a3b8', 0.7));
      cap.position.set(0, 3.25, 0);
      cap.castShadow = true;
      engine.levelGroup.add(cap);

      // Decoy front gems
      const decoy = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), mat('#38bdf8', 0.2, 0.4));
      decoy.position.set(0, 1.4, 1.3);
      decoy.castShadow = true;
      engine.levelGroup.add(decoy);

      // Tiny hidden key behind pillar
      const key = makeKey('#facc15', 0.52);
      key.position.set(0.1, 0.55, -1.25);
      key.rotation.z = Math.PI / 5;
      engine.levelGroup.add(key);
      ensureNotBuried(key, [pillar], new THREE.Vector3(0, 0, -1), 0.16);

      return {
        clickables: [decoy, pillar, key],
        onTap(obj) {
          if (obj === key) {
            api.win('عينك صقر! لقيته ورا العمود.');
          } else {
            api.wrong();
          }
        },
      };
    },
  },

  // 2. Drag a word from the question text into the 3D scene
  {
    id: 2,
    title: 'أذب الجليد',
    question: 'استخدم [[النار]] لإذابة المكعب الثلجي وكشف الجوهرة.',
    subText: 'جرّب سحب الكلمة المميّزة من السؤال إلى المشهد!',
    hint1: 'الكلمات ليست للقراءة فقط أحيانًا…',
    hint2: 'اسحب كلمة «النار» من نص السؤال وأفلتها مباشرة فوق المكعب الثلجي.',
    setup(engine, api) {
      engine.resetCamera([0, 3.5, 7.6], [0, 1.0, 0]);
      engine.addFloor(7, '#dbeafe');

      const ice = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 2.0, 2.0),
        new THREE.MeshStandardMaterial({
          color: '#7dd3fc',
          transparent: true,
          opacity: 0.72,
          roughness: 0.1,
          metalness: 0.1,
        })
      );
      ice.position.set(0, 1.0, 0);
      ice.castShadow = true;
      engine.levelGroup.add(ice);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), mat('#f43f5e', 0.15, 0.5));
      gem.position.set(0, 0.9, 0);
      engine.levelGroup.add(gem);

      let melted = false;

      return {
        clickables: [ice],
        dropTargets: [ice],
        onTap() {
          if (!melted) api.wrong('المكعب متجمّد… الضرب مش هيدوّبه!');
        },
        onWordDrop(word, target) {
          if (word === 'النار' && target === ice) {
            melted = true;
            ice.visible = false;
            gem.scale.setScalar(1.35);
            api.win('ذكي جدًا! سحبت الكلمة من السؤال وذوّبت الثلج.');
            return true;
          }
          api.wrong();
          return false;
        },
        onUpdate(_, t) {
          gem.rotation.y = t * 1.6;
        },
      };
    },
  },

  // 3. Combine two small pieces to forge a tool
  {
    id: 3,
    title: 'اصنع الأداة',
    question: 'اكسر الصندوق الحجري لتأخذ التاج بداخله.',
    hint1: 'يداك وحدهما لا تكفيان… هناك قطعتان صغيرتان في المشهد.',
    hint2: 'اسحب المقبض الخشبي فوق الرأس الحديدي لدمجهما في مطرقة، ثم اسحب المطرقة إلى الصندوق!',
    setup(engine, api) {
      engine.resetCamera([0, 4.4, 8.8], [0, 0.8, 0]);
      engine.addFloor(7.5, '#f3e8d2');

      const box = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 1.7), mat('#94a3b8', 0.85));
      box.position.set(0, 0.75, -0.8);
      box.castShadow = true;
      engine.levelGroup.add(box);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.1, 12), mat('#92400e', 0.75));
      handle.rotation.z = Math.PI / 2;
      handle.position.set(-2.1, 0.18, 1.5);
      handle.castShadow = true;
      handle.userData = { dragPlane: 'xz', lockY: 0.25 };
      engine.levelGroup.add(handle);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.36), mat('#334155', 0.35, 0.75));
      head.position.set(2.1, 0.22, 1.5);
      head.castShadow = true;
      head.userData = { dragPlane: 'xz', lockY: 0.25 };
      engine.levelGroup.add(head);

      const hammer = new THREE.Group();
      const hShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.15, 12), mat('#92400e', 0.75));
      hShaft.position.y = 0;
      const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.34, 0.34), mat('#f59e0b', 0.25, 0.8));
      hHead.position.y = 0.55;
      hammer.add(hShaft, hHead);
      hammer.visible = false;
      hammer.userData = { dragPlane: 'xz', lockY: 0.75 };
      engine.levelGroup.add(hammer);

      const draggables = [handle, head];
      let forged = false;

      return {
        draggables,
        clickables: [box],
        onTap(obj) {
          if (obj === box && !forged) api.wrong('الصندوق صلب جدًا! محتاج أداة.');
        },
        onDragMove(obj) {
          if (!forged) {
            if (handle.position.distanceTo(head.position) < 0.85) {
              forged = true;
              hammer.position.copy(handle.position).lerp(head.position, 0.5);
              hammer.position.y = 0.75;
              handle.visible = false;
              head.visible = false;
              hammer.visible = true;
              draggables.length = 0;
              draggables.push(hammer);
              api.sfx.merge();
              api.toast('ممتاز! صنعت مطرقة! اسحبها للصندوق الآن.', 'info');
            }
          } else if (obj === hammer) {
            if (hammer.position.distanceTo(box.position) < 1.35) {
              box.visible = false;
              api.win('مهندس عبقري! دمجت القطعتين وكسرت الصندوق.');
            }
          }
        },
      };
    },
  },

  // 4. Subtle visual difference only visible when zooming in
  {
    id: 4,
    title: 'المجسم المخالف',
    question: 'يوجد مجسم واحد مختلف بتفصيلة دقيقة جدًا… اضغط عليه!',
    hint1: 'لا تحكم من بعيد، قرّب الكاميرا (Zoom) ولفّ حول كل مجسم.',
    hint2: 'أحد المكعبات الثلاثة له مسمار ذهبي متناهي الصغر على أحد جوانبه!',
    setup(engine, api) {
      engine.resetCamera([0, 2.8, 7.8], [0, 1.0, 0]);
      engine.addFloor(7.5, '#f1f5f9');

      const colors = '#3b82f6';
      const cubes = [];
      const positions = [-2.5, 0, 2.5];
      const targetIdx = 2; // Right cube has tiny golden rivet on its side

      positions.forEach((x, i) => {
        const g = new THREE.Group();
        g.position.set(x, 0.9, 0);
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), mat(colors, 0.45));
        body.castShadow = true;
        body.receiveShadow = true;
        g.add(body);

        if (i === targetIdx) {
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), mat('#facc15', 0.2, 0.8));
          rivet.position.set(0.67, 0.28, -0.25);
          g.add(rivet);
        }

        engine.levelGroup.add(g);
        cubes.push(g);
      });

      return {
        clickables: cubes,
        onTap(obj) {
          if (obj === cubes[targetIdx]) {
            api.win('دقة ملاحظة أسطورية! شفت المسمار الصغير.');
          } else {
            api.wrong('المجسم ده سليم… قرّب أكتر ودوّر حواليهم!');
          }
        },
      };
    },
  },

  // 5. Shake/wiggle instead of tapping
  {
    id: 5,
    title: 'الشجرة العنيدة',
    question: 'أنزل التفاحة الذهبية من الشجرة!',
    hint1: 'الضغط العادي لا يُسقط شيئًا…',
    hint2: 'اسحب الشجرة يمينًا ويسارًا بسرعة (هزّها) حتى تسقط التفاحة!',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 7.8], [0, 1.6, 0]);
      engine.addFloor(7.5, '#dcfce7');

      const tree = new THREE.Group();
      tree.position.set(0, 0, 0);
      tree.userData = { dragPlane: 'xz', lockY: 0 };

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.2, 14), mat('#78350f', 0.85));
      trunk.position.y = 1.1;
      trunk.castShadow = true;

      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), mat('#22c55e', 0.7));
      crown.position.y = 2.7;
      crown.castShadow = true;

      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), mat('#facc15', 0.2, 0.7));
      apple.position.set(0.65, 2.35, 0.95);
      apple.castShadow = true;

      tree.add(trunk, crown, apple);
      engine.levelGroup.add(tree);

      let falling = false;

      return {
        draggables: [tree],
        clickables: [tree, apple],
        onTap() {
          if (!falling) api.wrong('الضغط مش هينزّلها… جرّب تهزّها!');
        },
        onShake(obj, score) {
          if (obj === tree && score > 160 && !falling) {
            falling = true;
            api.win('هزّة تمام! وقّعت التفاحة الذهبية.');
          }
        },
        onDragEnd() {
          tree.position.x = 0;
          tree.position.z = 0;
        },
        onUpdate(dt) {
          if (falling && apple.position.y > 0.24) {
            apple.position.y -= dt * 4.5;
          }
        },
      };
    },
  },

  // 6. Hidden red button underneath the table
  {
    id: 6,
    title: 'الزرّ السري',
    question: 'اضغط على الزرّ الأحمر المخفي في هذه الغرفة.',
    hint1: 'النظر من الأعلى لن ينفع أبدًا…',
    hint2: 'ارفع الكاميرا من تحت الطاولة لترى الزر الأحمر الملتصق بأسفلها!',
    setup(engine, api) {
      engine.resetCamera([0, 3.8, 7.6], [0, 1.4, 0]);
      engine.addFloor(7.5, '#f5ebe0');

      const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 2.4), mat('#a16207', 0.6));
      top.position.set(0, 1.8, 0);
      top.castShadow = true;
      top.receiveShadow = true;
      engine.levelGroup.add(top);

      const legGeo = new THREE.BoxGeometry(0.24, 1.8, 0.24);
      [[-1.4, -0.9], [1.4, -0.9], [-1.4, 0.9], [1.4, 0.9]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, mat('#78350f', 0.7));
        leg.position.set(lx, 0.9, lz);
        leg.castShadow = true;
        engine.levelGroup.add(leg);
      });

      // Decoy blue button on top
      const decoy = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.14, 18), mat('#3b82f6', 0.3));
      decoy.position.set(0, 2.01, 0);
      engine.levelGroup.add(decoy);

      // Real red button underneath
      const redBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.16, 18), mat('#ef4444', 0.25));
      redBtn.position.set(0.5, 1.62, 0);
      engine.levelGroup.add(redBtn);

      return {
        clickables: [decoy, redBtn],
        onTap(obj) {
          if (obj === redBtn) api.win('ذكي! بصّيت تحت الطاولة ولقيته.');
          else api.wrong('ده زرّ أزرق عادي… دوّر تحت!');
        },
      };
    },
  },

  // 7. Timing puzzle: tap when moving ring passes through golden gate
  {
    id: 7,
    title: 'اللحظة الذهبية',
    question: 'اضغط في الشاشة لحظة مرور الكرة داخل البوابة الذهبية!',
    hint1: 'انتظر التوقيت الصحيح، لا تتعجّل.',
    hint2: 'اضغط على البوابة أو الكرة عندما تكون الكرة بالمنتصف تمامًا.',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 8.2], [0, 1.2, 0]);
      engine.addFloor(7.5, '#f1f5f9');

      const gate = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.11, 14, 30), mat('#f59e0b', 0.2, 0.8));
      gate.position.set(0, 1.4, 0);
      gate.rotation.y = Math.PI / 2;
      engine.levelGroup.add(gate);

      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 18), mat('#ef4444', 0.25));
      ball.position.set(-3, 1.4, 0);
      ball.castShadow = true;
      engine.levelGroup.add(ball);

      return {
        clickables: [ball, gate],
        onTap() {
          if (Math.abs(ball.position.x) < 0.65) {
            api.win('توقيت خرافي! في اللحظة المثالية.');
          } else {
            api.wrong('لسه بدري أو فاتت! ركّز في التوقيت.');
          }
        },
        onUpdate(_, t) {
          ball.position.x = Math.sin(t * 2.9) * 3.1;
          ball.material.color.set(Math.abs(ball.position.x) < 0.65 ? '#22c55e' : '#ef4444');
        },
      };
    },
  },

  // 8. Hidden number on the back of a cube -> tap matching pillar
  {
    id: 8,
    title: 'الرقم المخبّأ',
    question: 'أي عمود يطابق الرقم المكتوب خلف المكعب؟',
    hint1: 'لا تخمّن الرقم… اقرأه بنفسك من الجانب الخلفي.',
    hint2: 'لفّ الكاميرا خلف المكعب لترى الرقم (7) ثم اضغط على العمود رقم 7.',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 8.6], [0, 1.3, 0]);
      engine.addFloor(7.5, '#ede9fe');

      const frontTex = createTextTexture('؟', { bg: '#ffffff', color: '#475569' });
      const backTex = createTextTexture('7', { bg: '#fef08a', color: '#854d0e', font: 'bold 80px Cairo, sans-serif' });
      const sideMat = mat('#cbd5e1', 0.5);
      const mats = [
        sideMat,
        sideMat,
        sideMat,
        sideMat,
        new THREE.MeshStandardMaterial({ map: frontTex }),
        new THREE.MeshStandardMaterial({ map: backTex }),
      ];
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), mats);
      cube.position.set(0, 2.5, 0);
      cube.castShadow = true;
      engine.levelGroup.add(cube);

      const nums = [3, 7, 9];
      const pillars = nums.map((n, idx) => {
        const tex = createTextTexture(String(n), { bg: '#e2e8f0', color: '#1e293b', font: 'bold 76px Cairo, sans-serif' });
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshStandardMaterial({ map: tex }));
        p.position.set((idx - 1) * 2.1, 0.55, 1.2);
        p.userData.num = n;
        p.castShadow = true;
        engine.levelGroup.add(p);
        return p;
      });

      return {
        clickables: pillars,
        onTap(obj) {
          if (obj.userData.num === 7) api.win('قريتها صح! الرقم فعلاً 7.');
          else api.wrong('بتخمّن وخلاص؟ لفّ الكاميرا ورا المكعب!');
        },
      };
    },
  },

  // 9. Drag the dark cloud away so the sun wakes the flower
  {
    id: 9,
    title: 'افتح طريق الشمس',
    question: 'ساعد الوردة الصغيرة لتتفتح من جديد!',
    hint1: 'الوردة تحتاج ضوءًا… ما الذي يحجبه عنها؟',
    hint2: 'اسحب السحابة الرمادية بعيدًا عن الشمس.',
    setup(engine, api) {
      engine.resetCamera([0, 3.3, 8.2], [0, 1.5, 0]);
      engine.addFloor(7.5, '#ecfccb');

      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.65, 20, 20), mat('#facc15', 0.2, 0.1));
      sun.position.set(0, 3.1, -0.5);
      engine.levelGroup.add(sun);

      const cloud = new THREE.Group();
      cloud.position.set(0, 2.7, 0.45);
      cloud.userData = { dragPlane: 'xy', lockY: undefined };
      const cMat = mat('#64748b', 0.8);
      [[-0.6, 0, 0.45], [0, 0.2, 0.58], [0.6, 0, 0.45]].forEach(([x, y, r]) => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 14), cMat);
        s.position.set(x, y, 0);
        cloud.add(s);
      });
      engine.levelGroup.add(cloud);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 10), mat('#16a34a'));
      stem.position.set(0, 0.55, 0);
      engine.levelGroup.add(stem);

      const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32), mat('#ec4899', 0.4));
      flower.position.set(0, 1.2, 0);
      flower.scale.setScalar(0.55);
      engine.levelGroup.add(flower);

      let solved = false;

      return {
        draggables: [cloud],
        clickables: [flower],
        onTap() {
          if (!solved) api.wrong('الوردة لسه بردانة من الضلّ!');
        },
        onDragMove() {
          if (!solved && cloud.position.distanceTo(sun.position) > 2.2) {
            solved = true;
            flower.scale.setScalar(1.35);
            api.win('نورت الدنيا! الوردة تفتحت.');
          }
        },
      };
    },
  },

  // 10. Final boss: drag word [[مفتاح]] onto the hidden lock on the back of the safe
  {
    id: 10,
    title: 'الخزنة الأخيرة',
    question: 'معك [[مفتاح]] سحري… أين تضعه لتفتح الخزنة؟',
    subText: 'تلميح خبيث: القفل مش قدّامك!',
    hint1: 'هناك خطوتان: تدوير الكاميرا + استخدام كلمة من السؤال.',
    hint2: 'لفّ الكاميرا خلف الخزنة ثم اسحب كلمة «مفتاح» من السؤال فوق القفل الذهبي.',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 8.0], [0, 1.2, 0]);
      engine.addFloor(7.5, '#fef3c7');

      const safe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.0), mat('#1e293b', 0.35, 0.65));
      safe.position.set(0, 1.1, 0);
      safe.castShadow = true;
      engine.levelGroup.add(safe);

      // Front decoy wheel
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 12, 24), mat('#94a3b8', 0.3, 0.8));
      wheel.position.set(0, 1.1, 1.05);
      engine.levelGroup.add(wheel);

      // Hidden tiny lock on the back
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.16), mat('#facc15', 0.2, 0.85));
      lock.position.set(0, 1.05, -1.12);
      engine.levelGroup.add(lock);
      ensureNotBuried(lock, [safe], new THREE.Vector3(0, 0, -1), 0.1);

      return {
        clickables: [wheel, safe, lock],
        dropTargets: [lock, safe],
        onTap() {
          api.wrong('العجلة ديكور… دوّر على القفل الحقيقي!');
        },
        onWordDrop(word, target) {
          if (word === 'مفتاح' && target === lock) {
            safe.rotation.y = Math.PI / 5;
            api.win('مبروك! خلّصت الـ 10 مراحل وطلعت عبقري 3D!');
            return true;
          }
          api.wrong('جرّب تودّي الكلمة للقفل اللي ورا!');
          return false;
        },
      };
    },
  },
];
