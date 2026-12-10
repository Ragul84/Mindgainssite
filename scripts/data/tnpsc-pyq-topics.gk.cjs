// Non-maths TNPSC PYQ topics (general studies + Tamil). Same idea as tnpsc-pyq-topics.cjs, but no digit/NOT_MATH filter.
// `papers` limits a topic to some paper slugs; `skip` holds hand-reviewed misfits (they fall through to the next topic).
// Review with: node scripts/build-pyq-topics.cjs --list <slug>
const GS = /^(group-[124]a?|acf)$/;
module.exports = [
  { slug: 'polity', name: 'Indian Polity', short: 'Polity', ta: 'இந்திய அரசியலமைப்பு', quiz: '/tnpsc/polity/', papers: GS,
    re: /constitution|\barticles? \d|parliament|lok sabha|rajya sabha|fundamental (rights?|duties)|directive principles?|amendment act|\d+(st|nd|rd|th) amendment|supreme court|high courts?|panchayat|preamble|election commission|(eighth|seventh|ninth|tenth|sixth|fifth|eleventh|twelfth) schedule|speaker|vice[- ]president|governor of|president of india|union (list|territor)|concurrent list|money bill|attorney general|comptroller|finance commission|public service commission|emergency|\bwrits?\b|habeas|mandamus|certiorari|quo warranto|lokpal|lokayukta|municipal|gram sabha/i,
    not: /\bUSA\b|american|pakistan|french revolution/i,
    skip: new Set(['2021/group-1/45', '2021/group-1/127', '2017/group-2a/124', '2014/group-1/130', '2014/group-4/143', '2013/group-1/189',
      '2013/group-2/182', '2012/group-4/27', '2013/group-1/155', '2025/group-1/151']) },
  { slug: 'national-movement', name: 'Indian National Movement', short: 'National Movement', ta: 'இந்திய தேசிய இயக்கம்', quiz: '/tnpsc/history/freedom-struggle/', papers: GS,
    re: /indian national congress|\bcongress (session|president|ministr)|gandhi|satyagraha|swadeshi|partition of bengal|revolt of 1857|1857 revolt|during 1857|quit india|non[- ]cooperation|civil disobedience|home rule|jallianwala|\bdandi\b|salt march|freedom (fighter|struggle|movement)|nationalist|moderates|extremists|muslim league|simon commission|round table|cripps|cabinet mission|khilafat|tilak|gokhale|subhas\b|netaji|azad hind|bhagat singh|vande mataram|bande mataram|V\.\s?O\.\s?C|chidambaram pillai|vanchinathan|vedaranyam|neill? statue|purna swaraj|poorna swaraj|surat split|nehru report|poona pact|communal award|vaikam|vaikom/i,
    not: /rajiv gandhi|indira gandhi|gandhi national rural|gandhian (plan|model)|five year|plan holiday|olympic|award|nobel|mars mission|space/i,
    skip: new Set(['2022/group-4/135', '2014/group-1/120', '2019/group-1/94']) },
  { slug: 'geography', name: 'Geography', short: 'Geography', ta: 'புவியியல்', quiz: '/tnpsc/geography/', papers: GS,
    re: /\brivers?\b|plateau|\bsoils?\b|monsoon|rainfall|latitude|longitude|tropic of|mountain|\bhills?\b|mineral|\bocean|tributar|\bdelta\b|\bdams?\b|western ghats|eastern ghats|himalaya|\bclimate\b|\bdesert|cyclone|earthquake|volcan|\bstraits?\b|\bpeaks?\b|\bports?\b|biosphere reserve|national park|wildlife sanctuar|coal ?field|iron ore|bauxite|irrigation|laterite/i,
    not: /constitution|congress|gandhi|poem|poet|novel|excavat|archaeolog|passage|isothermal|coded|vitamin|olympic|five year plan|electron|current of \d/i,
    skip: new Set(['2025/group-1/87', '2023/acf/41', '2021/group-1/19', '2014/group-1/101', '2013/group-4/152', '2013/group-2/52', '2013/group-2/59',
      '2022/group-1/129', '2016/group-4/109', '2015/group-1/174', '2016/group-4/163', '2022/group-1/11', '2022/group-1/120', '2025/group-4/160',
      '2021/group-1/187', '2022/group-1/68', '2014/group-1/107']) },
  { slug: 'tamil-grammar', name: 'Tamil Grammar', short: 'Tamil Grammar', ta: 'தமிழ் இலக்கணம்', quiz: '/tnpsc/tamil/ezhuthu-ilakkanam/', papers: /tamil/,
    re: /இலக்கண|பிழை|வினைமுற்று|வேர்ச்சொல்|எதிர்ச்\s?சொல்|சேர்த்து எழுது|பிரித்து|பிரித்தெழுது|வாக்கிய|தன்வினை|பிறவினை|செய்வினை|செயப்பாட்டு|ஓரெழுத்து ஒருமொழி|புணர்ச்சி|அளபெடை|பெயர்ச்சொல்|வினையாலணையும்|வினையெச்ச|பெயரெச்ச|எதுகை|மோனை|இயைபு|தொடை|உவமை|வேற்றுமை|தொகை|ஒலி\s?வேறுபாடு|மரபுச்\s?சொல்|பகுபத|விகுதி|இடைநிலை|சொற்றொடர் அமை|ஒழுங்குபடுத்தி|பொருந்தாச் சொல்|அகர\s?வரிசை|ஆங்கிலச் சொல்லுக்கு/,
    not: /எட்டுத்தொகை|குறுந்தொகை|நறுந்தொகை|கவிராயர்|கலித்தொகை|பத்துப்பாட்டு|அகநானூறு|ஒயிலாட்ட|ஓயிலாட்ட|கவிஞர்|இயற்றிய|ஆசிரியர் யார்|தமிழுணர்|காந்திய|அரசியல் அமைப்|நாடகம்/ },
];
