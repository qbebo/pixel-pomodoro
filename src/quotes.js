// Quotes shown on the block screen. Lines with no author are written for this extension.
export const QUOTES = {
  en: [
    { q: 'Concentrate all your thoughts upon the work at hand. The sun\'s rays do not burn until brought to a focus.', a: 'Alexander Graham Bell' },
    { q: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', a: 'Will Durant' },
    { q: 'Amateurs sit and wait for inspiration, the rest of us just get up and go to work.', a: 'Stephen King' },
    { q: 'You can do anything, but not everything.', a: 'David Allen' },
    { q: 'What you do every day matters more than what you do once in a while.', a: 'Gretchen Rubin' },
    { q: 'Lost time is never found again.', a: 'Benjamin Franklin' },
    { q: 'Don\'t watch the clock; do what it does. Keep going.', a: 'Sam Levenson' },
    { q: 'Either you run the day or the day runs you.', a: 'Jim Rohn' },
    { q: 'Success is the sum of small efforts, repeated day in and day out.', a: 'Robert Collier' },
    { q: 'It always seems impossible until it\'s done.', a: 'Nelson Mandela' },
    { q: 'Well begun is half done.', a: 'Aristotle' },
    { q: 'The way to get started is to quit talking and begin doing.', a: 'Walt Disney' },
    { q: 'Focus on being productive instead of busy.', a: 'Tim Ferriss' },
    { q: 'Nothing is particularly hard if you divide it into small jobs.', a: 'Henry Ford' },
    { q: 'The feed will still be there in 25 minutes. This chance to get ahead won\'t be.', a: '' },
    { q: 'One tomato at a time. That is how big things get done.', a: '' },
    { q: 'You opened this tab out of habit. Close it on purpose.', a: '' },
    { q: 'Future you is watching. Make them proud for the next few minutes.', a: '' },
    { q: 'Boredom is the door to deep work. Stay in the room.', a: '' },
    { q: 'Scrolling feels like a rest. It isn\'t. Your break is coming soon.', a: '' }
  ],
  ar: [
    { q: 'على قدر أهل العزم تأتي العزائمُ، وتأتي على قدر الكرام المكارمُ', a: 'المتنبي' },
    { q: 'ومن يتهيّب صعود الجبال يعش أبد الدهر بين الحُفَر', a: 'أبو القاسم الشابي' },
    { q: 'وما نيل المطالب بالتمنّي، ولكن تؤخذ الدنيا غِلابا', a: 'أحمد شوقي' },
    { q: 'إذا غامرتَ في شرفٍ مرومِ، فلا تقنع بما دون النجومِ', a: 'المتنبي' },
    { q: 'بقدر الكدّ تُكتسب المعالي، ومن طلب العُلا سهر الليالي', a: 'الإمام الشافعي' },
    { q: 'الوقت كالسيف، إن لم تقطعه قطعك', a: 'مثل عربي' },
    { q: 'من جدّ وجد، ومن زرع حصد', a: 'مثل عربي' },
    { q: 'لا تؤجّل عمل اليوم إلى الغد', a: 'مثل عربي' },
    { q: 'قطرة الماء تثقب الحجر، لا بالعنف ولكن بالتكرار', a: 'مثل' },
    { q: 'العلم في الصغر كالنقش على الحجر', a: 'مثل عربي' },
    { q: 'هذه الصفحة ستنتظرك حتى الاستراحة، أما وقتك فلن ينتظرك.', a: '' },
    { q: 'طماطمة واحدة أخرى، ثم استرح كما تشاء.', a: '' },
    { q: 'فتحت هذه الصفحة بحكم العادة. أغلقها بقرارك.', a: '' },
    { q: 'الملل أول أبواب التركيز العميق. اصبر عليه قليلًا.', a: '' },
    { q: 'خمس وعشرون دقيقة من التركيز خير من ساعتين مشتّتتين.', a: '' }
  ]
};

export function pickQuote(settings, L, avoid) {
  const ql = settings.quoteLang === 'auto' ? L : settings.quoteLang;
  let pool = ql === 'both' ? [...QUOTES.en, ...QUOTES.ar] : [...(QUOTES[ql] || QUOTES.en)];
  pool = [...pool, ...(settings.myQuotes || []).filter(x => x && x.q)];
  if (pool.length > 1 && avoid) pool = pool.filter(x => x.q !== avoid.q);
  return pool[Math.floor(Math.random() * pool.length)];
}

export const isArabic = s => /[\u0600-\u06FF]/.test(s);
