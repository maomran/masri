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
];
