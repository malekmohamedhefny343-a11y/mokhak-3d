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
            api.win('ممتاز! فتحت الخزنة، بس الجاي أصعب بكتير!');
            return true;
          }
          api.wrong('جرّب تودّي الكلمة للقفل اللي ورا!');
          return false;
        },
      };
    },
  },

  // 11. Deceptive 3D block count (hidden row behind!)
  {
    id: 11,
    title: 'كم مكعب في المشهد؟',
    question: 'احسب عدد المكعبات بدقة… واضغط على الإجابة الصحيحة!',
    hint1: 'لا تعدّ من زاوية واحدة، فيه حاجة مستخبية ورا.',
    hint2: 'لفّ الكاميرا خلف الهرم هتلاقي مكعب إضافي مخفي… المجموع 5 مكعبات!',
    setup(engine, api) {
      engine.resetCamera([0, 3.0, 8.8], [0, 1.0, 0]);
      engine.addFloor(7.5, '#e0f2fe');

      const blockGeo = new THREE.BoxGeometry(1.0, 1.0, 1.0);
      const bMat = mat('#0284c7', 0.45);
      // 4 visible front + 1 hidden right behind the middle-top
      [[-1.05, 0.5, 0], [0, 0.5, 0], [1.05, 0.5, 0], [0, 1.52, 0], [0, 0.5, -1.05]].forEach(([x, y, z]) => {
        const m = new THREE.Mesh(blockGeo, bMat);
        m.position.set(x, y, z);
        m.castShadow = true;
        engine.levelGroup.add(m);
      });

      const choices = [4, 5, 6];
      const pads = choices.map((n, i) => {
        const tex = createTextTexture(String(n), { bg: '#ffffff', color: '#0f172a', font: 'bold 72px Cairo, sans-serif' });
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 1.1), new THREE.MeshStandardMaterial({ map: tex }));
        p.position.set((i - 1) * 1.9, 0.3, 2.2);
        p.userData.num = n;
        engine.levelGroup.add(p);
        return p;
      });

      return {
        clickables: pads,
        onTap(obj) {
          if (obj.userData.num === 5) api.win('يا نجم! شفت المكعب الخامس اللي ورا.');
          else api.wrong('بتعدّ من قدام بس؟ لفّ الكاميرا!');
        },
      };
    },
  },

  // 12. Do NOT press the red button — drag it aside!
  {
    id: 12,
    title: 'لا تضغط الأحمر!',
    question: 'اضغط على الزرّ الأخضر للفوز فورًا.',
    hint1: 'لو ضغطت الزر الأحمر هتخسر المحاولة.',
    hint2: 'اسحب الزر الأحمر الضخم بعيدًا لتجد الزر الأخضر تحته!',
    setup(engine, api) {
      engine.resetCamera([0, 4.0, 7.2], [0, 0.5, 0]);
      engine.addFloor(7.5, '#fee2e2');

      const red = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.45, 28), mat('#ef4444', 0.3));
      red.position.set(0, 0.28, 0);
      red.castShadow = true;
      red.userData = { dragPlane: 'xz', lockY: 0.28 };
      engine.levelGroup.add(red);

      const green = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.18, 22), mat('#22c55e', 0.25));
      green.position.set(0, 0.09, 0);
      engine.levelGroup.add(green);

      return {
        draggables: [red],
        clickables: [red, green],
        onTap(obj) {
          if (obj === green) api.win('خبث عالي! سحبت الأحمر ولقيت الأخضر تحته.');
          else api.wrong('قلتلك الزر الأخضر… ده أحمر!');
        },
      };
    },
  },

  // 13. Drag word [[5]] onto the ? block
  {
    id: 13,
    title: 'المعادلة الملعوبة',
    question: 'حلّ المعادلة: 8 - 3 = ؟ (ضع [[5]] في مكانها الصحيح)',
    subText: 'مش لازم تكتب… اسحب!',
    hint1: 'الإجابة موجودة أمام عينك داخل السؤال نفسه.',
    hint2: 'اسحب الرقم [[5]] من نص السؤال وأفلته فوق علامة الاستفهام (؟).',
    setup(engine, api) {
      engine.resetCamera([0, 2.8, 7.8], [0, 1.0, 0]);
      engine.addFloor(7.5, '#fef9c3');

      const eqTex = createTextTexture('8 - 3 =', { width: 384, height: 128, bg: '#ffffff', color: '#0f172a', font: 'bold 64px Cairo, sans-serif' });
      const eq = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 0.4), new THREE.MeshStandardMaterial({ map: eqTex }));
      eq.position.set(-0.8, 1.1, 0);
      engine.levelGroup.add(eq);

      const qTex = createTextTexture('؟', { bg: '#fde047', color: '#854d0e', font: 'bold 78px Cairo, sans-serif' });
      const qBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.6), new THREE.MeshStandardMaterial({ map: qTex }));
      qBox.position.set(1.5, 1.1, 0);
      engine.levelGroup.add(qBox);

      return {
        clickables: [qBox, eq],
        dropTargets: [qBox],
        onTap() {
          api.wrong('الضغط مش هيكتب الرقم… اسحبه!');
        },
        onWordDrop(word, target) {
          if (word === '5' && target === qBox) {
            api.win('سهلة عليك! بس اللي جاي أخبي.');
            return true;
          }
          api.wrong();
          return false;
        },
      };
    },
  },

  // 14. Tiny hidden glowing orb behind a crate
  {
    id: 14,
    title: 'المصباح المفقود',
    question: 'اعثر على الكرة المضيئة الصغيرة جدًا خلف الصناديق!',
    hint1: 'الصناديق تخفي شيئًا أصغر بكثير منها.',
    hint2: 'لفّ الكاميرا وقرّب الزاوية الخلفية اليسرى لتضغط على الكرة الصفراء الصغيرة.',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 8.2], [0, 1.0, 0]);
      engine.addFloor(7.5, '#cbd5e1');

      const crates = [];
      [[-1.3, 0.7, 0.2], [0.2, 0.9, -0.2], [1.4, 0.65, 0.4]].forEach(([x, h, z]) => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(1.2, h * 2, 1.2), mat('#475569', 0.8));
        c.position.set(x, h, z);
        c.castShadow = true;
        engine.levelGroup.add(c);
        crates.push(c);
      });

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), mat('#facc15', 0.1, 0.2));
      orb.position.set(-1.35, 0.35, -0.95);
      engine.levelGroup.add(orb);
      ensureNotBuried(orb, crates, new THREE.Vector3(0, 0, -1), 0.18);

      return {
        clickables: [...crates, orb],
        onTap(obj) {
          if (obj === orb) api.win('تركيزك جبار! لقيتها في الظلام.');
          else api.wrong('مجرد صندوق فاضي… لفّ الكاميرا!');
        },
      };
    },
  },

  // 15. Balance the scale by dragging a hidden weight
  {
    id: 15,
    title: 'الميزان المختل',
    question: 'اجعل الميزان متوازنًا!',
    hint1: 'تحتاج ثقلًا آخر… ليس ظاهرًا أمامك مباشرة.',
    hint2: 'اسحب الكرة الحديدية الصغيرة المخبّأة خلف القاعدة وضعها على الكفة الفارغة.',
    setup(engine, api) {
      engine.resetCamera([0, 3.5, 8.5], [0, 1.2, 0]);
      engine.addFloor(7.5, '#f1f5f9');

      const base = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.3, 16), mat('#475569', 0.6));
      base.position.set(0, 0.65, 0);
      engine.levelGroup.add(base);

      const beam = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.4), mat('#92400e', 0.7));
      beam.position.set(0, 1.3, 0);
      beam.rotation.z = 0.2;
      engine.levelGroup.add(beam);

      const heavyLeft = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), mat('#334155', 0.3, 0.7));
      heavyLeft.position.set(-1.8, 1.32, 0);
      engine.levelGroup.add(heavyLeft);

      const targetZone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 16), mat('#94a3b8', 0.6));
      targetZone.position.set(1.8, 1.75, 0);
      engine.levelGroup.add(targetZone);

      const hiddenWeight = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), mat('#f59e0b', 0.2, 0.8));
      hiddenWeight.position.set(0.1, 0.38, -1.65);
      hiddenWeight.userData = { dragPlane: 'xz', lockY: 0.38 };
      engine.levelGroup.add(hiddenWeight);
      ensureNotBuried(hiddenWeight, [base], new THREE.Vector3(0, 0, -1), 0.25);

      let balanced = false;

      return {
        draggables: [hiddenWeight],
        clickables: [beam, heavyLeft],
        onTap() {
          if (!balanced) api.wrong('الميزان مائل… محتاج ثقل تاني!');
        },
        onDragMove(obj) {
          if (!balanced && obj === hiddenWeight) {
            const dx = Math.abs(hiddenWeight.position.x - 1.8);
            const dz = Math.abs(hiddenWeight.position.z);
            if (dx < 0.75 && dz < 0.9) {
              balanced = true;
              beam.rotation.z = 0;
              hiddenWeight.position.set(1.8, 1.72, 0);
              api.win('اتوزن الميزان! ذكاء عالي.');
            }
          }
        },
      };
    },
  },

  // 16. Hidden real time on the back of a 3D clock cube
  {
    id: 16,
    title: 'الساعة الكذّابة',
    question: 'ما هو الوقت الحقيقي المخفي خلف الساعة؟',
    hint1: 'الواجهة الأمامية مرسومة للخداع فقط.',
    hint2: 'لفّ الكاميرا خلف المكعب لترى (09:00) ثم اضغط عليها بالأسفل.',
    setup(engine, api) {
      engine.resetCamera([0, 3.1, 8.5], [0, 1.3, 0]);
      engine.addFloor(7.5, '#f8fafc');

      const fTex = createTextTexture('12:00', { bg: '#ffffff', color: '#475569', font: 'bold 60px Cairo, sans-serif' });
      const bTex = createTextTexture('09:00', { bg: '#dcfce7', color: '#166534', font: 'bold 60px Cairo, sans-serif' });
      const sMat = mat('#cbd5e1', 0.5);
      const clock = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 0.8), [
        sMat, sMat, sMat, sMat,
        new THREE.MeshStandardMaterial({ map: fTex }),
        new THREE.MeshStandardMaterial({ map: bTex }),
      ]);
      clock.position.set(0, 2.2, 0);
      engine.levelGroup.add(clock);

      const opts = ['12:00', '06:00', '09:00'];
      const buttons = opts.map((t, i) => {
        const tex = createTextTexture(t, { bg: '#e2e8f0', color: '#0f172a', font: 'bold 52px Cairo, sans-serif' });
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 0.7), new THREE.MeshStandardMaterial({ map: tex }));
        m.position.set((i - 1) * 2.0, 0.4, 1.6);
        m.userData.time = t;
        engine.levelGroup.add(m);
        return m;
      });

      return {
        clickables: buttons,
        onTap(obj) {
          if (obj.userData.time === '09:00') api.win('صح! ما اتخدعتش بالـ 12:00.');
          else api.wrong('بتبص من قدام بس؟ لفّ الكاميرا ورا الساعة!');
        },
      };
    },
  },

  // 17. Tap the unique upside-down / tilted number
  {
    id: 17,
    title: 'المتمرد الوحيد',
    question: 'أحد المكعبات يدور عكس الجميع… اضغط عليه بعد التركيز!',
    hint1: 'كلهم يدورون في نفس الاتجاه ماعدا واحدًا.',
    hint2: 'راقب اتجاه دوران المكعب الأوسط أو الأيمن ببطء.',
    setup(engine, api) {
      engine.resetCamera([0, 2.8, 8.2], [0, 1.1, 0]);
      engine.addFloor(7.5, '#ede9fe');

      const cubes = [];
      const weirdIdx = 1;
      [-2.2, 0, 2.2].forEach((x, i) => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), mat('#6366f1', 0.4));
        c.position.set(x, 1.15, 0);
        c.castShadow = true;
        engine.levelGroup.add(c);
        cubes.push({ mesh: c, dir: i === weirdIdx ? -1 : 1 });
      });

      return {
        clickables: cubes.map((c) => c.mesh),
        onTap(obj) {
          if (obj === cubes[weirdIdx].mesh) api.win('لاحظتها بسرعة! عكس الاتجاه فعلاً.');
          else api.wrong('ده ماشي مع الجماعة… ركّز أكتر!');
        },
        onUpdate(dt) {
          cubes.forEach((c) => {
            c.mesh.rotation.y += dt * 1.1 * c.dir;
          });
        },
      };
    },
  },

  // 18. Drag the cage upward to free the golden star
  {
    id: 18,
    title: 'حرّر النجمة!',
    question: 'أخرج النجمة الذهبية من القفص واضغط عليها!',
    hint1: 'لا يمكنك لمس النجمة طالما القفص فوقها.',
    hint2: 'اسحب القفص نفسه بعيدًا ثم اضغط على النجمة!',
    setup(engine, api) {
      engine.resetCamera([0, 3.0, 8.0], [0, 1.0, 0]);
      engine.addFloor(7.5, '#fef3c7');

      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), mat('#facc15', 0.15, 0.85));
      star.position.set(0, 0.8, 0);
      engine.levelGroup.add(star);

      const cage = new THREE.Group();
      cage.position.set(0, 1.0, 0);
      cage.userData = { dragPlane: 'xz', lockY: 1.0 };
      const barMat = mat('#334155', 0.4, 0.8);
      [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(([bx, bz]) => {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 10), barMat);
        bar.position.set(bx, 0, bz);
        cage.add(bar);
      });
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 1.55), barMat);
      roof.position.y = 1.0;
      cage.add(roof);
      engine.levelGroup.add(cage);

      return {
        draggables: [cage],
        clickables: [star],
        onTap(obj) {
          if (obj === star) {
            if (cage.position.distanceTo(star.position) > 1.4) {
              api.win('حرية! سحبت القفص وأنقذت النجمة.');
            } else {
              api.wrong('النجمة لسه محبوسة… اسحب القفص بعيد!');
            }
          }
        },
        onUpdate(_, t) {
          star.rotation.y = t * 2;
        },
      };
    },
  },

  // 19. Three decoy doors — tiny hidden trapdoor behind!
  {
    id: 19,
    title: 'الباب الحقيقي',
    question: 'الأبواب الثلاثة كلها خداع… أين المخرج الحقيقي؟',
    hint1: 'كل باب ملوّن سيخدعك.',
    hint2: 'لفّ الكاميرا خلف الجدار لتجد الفتحة الذهبية الصغيرة في الأرض!',
    setup(engine, api) {
      engine.resetCamera([0, 3.0, 8.6], [0, 1.2, 0]);
      engine.addFloor(7.5, '#e2e8f0');

      const wall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.6, 0.45), mat('#64748b', 0.8));
      wall.position.set(0, 1.3, 0);
      engine.levelGroup.add(wall);

      const doors = [
        { x: -1.8, c: '#ef4444' },
        { x: 0, c: '#3b82f6' },
        { x: 1.8, c: '#22c55e' },
      ].map(({ x, c }) => {
        const d = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.8, 0.14), mat(c, 0.5));
        d.position.set(x, 0.9, 0.28);
        engine.levelGroup.add(d);
        return d;
      });

      const trapdoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.95), mat('#facc15', 0.2, 0.8));
      trapdoor.position.set(0, 0.08, -1.55);
      engine.levelGroup.add(trapdoor);

      return {
        clickables: [...doors, trapdoor],
        onTap(obj) {
          if (obj === trapdoor) api.win('ذكي جدًا! لقيت المخرج السري ورا الجدار.');
          else api.wrong('ده باب مزيف… دوّر ورا الجدار!');
        },
      };
    },
  },

  // 20. Final Boss: Rotate behind + Drag word [[نور]] onto hidden crystal
  {
    id: 20,
    title: 'الزعيم الأخير 👑',
    question: 'أعد [[نور]] الحقيقة إلى البلورة المخفية!',
    subText: 'تلميح أخير: الخدعة ليست من الأمام أبدًا.',
    hint1: 'ستحتاج تدوير الكاميرا 180 درجة + استخدام كلمة من السؤال.',
    hint2: 'لفّ خلف المسلة السوداء، ثم اسحب كلمة [[نور]] وأفلتها فوق البلورة الصغيرة!',
    setup(engine, api) {
      engine.resetCamera([0, 3.6, 8.6], [0, 1.5, 0]);
      engine.addFloor(8.0, '#1e293b');

      const monolith = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.6, 1.2), mat('#0f172a', 0.3, 0.6));
      monolith.position.set(0, 1.8, 0);
      monolith.castShadow = true;
      engine.levelGroup.add(monolith);

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), mat('#38bdf8', 0.15, 0.8));
      crystal.position.set(0, 1.1, -1.15);
      engine.levelGroup.add(crystal);
      ensureNotBuried(crystal, [monolith], new THREE.Vector3(0, 0, -1), 0.2);

      return {
        clickables: [monolith, crystal],
        dropTargets: [crystal, monolith],
        onTap() {
          api.wrong('المسلة صامتة… هات الكلمة من السؤال وحطها ورا!');
        },
        onWordDrop(word, target) {
          if (word === 'نور' && target === crystal) {
            crystal.scale.setScalar(2.0);
            crystal.material.color.set('#facc15');
            api.win('رائع! بس دي لسه البداية… استعد للجحيم الحقيقي!');
            return true;
          }
          api.wrong('اسحب كلمة «نور» على البلورة اللي ورا المسلة!');
          return false;
        },
        onUpdate(_, t) {
          crystal.rotation.y = t * 2.2;
        },
      };
    },
  },

  // 21. Tiny screw underneath the floor pedestal
  {
    id: 21,
    title: 'تحت السجادة',
    question: 'أين يخفي البرج الزرّ الأصغر في اللعبة؟',
    hint1: 'كل الجوانب الأربعة فاضية.',
    hint2: 'ارفع الكاميرا من تحت الأرضية تمامًا لتضغط على النقطة الذهبية أسفل القاعدة!',
    setup(engine, api) {
      engine.resetCamera([0, 3.6, 8.2], [0, 1.3, 0]);
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 3.2), mat('#cbd5e1', 0.8));
      base.position.set(0, 1.0, 0);
      engine.levelGroup.add(base);

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 2.2, 20), mat('#334155', 0.6));
      tower.position.set(0, 2.2, 0);
      engine.levelGroup.add(tower);

      const secret = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), mat('#facc15', 0.15, 0.85));
      secret.position.set(0.6, 0.8, -0.5);
      engine.levelGroup.add(secret);

      return {
        clickables: [tower, base, secret],
        onTap(obj) {
          if (obj === secret) api.win('مستحيل! بصّيت تحت القاعدة ولقيتها.');
          else api.wrong('فوق مفيش حاجة… دوّر تحت الأرض!');
        },
      };
    },
  },

  // 22. Spot the microscopic size difference among 4 spheres
  {
    id: 22,
    title: 'الفرق بالمليمتر',
    question: 'كرة واحدة فقط أكبر من الباقي بجزء صغير جدًا… اكتشفها!',
    hint1: 'بالعين المجردة يبدون متطابقين.',
    hint2: 'قرّب الكاميرا جدًا من كل كرة — الكرة الخلفية اليسرى أكبر قليلًا.',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 8.4], [0, 0.9, 0]);
      engine.addFloor(7.5, '#fef3c7');
      const coords = [[-1.7, -1.2], [1.7, -1.2], [-1.7, 1.2], [1.7, 1.2]];
      const targetIdx = 0;
      const balls = coords.map(([x, z], i) => {
        const r = i === targetIdx ? 0.61 : 0.54;
        const b = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 22), mat('#e11d48', 0.35));
        b.position.set(x, r, z);
        b.castShadow = true;
        engine.levelGroup.add(b);
        return b;
      });
      return {
        clickables: balls,
        onTap(obj) {
          if (obj === balls[targetIdx]) api.win('عينك ميكروسكوب! فعلاً هي الأكبر.');
          else api.wrong('لا دي صغيرة زي التانيين… قرّب أكتر!');
        },
      };
    },
  },

  // 23. Fast double-speed timing gate
  {
    id: 23,
    title: 'سرعة البرق',
    question: 'أوقف النيزك في منتصف الحلقة الذهبية!',
    hint1: 'السرعة هنا مضاعفة.',
    hint2: 'اضغط فور أن يصبح النيزك أخضر اللون.',
    setup(engine, api) {
      engine.resetCamera([0, 3.1, 8.0], [0, 1.2, 0]);
      engine.addFloor(7.5, '#0f172a');
      const gate = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 14, 28), mat('#facc15', 0.2, 0.8));
      gate.position.set(0, 1.3, 0);
      gate.rotation.y = Math.PI / 2;
      engine.levelGroup.add(gate);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), mat('#ef4444', 0.25));
      ball.position.set(-3, 1.3, 0);
      engine.levelGroup.add(ball);
      return {
        clickables: [ball, gate],
        onTap() {
          if (Math.abs(ball.position.x) < 0.5) api.win('رد فعلك خارق!');
          else api.wrong('بطيء شوية! حاول تاني.');
        },
        onUpdate(_, t) {
          ball.position.x = Math.sin(t * 4.4) * 3.1;
          ball.material.color.set(Math.abs(ball.position.x) < 0.5 ? '#22c55e' : '#ef4444');
        },
      };
    },
  },

  // 24. Drag word [[مطر]] onto the dry desert block
  {
    id: 24,
    title: 'أنقذ الصحراء',
    question: 'الأرض عطشانة… أنزل عليها [[مطر]] لتنمو الشجرة!',
    hint1: 'السماء فارغة لأن الحل في السؤال.',
    hint2: 'اسحب كلمة [[مطر]] وأفلتها فوق المكعب الرملي.',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 7.6], [0, 0.9, 0]);
      engine.addFloor(7.5, '#fde68a');
      const sand = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 2.4), mat('#d97706', 0.9));
      sand.position.set(0, 0.3, 0);
      engine.levelGroup.add(sand);
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 10), mat('#22c55e', 0.6));
      sprout.position.set(0, 0.9, 0);
      sprout.scale.setScalar(0.01);
      engine.levelGroup.add(sprout);
      return {
        clickables: [sand],
        dropTargets: [sand],
        onTap() {
          api.wrong('الضغط مش هيطلع زرع… محتاج مية!');
        },
        onWordDrop(word, target) {
          if (word === 'مطر' && target === sand) {
            sprout.scale.setScalar(1.3);
            api.win('نورت الأرض! حلّ ذكي.');
            return true;
          }
          api.wrong();
          return false;
        },
      };
    },
  },

  // 25. Shake the giant safe hard
  {
    id: 25,
    title: 'افتح بالقوة!',
    question: 'افتح الصندوق المصفّح… لا يوجد مفتاح هذه المرة!',
    hint1: 'الضغط لن يحرّكه.',
    hint2: 'اهزّ الصندوق يمينًا ويسارًا بقوة (اسحبه بسرعة جيئة وذهابًا) لفترة أطول.',
    setup(engine, api) {
      engine.resetCamera([0, 3.4, 7.8], [0, 1.2, 0]);
      engine.addFloor(7.5, '#e2e8f0');
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), mat('#334155', 0.3, 0.8));
      box.position.set(0, 1.15, 0);
      box.userData = { dragPlane: 'xz', lockY: 1.15 };
      engine.levelGroup.add(box);
      let done = false;
      return {
        draggables: [box],
        clickables: [box],
        onTap() {
          if (!done) api.wrong('الحديد ده ما يتفتحش بالضغط… هزّه جامد!');
        },
        onShake(obj, score) {
          if (obj === box && score > 300 && !done) {
            done = true;
            box.rotation.z = 0.5;
            api.win('قوّة وذكاء! فتحت الصندوق.');
          }
        },
        onDragEnd() {
          box.position.set(0, 1.15, 0);
        },
      };
    },
  },

  // 26. Count the hidden rings (fake front stack)
  {
    id: 26,
    title: 'خدعة الحلقات',
    question: 'كم كرة ذهبية موجودة خلف الجدار؟',
    hint1: 'لن ترى شيئًا من الأمام.',
    hint2: 'لفّ الكاميرا خلف الجدار وعدّ الكرات (3) ثم اضغط رقم 3.',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 8.6], [0, 1.2, 0]);
      engine.addFloor(7.5, '#f1f5f9');
      const wall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 0.45), mat('#475569', 0.8));
      wall.position.set(0, 1.1, 0);
      engine.levelGroup.add(wall);
      [-1.3, 0, 1.3].forEach((x) => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), mat('#facc15', 0.2, 0.8));
        s.position.set(x, 0.45, -1.1);
        engine.levelGroup.add(s);
      });
      const pads = [2, 3, 4].map((n, i) => {
        const tex = createTextTexture(String(n), { bg: '#ffffff', color: '#0f172a', font: 'bold 72px Cairo, sans-serif' });
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 1.1), new THREE.MeshStandardMaterial({ map: tex }));
        p.position.set((i - 1) * 1.9, 0.3, 2.0);
        p.userData.num = n;
        engine.levelGroup.add(p);
        return p;
      });
      return {
        clickables: pads,
        onTap(obj) {
          if (obj.userData.num === 3) api.win('عدّيتهم صح! 3 كرات.');
          else api.wrong('بتخمّن؟ لفّ الكاميرا ورا الجدار وعدّهم!');
        },
      };
    },
  },

  // 27. Drag the black blocker to reveal a tiny green gem
  {
    id: 27,
    title: 'أبعد الظل',
    question: 'اضغط على الزمردة الخضراء المخفية!',
    hint1: 'المكعب الأسود يخفيها بالكامل.',
    hint2: 'اسحب المكعب الأسود بعيدًا وستظهر الزمردة الصغيرة تحته.',
    setup(engine, api) {
      engine.resetCamera([0, 4.0, 7.6], [0, 0.6, 0]);
      engine.addFloor(7.5, '#dcfce7');
      const cover = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.8), mat('#0f172a', 0.5));
      cover.position.set(0, 0.6, 0);
      cover.userData = { dragPlane: 'xz', lockY: 0.6 };
      engine.levelGroup.add(cover);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), mat('#22c55e', 0.15, 0.7));
      gem.position.set(0, 0.3, 0);
      engine.levelGroup.add(gem);
      return {
        draggables: [cover],
        clickables: [cover, gem],
        onTap(obj) {
          if (obj === gem) api.win('ممتاز! لقيت الزمردة.');
          else api.wrong('ده مجرد غطاء أسود… اسحبه بعيد!');
        },
      };
    },
  },

  // 28. Reverse rotation trap (4 spinning cubes)
  {
    id: 28,
    title: 'الجاسوس بينهم',
    question: 'بين 4 مكعبات، واحد فقط يدور بسرعة أكبر… أين هو؟',
    hint1: 'راقب الحركة بهدوء ولا تتعجّل.',
    hint2: 'المكعب الخلفي الأيمن يدور أسرع من البقية.',
    setup(engine, api) {
      engine.resetCamera([0, 3.2, 8.6], [0, 1.0, 0]);
      engine.addFloor(7.5, '#f8fafc');
      const coords = [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]];
      const spyIdx = 1;
      const items = coords.map(([x, z], i) => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), mat('#f97316', 0.4));
        c.position.set(x, 0.8, z);
        engine.levelGroup.add(c);
        return { mesh: c, speed: i === spyIdx ? 2.1 : 1.05 };
      });
      return {
        clickables: items.map((i) => i.mesh),
        onTap(obj) {
          if (obj === items[spyIdx].mesh) api.win('كشفته! جاسوس محترف.');
          else api.wrong('لا ده سرعته عادية… ركّز!');
        },
        onUpdate(dt) {
          items.forEach((it) => {
            it.mesh.rotation.y += dt * it.speed;
          });
        },
      };
    },
  },

  // 29. Merge 2 tiny spheres hidden on opposite sides
  {
    id: 29,
    title: 'اللقاء المستحيل',
    question: 'اجمع الكرتين المتناثرتين معًا لتوليد الطاقة!',
    hint1: 'واحدة أمامك… والثانية مخبّأة خلف العمود.',
    hint2: 'لفّ الكاميرا، اسحب الكرة الخلفية وادمجها مع الكرة الأمامية.',
    setup(engine, api) {
      engine.resetCamera([0, 3.8, 8.6], [0, 0.9, 0]);
      engine.addFloor(7.5, '#ede9fe');
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 2.2, 16), mat('#475569', 0.7));
      pillar.position.set(0, 1.1, 0);
      engine.levelGroup.add(pillar);
      const a = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), mat('#0ea5e9', 0.2));
      a.position.set(0, 0.32, 1.6);
      a.userData = { dragPlane: 'xz', lockY: 0.32 };
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), mat('#f43f5e', 0.2));
      b.position.set(0, 0.32, -1.6);
      b.userData = { dragPlane: 'xz', lockY: 0.32 };
      engine.levelGroup.add(a, b);
      let done = false;
      return {
        draggables: [a, b],
        onDragMove() {
          if (!done && a.position.distanceTo(b.position) < 0.85) {
            done = true;
            api.sfx.merge();
            api.win('عبقرية مطلقة! دمجتهم رغم العمود.');
          }
        },
      };
    },
  },

  // 30. Ultimate Boss: Drag [[تاج]] onto the hidden golden throne behind the monolith
  {
    id: 30,
    title: 'المستحيل الأخير 👑',
    question: 'ضع [[تاج]] الملك في مكانه السري لتُنهي اللعبة!',
    subText: 'أصعب لغز في اللعبة كلها… بالتوفيق!',
    hint1: 'لا تبحث أمامك، فالمكان الحقيقي خلف الجدار.',
    hint2: 'لفّ خلف الحاجز، ثم اسحب كلمة [[تاج]] فوق المكعب الذهبي الصغير.',
    setup(engine, api) {
      engine.resetCamera([0, 3.6, 8.8], [0, 1.4, 0]);
      engine.addFloor(8.0, '#0f172a');
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 1.0), mat('#1e293b', 0.35));
      wall.position.set(0, 1.6, 0);
      engine.levelGroup.add(wall);
      const throne = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), mat('#facc15', 0.15, 0.9));
      throne.position.set(0.6, 0.45, -1.35);
      engine.levelGroup.add(throne);
      ensureNotBuried(throne, [wall], new THREE.Vector3(0, 0, -1), 0.25);
      return {
        clickables: [wall, throne],
        dropTargets: [throne, wall],
        onTap() {
          api.wrong('الضغط مش هيكفي… هات التاج من السؤال!');
        },
        onWordDrop(word, target) {
          if (word === 'تاج' && target === throne) {
            throne.scale.setScalar(2.2);
            api.win('أسطورة الأساطير! ختمت الـ 30 مرحلة بالكامل 👑🏆');
            return true;
          }
          api.wrong('اسحب كلمة «تاج» فوق المكعب الذهبي اللي ورا!');
          return false;
        },
      };
    },
  },
];
