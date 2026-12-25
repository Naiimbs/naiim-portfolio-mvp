{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const C = { ink: [11, 50, 66], tq: [15, 184, 155], gr: [31, 176, 76], ci: [124, 207, 42], mute: [176, 193, 198] };
const HEX = ['#0FB89B', '#7CCF2A', '#7CCF2A', '#1FB04C', '#1FB04C', '#0FB89B'];
const petals = (n = 6) => HEX.map((c, i) => `<use href="#petal" transform="rotate(${i * 60})" fill="${i < n ? c : '#3A4850'}"/>`).join('');

/* ---------- words ---------- */
const T = {
fr: {
  dt: 'DT', rows: [['Eau 1,5 L', 'Pack × 6'], ['Gazeuse 1 L', 'Pack × 6'], ['Spaghetti 500 g', 'Carton × 20']],
  said: [['3aslema,', -1], ['4 paquets ma', 0], [',', -1], ['5 paquets gazouz litre', 1], [', w zid', -1], ['4 cartouns spaghetti', 2]],
  dock: { go: 'Suivre la commande', film: 'Passer', cont: 'Continuer', cards: 'Voir ma matinée', form: 'Réserver mon pilote', back: 'Revenir au formulaire' },
  snd: 'Son',
  days: d => `Soit ${d} journées de 8 heures.`,
  left: n => n > 1 ? 'décisions à prendre' : n ? 'décision à prendre' : 'décision en attente. Le reste est déjà fait.',
  cards: [
    { n: 'Alimentation Ben Salah', a: '54,900', tag: 'Comme d’habitude', c: '', why: '4 articles, tous en stock. Même commande que la semaine dernière, livraison demain matin.', b: ['Valider'] },
    { n: 'Épicerie Démo', a: '120,663', tag: 'Il manque 2 packs', c: 'w', why: 'Boisson gazeuse 1 L : 5 demandés, 3 en stock. Que proposez-vous ?', o: [['Livrer 3 packs', '104,241'], ['Compléter avec une autre marque', '119,949']], b: ['Valider'] },
    { n: 'Supérette Yasmine', a: '312,480', tag: 'Dépasse son plafond', c: 'r', why: 'Elle vous doit déjà 820 DT sur 1 000. Avec cette commande, elle passe à 1 132,480 DT.', bar: 1, b: ['Accepter', 'Attendre un paiement'] }],
  end: 'Matinée finie. L’agent prévient vos clients, le dépôt prépare.', endb: 'Réserver mon pilote',
  fiche: 'Fiche pilote', fk: ['Secteur', 'Commandes par', 'Volume', 'Ville', 'Contact'], perday: n => `${n} commandes par jour`,
  step: (a, b) => `Question ${a} sur ${b}`, prev: 'Retour', next: 'Continuer',
  q: ['Vous vendez quoi ?', 'Comment arrivent vos commandes ?', 'Combien de commandes par jour ?', 'Où est votre dépôt ?', 'À qui on téléphone ?'],
  hint: 'Plusieurs réponses possibles.',
  sector: ['Alimentation et boissons', 'Hygiène et cosmétique', 'Quincaillerie et matériaux', 'Pièces auto', 'Autre'],
  chan: ['Vocaux WhatsApp', 'Messages WhatsApp', 'Appels', 'Commercial', 'Sur place'],
  city: ['Grand Tunis', 'Sfax', 'Sousse et Monastir', 'Nabeul', 'Autre ville'],
  name: 'Votre nom', co: 'Votre société', tel: 'Téléphone', eN: 'Écrivez votre nom pour qu’on sache qui demander.', eC: 'Écrivez le nom de votre société.', eT: 'Il faut 8 chiffres, par exemple 20 123 456.',
  send: 'Envoyer ma demande', fine: 'Votre numéro sert à vous rappeler pour le pilote, rien d’autre.',
  okT: n => `Merci ${n}, votre fiche est prête.`, okP: 'L’équipe Mouaza vous rappelle pour fixer le démarrage. Gardez sous la main votre liste de prix : une photo suffit.', okM: 'Version de démonstration : rien n’a été envoyé.',
  faq: [
    ['Mes clients doivent-ils installer une application ?', 'Non. Ils envoient un vocal ou un message WhatsApp, en derja ou en français, comme ils le font déjà.'],
    ['Et si l’agent comprend mal ?', 'Il pose une question. S’il ne comprend toujours pas, il vous passe la conversation. Et aucune commande ne part sans votre accord.'],
    ['Qui décide des prix ?', 'Vous. Ils viennent de votre catalogue et c’est le code qui calcule, jamais l’IA.'],
    ['Je n’ai pas de catalogue propre.', 'Envoyez votre liste de prix comme elle est : photo, PDF, Excel ou vocal. L’agent prépare le catalogue, vous corrigez.'],
    ['Que deviennent les données de mes clients ?', 'Leurs noms, leurs numéros et vos prix ne sont pas envoyés à l’IA. Aucun autre grossiste ne voit vos données.'],
    ['Est-ce déjà disponible ?', 'Nous préparons les premiers pilotes. La commande par WhatsApp et par vocal est en cours de mise en place, et les pilotes l’essaient en premier.'],
    ['Combien ça coûte ?', 'Le pilote est gratuit. Le prix de l’abonnement sera fixé ensuite avec les premiers grossistes.']]
},
ar: {
  dt: 'د.ت', rows: [['ماء معدني 1,5 ل', 'باكو × 6'], ['مشروب غازي 1 ل', 'باكو × 6'], ['سباغيتي 500 غ', 'كرتونة × 20']],
  said: [['عسلامة،', -1], ['4 باكوات ماء', 0], ['،', -1], ['5 باكوات قازوز ليترة', 1], ['، وزيد', -1], ['4 كراطن سباغيتي', 2]],
  dock: { go: 'تبّع الكوموند', film: 'فوّت', cont: 'كمّل', cards: 'شوف صباحك مع Mouaza', form: 'احجز البيلوت متاعي', back: 'ارجع للفورم' },
  snd: 'الصوت',
  days: d => `يعني ${d} أيام خدمة بـ8 سوايع.`,
  left: n => n > 1 ? 'قرارات يستنّو فيك' : n ? 'قرار يستنّى فيك' : 'حتى قرار ما بقى. الباقي حاضر.',
  cards: [
    { n: 'عطرية بن صالح', a: '54,900', tag: 'كيف العادة', c: '', why: '4 منتوجات، الكل موجودين في الستوك. نفس كوموند الجمعة اللي فاتت، والتوصيل غدوة الصباح.', b: ['أكّد'] },
    { n: 'عطرية تجريبية', a: '120,663', tag: 'ناقصين 2 باكوات', c: 'w', why: 'مشروب غازي 1 ل: طلب 5، وعندك 3. شنوّة تقترح عليه؟', o: [['ابعث 3 باكوات', '104,241'], ['كمّل بماركة أخرى', '119,949']], b: ['أكّد'] },
    { n: 'سوبيرات ياسمين', a: '312,480', tag: 'فاتت السقف متاعها', c: 'r', why: 'تسالها 820 د.ت من سقف 1000. بالكوموند هاذي تولّي 1132,480 د.ت.', bar: 1, b: ['اقبل', 'استنّى الخلاص'] }],
  end: 'صباحك كمل. الوكيل يعلم الحرفاء، والديبو يحضّر.', endb: 'احجز البيلوت متاعي',
  fiche: 'فيشة البيلوت', fk: ['القطاع', 'الكوموند تجي بـ', 'العدد', 'البلاصة', 'الاتصال'], perday: n => `${n} كوموند في النهار`,
  step: (a, b) => `سؤال ${a} من ${b}`, prev: 'رجوع', next: 'كمّل',
  q: ['شنوّة تبيع؟', 'كيفاش توصلك الكوموندات؟', 'قدّاش من كوموند في النهار؟', 'وين الديبو متاعك؟', 'شكون نكلّمو؟'],
  hint: 'تنجم تختار أكثر من جواب.',
  sector: ['مواد غذائية ومشروبات', 'نظافة وتجميل', 'خردة ومواد بناء', 'قطع غيار', 'حاجة أخرى'],
  chan: ['فوكالات واتساب', 'ميساجات واتساب', 'تليفون', 'كوميرسيال', 'في الديبو'],
  city: ['تونس الكبرى', 'صفاقس', 'سوسة والمنستير', 'نابل', 'بلاصة أخرى'],
  name: 'اسمك', co: 'اسم الشركة', tel: 'نومرو التليفون', eN: 'اكتب اسمك باش نعرفو على شكون نسألو.', eC: 'اكتب اسم الشركة.', eT: 'لازم 8 أرقام، مثلا 20 123 456.',
  send: 'ابعث الطلب', fine: 'النومرو متاعك باش نكلّموك على البيلوت برك، لا أكثر.',
  okT: n => `يعيّشك ${n}، الفيشة متاعك حاضرة.`, okP: 'فريق Mouaza يكلّمك باش تتّفقو على البداية. حضّر ليستة الأسوام متاعك: تصويرة تكفي.', okM: 'نسخة تجريبية: ما تبعث شي.',
  faq: [
    ['حرفائي لازمهم يصبّو أبليكاسيون؟', 'لا. يبعثو فوكال ولا ميساج على واتساب، بالدارجة ولا بالفرنسي، كيما يعملو توّا.'],
    ['وكان الوكيل فهم بالغالط؟', 'يسأل. وكان ما فهمش مرّة أخرى، يعدّيلك المحادثة. وحتى كوموند ما تخرج من غير موافقتك.'],
    ['شكون يحدّد الأسوام؟', 'إنت. الأسوام تجي من الكاتالوڨ متاعك، والكود هو اللي يحسب، موش الذكاء الاصطناعي.'],
    ['ما عنديش كاتالوڨ منظّم.', 'ابعث ليستة الأسوام كيما هي: تصويرة، PDF، Excel ولا فوكال. الوكيل يحضّر الكاتالوڨ وإنت تصلّح.'],
    ['وين تمشي معطيات حرفائي؟', 'أساميهم، نوامرهم والأسوام متاعك ما يتبعثوش للذكاء الاصطناعي. وحتى ڨروسيست آخر ما يشوف معطياتك.'],
    ['موجود توّا؟', 'قاعدين نحضّرو في أول البيلوتات. الكوموند بالواتساب وبالفوكال مازالت تتركّب، والبيلوتات هوما أول من يجرّبها.'],
    ['بقدّاش؟', 'البيلوت بلاش. سوم الأبونمون يتحدّد من بعد مع أول الڨروسيستية.']],
  t: {
    nav: 'ولّي بيلوت', h1: 'يطلبو بالفوكال. Mouaza تكتب الكوموند.', sub: 'الوكيل يفهم الدارجة والفرنسي، يحسب المجموع ويمدّلك كوموند حاضرة، يلزمها كان موافقتك.', play: 'تبّع الكوموند',
    c0: 'حريفك يحكي كيف العادة.', c1: 'الذكاء الاصطناعي يفهم.', c1p: 'المنتوج، النوع، والكمية. وكي تبدا كلمة موش واضحة، يسأل وما يخمّنش.',
    c2: 'الكود يحسب.', c2p: 'أسوامك، الـTVA والستوك متاعك. الذكاء الاصطناعي ما يمسّش الأرقام.',
    c3: 'القرار يبقى عندك.', c3p: 'الحريف يأكّد، ومن بعد إنت توافق. حتى شي ما يخرج وحدو.',
    c4: 'والكميون يخرج.', c4p: 'بون التوصيل حاضر. وكي يوصل، كود بـ4 أرقام في بلاصة الإمضاء.',
    order: 'كوموند', ht: 'المجموع دون أداء', tva: 'الأداء', ttc: 'المجموع', ok1: 'الحريف: «نكونفيرمي»', ok2: 'إنت: موافق',
    k1: 'وإنت، قدّاش من ساعة تعاود تكتب؟', kO: 'كوموندات في النهار', kM: 'دقايق باش تقرا، تقيّد وتدخّل كل وحدة', kH: 'ساعة في الشهر', kN: 'كل خط بساعة. الحساب متاعك، على 26 يوم خدمة.',
    m1: 'مع Mouaza، صباحك في ثلاثة كوارط.', m1p: 'الوكيل حضّر كل شي في الليل. بقالك كان اللي إنت وحدك تنجم تقرّر فيه. جرّب.',
    f1: 'قلنا كيفاش تخدم، وإحنا نكتبو الفيشة.', f1p: 'أول الڨروسيستية البيلوت يبداو في جانفي. والبيلوت بلاش.',
    q0: 'شنوّة يسألو الڨروسيستية قبل ما يقولو إيه', ft: 'وكيل الكوموند متاع الڨروسيستية. الأسامي والأسوام والكوموندات في الصفحة هاذي أمثلة.'
  }
}};
const FR0 = {}; $$('[data-t]').forEach(e => FR0[e.dataset.t] = e.innerHTML);
FR0.play = 'Suivre la commande'; T.fr.t = FR0;

const S = { lang: 'fr', o: 30, m: 3, oSet: 0, step: 0, a: {}, sent: 0, card: 0, seen: 0 };
let L = T[S.lang], rtl = S.lang === 'ar';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = v => `${v.toFixed(3).replace('.', ',')} ${L.dt}`;

/* ---------- the order's journey ---------- */
const QTY = [4, 5, 4], UNIT = [3.6, 6.9, 15], GC = [C.tq, C.gr, C.ci], GH = ['#5FD9C4', '#7ADB97', '#B5EA7A'];
const cv = $('#cv'), g = cv.getContext('2d'), stage = $('#stage'), pin = $('.pin');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const mixC = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// loudness of voix.mp3, one value per bar; WORDS = second each part of L.said starts (measured on the recording)
const DUR = 7.22, ENV = [37, 71, 77, 89, 87, 77, 47, 79, 100, 93, 83, 58, 79, 84, 70, 51, 70, 89, 99, 79, 54, 81, 61, 49, 48, 66, 27, 66, 74, 53, 28, 49, 48, 17, 61, 47, 71, 14, 67, 28, 64, 36, 65, 51, 74, 64, 44, 69, 56, 62, 61, 12, 6, 56, 45, 52, 37, 60, 81, 47, 68, 60, 69, 67, 56, 43, 50, 71, 48, 51, 30, 56, 44, 6];
const WORDS = [0, .72, 2.9, 2.95, 5.1, 5.58];
const grpAt = t => t >= .72 && t < 2.93 ? 0 : t >= 2.95 && t < 5.04 ? 1 : t >= 5.58 ? 2 : -1;
const bars = ENV.map((v, i) => ({ h: v / 100, grp: grpAt((i + .5) / ENV.length * DUR), d: Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, box: -1 }));
QTY.forEach((q, k) => { const b = bars.filter(x => x.grp === k); b.forEach((x, i) => x.box = Math.floor(i * q / b.length)); });
let W, H, slots = [], cargo = [], dirty = true, p = 0;

function build() {
  $('#said').innerHTML = L.said.map(([w, k]) => k < 0 ? `<span>${w}</span>` : `<span style="--g:${GH[k]}"><b>${w}</b></span>`).join(' ').replace(/ (<span>[,،])/g, '$1');
  $('#rows').innerHTML = L.rows.map(([n, f], i) => `<div class="row"><div class="sl">${'<i></i>'.repeat(QTY[i])}</div><div><b>${n}</b><small>${f}</small></div><em></em></div>`).join('');
  slots = $$('.sl').map(s => [...s.children]);
}
$('#cargo').innerHTML = '<i></i>'.repeat(14);
{ const c = [...$('#cargo').children]; let n = 0; cargo = QTY.map(q => Array.from({ length: q }, () => c[(n % 2 ? 7 : 0) + Math.floor(n++ / 2)])); }
$('.mark').innerHTML = petals();

function size() {
  const r = pin.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); dirty = true;
}
const caps = $$('.cap'), capAt = [[.075, .27], [.30, .455], [.47, .605], [.62, .765], [.79, 1.2]];
const show = (e, o, y = 0) => { e.style.opacity = o; e.style.visibility = o > .01 ? 'visible' : 'hidden'; e.style.transform = `translateY(${y}px)`; };
const STOPS = [0, .24, .42, .58, .735, .9];

function render(now) {
  const top = stage.getBoundingClientRect().top, len = stage.offsetHeight - H;
  p = clamp(-top / len);
  if (calm.matches) p = STOPS.reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a);
  const pr = pin.getBoundingClientRect();
  g.clearRect(0, 0, W, H);

  const out = seg(p, .03, .075);
  show($('#hero'), 1 - out, -40 * out);
  show($('#snd'), 1 - seg(p, .25, .27));
  const pl = $('#play'); pl.style.opacity = 1 - out; pl.style.visibility = out > .95 ? 'hidden' : 'visible'; pl.style.transform = `scale(${1 - out * .5})`;
  caps.forEach((c, i) => {
    const [a, b] = capAt[i], t = seg(p, a, a + .025), u = seg(p, b - .02, b);
    show(c, t * (1 - u), 30 * (1 - t) - 24 * u);
  });

  // playhead
  const idle = calm.matches ? 0 : ((now / 6500) % 1.25);
  const head = voice.on ? voice.t / DUR : mix(clamp(idle), clamp((p - .085) / .15) * 1.02, seg(p, .03, .08));
  $$('#said span').forEach((s, i) => s.classList.toggle('on', head * DUR > WORDS[i] && (voice.on || p > .08)));

  const wide = W > 860, sheet = $('#sheet'), sin = seg(p, .27, .33), sout = seg(p, .80, .86);
  sheet.style.opacity = sin * (1 - sout); sheet.style.visibility = sin * (1 - sout) > .01 ? 'visible' : 'hidden';
  sheet.style.transform = `translateY(calc(-50% + ${(1 - sin) * 120 - sout * 90}px))`;
  $$('.row').forEach((r, i) => {
    const t = seg(p, .36 + i * .02, .40 + i * .02), k = seg(p, .48 + i * .02, .53 + i * .02);
    r.children[1].style.opacity = t;
    r.children[2].style.opacity = k ? 1 : 0; r.children[2].textContent = money(QTY[i] * UNIT[i] * k);
    r.querySelector('small').textContent = wide ? `${L.rows[i][1]} · ${QTY[i]} × ${UNIT[i].toFixed(3).replace('.', ',')}` : L.rows[i][1];
  });
  const k = seg(p, .53, .575);
  $('#ht').textContent = money(108.9 * k); $('#tva').textContent = money(11.763 * k); $('#ttc').textContent = money(120.663 * k);
  $('#ok1').classList.toggle('on', p > .665); $('#ok2').classList.toggle('on', p > .71);

  const rd = seg(p, .77, .82), tin = seg(p, .775, .835), go = Math.pow(clamp((p - .925) / .075), 2.2), dir = rtl ? -1 : 1;
  $('#road').style.transform = `translateY(${(1 - rd) * 100}%)`;
  const tk = $('#truck'), x = dir * ((tin - 1) * W + go * W * 1.05);
  tk.style.visibility = tin > 0 && go < 1 ? 'visible' : 'hidden';
  tk.style.transform = `translateX(${x}px) scaleX(${dir})`;
  $$('.wh').forEach(w => w.style.transform = `rotate(${dir * x / (tk.offsetWidth * .055)}rad)`);
  $('.mark').style.transform = `scaleX(${dir})`;

  // bars -> boxes -> truck
  const n = bars.length, pitch = W / n, cy = H * (H < 700 && !wide ? .72 : .67), amp = Math.min(H * (H < 700 ? (wide ? .29 : .25) : .36), 330);
  const bx = (el) => { const r = el.getBoundingClientRect(); return [r.left - pr.left, r.top - pr.top, r.width, r.height]; };
  const S1 = p > .26 ? slots.map(s => s.map(bx)) : null, S2 = p > .78 ? cargo.map(s => s.map(bx)) : null;
  for (let i = 0; i < n; i++) {
    const b = bars[i], at = (i + .5) / n, w = pitch * .56;
    const live = calm.matches ? 1 : 1 + .1 * Math.sin(now / 420 + i * .55) + (Math.abs(head - at) < .03 ? .16 : 0);
    let h = Math.max(w, b.h * amp * live), X = (rtl ? 1 - at : at) * W - w / 2, Y = cy - h / 2, ww = w, r = w / 2;
    let col = mixC(C.ink, b.grp < 0 ? C.mute : GC[b.grp], clamp((head - at) * 30)), al = 1;
    if (b.grp < 0) { const f = seg(p, .25, .30); al = 1 - f; h *= 1 - f; Y = cy - h / 2; }
    else if (S1) {
      const t = seg(p, .285 + b.d * .025 + b.grp * .018, .355 + b.d * .025 + b.grp * .018), A = S1[b.grp][b.box];
      const arc = Math.sin(Math.PI * t) * H * .07;
      X = mix(X, A[0], t); Y = mix(Y, A[1], t) - arc; ww = mix(ww, A[2], t); h = mix(h, A[3], t); r = mix(r, 4, t);
      if (S2) {
        const t2 = seg(p, .825 + b.grp * .018 + b.box * .006, .872 + b.grp * .018 + b.box * .006), B = S2[b.grp][b.box];
        X = mix(X, B[0], t2); Y = mix(Y, B[1], t2) - Math.sin(Math.PI * t2) * H * .12; ww = mix(ww, B[2], t2); h = mix(h, B[3], t2);
      }
    }
    if (al < .01 || go >= 1) continue;
    g.globalAlpha = al; g.fillStyle = `rgb(${col.map(Math.round)})`;
    g.beginPath(); g.roundRect(X, Y, ww, h, Math.min(r, ww / 2, h / 2)); g.fill();
    if (h < ww * 1.05 && ww > 12) { g.fillStyle = 'rgba(12,16,20,.28)'; g.fillRect(X + ww * .42, Y, ww * .16, h * .42); }
  }
  g.globalAlpha = 1;
}
function loop(now) {
  const vis = stage.getBoundingClientRect().bottom > 0;
  if (vis && (dirty || !calm.matches)) { render(now); dirty = false; }
  requestAnimationFrame(loop);
}

/* ---------- the guide ---------- */
const dock = $('#dock'), secs = ['heures', 'matin', 'pilote', 'faq'].map(i => $('#' + i));
let film = 0, mode = 'go';
const yOf = e => e.getBoundingClientRect().top + scrollY;
/* the recorded order: its clock drives the scroll while it plays; if sound is refused, a silent clock takes over */
const au = new Audio(); au.preload = 'auto';
// loaded whole: iPhone refuses audio from servers without range requests
fetch('voix.mp3').then(r => r.ok ? r.blob() : Promise.reject()).then(b => au.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }))).catch(() => au.src = 'voix.mp3');
const voice = { on: 0, t: 0, at: 0, base: 0, live: 0 };
const pAt = t => t < .7 ? .088 * (1 - (1 - t / .7) ** 2) : .088 + (t - .7) / (DUR - .7) * .157;
function speak(from) {
  Object.assign(voice, { on: 1, t: from, base: from, at: performance.now(), live: 0 });
  au.currentTime = from; au.muted = !!S.mute;
  au.play().then(() => { if (voice.on) voice.live = 1; else au.pause(); }).catch(() => {});
  const f = t => {
    if (!voice.live) voice.t = voice.base + Math.max(0, t - voice.at) / 1000;
    else voice.t = au.ended ? DUR : Math.max(voice.t, au.currentTime);
    const to = stage.offsetTop + (stage.offsetHeight - H) * pAt(Math.min(voice.t, DUR));
    if (to > scrollY) scrollTo(0, to);
    if (voice.t < DUR - .03) { film = requestAnimationFrame(f); return; }
    voice.on = 0; film = 0; roll();
  };
  film = requestAnimationFrame(f); guide();
}
function roll() { const end = yOf(secs[0]) - 63; travel(end, 12500 * clamp((end - scrollY) / ((end - stage.offsetTop) * .755), .06), true); }
function stop() { if (voice.on) { voice.on = 0; au.pause(); } if (film) { cancelAnimationFrame(film); film = 0; guide(); } }
function travel(to, ms, linear) {
  stop();
  if (calm.matches) { scrollTo(0, to); return; }
  const from = scrollY, t0 = performance.now();
  const f = t => {
    const k = clamp((t - t0) / ms), e = linear ? k : k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
    scrollTo(0, from + (to - from) * e);
    film = k < 1 ? requestAnimationFrame(f) : 0;
    if (!film) guide();
  };
  film = requestAnimationFrame(f); guide();
}
['wheel', 'touchstart', 'keydown'].forEach(e => addEventListener(e, ev => { if (e === 'wheel' || !ev.target.closest?.('#dock,#play,#snd')) stop(); }, { passive: true }));
function play() {
  stop();
  if (calm.matches) {
    const len = stage.offsetHeight - H, nx = STOPS.find(s => s > p + .01);
    if (p < .05) { au.currentTime = 0; au.muted = !!S.mute; au.play().catch(() => {}); } else au.pause();
    scrollTo(0, nx === undefined ? yOf(secs[0]) - 63 : stage.offsetTop + len * (nx + .005)); return;
  }
  if (p < .235) speak(clamp((p - .088) / .157) * DUR); else roll();
}
const toForm = () => { travel(yOf($('#pilote')) - 63, 1100); };
dock.onclick = () => {
  if (mode === 'film') travel(yOf(secs[0]) - 63, 700);
  else if (mode === 'go' || mode === 'cont') play();
  else if (mode === 'cards') travel(yOf(secs[1]) - 63, 1000);
  else toForm();
};
$('#play').onclick = play;
function sound() { const b = $('#snd'); au.muted = !!S.mute; b.setAttribute('aria-pressed', !S.mute); b.querySelector('span').textContent = L.snd; }
$('#snd').onclick = () => { S.mute = S.mute ? 0 : 1; sound(); };
$('.hcta').onclick = e => { e.preventDefault(); toForm(); };
$('#home').onclick = e => { e.preventDefault(); travel(0, 900); };
function guide() {
  const m = innerHeight * .55, t = secs.map(s => s.getBoundingClientRect().top < m), i = t.lastIndexOf(true);
  const inStage = i < 0, was = mode;
  mode = inStage ? (film ? 'film' : scrollY < innerHeight * .25 ? 'go' : 'cont') : ['cards', 'form', 'form', 'back'][i];
  dock.classList.toggle('hide', i === 2 || (i === 3 && !!S.sent) || (i === 1 && (S.card > 2 || innerWidth <= 860)));
  dock.classList.toggle('up', i === 3);
  dock.classList.toggle('film', inStage && !!film);
  const reach = inStage ? (scrollY > innerHeight * .25 ? 1 : 0) : Math.min(i + 2, 4);
  S.seen = Math.max(S.seen, reach);
  const n = S.sent ? 6 : Math.max(S.seen, S.step >= 4 ? 5 : 0);
  if (dock.dataset.n != n) { dock.dataset.n = n; $('#sym').innerHTML = petals(n); }
  if (was !== mode || !dock.dataset.l || dock.dataset.l !== S.lang) { $('#dockT').textContent = L.dock[mode]; dock.dataset.l = S.lang; }
}
const nudge = () => { dock.classList.remove('nudge'); void dock.offsetWidth; dock.classList.add('nudge'); };

/* ---------- hours ---------- */
let nTally = 0, nudged = 0;
const fill = r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
function hours() {
  const h = Math.round(S.o * S.m * 26 / 60), dec = v => String(v).replace('.', ',');
  $('#oO').textContent = S.o; $('#oM').textContent = dec(S.m); $('#hrs').textContent = h;
  $('#rO').value = S.o; $('#rM').value = S.m; fill($('#rO')); fill($('#rM'));
  $('#days').textContent = L.days(dec((h / 8).toFixed(1)));
  const box = $('#tally'), ln = (i, j) => { const w = Math.sin(i * 7.3 + j * 3.1) * 2; return j < 4 ? `M${5 + j * 11 + w} 3L${5 + j * 11 - w} 43` : `M-2 ${34 + w}L47 ${11 - w}`; };
  while (nTally > h) { nTally--; const s = box.lastChild; s.lastChild.remove(); if (!s.childNodes.length) s.remove(); }
  while (nTally < h) {
    const i = Math.floor(nTally / 5), j = nTally % 5; let s = box.children[i];
    if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 46 46'); box.append(s); }
    const q = document.createElementNS('http://www.w3.org/2000/svg', 'path'); q.setAttribute('d', ln(i, j)); s.append(q); nTally++;
  }
}
$('#rO').oninput = e => { S.o = +e.target.value; S.oSet = 1; hours(); fiche(); if (S.step === 2) form(); };
$('#rM').oninput = e => { S.m = +e.target.value; hours(); };
['#rO', '#rM'].forEach(s => $(s).addEventListener('change', () => { if (!nudged++) nudge(); }));

/* ---------- three cards ---------- */
function deck() {
  const d = $('#deck');
  d.innerHTML = L.cards.map((c, i) => i < S.card ? '' : `<div class="card" data-i="${i}" data-d="${i - S.card}"><div class="top"><h3>${c.n}</h3><span class="amt"><span class="v">${c.a}</span> ${L.dt}</span></div>
  <span class="tag ${c.c}">${c.tag}</span><p class="why">${c.why}</p>
  ${c.bar ? '<div class="bar"><i style="width:72.4%"></i><i style="inset-inline-start:72.4%;width:27.6%"></i></div>' : ''}
  ${c.o ? `<div class="opts">${c.o.map(([t, v], j) => `<label><input type="radio" name="opt" value="${v}" id="opt${j}">${t}</label>`).join('')}</div>` : ''}
  ${c.b.length > 1 ? `<div class="btns">${c.b.map((b, j) => `<button type="button" class="btn ${j ? 'alt' : ''}">${b}</button>`).join('')}</div>` : `<button type="button" class="btn" ${c.o ? 'disabled' : ''}>${c.b[0]}</button>`}</div>`).join('')
  + `<div class="card end" data-i="3" data-d="${3 - S.card}"><svg viewBox="-80 -80 160 160" aria-hidden="true">${petals()}</svg><h3 tabindex="-1">${L.end}</h3><button type="button" class="btn" data-f>${L.endb}</button></div>`;
  count();
}
function count() { const n = Math.max(0, 3 - S.card); $('#left').textContent = n; $('#leftT').textContent = L.left(n); $$('.card').forEach(c => c.inert = +c.dataset.i !== S.card); }
$('#deck').onchange = e => { const c = e.target.closest('.card'); c.querySelector('.v').textContent = e.target.value; c.querySelector('.btn').disabled = false; };
$('#deck').onclick = e => {
  const b = e.target.closest('.btn'); if (!b) return;
  if ('f' in b.dataset) return toForm();
  const c = b.closest('.card'); c.classList.add('out'); S.card++;
  $$('.card:not(.out)').forEach(x => x.dataset.d = +x.dataset.i - S.card);
  count(); setTimeout(() => c.remove(), 600);
  const nx = $(`.card[data-i="${S.card}"]`);
  if (S.card > 2) { nx.querySelector('svg').classList.add('spin'); guide(); }
  nx.querySelector('button:not(:disabled),input')?.focus({ preventScroll: true });
};

/* ---------- pilot form ---------- */
const chips = (key, list, type) => `<div class="chips" role="group" aria-labelledby="fq">${list.map((t, i) => `<label><input type="${type}" name="${key}" id="${key}${i}" value="${i}" ${[].concat(S.a[key] ?? []).includes(i) ? 'checked' : ''}>${t}</label>`).join('')}</div>`;
const skip = () => S.oSet && !S.volOpen;
function form(focus) {
  const f = $('#form');
  if (S.sent) {
    f.innerHTML = `<div class="done ent"><svg class="spin" viewBox="-80 -80 160 160" aria-hidden="true">${petals()}</svg><h3 tabindex="-1">${esc(L.okT(S.a.name))}</h3><p>${L.okP}</p><p class="fine">${L.okM}</p></div>`;
    if (focus) f.querySelector('h3').focus({ preventScroll: true });
    return;
  }
  const total = skip() ? 4 : 5, num = skip() && S.step > 2 ? S.step : S.step + 1, v = k => esc(S.a[k] ?? '');
  const body = [
    () => chips('sector', L.sector, 'radio'),
    () => `<p class="fine" style="margin:-12px 0 16px">${L.hint}</p>` + chips('chan', L.chan, 'checkbox') + `<button type="button" class="btn" data-n ${S.a.chan?.length ? '' : 'disabled'}>${L.next}</button>`,
    () => `<output class="rng" id="oV">${S.o}</output><input type="range" id="rV" min="5" max="100" step="5" value="${S.o}" aria-labelledby="fq"><button type="button" class="btn" data-n>${L.next}</button>`,
    () => chips('city', L.city, 'radio'),
    () => `<div class="flds">${[['name', 'name', 'text'], ['co', 'organization', 'text'], ['tel', 'tel', 'tel']].map(([k, ac, ty]) => `<div class="${k === 'tel' ? 'w2c' : ''}"><label for="i_${k}">${L[k]}</label><input id="i_${k}" name="${k}" type="${ty}" autocomplete="${ac}" value="${v(k)}" ${k === 'tel' ? 'inputmode="tel" dir="ltr" placeholder="20 123 456"' : ''} aria-describedby="e_${k}"><p class="err" id="e_${k}"></p></div>`).join('')}</div><button class="btn">${L.send}</button><p class="fine">${L.fine}</p>`
  ][S.step]();
  f.innerHTML = `<div class="stp"><span>${L.step(num, total)}</span>${S.step ? `<button type="button" data-b>${L.prev}</button>` : ''}</div><div class="ent"><h3 id="fq" tabindex="-1">${L.q[S.step]}</h3>${body}</div>`;
  const r = $('#rV'); if (r) { fill(r); r.oninput = () => { S.o = +r.value; $('#oV').textContent = S.o; fill(r); hours(); fiche(); }; }
  if (focus) $('#fq').focus({ preventScroll: true });
}
// keep the current question in sight, whatever the screen height
function keep() { const t = $('#form').getBoundingClientRect().top; if (t < 76 || t > innerHeight * .45) travel(yOf($('#form')) - 84, 450); }
function move(d) { S.step += d; if (S.step === 2) { if (skip()) S.step += d; else S.volOpen = 1; } if (S.step > 2) S.volOk = 1; form(true); fiche(); guide(); keep(); }
let last = [];
function fiche() {
  const a = S.a, vals = [L.sector[a.sector], a.chan?.length ? a.chan.map(i => L.chan[i]).join(', ') : '', S.oSet || S.volOk ? L.perday(S.o) : '', L.city[a.city], [a.name, a.co, a.tel].filter(Boolean).join(', ')];
  $('#fiche').innerHTML = `<div class="sh"><b>${L.fiche}</b><span>${vals.filter(Boolean).length}/5</span></div><dl>${vals.map((v, i) => `<div><dt>${L.fk[i]}</dt><dd class="${v && v !== last[i] ? 'new' : ''}">${esc(v || '')}</dd></div>`).join('')}</dl>`;
  $('#fiche').classList.toggle('empty', !vals.some(Boolean));
  last = vals;
}
const F = $('#form');
let auto = 0;
F.onpointerdown = () => auto = 1; F.onkeydown = () => auto = 0;
F.onchange = e => {
  const t = e.target;
  if (t.name === 'chan') { S.a.chan = [...F.querySelectorAll('[name=chan]:checked')].map(x => +x.value); F.querySelector('[data-n]').disabled = !S.a.chan.length; fiche(); }
  else if (t.type === 'radio') {
    S.a[t.name] = +t.value; fiche();
    // tap moves on by itself; with the keyboard, arrows only select
    if (auto) { const s = S.step; setTimeout(() => S.step === s && move(1), 320); }
    else if (!F.querySelector('[data-n]')) t.closest('.chips').insertAdjacentHTML('afterend', `<button type="button" class="btn" data-n>${L.next}</button>`);
  }
};
const digits = s => (s || '').replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[^\d+]/g, '');
const telOk = s => /^(?:(?:\+|00)?216)?[2-9]\d{7}$/.test(digits(s)) || /^(?:\+|00)(?!216)\d{9,14}$/.test(digits(s));
const bad = { name: () => (S.a.name || '').trim().length < 2 && L.eN, co: () => !(S.a.co || '').trim() && L.eC, tel: () => !telOk(S.a.tel) && L.eT };
const check = k => { const m = bad[k](); $('#e_' + k).textContent = m || ''; $('#i_' + k).setAttribute('aria-invalid', !!m); return !m; };
F.oninput = e => { const k = e.target.name; if (k in bad) { S.a[k] = e.target.value; fiche(); if (e.target.getAttribute('aria-invalid') === 'true') check(k); } };
F.addEventListener('focusout', e => { if (e.target.name in bad && e.target.value) check(e.target.name); });
F.onclick = e => { if (e.target.closest('[data-n]')) move(1); else if (e.target.closest('[data-b]')) move(-1); };
F.onsubmit = e => {
  e.preventDefault(); if (S.step !== 4) return;
  const ko = Object.keys(bad).filter(k => !check(k));
  if (ko.length) return $('#i_' + ko[0]).focus();
  // TODO at integration: POST { ...S.a, orders: S.o, minutes: S.m, lang: S.lang } to the leads endpoint
  S.sent = 1; form(true); guide(); keep();
};

/* ---------- language ---------- */
function lang() {
  L = T[S.lang]; rtl = S.lang === 'ar';
  const h = document.documentElement; h.lang = rtl ? 'ar-TN' : 'fr'; h.dir = rtl ? 'rtl' : 'ltr';
  $$('[data-t]').forEach(e => e.innerHTML = L.t[e.dataset.t]);
  $('#play').setAttribute('aria-label', L.t.play);
  const b = $('#lang'); b.textContent = rtl ? 'Français' : 'عربي'; b.lang = rtl ? 'fr' : 'ar';
  $('#faqs').innerHTML = L.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
  build(); sound(); hours(); deck(); last = []; fiche(); form(); guide(); dirty = true;
}
$('#lang').onclick = () => { stop(); S.lang = rtl ? 'fr' : 'ar'; lang(); };

addEventListener('scroll', () => { dirty = true; guide(); }, { passive: true });
addEventListener('resize', () => { size(); guide(); });
lang(); size(); requestAnimationFrame(loop);
}
