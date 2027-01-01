{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const C = { ink: [11, 50, 66], tq: [15, 184, 155], gr: [31, 176, 76], ci: [124, 207, 42] };
const WALL = [[11, 50, 66], [11, 50, 66], [30, 72, 88], [206, 219, 222]];
const HEX = ['#0FB89B', '#7CCF2A', '#7CCF2A', '#1FB04C', '#1FB04C', '#0FB89B'];
const petals = (n = 6) => HEX.map((c, i) => `<use href="#petal" transform="rotate(${i * 60})" fill="${i < n ? c : '#3A4850'}"/>`).join('');

/* ---------- words ---------- */
const T = {
fr: {
  dt: 'DT',
  sec: [
    { chip: 'Alimentation et boissons', rows: [['Eau 1,5 L', 'Pack × 6'], ['Gazeuse 1 L', 'Pack × 6'], ['Spaghetti 500 g', 'Carton × 20']],
      said: ['3aslema,', '4 paquets ma', ',', '5 paquets gazouz', ', w zid', '4 cartouns spaghetti'], who: ['Alimentation Ben Salah', 'Épicerie Démo', 'Supérette Yasmine'] },
    { chip: 'Santé et beauté', rows: [['Savon 500 ml', 'Pack × 12'], ['Shampooing', 'Carton × 6'], ['Dentifrice 75 ml', 'Carton × 12']],
      said: ['3aslema,', '4 paquets saboun', ',', '5 cartouns shampoing', ', w zid', '4 cartouns dentifrice'], who: ['Parfumerie Ben Salah', 'Droguerie Démo', 'Beauté Yasmine'] },
    { chip: 'Quincaillerie', rows: [['Peinture 5 L', 'Pot'], ['Vis 4 × 40', 'Boîte × 200'], ['Câble 2,5 mm²', 'Rouleau']],
      said: ['3aslema,', '4 pots dhen abyedh', ',', '5 boites vis 40', ', w zid', '4 rouleaux câble'], who: ['Matériaux Ben Salah', 'Quincaillerie Démo', 'Bricolage Yasmine'] },
    { chip: 'Pièces auto', rows: [['Filtre à huile', 'Carton × 10'], ['Plaquettes', 'Jeu × 4'], ['Huile 5W-40', 'Carton × 4']],
      said: ['3aslema,', '4 cartouns filtres', ',', '5 jeux plaquettes', ', w zid', '4 cartouns zit moteur'], who: ['Auto Ben Salah', 'Garage Démo', 'Pièces Yasmine'] }],
  dock: { go: 'Suivre la commande', film: 'Passer', cont: 'Continuer', cards: 'Voir ma matinée', form: 'Réserver mon pilote', back: 'Revenir au formulaire' },
  days: d => `Soit ${d} journées de 8 heures.`,
  left: n => n > 1 ? 'décisions à prendre' : n ? 'décision à prendre' : 'décision en attente. Le reste est déjà fait.',
  cards: [
    { a: '54,900', tag: 'Comme d’habitude', c: '', why: '4 articles, tous en stock. Même commande que la semaine dernière, livraison demain matin.', b: ['Valider'] },
    { tag: 'Il en manque 2', c: 'w', why: n => `${n} : 5 demandés, 3 en stock. Que proposez-vous ?`, o: ['Livrer les 3 disponibles', 'Compléter avec une autre marque'], b: ['Valider'] },
    { a: '312,480', tag: 'Dépasse son plafond', c: 'r', why: 'Elle vous doit déjà 820 DT sur 1 000. Avec cette commande, elle passe à 1 132,480 DT.', bar: 1, b: ['Accepter', 'Attendre un paiement'] }],
  end: 'Matinée finie. L’agent prévient vos clients, le dépôt prépare.', endb: 'Réserver mon pilote',
  fiche: 'Fiche pilote', fk: ['Secteur', 'Commandes par', 'Volume', 'Ville', 'Contact'], perday: n => `${n} commandes par jour`,
  step: (a, b) => `Question ${a} sur ${b}`, prev: 'Retour', next: 'Continuer',
  q: ['Vous vendez quoi ?', 'Comment arrivent vos commandes ?', 'Combien de commandes par jour ?', 'Où est votre dépôt ?', 'À qui on téléphone ?'],
  hint: 'Plusieurs réponses possibles.',
  sector: ['Alimentation et boissons', 'Santé et beauté', 'Quincaillerie et matériaux', 'Pièces auto', 'Autre'],
  secS: ['Épicerie, supérette, café, restaurant, hôtel, autre', 'Pharmacie, parapharmacie, cosmétiques, autre', 'Bientôt. On vous prévient à l’ouverture.', 'Bientôt. On vous prévient à l’ouverture.', ''],
  chan: ['Vocaux WhatsApp', 'Messages WhatsApp', 'Appels', 'Commercial', 'Sur place'],
  city: ['Grand Tunis', 'Sfax', 'Sousse et Monastir', 'Nabeul', 'Autre ville'],
  name: 'Votre nom', co: 'Votre société', tel: 'Téléphone', eN: 'Écrivez votre nom pour qu’on sache qui demander.', eC: 'Écrivez le nom de votre société.', eT: 'Il faut 8 chiffres, par exemple 20 123 456.',
  send: 'Envoyer ma demande', fine: 'Votre numéro sert à vous rappeler pour le pilote, rien d’autre.',
  okT: n => `Merci ${n}, votre fiche est prête.`, okP: 'L’équipe Mouaza vous rappelle pour fixer le démarrage. Gardez sous la main votre liste de prix : une photo suffit.', okM: 'Version de démonstration : rien n’a été envoyé.',
  faq: [
    ['C’est pour quels secteurs ?', 'Pour commencer : alimentation et boissons, santé et beauté. La quincaillerie, les matériaux et les pièces auto viennent ensuite. Amine apprend votre catalogue et les mots de vos clients.'],
    ['Mes clients doivent-ils changer leurs habitudes ?', 'Non. Ils écrivent leur commande avec leurs mots, en derja ou en français. L’agent s’adapte à eux.'],
    ['Et si l’agent comprend mal ?', 'Il pose une question. S’il ne comprend toujours pas, il vous passe la conversation. Et aucune commande ne part sans votre accord.'],
    ['Qui décide des prix ?', 'Vous. Ils viennent de votre catalogue et c’est le code qui calcule, jamais l’IA.'],
    ['Je n’ai pas de catalogue propre.', 'Envoyez votre liste de prix comme elle est : photo, PDF ou Excel. Notre équipe prépare le catalogue avec vous, et vous vérifiez.'],
    ['Que deviennent les données de mes clients ?', 'Leurs noms, leurs numéros et vos prix ne sont pas envoyés à l’IA. Aucun autre grossiste ne voit vos données.'],
    ['Est-ce déjà disponible ?', 'La première version est prête et nous la testons. Les pilotes démarrent en janvier. Vos clients commandent dans l’application Mouaza ; WhatsApp viendra ensuite.'],
    ['Combien ça coûte ?', 'Le pilote est gratuit pendant 2 mois, pour les 5 premiers grossistes. En échange, vous travaillez avec votre vrai catalogue et vous nous faites un retour chaque semaine. Le prix après le pilote vous est annoncé dès le début.']]
},
ar: {
  dt: 'د.ت',
  sec: [
    { chip: 'مواد غذائية ومشروبات', rows: [['ماء 1,5 ل', 'باكو × 6'], ['قازوز 1 ل', 'باكو × 6'], ['سباغيتي 500 غ', 'كرتونة × 20']],
      said: ['عسلامة،', '4 باكوات ماء', '،', '5 باكوات قازوز', '، وزيد', '4 كراطن سباغيتي'], who: ['عطرية بن صالح', 'عطرية تجريبية', 'سوبيرات ياسمين'] },
    { chip: 'صحة وتجميل', rows: [['صابون 500 مل', 'باكو × 12'], ['شامبو', 'كرتونة × 6'], ['معجون سنان 75 مل', 'كرتونة × 12']],
      said: ['عسلامة،', '4 باكوات صابون', '،', '5 كراطن شامبو', '، وزيد', '4 كراطن معجون سنان'], who: ['عطور بن صالح', 'دروڨري تجريبي', 'بيوتي ياسمين'] },
    { chip: 'خردة ومواد بناء', rows: [['دهن 5 ل', 'سطل'], ['براغي 4 × 40', 'حكّة × 200'], ['كابل 2,5 مم', 'لفّة']],
      said: ['عسلامة،', '4 سطولة دهن أبيض', '،', '5 حكك براغي', '، وزيد', '4 لفّات كابل'], who: ['مواد بن صالح', 'خردة تجريبية', 'بريكولاج ياسمين'] },
    { chip: 'قطع غيار', rows: [['فيلتر زيت', 'كرتونة × 10'], ['بلاكات فران', 'طقم × 4'], ['زيت 5W-40', 'كرتونة × 4']],
      said: ['عسلامة،', '4 كراطن فيلتر', '،', '5 طقوم بلاكات', '، وزيد', '4 كراطن زيت'], who: ['أوتو بن صالح', 'ڨاراج تجريبي', 'قطع ياسمين'] }],
  dock: { go: 'تبّع الكوموند', film: 'فوّت', cont: 'كمّل', cards: 'شوف صباحك مع Mouaza', form: 'احجز البيلوت متاعي', back: 'ارجع للفورم' },
  days: d => `يعني ${d} أيام خدمة بـ8 سوايع.`,
  left: n => n > 1 ? 'قرارات يستنّو فيك' : n ? 'قرار يستنّى فيك' : 'حتى قرار ما بقى. الباقي حاضر.',
  cards: [
    { a: '54,900', tag: 'كيف العادة', c: '', why: '4 منتوجات، الكل موجودين في الستوك. نفس كوموند الجمعة اللي فاتت، والتوصيل غدوة الصباح.', b: ['أكّد'] },
    { tag: 'ناقصين 2', c: 'w', why: n => `${n}: طلب 5، وعندك 3. شنوّة تقترح عليه؟`, o: ['ابعث الـ3 الموجودين', 'كمّل بماركة أخرى'], b: ['أكّد'] },
    { a: '312,480', tag: 'فاتت السقف متاعها', c: 'r', why: 'تسالها 820 د.ت من سقف 1000. بالكوموند هاذي تولّي 1 132,480 د.ت.', bar: 1, b: ['اقبل', 'استنّى الخلاص'] }],
  end: 'صباحك كمل. الوكيل يعلم الحرفاء، والديبو يحضّر.', endb: 'احجز البيلوت متاعي',
  fiche: 'فيشة البيلوت', fk: ['القطاع', 'الكوموند تجي بـ', 'العدد', 'البلاصة', 'الاتصال'], perday: n => `${n} كوموند في النهار`,
  step: (a, b) => `سؤال ${a} من ${b}`, prev: 'رجوع', next: 'كمّل',
  q: ['شنوّة تبيع؟', 'كيفاش توصلك الكوموندات؟', 'قدّاش من كوموند في النهار؟', 'وين الديبو متاعك؟', 'شكون نكلّمو؟'],
  hint: 'تنجم تختار أكثر من جواب.',
  sector: ['مواد غذائية ومشروبات', 'صحة وتجميل', 'خردة ومواد بناء', 'قطع غيار', 'حاجة أخرى'],
  secS: ['عطرية، سوبيرات، قهوة، مطعم، أوتيل، وغيرهم', 'صيدلية، بارافارماسي، تجميل، وغيرهم', 'قريبا. نعلموك وقت اللي يتحلّ.', 'قريبا. نعلموك وقت اللي يتحلّ.', ''],
  chan: ['فوكالات واتساب', 'ميساجات واتساب', 'تليفون', 'كوميرسيال', 'في الديبو'],
  city: ['تونس الكبرى', 'صفاقس', 'سوسة والمنستير', 'نابل', 'بلاصة أخرى'],
  name: 'اسمك', co: 'اسم الشركة', tel: 'نومرو التليفون', eN: 'اكتب اسمك باش نعرفو على شكون نسألو.', eC: 'اكتب اسم الشركة.', eT: 'لازم 8 أرقام، مثلا 20 123 456.',
  send: 'ابعث الطلب', fine: 'النومرو متاعك باش نكلّموك على البيلوت برك، لا أكثر.',
  okT: n => `يعيّشك ${n}، الفيشة متاعك حاضرة.`, okP: 'فريق Mouaza يكلّمك باش تتّفقو على البداية. حضّر ليستة الأسوام متاعك: تصويرة تكفي.', okM: 'نسخة تجريبية: ما تبعث شي.',
  faq: [
    ['لأنا قطاعات؟', 'باش نبداو: مواد غذائية ومشروبات، صحة وتجميل. الخردة ومواد البناء وقطع الغيار يجيو من بعد. أمين يتعلّم الكاتالوڨ متاعك وكلام حرفائك.'],
    ['حرفائي لازمهم يبدّلو عاداتهم؟', 'لا. يكتبو الكوموند بكلامهم، بالدارجة ولا بالفرنسي. الوكيل هو اللي يتأقلم معاهم.'],
    ['وكان الوكيل فهم بالغالط؟', 'يسأل. وكان ما فهمش مرّة أخرى، يعدّيلك المحادثة. وحتى كوموند ما تخرج من غير موافقتك.'],
    ['شكون يحدّد الأسوام؟', 'إنت. الأسوام تجي من الكاتالوڨ متاعك، والكود هو اللي يحسب، موش الذكاء الاصطناعي.'],
    ['ما عنديش كاتالوڨ منظّم.', 'ابعث ليستة الأسوام كيما هي: تصويرة، PDF ولا Excel. الفريق متاعنا يحضّر معاك الكاتالوڨ، وإنت تثبّت.'],
    ['وين تمشي معطيات حرفائي؟', 'أساميهم، نوامرهم والأسوام متاعك ما يتبعثوش للذكاء الاصطناعي. وحتى ڨروسيست آخر ما يشوف معطياتك.'],
    ['موجود توّا؟', 'أول نسخة حاضرة وقاعدين نجرّبو فيها. البيلوتات يبداو في جانفي. حرفاؤك يطلبو من تطبيقة Mouaza، والواتساب يجي من بعد.'],
    ['بقدّاش؟', 'البيلوت بلاش لمدة شهرين، لأول 5 ڨروسيستية. في المقابل، تخدم بالكاتالوڨ الحقيقي متاعك وتعطينا رايك كل جمعة. والسوم بعد البيلوت تعرفو من الأول.']],
  t: {
    nav: 'ولّي بيلوت', h1: 'وكيلك الذكي ياخو الكوموندات ويتبّعها حتى للتوصيل.', sub: 'لكل الڨروسيستية، في أي قطاع. بأسوامك، بكاتالوڨك، وبموافقتك قبل ما يخرج أي كميون.', pick: 'إنت تبيع:',
    c0: 'حريفك يطلب كيف العادة.', c1: 'الوكيل يفهم.', c1p: 'المنتوج، النوع، والكمية. وكي تبدا كلمة موش واضحة، يسأل وما يخمّنش.',
    c2: 'يحسب بأسوامك إنت.', c2p: 'أسوامك، الأداء والستوك متاعك. الذكاء الاصطناعي ما يخترع حتى رقم.',
    c3: 'القرار يبقى عندك.', c3p: 'الحريف يأكّد، ومن بعد إنت توافق. حتى شي ما يخرج وحدو.',
    c4: 'ويتبّعها حتى للتوصيل.', c4p: 'إنت وحريفك تعرفو الكوموند وين وصلت. وعند التسليم، كود بـ4 أرقام يأكّد.',
    s0: 'موافق عليها', s1: 'محضّرة', s2: 'في الثنية', s3: 'وصلت',
    order: 'كوموند', ht: 'المجموع دون أداء', tva: 'الأداء', ttc: 'المجموع', ok1: 'الحريف: أكّد', ok2: 'إنت: موافق',
    k1: 'وإنت، قدّاش من ساعة تعاود تكتب؟', kO: 'كوموندات في النهار', kM: 'دقايق باش تقرا، تقيّد وتدخّل كل وحدة', kH: 'ساعة في الشهر', kN: 'كل خط بساعة. الحساب متاعك، على 26 يوم خدمة.',
    m1: 'مع Mouaza، صباحك في ثلاثة كوارط.', m1p: 'الوكيل حضّر كل شي في الليل. بقالك كان اللي إنت وحدك تنجم تقرّر فيه. جرّب.',
    f1: 'قلنا كيفاش تخدم، وإحنا نكتبو الفيشة.', f1p: 'البيلوت بلاش لمدة شهرين، لأول 5 ڨروسيستية، في مقابل رايكم من الميدان. نبداو في جانفي.',
    q0: 'شنوّة يسألو الڨروسيستية قبل ما يقولو إيه', ft: 'الوكيل الذكي متاع الڨروسيستية. الأسامي والأسوام والكوموندات في الصفحة هاذي أمثلة.'
  }
}};
const FR0 = { ...T.fr.t }; $$('[data-t]').forEach(e => FR0[e.dataset.t] = e.innerHTML);
T.fr.t = FR0;

const S = { lang: 'fr', o: 30, oSet: 0, step: 0, a: {}, sent: 0, sec: 0, k: 0, alt: 0 };
let L = T[S.lang], rtl = false;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = v => v.toFixed(3).replace('.', ',').replace(/(\d)(\d{3}),/, '$1\u00a0$2,'), money = v => `${num(v)} ${L.dt}`;
const fill = r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
const QTY = [4, 5, 4];
// sectors open for the first pilots; the others open later
const OPEN = 2;
// per sector: unit prices before tax, tax rates (examples)
const NUM = [[[3.6, 6.9, 15], [.07, .19, .07]], [[28.8, 33, 27], [.19, .19, .19]], [[38, 9.5, 92], [.19, .19, .19]], [[65, 42, 148], [.19, .19, .19]]];
const sums = () => { const [u, t] = NUM[S.sec], ht = u.reduce((a, x, i) => a + x * QTY[i], 0), tva = u.reduce((a, x, i) => a + x * QTY[i] * t[i], 0); return { u, ht, tva, ttc: ht + tva, sub: Math.round(u[1] * 9.565) / 10, rate: 1 + t[1] }; };
// the word the agent has to ask about: [name, price] for each answer (examples)
const ASK = {
  fr: [['Gazouz : quelle taille ?', ['1 L', '1,5 L'], ['Gazeuse 1 L', 'Gazeuse 1,5 L']], ['Shampoing : quelle taille ?', ['400 ml', '750 ml'], ['Shampooing 400 ml', 'Shampooing 750 ml']],
    ['Vis 40 : quel diamètre ?', ['4 mm', '5 mm'], ['Vis 4 × 40', 'Vis 5 × 40']], ['Plaquettes : avant ou arrière ?', ['Avant', 'Arrière'], ['Plaquettes avant', 'Plaquettes arrière']]],
  ar: [['القازوز: أنا حجم؟', ['1 ل', '1,5 ل'], ['قازوز 1 ل', 'قازوز 1,5 ل']], ['الشامبو: أنا حجم؟', ['400 مل', '750 مل'], ['شامبو 400 مل', 'شامبو 750 مل']],
    ['البراغي: أنا قطر؟', ['4 مم', '5 مم'], ['براغي 4 × 40', 'براغي 5 × 40']], ['البلاكات: قدّام ولا تالي؟', ['قدّام', 'تالي'], ['بلاكات قدّام', 'بلاكات تالي']]]
};
const ALT = [8.4, 46, 11.2, 39];
const W = {
  fr: { h: 'Votre agent IA prend les commandes et les suit jusqu’à la livraison.', p: 'Il s’appelle Amine. Choisissez votre secteur et passez-lui une commande, maintenant.', soon: 'Bientôt : quincaillerie et matériaux, pièces auto.', go: 'Essayer l’agent',
    tasks: ['Reçoit', 'Comprend', 'Calcule', 'Vérifie', 'Suit', 'Livrée'], pick: 'Vous vendez :', you: 'Votre client', ia: 'IA', ag: 'Amine',
    s: [['Votre client commande avec ses mots.', 'Jouez le client : envoyez ce message.', 'Envoyer la commande'],
      ['Amine demande, il ne devine pas.', 'Répondez-lui, toujours à la place du client.'],
      ['Il calcule avec vos prix.', 'Votre catalogue et votre TVA, aucun chiffre inventé. Le client décide : s’il ne touche pas « Confirmer », il n’y a pas de commande.', 'Confirmer'],
      ['Maintenant, c’est vous qui décidez.', 'Vous êtes le grossiste. L’agent a tout vérifié, il attend votre accord.', 'Valider la commande'],
      ['Il suit la livraison.', 'Vous et votre client voyez où elle en est.', 'Remettre la commande'],
      ['Livrée. Vous n’avez décidé qu’une fois.', 'L’agent a fait le reste, du premier message à la remise.', 'Réserver mon pilote']],
    ok: ['Le client a confirmé', 'Les 13 colis sont en stock', 'Le plafond du client est respecté', t => `Total à encaisser : ${t}`], road: ['Validée', 'Préparée', 'En route', 'Arrivée'], wait: 'En route', code: 'Code du client', again: 'Essayer un autre secteur' },
  ar: { h: 'وكيلك الذكي ياخو الكوموندات ويتبّعها حتى للتوصيل.', p: 'اسمو أمين. اختار القطاع متاعك وعدّيلو كوموند توّا.', soon: 'قريبا: خردة ومواد بناء، قطع غيار.', go: 'جرّب الوكيل',
    tasks: ['يستقبل', 'يفهم', 'يحسب', 'يثبّت', 'يتبّع', 'وصلت'], pick: 'إنت تبيع:', you: 'حريفك', ia: 'AI', ag: 'أمين',
    s: [['حريفك يطلب بكلامو.', 'العب دور الحريف: ابعث الميساج هذا.', 'ابعث الكوموند'],
      ['أمين يسأل، ما يخمّنش.', 'جاوبو، مازلت في بلاصة الحريف.'],
      ['يحسب بأسوامك إنت.', 'الكاتالوڨ والأداء متاعك، حتى رقم موش مخترع. والحريف هو اللي يقرّر: كان ما نزلش على «أكّد»، ما فمّاش كوموند.', 'أكّد'],
      ['توّا القرار عندك إنت.', 'إنت الڨروسيست. الوكيل ثبّت كل شي ويستنّى في موافقتك.', 'وافق على الكوموند'],
      ['يتبّع التوصيل.', 'إنت وحريفك تشوفو وين وصلت.', 'سلّم الكوموند'],
      ['وصلت. وإنت قرّرت مرّة برك.', 'الوكيل عمل الباقي، من أول ميساج حتى للتسليم.', 'احجز البيلوت متاعي']],
    ok: ['الحريف أكّد', 'الـ13 كرذونة موجودين في الستوك', 'الحريف ما فاتش السقف متاعو', t => `المجموع: ${t}`], road: ['موافق عليها', 'محضّرة', 'في الثنية', 'وصلت'], wait: 'في الثنية', code: 'كود الحريف', again: 'جرّب قطاع آخر' }
};
let w = W.fr, timers = [];
const later = (f, ms) => timers.push(setTimeout(f, calm.matches ? 0 : ms));
const yOf = e => e.getBoundingClientRect().top + scrollY;
const travel = to => scrollTo({ top: to, behavior: calm.matches ? 'auto' : 'smooth' });
const guide = () => {}, hours = () => {};
function trade(i) { S.sec = i; S.alt = 0; if (S.k) { S.k = 0; step(); } else { picks(); } }
function toForm() { if (S.step === 0 && S.a.sector !== undefined) { S.step = 1; form(); fiche(); } travel(yOf($('#pilote')) - 63); }

/* ---------- the symbol: one petal for each thing the agent does ---------- */
function wheel() {
  $('#mk').innerHTML = petals();
  $('#wheelA').innerHTML = HEX.map((_, n) => {
    // the logo has two neighbouring petals per colour: start on the first turquoise one, so each colour is one moment
    const i = (n + 5) % 6, c = HEX[i], a = (-112 + i * 60) * Math.PI / 180, x = Math.cos(a) * 93, y = Math.sin(a) * 93;
    return `<g class="pt" data-i="${n}" style="--c:${c}"><use href="#petal" transform="rotate(${i * 60})"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="${Math.abs(x) < 20 ? 'middle' : (x > 0) !== rtl ? 'start' : 'end'}">${w.tasks[n]}</text></g>`;
  }).join('');
  lit();
}
function lit() { $$('.pt').forEach((e, i) => { e.classList.toggle('on', i < S.k); e.classList.toggle('now', i === S.k - 1); }); $('#stage').dataset.k = S.k; }

/* ---------- the trial: one screen, one action ---------- */
const X = () => L.sec[S.sec], ask = () => ASK[S.lang][S.sec];
const order = () => {
  const [u0, t] = NUM[S.sec], u = [u0[0], S.alt ? ALT[S.sec] : u0[1], u0[2]];
  return { u, ht: u.reduce((a, x, i) => a + x * QTY[i], 0), tva: u.reduce((a, x, i) => a + x * QTY[i] * t[i], 0) };
};
const picksH = () => L.sec.slice(0, OPEN).map((x, i) => `<button type="button" aria-pressed="${i === S.sec}" data-s="${i}">${x.chip}</button>`).join('');
const picks = () => { $('#picks').innerHTML = picksH(); };
const COL = ['#5FD9C4', '#7ADB97', '#B5EA7A'];
const said = () => X().said.map((t, i) => i % 2 ? `<b style="--g:${COL[(i - 1) / 2]}">${t}</b>` : t).join(' ').replace(/ ([,،])/g, '$1');
const body = [
  () => `<div class="pick"><span id="pickL">${w.pick}</span><div id="picks" role="group" aria-labelledby="pickL">${picksH()}</div><p class="soon">${w.soon}</p></div>`,
  () => `<p class="bub me">${said()}</p>`,
  () => `<p class="bub me mini">${said()}</p><p class="bub ag"><span class="who">${w.ag} <i>${w.ia}</i></span>${ask()[0]}</p>`,
  () => { const o = order(), n = X().rows.map(r => r[0]); n[1] = ask()[2][S.alt];
    return `<div class="sheet">${n.map((t, i) => `<div class="ln" style="--d:${i}"><i style="background:${['#0FB89B', '#1FB04C', '#7CCF2A'][i]}"></i><b>${t}</b><span dir="ltr">${QTY[i]} × ${num(o.u[i])}</span><em>${money(o.u[i] * QTY[i])}</em></div>`).join('')}<div class="ln sum" style="--d:3"><b>${L.t.ttc}</b><span>${L.t.tva} ${num(o.tva)}</span><strong>${money(o.ht + o.tva)}</strong></div></div>`; },
  () => { const o = order(); return `<ul class="chk">${w.ok.map((t, i) => `<li style="--d:${i}">${i < 3 ? t : t(money(o.ht + o.tva))}</li>`).join('')}</ul>`; },
  () => `<div class="way"><svg class="lorry" viewBox="0 0 206 80" aria-hidden="true"><use href="#lorry"/></svg><ol>${w.road.map((t, i) => `<li class="${i ? '' : 'on'}">${t}</li>`).join('')}</ol></div>`,
  () => ''
];
function step(focus) {
  timers.forEach(clearTimeout); timers = [];
  const k = S.k, t = k ? w.s[k - 1] : [w.h, w.p, w.go], H = k ? 'h2' : 'h1';
  $('#step').innerHTML = `<div class="in"><${H} tabindex="-1">${t[0]}</${H}><p class="sub">${t[1]}</p>${body[k]()}<div class="act">${k === 2 ? ask()[1].map((a, i) => `<button type="button" class="btn" data-a="${i}">${a}</button>`).join('') : `<button type="button" class="btn" data-go ${k === 5 ? 'disabled' : ''}>${k === 5 ? w.wait : t[2]}</button>`}${k === 6 ? `<button type="button" class="txt" data-r>${w.again}</button>` : ''}</div></div>`;
  lit();
  if (focus) { $('#step').querySelector(H).focus({ preventScroll: true }); if (scrollY > 40) travel(0); }
  if (k === 5) {
    const way = $('.way'), li = [...way.querySelectorAll('li')], b = $('[data-go]');
    later(() => way.classList.add('run'), 60);
    [1, 2, 3].forEach(i => later(() => li[i].classList.add('on'), 700 + i * 850));
    later(() => { b.disabled = false; b.textContent = t[2]; }, 3500);
  }
}
$('#step').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.s) { S.secSet = 1; S.a.sector = +b.dataset.s; S.sec = S.a.sector; S.alt = 0; picks(); $(`#picks [data-s="${S.sec}"]`).focus({ preventScroll: true }); fiche(); if (!S.step) form(); return; }
  if ('r' in b.dataset) { S.sec = (S.sec + 1) % 4; S.a.sector = undefined; S.k = 0; S.alt = 0; return step(true); }
  if (b.dataset.a) S.alt = +b.dataset.a;
  if (S.k === 6) return toForm();
  if (!S.k && S.a.sector === undefined && S.secSet) S.a.sector = S.sec;
  S.k++; step(true);
};
$('.hcta').onclick = e => { e.preventDefault(); toForm(); };
$('#home').onclick = e => { e.preventDefault(); travel(0); };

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
    () => chips('sector', L.sector.map((t, i) => L.secS[i] ? `<span>${t}<small>${L.secS[i]}</small></span>` : t), 'radio'),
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
    if (t.name === 'sector' && +t.value < OPEN) { S.secSet = 1; trade(+t.value); }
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
  L = T[S.lang]; w = W[S.lang]; rtl = S.lang === 'ar';
  const h = document.documentElement; h.lang = rtl ? 'ar-TN' : 'fr'; h.dir = rtl ? 'rtl' : 'ltr';
  $$('[data-t]').forEach(e => e.innerHTML = L.t[e.dataset.t]);
  const b = $('#lang'); b.textContent = rtl ? 'Français' : 'عربي'; b.lang = rtl ? 'fr' : 'ar';
  $('#faqs').innerHTML = L.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
  wheel(); step(); last = []; fiche(); form();
}
T.fr.t = { ...T.fr.t, ttc: 'Total TTC', tva: 'dont TVA' }; T.ar.t.tva = 'فيه الأداء';
$('#lang').onclick = () => { S.lang = rtl ? 'fr' : 'ar'; lang(); };
lang();
// the petals light up once, to say what the agent does
if (!calm.matches) [0, 1, 2, 3, 4, 5].forEach(i => { setTimeout(() => S.k || $$('.pt')[i].classList.add('on'), 500 + i * 230); setTimeout(() => S.k || $$('.pt')[i].classList.remove('on'), 3000 + i * 120); });
}
