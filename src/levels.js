// 10 Flat 2D Vector / SVG tricky levels in Brain Test style

function svgWrap(content, w = 80, h = 80, vb = '0 0 80 80') {
  return `<svg viewBox="${vb}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
}

export const LEVELS = [
  // 1. Which cup is different? (12 nearly identical cups; 1 has shorter steam line)
  {
    id: 1,
    question: 'أي كوب مختلف عن الباقي؟',
    hint: 'بص كويس على البخار فوق كل كوب… مش كلهم نفس الطول!',
    solution: 'الكوب رقم 7 (الصف التاني، تالت كوب) خط البخار الأوسط فيه أقصر بمليمترات.',
    winText: 'عينك صقر! لقطت الفرق من بين 12 كوب 👏',
    render(stage, ctx) {
      const targetIdx = 6; // 2nd row, 3rd col
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:14px 10px;padding:18px 24px;height:100%;align-content:center;justify-items:center;';

      for (let i = 0; i < 12; i++) {
        const btn = document.createElement('div');
        btn.className = 'stage-item';
        btn.style.position = 'relative';
        const shortSteam = i === targetIdx ? 'M38 19 C36 14 40 12 38 10' : 'M38 19 C35 12 41 9 38 3';
        btn.innerHTML = svgWrap(`
          <path d="M26 20 C24 14 28 11 26 6" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <path d="${shortSteam}" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <path d="M50 20 C48 14 52 11 50 6" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <path d="M54 34 H64 C70 34 70 50 64 50 H54" fill="none" stroke="#232323" stroke-width="5"/>
          <path d="M54 34 H64 C69 34 69 50 64 50 H54" fill="none" stroke="#FFFFFF" stroke-width="2"/>
          <path d="M18 26 H58 L54 58 C53 64 48 68 38 68 C28 68 23 64 22 58 Z" fill="#36A9E1" stroke="#232323" stroke-width="4"/>
          <path d="M26 32 L28 54" stroke="#FFFFFF" stroke-width="3.5" opacity="0.65"/>
        `, 74, 70, '0 0 80 74');
        btn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (i === targetIdx) ctx.win();
          else ctx.wrong(e.clientX, e.clientY);
        });
        grid.appendChild(btn);
      }
      stage.appendChild(grid);
    },
  },

  // 2. Open the locked safe — drag the word "المغلقة" from the question to reveal the key underneath
  {
    id: 2,
    question: 'افتح الخزنة المغلقة',
    hint: 'مين قال إن الكلمات مش بتستخبى وراها حاجات؟',
    solution: 'اسحب كلمة «المغلقة» من نص السؤال بعيداً، هيبان تحتها مفتاح صغير… اسحبه على الخزنة!',
    winText: 'يا لئيم! المفتاح كان مستخبي ورا الكلام نفسه 🔑',
    render(stage, ctx) {
      // Safe
      const safe = document.createElement('div');
      safe.className = 'stage-item';
      safe.style.cssText = 'left:50%;top:50%;transform:translate(-50%,-50%);';
      safe.innerHTML = svgWrap(`
        <rect x="16" y="18" width="128" height="114" rx="18" fill="#64748B" stroke="#232323" stroke-width="6"/>
        <rect x="30" y="32" width="100" height="86" rx="10" fill="#94A3B8" stroke="#232323" stroke-width="4"/>
        <circle cx="80" cy="75" r="22" fill="#CBD5E1" stroke="#232323" stroke-width="4.5"/>
        <circle cx="80" cy="75" r="7" fill="#232323"/>
        <path d="M80 53 V62 M80 88 V97 M58 75 H67 M93 75 H102" stroke="#232323" stroke-width="4.5"/>
        <rect x="38" y="132" width="20" height="10" rx="4" fill="#232323"/>
        <rect x="102" y="132" width="20" height="10" rx="4" fill="#232323"/>
      `, 160, 150, '0 0 160 150');
      safe.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        ctx.wrong(e.clientX, e.clientY);
      });
      stage.appendChild(safe);

      // Tiny key placed underneath the word "المغلقة"
      const key = document.createElement('div');
      key.className = 'stage-item draggable';
      key.style.cssText = 'left:28%;top:-52px;z-index:22;opacity:0;pointer-events:none;transition:opacity 0.25s;';
      key.innerHTML = svgWrap(`
        <circle cx="18" cy="24" r="11" fill="#FFD23F" stroke="#232323" stroke-width="4"/>
        <circle cx="18" cy="24" r="4" fill="#FDFDFB" stroke="#232323" stroke-width="2.5"/>
        <path d="M29 24 H62 M50 24 V35 M58 24 V32" stroke="#232323" stroke-width="6"/>
        <path d="M29 24 H62 M50 24 V35 M58 24 V32" stroke="#FFD23F" stroke-width="3"/>
      `, 68, 44, '0 0 70 44');
      stage.appendChild(key);

      let keyRevealed = false;
      ctx.makeDraggable(key, {
        onEnd() {
          if (ctx.isOverlapping(key, safe)) {
            ctx.win();
          }
        },
      });

      // Make word "المغلقة" draggable
      const wordEl = ctx.getQuestionWord('المغلقة');
      if (wordEl) {
        wordEl.classList.add('movable');
        ctx.makeDraggable(wordEl, {
          onStart() {
            if (!keyRevealed) {
              keyRevealed = true;
              key.style.opacity = '1';
              key.style.pointerEvents = 'auto';
              key.style.top = '10px';
            }
          },
        });
      }
    },
  },

  // 3. Help the bird fly — drag the cage bars upward off the screen
  {
    id: 3,
    question: 'ساعد العصفور يطير',
    hint: 'الأقفال جامدة… بس القفص نفسه مش مثبت في الأرض!',
    solution: 'اسحب القفص نفسه لفوق لحد ما يطلع برّه الشاشة والعصفور هيطير!',
    winText: 'حرية يا بطل! رفعت القفص كله وخلاص 🐦',
    render(stage, ctx) {
      const bird = document.createElement('div');
      bird.className = 'stage-item';
      bird.style.cssText = 'left:50%;top:54%;transform:translate(-50%,-50%);z-index:2;';
      bird.innerHTML = svgWrap(`
        <ellipse cx="52" cy="56" rx="28" ry="22" fill="#36A9E1" stroke="#232323" stroke-width="4.5"/>
        <path d="M26 56 Q10 46 16 66 Q24 68 30 62" fill="#2583B3" stroke="#232323" stroke-width="4"/>
        <path d="M46 52 Q58 40 68 56 Q56 64 46 52" fill="#FFD23F" stroke="#232323" stroke-width="4"/>
        <polygon points="78,52 94,56 78,62" fill="#F7941D" stroke="#232323" stroke-width="3.5"/>
        <circle cx="67" cy="48" r="4" fill="#232323"/>
        <circle cx="68" cy="47" r="1.4" fill="#fff"/>
        <path d="M44 76 V84 M58 76 V84" stroke="#232323" stroke-width="4"/>
      `, 104, 92, '0 0 104 92');
      bird.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        ctx.wrong(e.clientX, e.clientY);
      });
      stage.appendChild(bird);

      const cage = document.createElement('div');
      cage.className = 'stage-item draggable';
      cage.style.cssText = 'left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;';
      cage.innerHTML = svgWrap(`
        <circle cx="80" cy="18" r="10" fill="none" stroke="#232323" stroke-width="5"/>
        <path d="M26 90 C26 42 50 28 80 28 C110 28 134 42 134 90 V168 H26 Z" fill="none" stroke="#232323" stroke-width="7"/>
        <path d="M52 34 V168 M80 28 V168 M108 34 V168 M26 96 H134" stroke="#232323" stroke-width="6"/>
        <rect x="20" y="160" width="120" height="16" rx="8" fill="#F7941D" stroke="#232323" stroke-width="4.5"/>
        <rect x="66" y="114" width="28" height="22" rx="5" fill="#64748B" stroke="#232323" stroke-width="4"/>
      `, 160, 184, '0 0 160 184');
      stage.appendChild(cage);

      ctx.makeDraggable(cage, {
        onEnd() {
          const r = cage.getBoundingClientRect();
          const sr = stage.getBoundingClientRect();
          if (r.bottom < sr.top + 80 || r.top < sr.top - 90) {
            bird.style.transition = 'transform 0.55s ease';
            bird.style.transform = 'translate(-50%,-240px) scale(1.1)';
            ctx.win();
          }
        },
      });
    },
  },

  // 4. Which is heavier? Shrink/tap iron ball multiple times or drag it off so feather wins!
  {
    id: 4,
    question: 'اجعل الريشة أثقل من كرة الحديد!',
    hint: 'الكرة كبيرة أوي… اضغط عليها كذا مرة أو اسحبها برّه الميزان!',
    solution: 'اضغط على كرة الحديد 3 مرات لتصغر (أو اسحبها بعيد عن الميزان) فتنزل كفة الريشة!',
    winText: 'شاطر! خففت الحديد وخلّيت الريشة تكسب ⚖️',
    render(stage, ctx) {
      const wrap = document.createElement('div');
      wrap.className = 'stage-item';
      wrap.style.cssText = 'left:50%;top:54%;transform:translate(-50%,-50%);width:300px;height:140px;';
      wrap.innerHTML = svgWrap(`
        <polygon points="150,70 120,130 180,130" fill="#36A9E1" stroke="#232323" stroke-width="5"/>
        <g id="beam" style="transform-origin:150px 70px;transform:rotate(-10deg);transition:transform 0.35s ease;">
          <rect x="20" y="62" width="260" height="16" rx="8" fill="#F7941D" stroke="#232323" stroke-width="4.5"/>
          <circle cx="150" cy="70" r="9" fill="#FFD23F" stroke="#232323" stroke-width="4"/>
        </g>
      `, 300, 140, '0 0 300 140');
      stage.appendChild(wrap);

      const feather = document.createElement('div');
      feather.className = 'stage-item';
      feather.style.cssText = 'right:26%;top:37%;transition:top 0.35s ease;';
      feather.innerHTML = svgWrap(`
        <path d="M58 10 C32 14 14 34 10 66 C34 62 56 44 58 10 Z" fill="#5BC550" stroke="#232323" stroke-width="4"/>
        <path d="M10 66 L52 18" stroke="#232323" stroke-width="3.5"/>
      `, 66, 66, '0 0 70 72');
      stage.appendChild(feather);

      const iron = document.createElement('div');
      iron.className = 'stage-item draggable';
      iron.style.cssText = 'left:22%;top:40%;transition:transform 0.2s ease;';
      iron.innerHTML = svgWrap(`
        <circle cx="42" cy="42" r="34" fill="#475569" stroke="#232323" stroke-width="5"/>
        <circle cx="30" cy="28" r="7" fill="#94A3B8"/>
      `, 84, 84, '0 0 84 84');
      stage.appendChild(iron);

      let taps = 0;
      const tipScale = () => {
        const beam = wrap.querySelector('#beam');
        if (beam) beam.style.transform = 'rotate(10deg)';
        feather.style.top = '52%';
        ctx.win();
      };

      iron.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        taps++;
        ctx.audio.tap();
        const s = Math.max(0.35, 1 - taps * 0.22);
        iron.style.transform = `scale(${s})`;
        if (taps >= 3) {
          tipScale();
        }
      });

      ctx.makeDraggable(iron, {
        onEnd() {
          const r = iron.getBoundingClientRect();
          const sr = stage.getBoundingClientRect();
          if (r.right < sr.left + 40 || r.left > sr.right - 40 || r.bottom < sr.top + 60) {
            tipScale();
          }
        },
      });
    },
  },

  // 5. Protect the ice cream from the sun — drag cloud over sun (or drag sun away!)
  {
    id: 5,
    question: 'احمِ الآيس كريم من الشمس!',
    hint: 'في حاجة صغيرة فوق تقدر تغطّي بيها الشمس… أو ابعد الشمس نفسها!',
    solution: 'اسحب السحابة الصغيرة فوق الشمس (أو اسحب الشمس برّه الشاشة)!',
    winText: 'يا سلام على البرودة! أنقذت الآيس كريم 🍦',
    render(stage, ctx) {
      const sun = document.createElement('div');
      sun.className = 'stage-item draggable';
      sun.style.cssText = 'left:14%;top:6%;z-index:5;';
      sun.innerHTML = svgWrap(`
        <circle cx="48" cy="48" r="24" fill="#FFD23F" stroke="#232323" stroke-width="4.5"/>
        <path d="M48 8 V18 M48 78 V88 M8 48 H18 M78 48 H88 M20 20 L27 27 M69 69 L76 76 M76 20 L69 27 M27 69 L20 76" stroke="#F7941D" stroke-width="5"/>
      `, 96, 96, '0 0 96 96');
      stage.appendChild(sun);

      const cloud = document.createElement('div');
      cloud.className = 'stage-item draggable';
      cloud.style.cssText = 'right:10%;top:12%;z-index:9;';
      cloud.innerHTML = svgWrap(`
        <path d="M26 56 H86 C98 56 102 40 90 36 C90 18 68 12 56 26 C42 16 22 26 24 40 C12 42 12 56 26 56 Z" fill="#FFFFFF" stroke="#232323" stroke-width="4.5"/>
      `, 112, 68, '0 0 112 68');
      stage.appendChild(cloud);

      const ice = document.createElement('div');
      ice.className = 'stage-item';
      ice.style.cssText = 'left:50%;top:62%;transform:translate(-50%,-50%);';
      ice.innerHTML = svgWrap(`
        <polygon points="34,62 86,62 60,128" fill="#F7941D" stroke="#232323" stroke-width="4.5"/>
        <circle cx="44" cy="48" r="20" fill="#F9A8D4" stroke="#232323" stroke-width="4.5"/>
        <circle cx="74" cy="48" r="20" fill="#36A9E1" stroke="#232323" stroke-width="4.5"/>
        <circle cx="59" cy="30" r="20" fill="#FFF7ED" stroke="#232323" stroke-width="4.5"/>
        <circle cx="59" cy="12" r="7" fill="#ED4C4C" stroke="#232323" stroke-width="3.5"/>
      `, 120, 138, '0 0 120 138');
      ice.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        ctx.wrong(e.clientX, e.clientY);
      });
      stage.appendChild(ice);

      ctx.makeDraggable(cloud, {
        onEnd() {
          if (ctx.isOverlapping(cloud, sun)) ctx.win();
        },
      });
      ctx.makeDraggable(sun, {
        onEnd() {
          const r = sun.getBoundingClientRect();
          const sr = stage.getBoundingClientRect();
          if (r.right < sr.left + 30 || r.left > sr.right - 30 || r.bottom < sr.top + 30) {
            ctx.win();
          }
        },
      });
    },
  },

  // 6. How many real apples? (3 real + 1 hidden behind basket = 4; 2 are fake stickers!)
  {
    id: 6,
    question: 'كم تفاحة حقيقية موجودة فعلاً؟',
    hint: 'جرّب تسحب السلة… واسحب التفاحات عشان تتأكد مش مرسومين على ورق!',
    solution: 'اسحب السلة تبان تفاحة حقيقية وراها، وتفاحتين مزيفين (لصق). المجموع الحقيقي = 4 تفاحات!',
    winText: 'دماغك شغّالة 100%! ما اتخدعتش بالصور المزيفة 🍎',
    render(stage, ctx) {
      const appleSvg = (fake = false) => svgWrap(`
        <path d="M28 14 C28 6 36 4 38 6" fill="none" stroke="#232323" stroke-width="4"/>
        <ellipse cx="38" cy="12" rx="8" ry="4" fill="#5BC550" stroke="#232323" stroke-width="3" transform="rotate(-20 38 12)"/>
        <path d="M28 18 C14 14 8 30 14 44 C18 54 24 56 28 52 C32 56 38 54 42 44 C48 30 42 14 28 18 Z" fill="${fake ? '#FDA4AF' : '#ED4C4C'}" stroke="#232323" stroke-width="4" ${fake ? 'stroke-dasharray="5 3"' : ''}/>
        <circle cx="22" cy="28" r="3.5" fill="#fff" opacity="0.7"/>
      `, 56, 60, '0 0 56 60');

      // Hidden real apple behind basket
      const hidden = document.createElement('div');
      hidden.className = 'stage-item';
      hidden.style.cssText = 'left:50%;top:32%;transform:translateX(-50%);z-index:2;';
      hidden.innerHTML = appleSvg(false);
      stage.appendChild(hidden);

      // Basket covering it
      const basket = document.createElement('div');
      basket.className = 'stage-item draggable';
      basket.style.cssText = 'left:50%;top:30%;transform:translateX(-50%);z-index:6;';
      basket.innerHTML = svgWrap(`
        <path d="M22 36 C22 10 98 10 98 36" fill="none" stroke="#232323" stroke-width="6"/>
        <path d="M12 36 H108 L94 86 H26 Z" fill="#F7941D" stroke="#232323" stroke-width="4.5"/>
        <path d="M18 54 H102 M24 70 H96" stroke="#CC740E" stroke-width="3.5"/>
      `, 120, 96, '0 0 120 96');
      stage.appendChild(basket);
      ctx.makeDraggable(basket, {});

      // 5 visible apples (2 fake)
      const list = [
        [10, 12, false], [30, 10, true], [72, 12, false], [16, 48, true], [72, 48, false],
      ];
      list.forEach(([x, y, fake]) => {
        const a = document.createElement('div');
        a.className = 'stage-item draggable';
        a.style.cssText = `left:${x}%;top:${y}%;z-index:4;`;
        a.innerHTML = appleSvg(fake);
        stage.appendChild(a);
        ctx.makeDraggable(a, {});
      });

      // Number choices row
      const row = document.createElement('div');
      row.style.cssText = 'position:absolute;bottom:18px;left:0;right:0;display:flex;justify-content:center;gap:12px;z-index:20;';
      [3, 4, 5, 6].forEach((n) => {
        const b = document.createElement('button');
        b.className = 'chunky-btn blue';
        b.style.padding = '10px 22px';
        b.textContent = n;
        b.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (n === 4) ctx.win();
          else ctx.wrong(e.clientX, e.clientY);
        });
        row.appendChild(b);
      });
      stage.appendChild(row);
    },
  },

  // 7. Bring the car to the green line — drag the "المرحلة 7" badge from the top bar as a bridge!
  {
    id: 7,
    question: 'وصّل السيارة للخط الأخضر',
    hint: 'في حفرة كبيرة في الطريق… بص فوق في الشريط الأزرق!',
    solution: 'اسحب شارة «المرحلة 7» الزرقاء من أعلى الشاشة وحطها فوق الحفرة كجسر، وبعدين اضغط على السيارة!',
    winText: 'عبقري! استعملت اسم المرحلة نفسها كجسر 🚗',
    render(stage, ctx) {
      // Road with gap
      const roadLeft = document.createElement('div');
      roadLeft.style.cssText = 'position:absolute;left:0;top:62%;width:34%;height:26px;background:#475569;border-top:4px solid #232323;border-bottom:4px solid #232323;';
      const roadRight = document.createElement('div');
      roadRight.style.cssText = 'position:absolute;right:0;top:62%;width:34%;height:26px;background:#475569;border-top:4px solid #232323;border-bottom:4px solid #232323;';
      const finish = document.createElement('div');
      finish.style.cssText = 'position:absolute;right:14px;top:46%;width:14px;height:78px;background:#5BC550;border:3px solid #232323;border-radius:6px;';
      const gap = document.createElement('div');
      gap.style.cssText = 'position:absolute;left:34%;top:58%;width:32%;height:48px;';
      stage.append(roadLeft, roadRight, finish, gap);

      const car = document.createElement('div');
      car.className = 'stage-item';
      car.style.cssText = 'left:6%;top:50%;transition:left 0.7s ease;z-index:10;';
      car.innerHTML = svgWrap(`
        <path d="M16 40 L26 20 H66 L78 40 H90 V58 H8 V40 Z" fill="#ED4C4C" stroke="#232323" stroke-width="4.5"/>
        <rect x="30" y="24" width="32" height="14" rx="3" fill="#BAE6FD" stroke="#232323" stroke-width="3"/>
        <circle cx="26" cy="58" r="10" fill="#232323"/>
        <circle cx="72" cy="58" r="10" fill="#232323"/>
        <circle cx="26" cy="58" r="4" fill="#CBD5E1"/>
        <circle cx="72" cy="58" r="4" fill="#CBD5E1"/>
      `, 98, 72, '0 0 98 72');
      stage.appendChild(car);

      let bridged = false;
      const badge = ctx.getLevelBadge();
      badge.classList.add('draggable-badge');
      ctx.makeDraggable(badge, {
        onEnd() {
          if (ctx.isOverlapping(badge, gap)) {
            bridged = true;
            const gr = gap.getBoundingClientRect();
            badge.style.position = 'fixed';
            badge.style.left = `${gr.left - 8}px`;
            badge.style.top = `${gr.top + 8}px`;
            badge.style.width = `${gr.width + 16}px`;
            badge.style.textAlign = 'center';
            ctx.audio.tap();
          }
        },
      });

      car.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (bridged) {
          car.style.left = '72%';
          ctx.win();
        } else {
          ctx.wrong(e.clientX, e.clientY);
        }
      });
    },
  },

  // 8. Turn off all 3 bulbs — drag the broken 3rd bulb off the screen & switch off the other 2!
  {
    id: 8,
    question: 'أطفئ جميع المصابيح',
    hint: 'في لمبة بايظة بتولّع لوحدها… جرب تطلّعها برّه الشاشة!',
    solution: 'اسحب المصباح الثالث المكسور خارج الشاشة، واضغط على الزرين التانيين لإطفاء المصباحين الباقيين!',
    winText: 'أخيراً وفّرنا كهربا! فكرة جامدة جداً 💡',
    render(stage, ctx) {
      const states = [true, true, true];
      let brokenRemoved = false;

      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;justify-content:space-around;align-items:center;padding:56px 14px 20px;';
      stage.appendChild(wrap);

      const bulbs = states.map((on, i) => {
        const col = document.createElement('div');
        col.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:14px;';

        const b = document.createElement('div');
        b.className = 'stage-item' + (i === 2 ? ' draggable' : '');
        b.style.position = 'relative';
        const draw = () => {
          b.innerHTML = svgWrap(`
            <circle cx="38" cy="34" r="24" fill="${states[i] ? '#FFD23F' : '#CBD5E1'}" stroke="#232323" stroke-width="4.5"/>
            <rect x="27" y="56" width="22" height="12" rx="4" fill="#64748B" stroke="#232323" stroke-width="4"/>
            ${i === 2 ? '<path d="M26 22 L48 44 M46 22 L28 42" stroke="#ED4C4C" stroke-width="4"/>' : ''}
          `, 76, 76, '0 0 76 76');
        };
        draw();

        const sw = document.createElement('button');
        sw.className = 'chunky-btn ' + (states[i] ? 'green' : 'blue');
        sw.style.padding = '8px 16px';
        sw.textContent = states[i] ? 'شغّال' : 'مطفي';
        sw.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          ctx.audio.tap();
          states[i] = !states[i];
          if (i === 2 && !brokenRemoved) {
            states[0] = true;
            states[1] = true;
          }
          bulbs.forEach((x) => x.update());
          if (brokenRemoved && !states[0] && !states[1]) ctx.win();
        });

        col.append(b, sw);
        wrap.appendChild(col);

        if (i === 2) {
          ctx.makeDraggable(b, {
            onEnd() {
              const r = b.getBoundingClientRect();
              const sr = stage.getBoundingClientRect();
              if (r.right < sr.left + 20 || r.left > sr.right - 20 || r.bottom < sr.top + 30 || r.top > sr.bottom - 30) {
                brokenRemoved = true;
                b.style.display = 'none';
                sw.style.display = 'none';
                if (!states[0] && !states[1]) ctx.win();
              }
            },
          });
        }

        return {
          update() {
            draw();
            sw.className = 'chunky-btn ' + (states[i] ? 'green' : 'blue');
            sw.textContent = states[i] ? 'شغّال' : 'مطفي';
          },
        };
      });
    },
  },

  // 9. Sort cards from smallest to largest — tiny hidden "-1" + card "6" flips to "9"!
  {
    id: 9,
    question: 'رتّب البطاقات من الأصغر للأكبر',
    hint: 'اضغط بالترتيب: في رقم سالب صغير مستخبي فوق، ورقم 6 لو دوست عليه هيتقلب!',
    solution: 'الترتيب الصحيح بالضغط: (-1) ثم (2) ثم (4) ثم اضغط على (6) ليتقلب 9 واضغطه!',
    winText: 'الرياضيات في جيبك! تركيزك عالي أوي 🔢',
    render(stage, ctx) {
      let step = 0;
      const expected = [-1, 2, 4, 6]; // 6 is the rotating card (becomes 9)

      const makeCard = (val, css, isFlip = false) => {
        const el = document.createElement('button');
        el.className = 'stage-item chunky-btn blue';
        el.style.cssText = `width:74px;height:86px;font-size:2rem;border-radius:18px;${css}`;
        el.textContent = val;
        el.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (val === expected[step]) {
            if (isFlip && !el.dataset.flipped) {
              el.dataset.flipped = '1';
              el.textContent = '9';
              el.style.background = '#F7941D';
              ctx.audio.tap();
              return;
            }
            el.style.background = '#5BC550';
            el.style.borderBottomColor = '#3F9A36';
            el.style.pointerEvents = 'none';
            step++;
            ctx.audio.tap();
            if (step === expected.length) ctx.win();
          } else {
            ctx.wrong(e.clientX, e.clientY);
          }
        });
        stage.appendChild(el);
      };

      makeCard(-1, 'left:4%;top:4%;width:52px;height:52px;font-size:1.25rem;background:#CBD5E1;color:#232323;');
      makeCard(2, 'left:16%;top:44%;');
      makeCard(4, 'right:16%;top:44%;');
      makeCard(6, 'left:50%;top:22%;transform:translateX(-50%);', true);
    },
  },

  // 10. Find the real diamond — drag the hammer onto the 8 diamonds; 7 crack, 1 survives!
  {
    id: 10,
    question: 'ابحث عن الماسة الحقيقية',
    hint: 'الألماس الحقيقي مش بيتكسر! استخدم المطرقة وجرّب عليهم.',
    solution: 'اسحب المطرقة الصغيرة على كل ماسة — 7 هيتشققوا وواحدة بس سليمة (رقم 6). اضغط عليها!',
    winText: 'الختام الأسطوري! أنت فعلاً أذكى واحد في اللعب 💎👑',
    render(stage, ctx) {
      const realIdx = 5;
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:14px 8px;padding:24px 16px;justify-items:center;';
      stage.appendChild(grid);

      const diamonds = [];
      for (let i = 0; i < 8; i++) {
        const d = document.createElement('div');
        d.className = 'stage-item';
        d.style.position = 'relative';
        const draw = (cracked = false) => {
          d.innerHTML = svgWrap(`
            <polygon points="20,16 56,16 70,32 38,66 6,32" fill="${cracked ? '#CBD5E1' : '#36A9E1'}" stroke="#232323" stroke-width="4"/>
            <path d="M6 32 H70 M20 16 L38 66 L56 16" fill="none" stroke="#232323" stroke-width="2.5" opacity="0.6"/>
            ${cracked ? '<path d="M32 22 L40 38 L28 50 M42 28 L52 44" stroke="#232323" stroke-width="3.5"/>' : '<path d="M22 22 L16 30" stroke="#fff" stroke-width="3"/>'}
          `, 70, 68, '0 0 76 72');
        };
        draw(false);
        d.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (i === realIdx && d.dataset.tested === '1') {
            ctx.win();
          } else {
            ctx.wrong(e.clientX, e.clientY);
          }
        });
        grid.appendChild(d);
        diamonds.push({ el: d, draw, cracked: false });
      }

      const hammer = document.createElement('div');
      hammer.className = 'stage-item draggable';
      hammer.style.cssText = 'left:50%;bottom:24px;transform:translateX(-50%);z-index:20;';
      hammer.innerHTML = svgWrap(`
        <rect x="44" y="34" width="14" height="58" rx="6" fill="#F7941D" stroke="#232323" stroke-width="4"/>
        <rect x="18" y="12" width="66" height="30" rx="8" fill="#64748B" stroke="#232323" stroke-width="4.5"/>
      `, 92, 92, '0 0 100 100');
      stage.appendChild(hammer);

      ctx.makeDraggable(hammer, {
        onMove() {
          diamonds.forEach((d, idx) => {
            if (!d.cracked && ctx.isOverlapping(hammer, d.el)) {
              if (idx === realIdx) {
                d.el.dataset.tested = '1';
                d.el.style.filter = 'drop-shadow(0 0 10px #FFD23F)';
              } else {
                d.cracked = true;
                d.draw(true);
                ctx.audio.crack();
              }
            }
          });
        },
      });
    },
  },
];

// =========================================================================
// Levels 11 to 60 — Reusable Flat 2D Vector / SVG tricky puzzle generators
// =========================================================================

function makeOddOneLevel(id, question, hint, solution, winText, count, targetIdx, color, shape) {
  return {
    id,
    question,
    hint,
    solution,
    winText,
    render(stage, ctx) {
      const cols = count <= 9 ? 3 : 4;
      const grid = document.createElement('div');
      grid.style.cssText = `display:grid;grid-template-columns:repeat(${cols},1fr);gap:14px 8px;padding:18px 16px;height:100%;align-content:center;justify-items:center;`;

      for (let i = 0; i < count; i++) {
        const isDiff = i === targetIdx;
        const item = document.createElement('div');
        item.className = 'stage-item';
        item.style.position = 'relative';

        let inner = '';
        if (shape === 'star') {
          const rot = isDiff ? 'transform="rotate(22 36 36)"' : '';
          inner = `<g ${rot}><polygon points="36,6 44,25 65,27 49,40 54,60 36,49 18,60 23,40 7,27 28,25" fill="${color}" stroke="#232323" stroke-width="4"/></g>`;
        } else if (shape === 'smile') {
          const mouth = isDiff ? 'M24 48 Q36 40 48 48' : 'M24 44 Q36 56 48 44';
          inner = `<circle cx="36" cy="36" r="28" fill="${color}" stroke="#232323" stroke-width="4"/><circle cx="26" cy="29" r="3.5" fill="#232323"/><circle cx="46" cy="29" r="3.5" fill="#232323"/><path d="${mouth}" fill="none" stroke="#232323" stroke-width="4"/>`;
        } else if (shape === 'house') {
          const win = isDiff ? '<rect x="30" y="40" width="12" height="12" rx="2" fill="#232323" stroke="#232323" stroke-width="3"/>' : '<rect x="30" y="40" width="12" height="12" rx="2" fill="#FFD23F" stroke="#232323" stroke-width="3"/>';
          inner = `<polygon points="36,10 10,32 62,32" fill="#ED4C4C" stroke="#232323" stroke-width="4"/><rect x="16" y="32" width="40" height="30" rx="4" fill="${color}" stroke="#232323" stroke-width="4"/>${win}`;
        } else if (shape === 'leaf') {
          const stem = isDiff ? 'M36 64 V52 M36 58 L44 54' : 'M36 64 V50';
          inner = `<path d="M36 10 C16 20 14 44 36 56 C58 44 56 20 36 10 Z" fill="${color}" stroke="#232323" stroke-width="4"/><path d="${stem}" stroke="#232323" stroke-width="4"/><path d="M36 18 V50" stroke="#232323" stroke-width="2.5" opacity="0.5"/>`;
        } else if (shape === 'clock') {
          const hand = isDiff ? 'M36 36 L24 24' : 'M36 36 L49 36';
          inner = `<circle cx="36" cy="36" r="27" fill="${color}" stroke="#232323" stroke-width="4"/><path d="M36 36 V18" stroke="#232323" stroke-width="4"/><path d="${hand}" stroke="#ED4C4C" stroke-width="4"/><circle cx="36" cy="36" r="3.5" fill="#232323"/>`;
        } else {
          const dot = isDiff ? '' : '<circle cx="24" cy="24" r="5" fill="#FFFFFF" opacity="0.9"/>';
          inner = `<circle cx="36" cy="36" r="26" fill="${color}" stroke="#232323" stroke-width="4"/>${dot}`;
        }

        item.innerHTML = svgWrap(inner, 66, 66, '0 0 72 72');
        item.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (isDiff) ctx.win();
          else ctx.wrong(e.clientX, e.clientY);
        });
        grid.appendChild(item);
      }
      stage.appendChild(grid);
    },
  };
}

function makeDragCoverLevel(id, question, hint, solution, winText, coverColor, coverLabel, targetColor) {
  return {
    id,
    question,
    hint,
    solution,
    winText,
    render(stage, ctx) {
      const target = document.createElement('div');
      target.className = 'stage-item';
      target.style.cssText = 'left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;';
      target.innerHTML = svgWrap(`<polygon points="40,6 50,28 74,30 56,46 61,70 40,58 19,70 24,46 6,30 30,28" fill="${targetColor}" stroke="#232323" stroke-width="4.5"/>`, 80, 80, '0 0 80 80');
      target.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        ctx.win();
      });
      stage.appendChild(target);

      const cover = document.createElement('div');
      cover.className = 'stage-item draggable';
      cover.style.cssText = 'left:50%;top:50%;transform:translate(-50%,-50%);z-index:6;';
      cover.innerHTML = `<div class="chunky-btn" style="background:${coverColor};width:154px;height:132px;border-radius:22px;font-size:1.1rem;box-shadow:0 6px 0 rgba(35,35,35,0.18);">${coverLabel}</div>`;
      stage.appendChild(cover);
      ctx.makeDraggable(cover, {});
    },
  };
}

function makeWordRevealLevel(id, question, secretWord, hint, solution, winText, targetColor) {
  return {
    id,
    question,
    hint,
    solution,
    winText,
    render(stage, ctx) {
      const goal = document.createElement('div');
      goal.className = 'stage-item';
      goal.style.cssText = 'left:50%;top:54%;transform:translate(-50%,-50%);';
      goal.innerHTML = svgWrap(`<rect x="14" y="14" width="112" height="96" rx="20" fill="${targetColor}" stroke="#232323" stroke-width="5"/><circle cx="70" cy="62" r="18" fill="#FFD23F" stroke="#232323" stroke-width="4"/>`, 140, 124, '0 0 140 124');
      goal.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        ctx.wrong(e.clientX, e.clientY);
      });
      stage.appendChild(goal);

      const key = document.createElement('div');
      key.className = 'stage-item draggable';
      key.style.cssText = 'left:42%;top:-46px;z-index:22;opacity:0;pointer-events:none;transition:opacity 0.25s;';
      key.innerHTML = svgWrap(`<circle cx="18" cy="24" r="11" fill="#FFD23F" stroke="#232323" stroke-width="4"/><path d="M29 24 H62 M50 24 V35 M58 24 V32" stroke="#232323" stroke-width="5.5"/><path d="M29 24 H62 M50 24 V35 M58 24 V32" stroke="#FFD23F" stroke-width="2.5"/>`, 68, 44, '0 0 70 44');
      stage.appendChild(key);

      ctx.makeDraggable(key, {
        onEnd() {
          if (ctx.isOverlapping(key, goal)) ctx.win();
        },
      });

      const w = ctx.getQuestionWord(secretWord);
      if (w) {
        w.classList.add('movable');
        ctx.makeDraggable(w, {
          onStart() {
            key.style.opacity = '1';
            key.style.pointerEvents = 'auto';
            key.style.top = '16px';
          },
        });
      }
    },
  };
}

function makeMultiTapLevel(id, question, requiredTaps, hint, solution, winText, color, label) {
  return {
    id,
    question,
    hint,
    solution,
    winText,
    render(stage, ctx) {
      let taps = 0;
      const obj = document.createElement('button');
      obj.className = 'stage-item chunky-btn';
      obj.style.cssText = `left:50%;top:50%;transform:translate(-50%,-50%);background:${color};width:150px;height:150px;border-radius:999px;font-size:1.25rem;transition:transform 0.1s;`;
      obj.textContent = label;
      obj.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        taps++;
        ctx.audio.crack();
        const s = Math.max(0.45, 1 - taps * 0.1);
        obj.style.transform = `translate(-50%,-50%) scale(${s})`;
        if (taps >= requiredTaps) {
          ctx.win();
        }
      });
      stage.appendChild(obj);
    },
  };
}

function makeSortOrderLevel(id, question, nums, hiddenNum, hint, solution, winText) {
  return {
    id,
    question,
    hint,
    solution,
    winText,
    render(stage, ctx) {
      const sorted = [hiddenNum, ...nums].sort((a, b) => a - b);
      let step = 0;

      const addCard = (val, style) => {
        const b = document.createElement('button');
        b.className = 'stage-item chunky-btn blue';
        b.style.cssText = `width:68px;height:78px;font-size:1.8rem;border-radius:16px;${style}`;
        b.textContent = val;
        b.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (val === sorted[step]) {
            b.style.background = '#5BC550';
            b.style.borderBottomColor = '#3F9A36';
            b.style.pointerEvents = 'none';
            step++;
            ctx.audio.tap();
            if (step === sorted.length) ctx.win();
          } else {
            ctx.wrong(e.clientX, e.clientY);
          }
        });
        stage.appendChild(b);
      };

      addCard(hiddenNum, 'left:4%;top:4%;width:48px;height:48px;font-size:1.15rem;background:#CBD5E1;color:#232323;');
      const positions = ['left:12%;top:42%;', 'left:50%;top:26%;transform:translateX(-50%);', 'right:12%;top:42%;', 'left:50%;top:62%;transform:translateX(-50%);'];
      nums.forEach((n, i) => addCard(n, positions[i % positions.length]));
    },
  };
}

function makeHammerTestLevel(id, question, count, realIdx, hint, solution, winText, color) {
  return {
    id,
    question,
    hint,
    solution,
    winText,
    render(stage, ctx) {
      const cols = 3;
      const grid = document.createElement('div');
      grid.style.cssText = `display:grid;grid-template-columns:repeat(${cols},1fr);gap:18px 10px;padding:24px 20px;justify-items:center;`;
      stage.appendChild(grid);

      const items = [];
      for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'stage-item';
        el.style.position = 'relative';
        const draw = (broken = false) => {
          el.innerHTML = svgWrap(
            `<rect x="10" y="10" width="52" height="52" rx="12" fill="${broken ? '#CBD5E1' : color}" stroke="#232323" stroke-width="4"/>${broken ? '<path d="M18 18 L54 54 M54 18 L18 54" stroke="#232323" stroke-width="4"/>' : '<circle cx="24" cy="24" r="4" fill="#fff" opacity="0.7"/>'}`,
            68, 68, '0 0 72 72'
          );
        };
        draw(false);
        el.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (i === realIdx && el.dataset.ok === '1') ctx.win();
          else ctx.wrong(e.clientX, e.clientY);
        });
        grid.appendChild(el);
        items.push({ el, draw, broken: false });
      }

      const hammer = document.createElement('div');
      hammer.className = 'stage-item draggable';
      hammer.style.cssText = 'left:50%;bottom:20px;transform:translateX(-50%);z-index:20;';
      hammer.innerHTML = svgWrap(`<rect x="44" y="34" width="14" height="58" rx="6" fill="#F7941D" stroke="#232323" stroke-width="4"/><rect x="18" y="12" width="66" height="30" rx="8" fill="#64748B" stroke="#232323" stroke-width="4.5"/>`, 88, 88, '0 0 100 100');
      stage.appendChild(hammer);

      ctx.makeDraggable(hammer, {
        onMove() {
          items.forEach((it, idx) => {
            if (!it.broken && ctx.isOverlapping(hammer, it.el)) {
              if (idx === realIdx) {
                it.el.dataset.ok = '1';
                it.el.style.filter = 'drop-shadow(0 0 10px #FFD23F)';
              } else {
                it.broken = true;
                it.draw(true);
                ctx.audio.crack();
              }
            }
          });
        },
      });
    },
  };
}

function makeBadgeBridgeLevel(id, question, hint, solution, winText, btnColor) {
  return {
    id,
    question,
    hint,
    solution,
    winText,
    render(stage, ctx) {
      const gap = document.createElement('div');
      gap.style.cssText = 'position:absolute;left:32%;top:56%;width:36%;height:50px;border:3px dashed #94A3B8;border-radius:12px;';
      const goal = document.createElement('button');
      goal.className = 'stage-item chunky-btn';
      goal.style.cssText = `left:50%;top:28%;transform:translateX(-50%);background:${btnColor};`;
      goal.textContent = 'اضغط بعد الجسر';
      stage.append(gap, goal);

      let bridged = false;
      const badge = ctx.getLevelBadge();
      badge.classList.add('draggable-badge');
      ctx.makeDraggable(badge, {
        onEnd() {
          if (ctx.isOverlapping(badge, gap)) {
            bridged = true;
            const gr = gap.getBoundingClientRect();
            badge.style.position = 'fixed';
            badge.style.left = `${gr.left}px`;
            badge.style.top = `${gr.top + 6}px`;
            badge.style.width = `${gr.width}px`;
            badge.style.textAlign = 'center';
            ctx.audio.tap();
          }
        },
      });

      goal.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (bridged) ctx.win();
        else ctx.wrong(e.clientX, e.clientY);
      });
    },
  };
}

const EXTRA_LEVELS = [
  makeOddOneLevel(11, 'أي نجمة مائلة قليلاً عن الباقي؟', 'دقّق في زاوية دوران كل نجمة.', 'النجمة رقم 9 مائلة 9 درجات فقط عن الباقي!', 'عينك ميكروسكوب يا نجم ⭐', 12, 8, '#FFD23F', 'star'),
  makeDragCoverLevel(12, 'أين يختبئ الكنز الذهبي؟', 'الصخرة الكبيرة مغطية حاجة.', 'اسحب الصخرة بعيداً واضغط على النجمة الذهبية!', 'طلعت الكنز من تحت الصخرة 💎', '#64748B', 'صخرة', '#FFD23F'),
  makeWordRevealLevel(13, 'افتح البوابة السرية الآن!', 'في كلمة في السؤال تحتها مفتاح.', 'اسحب كلمة «السرية» لإظهار المفتاح ثم اسحبه على البوابة!', 'ذكاء خارق! المفتاح ورا الكلمة 🔑', '#36A9E1'),
  makeMultiTapLevel(14, 'اكسر الجليد السميك!', 'ضغطة واحدة مش كفاية خالص.', 'اضغط على مكعب الجليد 5 مرات متتالية ليتكسر!', 'إيدك حديد! كسّرت الجليد 🧊', 5, '#36A9E1', 'جليد'),
  makeSortOrderLevel(15, 'رتّب الأرقام من الأصغر للأكبر', 'بص فوق على الشمال… في رقم صغير أوي!', 'الترتيب: (-3)، (1)، (4)، (7).', 'ممتاز في الحساب! 🔢', [7, 1, 4], -3),
  makeOddOneLevel(16, 'أي وجه مبتسم مختلف؟', 'قارن انحناء الابتسامة في كل وجه.', 'الوجه رقم 5 ابتسامته أقل انحناءً من الباقي.', 'لاحظت التفاصيل الدقيقة! 😄', 9, 4, '#FFD23F', 'smile'),
  makeHammerTestLevel(17, 'اكشف الصندوق الأصلي الوحيد', 'الصناديق المزيفة تتشقق بالمطرقة.', 'اسحب المطرقة على كل الصناديق واضغط على الصندوق السليم (رقم 3).', 'صيّاد الأصلي من المزيف! 🔨', 6, 2, '#F7941D'),
  makeBadgeBridgeLevel(18, 'املأ الفراغ باستخدام عنوان المرحلة!', 'الحل مش جوه المساحة الوسطى… بص فوق!', 'اسحب شارة «المرحلة 18» إلى المربع المتقطع ثم اضغط الزر!', 'يا سلام على الإبداع 🧠', '#5BC550'),
  makeDragCoverLevel(19, 'اضغط على النجمة الخضراء المخفية', 'الغطاء الأسود مخبّيها.', 'اسحب الغطاء الأسود بعيداً واضغط على النجمة!', 'ما بتتخدعش أبداً 🌟', '#232323', 'غطاء أسود', '#5BC550'),
  makeOddOneLevel(20, 'أي بيت نافذته مختلفة؟', 'ركز في لون النافذة الصغيرة.', 'البيت رقم 11 نافذته بيضاء بدل الصفراء.', 'قوّة ملاحظة رهيبة 🏠', 12, 10, '#36A9E1', 'house'),

  makeWordRevealLevel(21, 'أخرج الدواء من العلبة المقفولة!', 'الكلمة «المقفولة» تخفي المفتاح.', 'اسحب كلمة «المقفولة» بعيداً وافتح العلبة بالمفتاح!', 'دكتور ألغاز! 💊', '#5BC550'),
  makeMultiTapLevel(22, 'صحّي القطّ النائم!', 'نومه تقيل… محتاج كذا لمسة.', 'اضغط على الدائرة البرتقالية 4 مرات ليصحو القط!', 'أخيراً صحّيته 😴', 4, '#F7941D', 'نائم'),
  makeSortOrderLevel(23, 'رتّب القيم من الأصغر للأكبر', 'ابحث عن الرقم السالب المخبأ.', 'الترتيب: (-5)، (2)، (6)، (8).', 'ما شاء الله عليك! 📈', [8, 2, 6], -5),
  makeOddOneLevel(24, 'أي ورقة شجر ساقها أقصر؟', 'قارن العود الأسفل في كل ورقة.', 'الورقة رقم 4 عودها أقصر قليلاً.', 'تفصيلة مستحيلة وجبتها 🍃', 9, 3, '#5BC550', 'leaf'),
  makeHammerTestLevel(25, 'أين الجوهرة الحقيقية بين 6؟', 'الألماس الحقيقي يصمد أمام المطرقة.', 'جرّب المطرقة على الستة واضغط على السليمة (رقم 5).', 'خبير مجوهرات! 💎', 6, 4, '#36A9E1'),
  makeDragCoverLevel(26, 'أنقذ الوردة من تحت الحجر!', 'شيل الحجر بعيد عن الوردة.', 'اسحب الحجر واضغط على الوردة الذهبية!', 'بطل الإنقاذ! 🌻', '#94A3B8', 'حجر ثقيل', '#FFD23F'),
  makeBadgeBridgeLevel(27, 'سدّ الفجوة لتشغيل المحرك', 'في شارة زرقاء فوق مستنية تتسحب.', 'اسحب شارة «المرحلة 27» فوق الفجوة ثم اضغط الزر!', 'عبقري الهندسة! ⚙️', '#F7941D'),
  makeOddOneLevel(28, 'أي ساعة وقتها مختلف؟', 'بص على عقرب الدقائق الأحمر.', 'الساعة رقم 7 عقربها مائل لأعلى قليلاً.', 'الوقت في صفّك! ⏰', 12, 6, '#FFFFFF', 'clock'),
  makeWordRevealLevel(29, 'افتح صندوق الأسرار الغامض!', 'ابحث وراء كلمة «الغامض».', 'اسحب كلمة «الغامض» ليبان المفتاح واسحبه على الصندوق!', 'محدش يقدر يخبّي منك حاجة 📦', '#F7941D'),
  makeMultiTapLevel(30, 'شقّ البيضة العملاقة!', 'ضغط متكرر حتى تتكسر.', 'اضغط على البيضة 6 مرات لتفقس!', 'أخيراً طلعت النتيجة 🥚', 6, '#FFD23F', 'بيضة'),

  makeSortOrderLevel(31, 'رتّب البطاقات بسرعة ودقة', 'الرقم السالب صغير جداً فوق.', 'الترتيب: (-2)، (3)، (5)، (9).', 'مرتّب ومنظّم! ✅', [9, 5, 3], -2),
  makeOddOneLevel(32, 'أي كرة بدون لمعة بيضاء؟', 'ابحث عن الكرة الناقصة لنقطة الإضاءة.', 'الكرة رقم 10 هي الوحيدة بدون لمعة بيضاء.', 'لاحظت غياب نقطة! 🔴', 12, 9, '#ED4C4C', 'dot'),
  makeHammerTestLevel(33, 'ابحث عن القالب الفولاذي', 'القوالب المزيفة تتشقق فوراً.', 'اختبرها بالمطرقة واضغط على السليم (رقم 1).', 'أصلي 100%! 🛡️', 6, 0, '#5BC550'),
  makeDragCoverLevel(34, 'أين اختفت الشارة الذهبية؟', 'أبعد الورقة الملونة عن منتصف الشاشة.', 'اسحب الورقة بعيداً واضغط على النجمة الذهبية!', 'دماغك تشتغل بسرعة ⚡', '#36A9E1', 'ورقة ملونة', '#FFD23F'),
  makeBadgeBridgeLevel(35, 'وصّل الدائرة باستخدام الشارة العلوية', 'الشارة الزرقاء في الأعلى هي الأداة.', 'اسحب شارة «المرحلة 35» داخل الفراغ ثم اضغط الزر!', 'فكرة برّه الصندوق 🔌', '#36A9E1'),
  makeWordRevealLevel(36, 'افتح القفل الحديدي العنيد', 'تلميح خبيث: كلمة «العنيد».', 'اسحب كلمة «العنيد» ليبان المفتاح واسحبه على القفل!', 'فكّيت الشفرة! 🔓', '#ED4C4C'),
  makeOddOneLevel(37, 'أي نجمة زرقاء مختلفة؟', 'الميل صغير جداً جداً.', 'النجمة رقم 3 مائلة 9 درجات.', 'يا عيني على التركيز 🔷', 9, 2, '#36A9E1', 'star'),
  makeMultiTapLevel(38, 'افتح الباب الخشبي القديم', 'المفصلات صدئة… اخبط عليه كذا مرة.', 'اضغط على الباب 5 مرات متتالية!', 'اتفتح على طول 🚪', 5, '#CC740E', 'باب خشبي'),
  makeSortOrderLevel(39, 'من الأصغر إلى الأكبر بدون خطأ', 'عينك على الزاوية العلوية.', 'الترتيب: (-4)، (0)، (3)، (6).', 'حساب دقيق جداً 🎯', [6, 0, 3], -4),
  makeHammerTestLevel(40, 'اكشف المعدن الحقيقي بين 6', 'المعدن الحقيقي لا يتشقق أبداً.', 'اسحب المطرقة على الستة واضغط على رقم 4.', 'برافو عليك! 🏅', 6, 3, '#ED4C4C'),

  makeOddOneLevel(41, 'أي وجه لونه أو فمه مختلف؟', 'قارن الابتسامة بدقة شديدة.', 'الوجه رقم 8 ابتسامته أصغر من الباقي.', 'كشفت المختلف في ثواني 😊', 12, 7, '#5BC550', 'smile'),
  makeDragCoverLevel(42, 'أين يختفي مفتاح القصر؟', 'الصندوق الأحمر يخفيه.', 'اسحب الصندوق الأحمر بعيداً واضغط على النجمة!', 'أنت بطل القصر 🏰', '#ED4C4C', 'صندوق أحمر', '#FFD23F'),
  makeWordRevealLevel(43, 'افتح الكنز المخبّأ هنا!', 'ابحث وراء كلمة «المخبّأ».', 'اسحب كلمة «المخبّأ» وخذ المفتاح على الكنز!', 'محدش يغلبك في الألغاز 👑', '#36A9E1'),
  makeBadgeBridgeLevel(44, 'أكمل الجسر المكسور!', 'الشارة فوق هي قطعة الجسر المفقودة.', 'اسحب شارة «المرحلة 44» فوق الفراغ ثم اضغط الزر!', 'مهندس عبقري 🌉', '#5BC550'),
  makeOddOneLevel(45, 'أي ورقة مختلفة عن أخواتها؟', 'عود الورقة أقصر بمليمترات.', 'الورقة رقم 6 عودها أقصر من الباقي.', 'تركيزك أسطوري 🌿', 9, 5, '#5BC550', 'leaf'),
  makeMultiTapLevel(46, 'حطّم الصخرة الصلبة!', 'تحتاج عدة ضربات متتالية.', 'اضغط على الصخرة 6 مرات لتنكسر!', 'قوّة خارقة 💪', 6, '#64748B', 'صخرة'),
  makeSortOrderLevel(47, 'رتّب الأعداد بدقة تامة', 'ابحث عن الرقم الأصغر المختبئ.', 'الترتيب: (-6)، (1)، (5)، (9).', 'ممتاز يا بطل 🔢', [5, 9, 1], -6),
  makeHammerTestLevel(48, 'أي قطعة أصلية لا تنكسر؟', 'جرّب المطرقة على كل قطعة.', 'اسحب المطرقة واضغط على القطعة رقم 6 السليمة.', 'مفيش حاجة بتفوتك! 🛠️', 6, 5, '#FFD23F'),
  makeOddOneLevel(49, 'أي ساعة مختلفة عن الموعد؟', 'دقق في اتجاه العقرب الأحمر.', 'الساعة رقم 2 عقربها مائل للأعلى.', 'ماشاء الله دقّة عالية 🕒', 9, 1, '#FFFFFF', 'clock'),
  makeDragCoverLevel(50, 'وصلنا لنصف المئة! اكشف الجائزة', 'أبعد الغطاء البرتقالي!', 'اسحب الغطاء البرتقالي واضغط على الجائزة الذهبية!', 'نصف الطريق يا أسطورة! 🎉', '#F7941D', 'غطاء 50', '#FFD23F'),

  makeWordRevealLevel(51, 'افتح الصندوق المجهول الآن!', 'كلمة «المجهول» تخفي السر.', 'اسحب كلمة «المجهول» لإظهار المفتاح ثم افتح الصندوق!', 'حلّيت المجهول! 🔮', '#5BC550'),
  makeOddOneLevel(52, 'أي بيت مختلف بتفصيلة صغيرة؟', 'قارن لون النوافذ جيداً.', 'البيت رقم 1 نافذته بيضاء.', 'لقطتها من أول نظرة 🏡', 12, 0, '#F7941D', 'house'),
  makeMultiTapLevel(53, 'أفرغ البالون المنتفخ!', 'اضغط عليه بسرعة حتى ينفجر.', 'اضغط على البالون 5 مرات متتالية!', 'فرقعناها بنجاح 🎈', 5, '#ED4C4C', 'بالون'),
  makeBadgeBridgeLevel(54, 'استخدم الشارة لإنقاذ الموقف!', 'اسحب عنوان المرحلة فوق الفراغ.', 'اسحب شارة «المرحلة 54» ثم اضغط الزر!', 'يا سلام عليك 🌟', '#ED4C4C'),
  makeSortOrderLevel(55, 'آخر تحدّي ترتيب للأذكياء', 'لا تنسَ الرقم السالب فوق!', 'الترتيب: (-9)، (0)، (4)، (8).', 'أستاذ رياضيات! 🧠', [4, 8, 0], -9),
  makeHammerTestLevel(56, 'اكشف الدرع الذي لا يُكسر', 'اختبر الستة بالمطرقة.', 'الدرع رقم 2 هو الوحيد السليم.', 'درع فولاذي حقيقي 🛡️', 6, 1, '#36A9E1'),
  makeOddOneLevel(57, 'أي كرة مختلفة عن المجموعة؟', 'واحدة فقط بلا لمعة بيضاء.', 'الكرة رقم 12 بدون لمعة بيضاء.', 'ما شاء الله عليك 🔵', 12, 11, '#36A9E1', 'dot'),
  makeDragCoverLevel(58, 'أبعد الحاجز الأخير عن النجمة!', 'اسحب الحاجز بعيداً عن الوسط.', 'اسحب الحاجز واضغط على النجمة الذهبية!', 'قرّبت تختم اللعبة 🔥', '#232323', 'حاجز 58', '#FFD23F'),
  makeWordRevealLevel(59, 'افتح الباب الذهبي المستحيل!', 'الحل ورا كلمة «المستحيل».', 'اسحب كلمة «المستحيل» وخذ المفتاح على الباب!', 'مفيش مستحيل عليك! 🔑', '#FFD23F'),
  makeOddOneLevel(60, 'المرحلة 60 الأخيرة 👑: أي نجمة مائلة؟', 'النجمة رقم 10 مائلة 9 درجات فقط!', 'اضغط على النجمة رقم 10 لتُنهي الـ 60 مرحلة بالكامل!', 'أسطورة الأساطير! ختمت الـ 60 مرحلة بنجاح 👑🏆🎉', 12, 9, '#FFD23F', 'star'),
];

LEVELS.push(...EXTRA_LEVELS);

