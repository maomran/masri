// Branching practice conversations: no AI needed. A character speaks, the
// learner picks a reply, and the story goes on from there.
//
// Lines are [arabic, transliteration, english]. "{m|f}" picks the form for a
// male or female learner, e.g. 'عايز{|ة}' -> عايز / عايزة. A reply with `bad`
// is a mistake: the hint is shown and the learner tries again.

export function forGender(s, gender) {
  return s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m, f) => (gender === 'f' ? f : m));
}

export const CONVERSATIONS = [
  {
    id: 'ahwa',
    title: 'Ordering at the ahwa',
    icon: '☕',
    level: 'Beginner',
    scene: 'cafe',
    npc: 'samir',
    intro: 'You sit down at a traditional Cairo café. Samir the waiter comes over.',
    nodes: {
      start: {
        npc: ['أهلاً يا {باشا|هانم}! تؤمر{|ي} بإيه؟', 'Ahlan ya {baasha|haanim}! Tu2mur{|i} bi-eih?', 'Welcome, {sir|madam}! What can I get you?'],
        replies: [
          { say: ['عايز{|ة} شاي لو سمحت.', '{3aayiz|3ayza} shai law sama7t.', 'I\'d like tea, please.'], next: 'tea' },
          { say: ['ممكن قهوة تركي؟', 'Mumkin 2ahwa turki?', 'Could I have a Turkish coffee?'], next: 'coffee' },
          { say: ['مع السلامة!', 'Ma3a s-salaama!', 'Goodbye!'], bad: 'That means "goodbye" — Samir would be very confused! Try ordering something.' },
        ],
      },
      tea: {
        npc: ['الشاي سكر إزاي؟', 'Ish-shai sukkar izzay?', 'How much sugar in your tea?'],
        replies: [
          { say: ['سكر خفيف لو سمحت.', 'Sukkar khafeef law sama7t.', 'A little sugar, please.'], next: 'snack' },
          { say: ['من غير سكر.', 'Min gheir sukkar.', 'No sugar.'], next: 'snack' },
          { say: ['سكر زيادة!', 'Sukkar ziyaada!', 'Extra sugar!'], next: 'snack' },
        ],
      },
      coffee: {
        npc: ['القهوة مظبوط ولا سادة؟', 'Il-2ahwa mazbooT walla saada?', 'Medium sugar or plain?'],
        replies: [
          { say: ['مظبوط.', 'MazbooT.', 'Medium sugar.'], next: 'snack' },
          { say: ['سادة لو سمحت.', 'Saada law sama7t.', 'Plain, please.'], next: 'snack' },
          { say: ['أنا من كندا.', 'Ana min Kanada.', 'I\'m from Canada.'], bad: 'Nice to know, but he asked about sugar! mazbooT = medium, saada = none.' },
        ],
      },
      snack: {
        npc: ['حاضر. {تحب|تحبي} تاكل{|ي} حاجة؟', '7aaDir. Ti7ibb{|i} taakul{|i} 7aaga?', 'Right away. Would you like something to eat?'],
        replies: [
          { say: ['أيوه، عندكم إيه؟', 'Aywa, 3andukum eih?', 'Yes, what do you have?'], next: 'menu' },
          { say: ['لأ شكراً، كده تمام.', 'La2 shukran, kida tamaam.', 'No thanks, that\'s all.'], next: 'bill' },
        ],
      },
      menu: {
        npc: ['عندنا بسبوسة وكنافة وأم علي.', '3andina basbousa w kunaafa w umm 3ali.', 'We have basbousa, kunafa and om ali.'],
        replies: [
          { say: ['هات حتة بسبوسة لو سمحت.', 'Haat 7ittit basbousa law sama7t.', 'Bring me a piece of basbousa, please.'], next: 'bill' },
          { say: ['يعني إيه أم علي؟', 'Ya3ni eih umm 3ali?', 'What is om ali?'], next: 'omali' },
        ],
      },
      omali: {
        npc: ['دي حلويات سخنة باللبن والمكسرات. حلوة أوي!', 'Di 7alawiyyaat sukhna bil-laban wil-mikassaraat. 7elwa 2awi!', 'It\'s a hot dessert with milk and nuts. Really good!'],
        replies: [
          { say: ['خلاص، هاخد أم علي.', 'KhalaaS, haakhud umm 3ali.', 'OK then, I\'ll have om ali.'], next: 'bill' },
          { say: ['لأ، بسبوسة أحسن.', 'La2, basbousa a7san.', 'No, basbousa is better.'], next: 'bill' },
        ],
      },
      bill: {
        npc: ['{اتفضل|اتفضلي}. بالهنا والشفا!', 'ItfaDDal{|i}. Bil-hana wish-shifa!', 'Here you are. Enjoy!'],
        replies: [
          { say: ['تسلم! الحساب كام؟', 'Tislam! Il-7isaab kaam?', 'Thanks! How much is the bill?'], next: 'pay' },
          { say: ['شكراً يا ريس! الحساب لو سمحت.', 'Shukran ya rayyis! Il-7isaab law sama7t.', 'Thanks, boss! The bill, please.'], next: 'pay' },
        ],
      },
      pay: {
        npc: ['خمسة وتلاتين جنيه بس.', 'Khamsa w talaateen gineih bass.', 'Just 35 pounds.'],
        replies: [
          { say: ['اتفضل، وخلي الباقي.', 'ItfaDDal, w khalli il-baa2i.', 'Here you go — keep the change.'], next: 'end' },
          { say: ['معاك فكة من مية؟', 'Ma3aak fakka min meyya?', 'Do you have change for 100?'], next: 'end2' },
          { say: ['غالي أوي! ممكن بعشرة؟', 'Ghaali 2awi! Mumkin bi-3ashara?', 'Too expensive! How about 10?'], bad: 'Haggling is for the market, not café prices! Just pay — khalli il-baa2i means "keep the change".' },
        ],
      },
      end: { npc: ['ربنا يخليك{|ي}! نورت{|ي} القهوة.', 'Rabbina yikhallee{k|ki}! Nawwart{|i} il-2ahwa.', 'God bless you! Thanks for coming (you lit up the café).'], end: true },
      end2: { npc: ['أكيد، {اتفضل|اتفضلي} الباقي. نورت{|ي}!', 'Akeed, itfaDDal{|i} il-baa2i. Nawwart{|i}!', 'Sure, here\'s your change. Thanks for coming!'], end: true },
    },
  },
  {
    id: 'taxi',
    title: 'Taking a taxi',
    icon: '🚕',
    level: 'Beginner',
    scene: 'street',
    npc: 'sayed',
    intro: 'You wave down a white Cairo taxi. 3am Sayed leans out of the window.',
    nodes: {
      start: {
        npc: ['{اتفضل|اتفضلي}، على فين؟', 'ItfaDDal{|i}, 3ala fein?', 'Hop in — where to?'],
        replies: [
          { say: ['على الزمالك لو سمحت.', '3ala iz-Zamaalik law sama7t.', 'To Zamalek, please.'], next: 'price' },
          { say: ['على المتحف المصري.', '3ala il-mat7af il-maSri.', 'To the Egyptian Museum.'], next: 'price' },
          { say: ['أنا جعان.', 'Ana ga3aan.', 'I\'m hungry.'], bad: 'He asked "where to?" (3ala fein). Answer with 3ala + the place.' },
        ],
      },
      price: {
        npc: ['ماشي، {اركب|اركبي}.', 'Maashi, irkab{|i}.', 'OK, get in.'],
        replies: [
          { say: ['بكام المشوار؟', 'Bi-kaam il-mishwaar?', 'How much is the ride?'], next: 'haggle' },
          { say: ['شغل العداد لو سمحت.', 'Shaghghal il-3addaad law sama7t.', 'Turn on the meter, please.'], next: 'meter' },
        ],
      },
      haggle: {
        npc: ['علشانك{|ي}، مية جنيه.', '3ashaan{ak|ik}, meyya gineih.', 'For you, 100 pounds.'],
        replies: [
          { say: ['كتير أوي! خمسين؟', 'Kteer 2awi! Khamseen?', 'Way too much! 50?'], next: 'deal' },
          { say: ['ماشي، يلا بينا.', 'Maashi, yalla beena.', 'OK, let\'s go.'], next: 'chat' },
        ],
      },
      deal: {
        npc: ['ستين وخلاص.', 'Sitteen w khalaaS.', 'Sixty and that\'s it.'],
        replies: [{ say: ['اتفقنا!', 'Ittafa2na!', 'Deal!'], next: 'chat' }],
      },
      meter: {
        npc: ['حاضر يا {باشا|هانم}، العداد شغال.', '7aaDir ya {baasha|haanim}, il-3addaad shaghghaal.', 'Sure, {sir|madam} — the meter\'s on.'],
        replies: [{ say: ['شكراً.', 'Shukran.', 'Thanks.'], next: 'chat' }],
      },
      chat: {
        npc: ['{إنت|إنتي} منين؟ عربيك حلو!', 'Inta{|i} mnein? 3arabiyy{ak|ik} 7elw!', 'Where are you from? Your Arabic is good!'],
        replies: [
          { say: ['أنا من أمريكا، وبتعلم عربي.', 'Ana min Amreeka, w bat3allim 3arabi.', 'I\'m from America, and I\'m learning Arabic.'], next: 'traffic' },
          { say: ['شكراً! لسه بتعلم.', 'Shukran! Lissa bat3allim.', 'Thanks! I\'m still learning.'], next: 'traffic' },
        ],
      },
      traffic: {
        npc: ['الزحمة النهارده صعبة أوي، ربنا يستر!', 'Iz-za7ma innaharda Sa3ba 2awi, rabbina yustur!', 'The traffic today is terrible, God help us!'],
        replies: [
          { say: ['معلش، مش مستعجل{|ة}.', 'Ma3lesh, mish {mista3gil|mista3gila}.', 'Never mind, I\'m not in a hurry.'], next: 'arrive' },
          { say: ['القاهرة كده دايماً؟', 'Il-2aahira kida dayman?', 'Is Cairo always like this?'], next: 'always' },
        ],
      },
      always: {
        npc: ['دايماً! بس بنحبها برضه.', 'Dayman! Bass bin7ibbaha barDu.', 'Always! But we love her anyway.'],
        replies: [{ say: ['عندك حق، القاهرة جميلة.', '3andak 7a2, il-2aahira gameela.', 'You\'re right, Cairo is beautiful.'], next: 'arrive' }],
      },
      arrive: {
        npc: ['وصلنا يا {باشا|هانم}.', 'WeSelna ya {baasha|haanim}.', 'We\'re here, {sir|madam}.'],
        replies: [
          { say: ['هنا كويس، شكراً. اتفضل.', 'Hena kwayyis, shukran. ItfaDDal.', 'Here\'s fine, thanks. Here you go.'], next: 'end' },
          { say: ['على طول، وبعدين يمين!', '3ala Tool, w ba3dein yemeen!', 'Straight on, then right!'], bad: 'You\'ve already arrived! Say hena kwayyis ("here is fine").' },
        ],
      },
      end: { npc: ['مع السلامة، نورت{|ي} مصر!', 'Ma3a s-salaama, nawwart{|i} maSr!', 'Goodbye — welcome to Egypt!'], end: true },
    },
  },
  {
    id: 'friend',
    title: 'Meeting Nour',
    icon: '🤝',
    level: 'Beginner',
    scene: 'uni',
    npc: 'nour',
    intro: 'It\'s your first week at a Cairo language school. A student smiles at you.',
    nodes: {
      start: {
        npc: ['أهلاً! أنا نور. {إنت|إنتي} جديد{|ة} هنا؟', 'Ahlan! Ana Nour. Inta{|i} gideed{|a} hena?', 'Hi! I\'m Nour. Are you new here?'],
        replies: [
          { say: ['أيوه، أنا لسه واصل{|ة} من أسبوع.', 'Aywa, ana lissa {waaSil|waSla} min usboo3.', 'Yes, I only arrived a week ago.'], next: 'name' },
          { say: ['أهلاً يا نور! أيوه، جديد{|ة}.', 'Ahlan ya Nour! Aywa, gideed{|a}.', 'Hi Nour! Yes, I\'m new.'], next: 'name' },
          { say: ['الساعة كام؟', 'Is-saa3a kaam?', 'What time is it?'], bad: 'She asked if you\'re new (gideed). Say aywa (yes) or la2 (no) first!' },
        ],
      },
      name: {
        npc: ['أهلاً بيك{|ي}! إسمك{|ي} إيه؟', 'Ahlan beek{|i}! Ism{ak|ik} eih?', 'Welcome! What\'s your name?'],
        replies: [{ say: ['إسمي سام. تشرفنا!', 'Ismi Sam. Tasharrafna!', 'My name is Sam. Nice to meet you!'], next: 'from' }],
      },
      from: {
        npc: ['تشرفنا يا سام! {إنت|إنتي} منين؟', 'Tasharrafna ya Sam! Inta{|i} mnein?', 'Nice to meet you, Sam! Where are you from?'],
        replies: [
          { say: ['أنا من إنجلترا.', 'Ana min Ingiltira.', 'I\'m from England.'], next: 'why' },
          { say: ['من أستراليا. وإنتي؟', 'Min Ustralya. W inti?', 'From Australia. And you?'], next: 'nourfrom' },
        ],
      },
      nourfrom: {
        npc: ['أنا من إسكندرية، بس بدرس هنا في القاهرة.', 'Ana min Iskindiriyya, bass badris hena fil-2aahira.', 'I\'m from Alexandria, but I study here in Cairo.'],
        replies: [{ say: ['إسكندرية حلوة أوي!', 'Iskindiriyya 7elwa 2awi!', 'Alexandria is really lovely!'], next: 'why' }],
      },
      why: {
        npc: ['وبتتعلم{|ي} عربي ليه؟', 'W bitit3allim{|i} 3arabi leih?', 'And why are you learning Arabic?'],
        replies: [
          { say: ['عشان بحب الأفلام المصرية.', '3ashaan ba7ibb il-aflaam il-maSriyya.', 'Because I love Egyptian films.'], next: 'films' },
          { say: ['عشان الشغل.', '3ashaan ish-shughl.', 'For work.'], next: 'work' },
        ],
      },
      films: {
        npc: ['بجد؟! لازم تشوف{|ي} أفلام عادل إمام!', 'Bi-gadd?! Laazim tishoof{|i} aflaam 3aadil Imaam!', 'Really?! You have to watch Adel Emam\'s films!'],
        replies: [{ say: ['أكيد! هشوفها.', 'Akeed! Hashoofha.', 'Definitely! I\'ll watch them.'], next: 'plans' }],
      },
      work: {
        npc: ['حلو! العربي هيفيدك كتير.', '7elw! Il-3arabi hayfeed{ak|ik} kteer.', 'Nice! Arabic will help you a lot.'],
        replies: [{ say: ['إن شاء الله!', 'In shaa2 allaah!', 'I hope so!'], next: 'plans' }],
      },
      plans: {
        npc: ['إيه رأيك{|ي} نشرب قهوة بعد الدرس؟', 'Eih ra2y{ak|ik} nishrab 2ahwa ba3d id-dars?', 'How about we get a coffee after class?'],
        replies: [
          { say: ['فكرة حلوة! ماشي.', 'Fikra 7elwa! Maashi.', 'Good idea! OK.'], next: 'end' },
          { say: ['مش قادر{|ة} النهارده، ممكن بكرة؟', 'Mish {2aadir|2adra} innaharda, mumkin bukra?', 'I can\'t today — maybe tomorrow?'], next: 'end2' },
          { say: ['تصبحي على خير.', 'TiSba7i 3ala kheir.', 'Good night.'], bad: '"Good night" is for when you leave in the evening. Accept (fikra 7elwa!) or suggest another day.' },
        ],
      },
      end: { npc: ['تمام! هستناك{|ي} عند الكافيتيريا.', 'Tamaam! Hastanaa{k|ki} 3and il-kafiteria.', 'Great! I\'ll wait for you at the cafeteria.'], end: true },
      end2: { npc: ['ماشي، بكرة إن شاء الله. {خد|خدي} رقمي!', 'Maashi, bukra in shaa2 allaah. Khud{|i} ra2mi!', 'OK, tomorrow then. Take my number!'], end: true },
    },
  },
  {
    id: 'market',
    title: 'Haggling for a lantern',
    icon: '🏮',
    level: 'Beginner',
    scene: 'market',
    npc: 'mahmoud',
    intro: 'In Khan el-Khalili, a brass lantern catches your eye. El-7ag Mahmoud waves you in.',
    nodes: {
      start: {
        npc: ['{اتفضل|اتفضلي} يا {باشا|هانم}، اتفرج{|ي} براحتك{|ي}!', 'ItfaDDal{|i} ya {baasha|haanim}, itfarrag{|i} bi-raa7t{ak|ik}!', 'Come in, {sir|madam}, take your time and look around!'],
        replies: [
          { say: ['شكراً. الفانوس ده بكام؟', 'Shukran. Il-fanoos da bi-kaam?', 'Thanks. How much is this lantern?'], next: 'price' },
          { say: ['بس بتفرج، شكراً.', 'Bass batfarrag, shukran.', 'Just looking, thanks.'], next: 'tea' },
        ],
      },
      tea: {
        npc: ['ماشي، تشرب{|ي} شاي؟ ده بيتك{|ي}!', 'Maashi, tishrab{|i} shai? Da beet{ak|ik}!', 'Fine — would you like some tea? Make yourself at home!'],
        replies: [{ say: ['ماشي، شكراً. الفانوس ده بكام؟', 'Maashi, shukran. Il-fanoos da bi-kaam?', 'OK, thanks. How much is this lantern?'], next: 'price' }],
      },
      price: {
        npc: ['ده نحاس أصلي، شغل إيد. خمسمية جنيه.', 'Da na7aas aSli, shughl eed. Khumsumiit gineih.', 'That\'s real brass, handmade. 500 pounds.'],
        replies: [
          { say: ['خمسمية؟! غالي أوي. ميتين.', 'Khumsumiyya?! Ghaali 2awi. Miteen.', '500?! Too expensive. 200.'], next: 'counter' },
          { say: ['ماشي، هاخده.', 'Maashi, haakhdu.', 'OK, I\'ll take it.'], next: 'overpay' },
          { say: ['رخيص أوي!', 'RikhiiS 2awi!', 'That\'s really cheap!'], bad: 'Never call it cheap while haggling! Try ghaali 2awi ("too expensive").' },
        ],
      },
      overpay: { npc: ['مبروك! بس كان ممكن تفاصل{|ي} شوية… ههه!', 'Mabrook! Bass kaan mumkin tifaaSil{|i} shwayya… hahaha!', 'Congratulations! But you could have haggled a bit… haha!'], end: true },
      counter: {
        npc: ['ميتين؟! ده النحاس لوحده أغلى. أربعمية علشانك{|ي}.', 'Miteen?! Da in-na7aas liwa7du aghla. Rub3umiyya 3ashaan{ak|ik}.', '200?! The brass alone costs more. 400 for you.'],
        replies: [
          { say: ['تلتمية، وده آخر كلام.', 'Tultumiyya, w da aakhir kalaam.', '300, and that\'s my final offer.'], next: 'walk' },
          { say: ['كتير. هلف وأرجع.', 'Kteer. Halef w arga3.', 'Too much. I\'ll look around and come back.'], next: 'walkaway' },
        ],
      },
      walk: {
        npc: ['تلتمية وخمسين، وهديك ميدالية هدية.', 'Tultumiyya w khamseen, w hadd{eek|iiki} midalya hidiyya.', '350, and I\'ll throw in a keyring as a gift.'],
        replies: [
          { say: ['اتفقنا!', 'Ittafa2na!', 'Deal!'], next: 'end' },
          { say: ['تلتمية بالميدالية.', 'Tultumiyya bil-midalya.', '300 with the keyring.'], next: 'final' },
        ],
      },
      walkaway: {
        npc: ['{استنى|استني} بس! {تعالى|تعالي}… تلتمية وخمسين.', 'Istanna{|i} bass! Ta3aala{|i}… tultumiyya w khamseen.', 'Wait! Come back… 350.'],
        replies: [
          { say: ['تلتمية وخلاص.', 'Tultumiyya w khalaaS.', '300 and that\'s it.'], next: 'final' },
          { say: ['اتفقنا!', 'Ittafa2na!', 'Deal!'], next: 'end' },
        ],
      },
      final: { npc: ['{إنت|إنتي} شاطر{|ة} أوي! ماشي، تلتمية. مبروك عليك{|ي}!', 'Inta{|i} {shaaTir|shaTra} 2awi! Maashi, tultumiyya. Mabrook 3alee{k|ki}!', 'You\'re a tough bargainer! OK, 300. Enjoy it!'], end: true },
      end: { npc: ['مبروك عليك{|ي}! نورت{|ي} المحل.', 'Mabrook 3alee{k|ki}! Nawwart{|i} il-ma7all.', 'Enjoy it! Thanks for visiting the shop.'], end: true },
    },
  },
  {
    id: 'pharmacy',
    title: 'At the pharmacy',
    icon: '💊',
    level: 'Beginner',
    scene: 'pharmacy',
    npc: 'hoda',
    intro: 'You feel unwell and walk into a pharmacy in the evening. Dr. Hoda is behind the counter.',
    nodes: {
      start: {
        npc: ['مساء الخير، أقدر أساعدك{|ي} إزاي؟', 'Masaa2 il-kheir, a2dar asaa3d{ak|ik} izzay?', 'Good evening, how can I help you?'],
        replies: [
          { say: ['مساء النور. عندي صداع جامد.', 'Masaa2 in-noor. 3andi Sudaa3 gaamid.', 'Good evening. I have a bad headache.'], next: 'headache' },
          { say: ['مساء النور. بطني وجعاني من امبارح.', 'Masaa2 in-noor. BaTni wag3aani min imbaari7.', 'Good evening. My stomach has hurt since yesterday.'], next: 'stomach' },
          { say: ['صباح النور!', 'Sabaa7 in-noor!', 'Good morning (reply)!'], bad: 'That answers "good morning". To masaa2 il-kheir you reply masaa2 in-noor.' },
        ],
      },
      headache: {
        npc: ['عندك{|ي} سخونية كمان؟', '3and{ak|ik} sukhuniyya kamaan?', 'Do you have a fever too?'],
        replies: [
          { say: ['لأ، بس صداع.', 'La2, bass Sudaa3.', 'No, just a headache.'], next: 'med1' },
          { say: ['أيوه، شوية.', 'Aywa, shwayya.', 'Yes, a little.'], next: 'doctor' },
        ],
      },
      stomach: {
        npc: ['كلت{|ي} إيه امبارح؟', 'Kalt{|i} eih imbaari7?', 'What did you eat yesterday?'],
        replies: [
          { say: ['كلت كشري من الشارع.', 'Kalt koshari min ish-shaari3.', 'I ate koshari from a street stall.'], next: 'med2' },
          { say: ['مش فاكر{|ة}.', 'Mish {faakir|fakra}.', 'I don\'t remember.'], next: 'med2' },
        ],
      },
      med1: {
        npc: ['{خد|خدي} البنادول ده، حباية كل ست ساعات، {واشرب|واشربي} مية كتير.', 'Khud{|i} il-banadol da, 7abbaaya kull sitt saa3aat, w-ishrab{|i} mayya kteer.', 'Take this Panadol, one tablet every six hours, and drink lots of water.'],
        replies: [
          { say: ['تمام، بكام؟', 'Tamaam, bi-kaam?', 'Great, how much is it?'], next: 'end' },
          { say: ['شكراً يا دكتورة!', 'Shukran ya duktoora!', 'Thank you, doctor!'], next: 'end' },
        ],
      },
      med2: {
        npc: ['{خد|خدي} الدوا ده بعد الأكل مرتين في اليوم، {وكل|وكلي} أكل خفيف.', 'Khud{|i} id-dawa da ba3d il-akl marrateen fil-yoom, w kul{|i} akl khafeef.', 'Take this after meals twice a day, and eat light food.'],
        replies: [
          { say: ['تمام، بكام؟', 'Tamaam, bi-kaam?', 'Great, how much is it?'], next: 'end' },
          { say: ['مرتين في اليوم؟ ماشي، شكراً!', 'Marrateen fil-yoom? Maashi, shukran!', 'Twice a day? OK, thank you!'], next: 'end' },
        ],
      },
      doctor: {
        npc: ['لو السخونية زادت لازم تروح{|ي} للدكتور. دلوقتي {خد|خدي} البنادول ده.', 'Law is-sukhuniyya zaadit laazim tiroo7{|i} lid-duktoor. Dilwa2ti khud{|i} il-banadol da.', 'If the fever gets worse you must see a doctor. For now, take this Panadol.'],
        replies: [{ say: ['حاضر، شكراً يا دكتورة.', '7aaDir, shukran ya duktoora.', 'Will do, thank you, doctor.'], next: 'end' }],
      },
      end: { npc: ['تلاتين جنيه. ألف سلامة عليك{|ي}!', 'Talaateen gineih. Alf salaama 3alee{k|ki}!', '30 pounds. Get well soon!'], end: true },
    },
  },
  {
    id: 'flat',
    title: 'Renting a flat',
    icon: '🏠',
    level: 'Intermediate',
    scene: 'home',
    npc: 'omhassan',
    intro: 'You\'re viewing a furnished flat in Dokki. The landlady, Om Hassan, shows you around.',
    nodes: {
      start: {
        npc: ['أهلاً يا {ابني|بنتي}! دي الشقة. إيه رأيك{|ي}؟', 'Ahlan ya {ibni|binti}! Di ish-sha22a. Eih ra2y{ak|ik}?', 'Hello, my {son|dear}! This is the flat. What do you think?'],
        replies: [
          { say: ['حلوة أوي! فيها كام أوضة؟', '7elwa 2awi! Feeha kaam ooDa?', 'It\'s lovely! How many rooms does it have?'], next: 'rooms' },
          { say: ['الإيجار كام في الشهر؟', 'Il-eegaar kaam fish-shahr?', 'How much is the rent per month?'], next: 'rent' },
        ],
      },
      rooms: {
        npc: ['أوضتين وصالة ومطبخ وحمام، وفيها بلكونة على النيل!', 'OoDteen w Saala w maTbakh w 7ammaam, w feeha balakoona 3an-Neel!', 'Two bedrooms, a living room, kitchen and bathroom — and a balcony over the Nile!'],
        replies: [{ say: ['جميل! والإيجار كام؟', 'Gameel! Wil-eegaar kaam?', 'Beautiful! And how much is the rent?'], next: 'rent' }],
      },
      rent: {
        npc: ['عشرين ألف في الشهر، وتأمين شهرين.', '3ishreen alf fish-shahr, w ta2meen shahreen.', '20,000 a month, and two months\' deposit.'],
        replies: [
          { say: ['ده كتير شوية. ممكن سبعتاشر؟', 'Da kteer shwayya. Mumkin saba3taashar?', 'That\'s a bit much. Could you do 17?'], next: 'nego' },
          { say: ['ماشي، وفيه عقد؟', 'Maashi, w fee 3a2d?', 'OK, and is there a contract?'], next: 'rules' },
          { say: ['اللي فات مات!', 'Illi faat maat!', 'What\'s past is past!'], bad: 'A great proverb, but it doesn\'t fit here! Try asking for a lower rent.' },
        ],
      },
      nego: {
        npc: ['يا {ابني|بنتي}، على قد لحافك مد رجليك! … ماشي، تمنتاشر علشان شكلك{|ي} محترم{|ة}.', 'Ya {ibni|binti}, 3ala 2add li7aafak midd riglayk! … Maashi, tamantaashar 3ashaan shakl{ak|ik} mi7tirim{|a}.', 'My dear, live within your means! …Fine, 18, because you seem respectable.'],
        replies: [{ say: ['اتفقنا! متشكر{|ة} أوي.', 'Ittafa2na! Mutashakkir{|a} 2awi.', 'Deal! Thank you so much.'], next: 'rules' }],
      },
      rules: {
        npc: ['بس عندي شروط: ممنوع الدوشة بعد الساعة حداشر، والزبالة تنزل كل يوم الصبح.', 'Bass 3andi shuruuT: mamnoo3 id-dawsha ba3d is-saa3a 7idaashar, wiz-zibaala tinzil kull yoom iS-Sub7.', 'But I have rules: no noise after eleven, and the rubbish goes out every morning.'],
        replies: [
          { say: ['طبعاً، ولا يهمك.', 'Tab3an, wala yhimmik.', 'Of course, don\'t worry.'], next: 'end' },
          { say: ['وممكن أجيب صحابي؟', 'W mumkin agiib Su7aabi?', 'And can I have friends over?'], next: 'friends' },
        ],
      },
      friends: {
        npc: ['ماشي، بس بالراحة. الجار قبل الدار!', 'Maashi, bass bir-raa7a. Ig-gaar 2abl id-daar!', 'Fine, but keep it calm. The neighbour comes before the house!'],
        replies: [{ say: ['عندك حق. اتفقنا!', '3andik 7a2. Ittafa2na!', 'You\'re right. Deal!'], next: 'end' }],
      },
      end: { npc: ['على بركة الله! أهلاً بيك{|ي} في البيت.', '3ala barakit allaah! Ahlan beek{|i} fil-beit.', 'With God\'s blessing! Welcome home.'], end: true },
    },
  },
  {
    id: 'catchup',
    title: 'Catching up with Salma',
    icon: '💞',
    level: 'Intermediate',
    scene: 'nile',
    npc: 'salma',
    intro: 'You bump into your old friend Salma on the Nile corniche. You haven\'t seen each other for months.',
    nodes: {
      start: {
        npc: ['{وحشتني|وحشتيني} أوي! كنت{|ي} فين من زمان؟', '{Wa7ashtini|Wa7ashtiini} 2awi! Kunt{|i} fein min zamaan?', 'I missed you so much! Where have you been all this time?'],
        replies: [
          { say: ['وإنتي أكتر! كنت مسافر{|ة}.', 'W inti aktar! Kunt {misaafir|misafra}.', 'You more! I was travelling.'], next: 'travel' },
          { say: ['حقك عليا، كنت مشغول{|ة} أوي في الشغل.', '7a22ik 3alayya, kunt mashghool{|a} 2awi fish-shughl.', 'My bad — I was really busy at work.'], next: 'busy' },
          { say: ['أنا اسمي سام.', 'Ana ismi Sam.', 'My name is Sam.'], bad: 'She\'s an old friend — she knows your name! Answer "w inti aktar" (you more) when someone says they missed you.' },
        ],
      },
      travel: {
        npc: ['بجد؟ رحت{|ي} فين؟', 'Bi-gadd? Ru7t{|i} fein?', 'Really? Where did you go?'],
        replies: [{ say: ['رحت أسوان والأقصر. كانت رحلة تحفة!', 'Ru7t Aswaan wil-U2Sur. Kaanit ri7la tu7fa!', 'I went to Aswan and Luxor. It was an amazing trip!'], next: 'story' }],
      },
      busy: {
        npc: ['ربنا يقويك{|ي}. طب حصل إيه جديد؟', 'Rabbina yi2awwee{k|ki}. Tab 7aSal eih gideed?', 'God give you strength. So, what\'s new?'],
        replies: [{ say: ['نقلت لشقة جديدة في الدقي!', 'Na2alt li-sha22a gideeda fid-Do22i!', 'I moved to a new flat in Dokki!'], next: 'story2' }],
      },
      story: {
        npc: ['احكيلي! حصل حاجة مضحكة؟', 'I7keeli! 7aSal 7aaga muD7ika?', 'Tell me! Did anything funny happen?'],
        replies: [
          { say: ['أيوه! وأنا راكب{|ة} الجمل، فجأة الجمل قعد ومرضيش يقوم!', 'Aywa! W ana {raakib|rakba} ig-gamal, fag2a ig-gamal 2a3ad w ma-raDiish yi2uum!', 'Yes! While I was riding a camel, it suddenly sat down and refused to get up!'], next: 'laugh' },
          { say: ['لأ، بس الأكل كان جامد.', 'La2, bass il-akl kaan gaamid.', 'No, but the food was amazing.'], next: 'food' },
        ],
      },
      food: {
        npc: ['أكلت{|ي} إيه؟ أكيد سمك في أسوان!', 'Kalt{|i} eih? Akeed samak fi Aswaan!', 'What did you eat? Fish in Aswan for sure!'],
        replies: [{ say: ['بالظبط! وكمان فطير مشلتت.', 'BiZ-ZabT! W kamaan fiTeer mishaltit.', 'Exactly! And feteer meshaltet too.'], next: 'laugh' }],
      },
      story2: {
        npc: ['مبروك! والجيران عاملين إيه؟', 'Mabrook! Wig-giraan 3amleen eih?', 'Congratulations! And how are the neighbours?'],
        replies: [{ say: ['صاحبة البيت دمها خفيف، بس عندها شروط كتير!', 'Sa7bit il-beit dammaha khafeef, bass 3andaha shuruuT kteer!', 'The landlady is funny, but she has lots of rules!'], next: 'laugh' }],
      },
      laugh: {
        npc: ['ههههه! يا سلام! لازم نتقابل أكتر من كده.', 'Hahaha! Ya salaam! Laazim nit2aabil aktar min kida.', 'Haha! Oh wow! We have to meet more often.'],
        replies: [
          { say: ['أكيد! إيه رأيك الخميس الجاي؟', 'Akeed! Eih ra2yik il-khamees ig-gaay?', 'Definitely! How about next Thursday?'], next: 'end' },
          { say: ['يا ريت، بس المرة دي بجد!', 'Ya reit, bass il-marra di bi-gadd!', 'I\'d love that — but for real this time!'], next: 'end' },
        ],
      },
      end: { npc: ['اتفقنا! الخميس على النيل. {متتأخرش|متتأخريش}!', 'Ittafa2na! Il-khamees 3an-Neel. Ma-tit2akhkhar{sh|eesh}!', 'Deal! Thursday by the Nile. Don\'t be late!'], end: true },
    },
  },
  {
    id: 'interview',
    title: 'Job interview',
    icon: '👔',
    level: 'Advanced',
    scene: 'office',
    npc: 'khaled',
    intro: 'You have an interview at a Cairo tech company. Ustaz Khaled, the manager, invites you in. Keep it polite: 7aDritak, ya fandim.',
    nodes: {
      start: {
        npc: ['{اتفضل|اتفضلي} {اقعد|اقعدي}. عرفني بنفسك{|ي}.', 'ItfaDDal{|i} u23ud{|i}. 3arrafni bi-nafs{ak|ik}.', 'Please, have a seat. Tell me about yourself.'],
        replies: [
          { say: ['متشكر{|ة} يا فندم. أنا مهندس{|ة} برمجيات وعندي خبرة خمس سنين.', 'Mutashakkir{|a} ya fandim. Ana muhandis{|a} barmagiyyaat w 3andi khibra khamas siniin.', 'Thank you, sir. I\'m a software engineer with five years\' experience.'], next: 'why' },
          { say: ['إزيك يا خالد؟ أنا تمام.', 'Izzayyak ya Khaled? Ana tamaam.', 'How\'s it going, Khaled? I\'m good.'], bad: 'Much too casual for an interview! Use ya fandim and 7aDritak, and give a title: ya ustaaz Khaled.' },
        ],
      },
      why: {
        npc: ['وليه {عايز|عايزة} تشتغل{|ي} معانا؟', 'W leih {3aayiz|3ayza} tishtaghal{|i} ma3aana?', 'And why do you want to work with us?'],
        replies: [
          { say: ['عشان الشركة بتعمل حاجات مبتكرة، وعايز{|ة} أتعلم وأكبر معاكم.', '3ashaan ish-sharka bti3mil 7agaat mubtakara, w {3aayiz|3ayza} at3allim w akbar ma3aakum.', 'Because the company does innovative things, and I want to learn and grow with you.'], next: 'strength' },
          { say: ['بصراحة، عشان المرتب.', 'Bi-Saraa7a, 3ashaan il-murattab.', 'Honestly? For the salary.'], next: 'honest' },
        ],
      },
      honest: {
        npc: ['صراحتك{|ي} حلوة! بس إيه كمان؟', 'Saraa7t{ak|ik} 7elwa! Bass eih kamaan?', 'I like your honesty! But what else?'],
        replies: [{ say: ['كمان عشان المشاريع اللي حضرتك بتعملوها.', 'Kamaan 3ashaan il-mashaarii3 illi 7aDritak bti3miluuha.', 'Also because of the projects you work on.'], next: 'strength' }],
      },
      strength: {
        npc: ['إيه أكبر نقطة قوة عندك{|ي}؟', 'Eih akbar no2Tit 2uwwa 3and{ak|ik}?', 'What\'s your greatest strength?'],
        replies: [
          { say: ['بحل المشاكل بسرعة وبحب الشغل في فريق.', 'Ba7ill il-mashaakil bi-sur3a w ba7ibb ish-shughl fi faree2.', 'I solve problems quickly and I love working in a team.'], next: 'salary' },
          { say: ['بلتزم بمعاد التسليم دايماً.', 'Baltizim bi-mi3aad it-tasleem dayman.', 'I always meet deadlines.'], next: 'salary' },
        ],
      },
      salary: {
        npc: ['طب وتوقعاتك{|ي} للمرتب قد إيه؟', 'Tab w tawa22u3aat{ak|ik} lil-murattab 2add eih?', 'And what are your salary expectations?'],
        replies: [
          { say: ['على حسب العرض، بس حوالي تلاتين ألف.', '3ala 7asab il-3arD, bass 7awaali talaateen alf.', 'It depends on the offer, but around 30,000.'], next: 'end' },
          { say: ['اللي حضرتك تشوفه مناسب.', 'Illi 7aDritak tshoofu munaasib.', 'Whatever you think is fair, sir.'], next: 'end2' },
        ],
      },
      end: { npc: ['معقول. هنبعتلك{|ي} رد خلال أسبوع. تشرفت بمعرفتك{|ي}.', 'Ma32ool. Hanib3atl{ak|ik} radd khilaal usboo3. Itsharraft bi-ma3rift{ak|ik}.', 'Reasonable. We\'ll get back to you within a week. It was a pleasure to meet you.'], end: true },
      end2: { npc: ['ذوق منك{|ي}، بس لازم تعرف{|ي} قيمتك{|ي}! هنكلمك{|ي} قريب.', 'Zoo2 minn{ak|ik}, bass laazim ti3raf{|i} 2eemt{ak|ik}! Hankallim{ak|ik} 2urayyib.', 'That\'s kind, but you should know your worth! We\'ll call you soon.'], end: true },
    },
  },
  {
    id: 'hotel',
    title: 'Checking into a hotel',
    icon: '🏨',
    level: 'Beginner',
    scene: 'hotel',
    npc: 'ahmed',
    intro: 'You arrive at a small hotel downtown with your suitcase. Ahmed is at the reception desk.',
    nodes: {
      start: {
        npc: ['أهلاً بيك{|ي} في الفندق! حضرتك عامل{|ة} حجز؟', 'Ahlan beek{|i} fil-fundu2! {7aDritak|7aDritik} {3aamil|3amla} 7agz?', 'Welcome to the hotel! Do you have a booking?'],
        replies: [
          { say: ['أيوه، {حاجز|حاجزة} أوضة باسم سام.', 'Aywa, {7aagiz|7agza} ooDa b-ism Sam.', 'Yes, I booked a room under the name Sam.'], next: 'passport' },
          { say: ['لأ، فيه أوض فاضية؟', 'La2, fee uwaD faDya?', 'No — are there any free rooms?'], next: 'rooms' },
          { say: ['أنا {جعان|جعانة} أوي.', 'Ana {ga3aan|ga3aana} 2awi.', 'I\'m really hungry.'], bad: 'He asked if you have a booking (7agz). Start with aywa (yes) or la2 (no)!' },
        ],
      },
      rooms: {
        npc: ['فيه أوضة لشخص واحد بألف وخمسمية في الليلة.', 'Fee ooDa li-shakhS waa7id bi-alf w khumsumiyya fil-leila.', 'There\'s a single room for 1,500 a night.'],
        replies: [
          { say: ['الفطار معاها؟', 'Il-fiTaar ma3aaha?', 'Does it include breakfast?'], next: 'free' },
          { say: ['تمام، هاخدها.', 'Tamaam, haakhudha.', 'Great, I\'ll take it.'], next: 'passport' },
        ],
      },
      free: {
        npc: ['أيوه، الفطار ببلاش.', 'Aywa, il-fiTaar bi-balaash.', 'Yes, breakfast is free.'],
        replies: [{ say: ['حلو، هاخدها.', '7elw, haakhudha.', 'Nice, I\'ll take it.'], next: 'passport' }],
      },
      passport: {
        npc: ['تمام. ممكن الباسبور لو سمحت؟', 'Tamaam. Mumkin il-basbor law sama7t{|i}?', 'Great. Could I have your passport, please?'],
        replies: [{ say: ['اتفضل.', 'ItfaDDal.', 'Here you are.'], next: 'room' }],
      },
      room: {
        npc: ['أوضتك{|ي} في الدور التالت، رقم تلتمية وخمسة. الفطار من سبعة لعشرة.', 'OoDt{ak|ik} fid-door it-taalit, ra2am tultumiyya w khamsa. Il-fiTaar min sab3a l-3ashara.', 'Your room is on the third floor, number 305. Breakfast is from seven to ten.'],
        replies: [
          { say: ['الواي فاي الباسورد بتاعه إيه؟', 'Il-wayfay il-basswurd bitaa3u eih?', 'What\'s the wifi password?'], next: 'wifi' },
          { say: ['شكراً! فين الأسانسير؟', 'Shukran! Fein il-asanseer?', 'Thanks! Where\'s the lift?'], next: 'end' },
          { say: ['بكام الكيلو؟', 'Bi-kaam il-keelo?', 'How much per kilo?'], bad: 'That\'s for the market! Ask about the wifi (il-wayfay) or the lift (il-asanseer).' },
        ],
      },
      wifi: {
        npc: ['الباسورد مكتوب على الكارت ده. أي خدمة!', 'Il-basswurd maktoob 3al-kart da. Ayy khidma!', 'The password is written on this card. Anything you need!'],
        replies: [{ say: ['{متشكر|متشكرة} أوي!', '{Mutashakkir|Mutashakkira} 2awi!', 'Thank you so much!'], next: 'end' }],
      },
      end: { npc: ['{نورتنا|نورتينا}! إقامة سعيدة.', '{Nawwartina|Nawwartiina}! E2aama sa3eeda.', 'Welcome! Enjoy your stay.'], end: true },
    },
  },
  {
    id: 'directions',
    title: 'Lost downtown',
    icon: '🧭',
    level: 'Beginner',
    scene: 'street',
    npc: 'mona',
    intro: 'You\'re looking at your phone on a busy downtown street. Mona notices you look lost.',
    nodes: {
      start: {
        npc: ['شكلك تايه{|ة}. {محتاج|محتاجة} مساعدة؟', 'Shakl{ak|ik} {taayih|tayha}. {Mi7taag|Mi7taaga} musaa3da?', 'You look lost. Need help?'],
        replies: [
          { say: ['أيوه لو سمحتي، فين ميدان التحرير؟', 'Aywa law sama7ti, fein midaan it-Ta7riir?', 'Yes please, where is Tahrir Square?'], next: 'tahrir' },
          { say: ['فين أقرب محطة مترو؟', 'Fein a2rab ma7aTTit metro?', 'Where\'s the nearest metro station?'], next: 'metro' },
          { say: ['لأ، أنا مش {جعان|جعانة}.', 'La2, ana mish {ga3aan|ga3aana}.', 'No, I\'m not hungry.'], bad: 'She asked if you need help (musaa3da), not food!' },
        ],
      },
      tahrir: {
        npc: ['امشي على طول، وبعدين {خد|خدي} تاني شمال.', 'Imshi 3ala Tool, w ba3dein khud{|i} taani shimaal.', 'Go straight, then take the second left.'],
        replies: [
          { say: ['بعيد؟', 'Bi3iid?', 'Is it far?'], next: 'far' },
          { say: ['تاني يمين؟', 'Taani yimiin?', 'Second right?'], next: 'left' },
        ],
      },
      far: {
        npc: ['لأ، خمس دقايق مشي بس.', 'La2, khamas di2aayi2 mashy bass.', 'No, just a five-minute walk.'],
        replies: [{ say: ['شكراً جزيلاً!', 'Shukran gaziilan!', 'Thank you very much!'], next: 'end' }],
      },
      left: {
        npc: ['لأ، تاني شمال. الشمال!', 'La2, taani shimaal. Ish-shimaal!', 'No, second LEFT. Left!'],
        replies: [{ say: ['آه، شمال. فهمت، شكراً!', 'Aah, shimaal. Fihimt, shukran!', 'Ah, left. Got it, thanks!'], next: 'end' }],
      },
      metro: {
        npc: ['محطة السادات قريبة. بس خلي بالك، الزحمة جامدة دلوقتي.', 'Ma7aTTit is-Sadaat 2urayyiba. Bass khalli baal{ak|ik}, iz-za7ma gaamda dilwa2ti.', 'Sadat station is close. But be careful, it\'s really crowded right now.'],
        replies: [
          { say: ['آخد تاكسي أحسن؟', 'Aakhud taksi a7san?', 'Should I take a taxi instead?'], next: 'taxi' },
          { say: ['مش مشكلة، أنا {متعود|متعودة}.', 'Mish mushkila, ana {mit3awwid|mit3awwida}.', 'No problem, I\'m used to it.'], next: 'end' },
        ],
      },
      taxi: {
        npc: ['التاكسي هياخد ساعة في الزحمة دي! المترو أسرع.', 'It-taksi hayaakhud saa3a fiz-za7ma di! Il-metro asra3.', 'A taxi will take an hour in this traffic! The metro is faster.'],
        replies: [{ say: ['عندك حق، هاخد المترو.', '3andik 7a2, haakhud il-metro.', 'You\'re right, I\'ll take the metro.'], next: 'end' }],
      },
      end: { npc: ['العفو! خلي بالك من نفسك.', 'Il-3afw! Khalli baal{ak|ik} min nafs{ak|ik}.', 'You\'re welcome! Take care of yourself.'], end: true },
    },
  },
  {
    id: 'koshari',
    title: 'Koshari for lunch',
    icon: '🍲',
    level: 'Beginner',
    scene: 'cafe',
    npc: 'samir',
    intro: 'Lunchtime! You walk into a busy koshari shop. Samir shouts over the noise.',
    nodes: {
      start: {
        npc: ['كشري؟ صغير ولا وسط ولا كبير؟', 'Koshari? Sughayyar walla wasaT walla kibiir?', 'Koshari? Small, medium or large?'],
        replies: [
          { say: ['وسط لو سمحت.', 'WasaT law sama7t.', 'Medium, please.'], next: 'sauce' },
          { say: ['كبير، أنا {جعان|جعانة} أوي!', 'Kibiir, ana {ga3aan|ga3aana} 2awi!', 'Large — I\'m starving!'], next: 'sauce' },
          { say: ['شاي بلبن.', 'Shai bi-laban.', 'Tea with milk.'], bad: 'This is a koshari shop! Pick a size: sughayyar, wasaT or kibiir.' },
        ],
      },
      sauce: {
        npc: ['{عايز|عايزة} شطة ودقة؟', '{3aayiz|3ayza} shaTTa w da22a?', 'Want hot sauce and garlic dressing?'],
        replies: [
          { say: ['أيوه، كتير!', 'Aywa, kteer!', 'Yes, lots!'], next: 'spicy' },
          { say: ['دقة بس، من غير شطة.', 'Da22a bass, min gheir shaTTa.', 'Just the garlic dressing, no hot sauce.'], next: 'drink' },
        ],
      },
      spicy: {
        npc: ['الشطة بتاعتنا نار! {متأكد|متأكدة}؟', 'Ish-shaTTa bta3itna naar! {Mit2akkid|Mit2akkida}?', 'Our hot sauce is fire! Are you sure?'],
        replies: [
          { say: ['أيوه، أنا بحب الحراق.', 'Aywa, ana ba7ibb il-7araa2.', 'Yes, I love it spicy.'], next: 'drink' },
          { say: ['خلاص، شوية بس.', 'KhalaaS, shwayya bass.', 'OK, just a little then.'], next: 'drink' },
        ],
      },
      drink: {
        npc: ['تشرب{|ي} حاجة؟ عندنا بيبسي وعصير قصب.', 'Tishrab{|i} 7aaga? 3andina Pepsi w 3aSiir 2aSab.', 'Anything to drink? We have Pepsi and sugarcane juice.'],
        replies: [
          { say: ['عصير قصب لو سمحت.', '3aSiir 2aSab law sama7t.', 'Sugarcane juice, please.'], next: 'pay' },
          { say: ['لأ شكراً. الحساب كام؟', 'La2 shukran. Il-7isaab kaam?', 'No thanks. How much is it?'], next: 'pay' },
        ],
      },
      pay: {
        npc: ['تمانين جنيه. هنا ولا تيك أواي؟', 'Tamaneen gineih. Hena walla teik away?', '80 pounds. Eat in or takeaway?'],
        replies: [
          { say: ['هنا.', 'Hena.', 'Here.'], next: 'end' },
          { say: ['تيك أواي لو سمحت.', 'Teik away law sama7t.', 'Takeaway, please.'], next: 'end2' },
        ],
      },
      end: { npc: ['{اتفضل|اتفضلي} {اقعد|اقعدي}. بالهنا والشفا!', 'ItfaDDal{|i} u23ud{|i}. Bil-hana wish-shifa!', 'Have a seat. Enjoy!'], end: true },
      end2: { npc: ['{اتفضل|اتفضلي}. بالهنا!', 'ItfaDDal{|i}. Bil-hana!', 'Here you go. Enjoy!'], end: true },
    },
  },
  {
    id: 'sim',
    title: 'Getting a SIM card',
    icon: '📱',
    level: 'Beginner',
    scene: 'street',
    npc: 'youssef',
    intro: 'Your phone needs an Egyptian number. You walk into a mobile shop where Youssef works.',
    nodes: {
      start: {
        npc: ['أهلاً! أقدر أساعدك{|ي} في إيه؟', 'Ahlan! A2dar asaa3d{ak|ik} fi eih?', 'Hi! How can I help you?'],
        replies: [
          { say: ['{عايز|عايزة} خط جديد لو سمحت.', '{3aayiz|3ayza} khaTT gideed law sama7t.', 'I\'d like a new SIM, please.'], next: 'passport' },
          { say: ['{عايز|عايزة} أشحن رصيد.', '{3aayiz|3ayza} ashHan raSiid.', 'I want to top up my credit.'], next: 'credit' },
          { say: ['{عايز|عايزة} كيلو طماطم.', '{3aayiz|3ayza} keelo TamaaTim.', 'I\'d like a kilo of tomatoes.'], bad: 'Wrong shop! Here you want a khaTT (SIM) or raSiid (credit).' },
        ],
      },
      credit: {
        npc: ['بكام؟', 'Bi-kaam?', 'How much?'],
        replies: [
          { say: ['بمية جنيه.', 'Bi-miit gineih.', '100 pounds\' worth.'], next: 'end' },
          { say: ['بخمسين.', 'Bi-khamseen.', '50.'], next: 'end' },
        ],
      },
      passport: {
        npc: ['ماشي، محتاج الباسبور بتاعك{|ي}.', 'Maashi, mi7taag il-basbor bitaa3{ak|ik}.', 'OK, I need your passport.'],
        replies: [{ say: ['اتفضل. فيه باقة إنترنت؟', 'ItfaDDal. Fee baa2it internet?', 'Here you go. Is there an internet package?'], next: 'package' }],
      },
      package: {
        npc: ['فيه باقة عشرة جيجا بميتين جنيه في الشهر.', 'Fee baa2a 3ashara giga bi-miteen gineih fish-shahr.', 'There\'s a 10 GB package for 200 a month.'],
        replies: [
          { say: ['تمام، هاخدها.', 'Tamaam, haakhudha.', 'Great, I\'ll take it.'], next: 'end' },
          { say: ['فيه أكبر؟', 'Fee akbar?', 'Is there a bigger one?'], next: 'bigger' },
        ],
      },
      bigger: {
        npc: ['فيه أربعين جيجا بخمسمية.', 'Fee arba3iin giga bi-khumsumiyya.', 'There\'s 40 GB for 500.'],
        replies: [
          { say: ['لأ، العشرة كفاية.', 'La2, il-3ashara kifaaya.', 'No, ten is enough.'], next: 'end' },
          { say: ['ماشي، الأربعين.', 'Maashi, il-arba3iin.', 'OK, the forty.'], next: 'end' },
        ],
      },
      end: { npc: ['تمام، كده {إنت|إنتي} {جاهز|جاهزة}. أي خدمة!', 'Tamaam, kida inta{|i} {gaahiz|gahza}. Ayy khidma!', 'Done — you\'re all set. Anything else, just ask!'], end: true },
    },
  },
  {
    id: 'dinner',
    title: 'Dinner at Mona\'s family',
    icon: '🍽️',
    level: 'Intermediate',
    scene: 'home',
    npc: 'mona',
    intro: 'Your friend Mona invited you to dinner with her family. In Egypt, hosts will keep filling your plate!',
    nodes: {
      start: {
        npc: ['{اتفضل|اتفضلي}، البيت بيتك{|ي}! ماما عاملة محشي.', 'ItfaDDal{|i}, il-beit beet{ak|ik}! Mama 3amla ma7shi.', 'Come in, make yourself at home! Mum made stuffed vegetables.'],
        replies: [
          { say: ['الله! ريحته حلوة أوي.', 'Allaah! Ri7tu 7elwa 2awi.', 'Wow! It smells amazing.'], next: 'eat' },
          { say: ['جبتلكم كنافة من الحلواني.', 'Gibtilkum kunaafa min il-7alawaani.', 'I brought you kunafa from the sweet shop.'], next: 'gift' },
        ],
      },
      gift: {
        npc: ['ليه تعبت{|ي} نفسك{|ي}؟! {تسلم|تسلمي}.', 'Leih ta3abt{|i} nafs{ak|ik}?! Tislam{|i}.', 'You shouldn\'t have! Thank you.'],
        replies: [{ say: ['ده أقل واجب.', 'Da a2all waagib.', 'It\'s the least I could do.'], next: 'eat' }],
      },
      eat: {
        npc: ['{كل|كلي}! {إنت|إنتي} {مكلتش|مكلتيش} حاجة!', 'Kul{|i}! Inta{|i} {ma-kaltish|ma-kaltiish} 7aaga!', 'Eat! You haven\'t eaten anything!'],
        replies: [
          { say: ['تسلم إيد مامتك، المحشي تحفة!', 'Tislam iid mamtik, il-ma7shi tu7fa!', 'Bless your mum\'s hands — the ma7shi is amazing!'], next: 'more' },
          { say: ['أكلت كتير والله!', 'Kalt kteer wallaahi!', 'I\'ve eaten loads, honestly!'], next: 'more' },
          { say: ['مش حلو.', 'Mish 7elw.', 'It\'s not good.'], bad: 'Ouch! Never say the food isn\'t good. Try tislam iid mamtik (bless your mum\'s hands).' },
        ],
      },
      more: {
        npc: ['لا، لازم {تاخد|تاخدي} حتة كمان!', 'La2, laazim taakhud{|i} 7itta kamaan!', 'No, you have to have another piece!'],
        replies: [
          { say: ['خلاص والله، {شبعان|شبعانة}. الحمد لله.', 'KhalaaS wallaahi, {shab3aan|shab3aana}. Il-7amdu lillaah.', 'Really, I\'m full. Thank God.'], next: 'tea' },
          { say: ['طيب، حتة صغيرة بس.', 'Tayyib, 7itta Sughayyara bass.', 'OK, just a small piece.'], next: 'tea' },
        ],
      },
      tea: {
        npc: ['طب {تشرب|تشربي} شاي ولا قهوة؟', 'Tab tishrab{|i} shai walla 2ahwa?', 'Then tea or coffee?'],
        replies: [
          { say: ['شاي لو سمحتي.', 'Shai law sama7ti.', 'Tea, please.'], next: 'end' },
          { say: ['قهوة، عشان أصحصح!', '2ahwa, 3ashaan aSa7Sa7!', 'Coffee, to wake myself up!'], next: 'end' },
        ],
      },
      end: { npc: ['نورت{|ي} البيت! {تعالى|تعالي} تاني قريب.', 'Nawwart{|i} il-beit! Ta3aala{|i} taani 2urayyib.', 'It was lovely having you! Come again soon.'], end: true },
    },
  },
  {
    id: 'camel',
    title: 'A camel at the pyramids',
    icon: '🐪',
    level: 'Intermediate',
    scene: 'pyramids',
    npc: 'youssef',
    intro: 'At the Giza pyramids, a camel owner spots you right away.',
    nodes: {
      start: {
        npc: ['جمل يا {باشا|هانم}؟ أحلى جولة حوالين الأهرامات!', 'Gamal ya {baasha|haanim}? A7la gawla 7awaleen il-ahramaat!', 'Camel, {sir|madam}? The best tour around the pyramids!'],
        replies: [
          { say: ['بكام الجولة؟', 'Bi-kaam il-gawla?', 'How much is the tour?'], next: 'price' },
          { say: ['لأ شكراً، أنا {ماشي|ماشية}.', 'La2 shukran, ana {maashi|mashya}.', 'No thanks, I\'m walking.'], next: 'insist' },
        ],
      },
      insist: {
        npc: ['مشي إيه في الحر ده؟! الجمل ده اسمه مايكل جاكسون، بيرقص!', 'Mashy eih fil-7arr da?! Ig-gamal da ismu Maykil Jaksun, biyur2uS!', 'Walk, in this heat?! This camel\'s called Michael Jackson — he dances!'],
        replies: [{ say: ['ههه، ماشي. بكام؟', 'Hahaha, maashi. Bi-kaam?', 'Haha, OK. How much?'], next: 'price' }],
      },
      price: {
        npc: ['ساعة بألف جنيه.', 'Saa3a bi-alf gineih.', 'One hour for 1,000 pounds.'],
        replies: [
          { say: ['ألف؟! ده كتير أوي. تلتمية.', 'Alf?! Da kteer 2awi. Tultumiyya.', '1,000?! That\'s way too much. 300.'], next: 'counter' },
          { say: ['نص ساعة بكام؟', 'NuSS saa3a bi-kaam?', 'How much for half an hour?'], next: 'half' },
          { say: ['أنا {عايز|عايزة} أشتري الجمل.', 'Ana {3aayiz|3ayza} ashtiri ig-gamal.', 'I want to buy the camel.'], bad: 'You want to ride it, not buy it! Bargain instead: da kteer 2awi (that\'s too much).' },
        ],
      },
      half: {
        npc: ['نص ساعة بستمية.', 'NuSS saa3a bi-sittumiyya.', 'Half an hour for 600.'],
        replies: [{ say: ['كتير! أربعمية.', 'Kteer! Rub3umiyya.', 'Too much! 400.'], next: 'deal' }],
      },
      counter: {
        npc: ['تلتمية؟! ده الجمل بياكل أكتر من كده! ستمية.', 'Tultumiyya?! Da ig-gamal biyaakul aktar min kida! Sittumiyya.', '300?! The camel eats more than that! 600.'],
        replies: [
          { say: ['أربعمية وخلاص.', 'Rub3umiyya w khalaaS.', '400 and that\'s it.'], next: 'deal' },
          { say: ['هسأل حد تاني.', 'Has2al 7add taani.', 'I\'ll ask someone else.'], next: 'deal2' },
        ],
      },
      deal: {
        npc: ['ماشي، أربعمية علشان خاطرك{|ي}. {اطلع|اطلعي} يلا!', 'Maashi, rub3umiyya 3ashaan khaaTr{ak|ik}. IiTla3{|i} yalla!', 'Fine, 400 just for you. Climb on, come on!'],
        replies: [{ say: ['بالراحة يا مايكل!', 'Bir-raa7a ya Maykil!', 'Easy, Michael!'], next: 'end' }],
      },
      deal2: {
        npc: ['{استنى|استني}! أربعمية، بس {متقولش|متقوليش} لحد.', 'Istanna{|i}! Rub3umiyya, bass {ma-t2ulsh|ma-t2uliish} li-7add.', 'Wait! 400, but don\'t tell anyone.'],
        replies: [{ say: ['اتفقنا!', 'Ittafa2na!', 'Deal!'], next: 'end' }],
      },
      end: { npc: ['يلا بينا! {شوف|شوفي} الأهرامات، أحلى منظر في الدنيا!', 'Yalla beena! Shoof{|i} il-ahramaat, a7la manZar fid-dunya!', 'Let\'s go! Look at the pyramids — the best view in the world!'], end: true },
    },
  },
  {
    id: 'repair',
    title: 'Something\'s broken',
    icon: '🔧',
    level: 'Intermediate',
    scene: 'home',
    npc: 'omhassan',
    intro: 'It\'s August, and something in your flat has stopped working. You knock on Om Hassan\'s door.',
    nodes: {
      start: {
        npc: ['أيوه يا {ابني|بنتي}، خير؟', 'Aywa ya {ibni|binti}, kheir?', 'Yes, dear — what\'s the matter?'],
        replies: [
          { say: ['التكييف بايظ من امبارح، والحر صعب أوي.', 'It-takyiif baayiZ min imbaari7, wil-7arr Sa3b 2awi.', 'The AC has been broken since yesterday, and the heat is unbearable.'], next: 'ac' },
          { say: ['الحنفية بتنقط طول الليل.', 'Il-7anafiyya bitna22aT Tuul il-leil.', 'The tap drips all night.'], next: 'tap' },
          { say: ['عيد ميلاد سعيد!', '3iid milaad sa3iid!', 'Happy birthday!'], bad: 'That\'s "happy birthday"! Tell her what\'s broken: baayiZ means broken.' },
        ],
      },
      ac: {
        npc: ['يا خبر! هكلم الفني ييجي بكرة الصبح.', 'Ya khabar! Hakallim il-fanni yiigi bukra iS-Sub7.', 'Oh no! I\'ll call the technician to come tomorrow morning.'],
        replies: [
          { say: ['مينفعش النهارده؟ مش {قادر|قادرة} أنام من الحر.', 'Ma-yinfa3sh innaharda? Mish {2aadir|2adra} anaam mil-7arr.', 'Can\'t it be today? I can\'t sleep in this heat.'], next: 'today' },
          { say: ['ماشي، الساعة كام؟', 'Maashi, is-saa3a kaam?', 'OK, what time?'], next: 'time' },
        ],
      },
      tap: {
        npc: ['دي حاجة بسيطة، السباك هييجي النهارده.', 'Di 7aaga basiiTa, is-sabbaak hayiigi innaharda.', 'That\'s easy — the plumber will come today.'],
        replies: [{ say: ['شكراً يا طنط!', 'Shukran ya Tant!', 'Thank you, auntie!'], next: 'end' }],
      },
      today: {
        npc: ['حاضر، هكلمه دلوقتي وأقوله ضروري. و{خد|خدي} مروحة من عندي لحد ما ييجي.', '7aaDir, hakallimu dilwa2ti w a2ullu Daruuri. W khud{|i} marwa7a min 3andi l-7add ma yiigi.', 'All right, I\'ll call him now and say it\'s urgent. And take a fan from me until he comes.'],
        replies: [{ say: ['ربنا يخليكي! {متشكر|متشكرة} جداً.', 'Rabbina yikhalliiki! {Mutashakkir|Mutashakkira} giddan.', 'Bless you! Thank you so much.'], next: 'end' }],
      },
      time: {
        npc: ['على الساعة عشرة. هتكون{|ي} في البيت؟', '3as-saa3a 3ashara. Hatkuun{|i} fil-beit?', 'Around ten. Will you be home?'],
        replies: [
          { say: ['أيوه، هستناه.', 'Aywa, hastannaah.', 'Yes, I\'ll wait for him.'], next: 'end' },
          { say: ['لأ، بس ممكن يفتح بالمفتاح بتاعك.', 'La2, bass mumkin yifta7 bil-muftaa7 bitaa3ik.', 'No, but he can let himself in with your key.'], next: 'end' },
        ],
      },
      end: { npc: ['ولا يهمك، ده بيتك{|ي}. لو احتجت{|ي} حاجة {كلمني|كلميني}.', 'Wala yhimm{ak|ik}, da beet{ak|ik}. Law i7tagt{|i} 7aaga {kallimni|kallimiini}.', 'Don\'t worry, this is your home. If you need anything, call me.'], end: true },
    },
  },
  {
    id: 'football',
    title: 'Ahly or Zamalek?',
    icon: '⚽',
    level: 'Advanced',
    scene: 'cafe',
    npc: 'ahmed',
    intro: 'A big match is on at the ahwa. Ahmed turns to you with the question every Egyptian asks.',
    nodes: {
      start: {
        npc: ['{إنت|إنتي} {أهلاوي|أهلاوية} ولا {زملكاوي|زملكاوية}؟ ده أهم سؤال في مصر!', 'Inta{|i} {ahlaawi|ahlawiyya} walla {zamalkaawi|zamalkawiyya}? Da ahamm su2aal fi maSr!', 'Are you Ahly or Zamalek? That\'s the most important question in Egypt!'],
        replies: [
          { say: ['{أهلاوي|أهلاوية} طبعاً!', '{Ahlaawi|Ahlawiyya} Tab3an!', 'Ahly, of course!'], next: 'ahly' },
          { say: ['{زملكاوي|زملكاوية} للأبد!', '{Zamalkaawi|Zamalkawiyya} lil-abad!', 'Zamalek forever!'], next: 'zamalek' },
          { say: ['بصراحة مش بتابع كورة.', 'Bi-Saraa7a mish batabi3 koora.', 'Honestly, I don\'t follow football.'], next: 'neutral' },
        ],
      },
      ahly: {
        npc: ['{إنت|إنتي} {جدع|جدعة}! بس الماتش اللي فات كان وحش. رأيك{|ي} إيه في المدرب؟', 'Inta{|i} {gada3|gid3a}! Bass il-matsh illi faat kaan wi7ish. Ra2y{ak|ik} eih fil-mudarrib?', 'Good for you! But the last match was bad. What do you think of the coach?'],
        replies: [
          { say: ['في رأيي لازم يغير التشكيل.', 'Fi ra2yi laazim yighayyar it-tashkiil.', 'In my opinion he has to change the line-up.'], next: 'debate' },
          { say: ['أنا {شايف|شايفة} إنه كويس، بس اللعيبة تعبانة.', 'Ana {shaayif|shayfa} innu kwayyis, bass il-la3eeba ta3baana.', 'I think he\'s good, but the players are tired.'], next: 'debate' },
          { say: ['الكورة مدورة؟', 'Il-koora mdawwara?', 'Is the ball round?'], bad: 'He asked your opinion (ra2yak) of the coach. Start with fi ra2yi… (in my opinion…) or ana shaayif inn… (I think that…).' },
        ],
      },
      zamalek: {
        npc: ['يا ساتر! إحنا مش هنتفق خالص… بهزر! ليه الزمالك؟', 'Ya saatir! I7na mish hanittifi2 khaaliS… bahazzar! Leih iz-Zamaalik?', 'Oh no! We\'ll never agree… just kidding! Why Zamalek?'],
        replies: [
          { say: ['عشان الفن والحرفنة، مش بس الفوز.', '3ashaan il-fann wil-7arfana, mish bass il-fooz.', 'For the art and the skill, not just winning.'], next: 'debate' },
          { say: ['عشان صاحبي زملكاوي وجرني معاه.', '3ashaan Sa7bi zamalkaawi w garrani ma3aah.', 'Because my friend is Zamalek and dragged me along.'], next: 'debate' },
        ],
      },
      neutral: {
        npc: ['إزاي؟! لازم تتفرج{|ي} على ماتش في القهوة مرة على الأقل!', 'Izzaay?! Laazim titfarrag{|i} 3ala matsh fil-2ahwa marra 3al-a2all!', 'What?! You have to watch a match at the ahwa at least once!'],
        replies: [{ say: ['ماشي، بس فهمني القواعد الأول.', 'Maashi, bass fahhimni il-2awaa3id il-awwil.', 'OK, but explain the rules to me first.'], next: 'invite' }],
      },
      debate: {
        npc: ['عندك{|ي} حق في دي. بس مهما حصل، الكورة في مصر حياة!', '3and{ak|ik} 7a2 fi di. Bass mahma 7aSal, il-koora fi maSr 7ayaa!', 'Fair point. But whatever happens, football in Egypt is life!'],
        replies: [
          { say: ['{متفق|متفقة} معاك تماماً.', '{Mittifi2|Mittif2a} ma3aak tamaaman.', 'I totally agree with you.'], next: 'invite' },
          { say: ['معلش، أنا {شايف|شايفة} إن فيه حاجات أهم.', 'Ma3lesh, ana {shaayif|shayfa} inn fee 7agaat ahamm.', 'Sorry, but I think some things are more important.'], next: 'invite' },
        ],
      },
      invite: {
        npc: ['طب {تعالى|تعالي} نتفرج على الماتش الجاي سوا في القهوة!', 'Tab ta3aala{|i} nitfarrag 3al-matsh ig-gaay sawa fil-2ahwa!', 'Then come and watch the next match with us at the ahwa!'],
        replies: [
          { say: ['اتفقنا! بس أنا اللي هعزم على الشاي.', 'Ittafa2na! Bass ana illi ha3zim 3ash-shai.', 'Deal! But the tea\'s on me.'], next: 'end' },
          { say: ['يا ريت، إمتى؟', 'Ya reit, imta?', 'I\'d love to — when?'], next: 'end' },
        ],
      },
      end: { npc: ['الجمعة الساعة تسعة. {متتأخرش|متتأخريش}!', 'Il-gum3a is-saa3a tis3a. {Ma-tit2akhkharsh|Ma-tit2akhkhariish}!', 'Friday at nine. Don\'t be late!'], end: true },
    },
  },
];
