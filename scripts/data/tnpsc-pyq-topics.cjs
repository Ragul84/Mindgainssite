// Topic rules for TNPSC aptitude PYQs (verified rows only: src 'key' | 'ticked').
// Each question goes to the first topic whose rule matches; EXCLUDE removes hand-reviewed misfits.
// Used by scripts/build-pyq-topics.cjs. Review output with: node scripts/build-pyq-topics.cjs --list <slug>
const NOT_MATH = /assertion|match (the )?list|match the|choose the correct option|chronological|statement|dynasty|constitution|article \d|lok sabha|census/i;
module.exports = {
  NOT_MATH,
  TOPICS: [
    { slug: 'hcf-lcm', name: 'HCF and LCM', short: 'HCF & LCM', ta: 'மீ.பொ.வ & மீ.பொ.ம', quiz: '/tnpsc/maths/hcf-lcm/',
      re: /\bH\.?C\.?F\b|\bL\.?C\.?M\b|\bG\.?C\.?D\b|highest common|least common|ring together|toll together|change after every|together again|மீ\.?பொ/i },
    { slug: 'simple-interest', name: 'Simple and Compound Interest', short: 'Simple Interest', ta: 'தனி வட்டி & கூட்டு வட்டி', quiz: '/tnpsc/maths/simple-interest/',
      re: /interest|\bS\.I\b|\bC\.I\b|compounded|(doubles|triples) itself|வட்டி/i },
    { slug: 'time-work', name: 'Time and Work', ta: 'காலமும் வேலையும்', quiz: '/tnpsc/maths/time-work/',
      re: /piece of work|\b(a|the|same) work\b|\bjobs?\b|can do|can finish|can complete|taps?\b|fill (a|the) tank|men working|build a wall/i,
      not: /volume|cylind|hemispher|capacity|track|variation|range/i },
    { slug: 'profit-loss', name: 'Profit and Loss', ta: 'இலாபம் & நட்டம்', quiz: '/tnpsc/maths/profit-loss/',
      re: /profit|\bgains?\b|loss of|loses|discount|cost price|selling price|\bsold\b|\bsells?\b|marked/i,
      not: /run|garden|walk|ring|graph|seagull/i },
    { slug: 'percentage', name: 'Percentage', ta: 'சதவீதம்', quiz: '/tnpsc/maths/percentage/',
      re: /percent|\d\s*%|சதவீத/i,
      not: /dissociat|pie (chart|diagram)|chart|subjects and/i },
  ],
  EXCLUDE: new Set([
    '2013/group-2/146', // profit read off a graph: data interpretation
    '2022/group-4/167', // not this topic (reviewed)
    '2021/group-1/4', // not this topic (reviewed)
    '2021/group-1/42', // not this topic (reviewed)
    '2021/group-1/92', // not this topic (reviewed)
    '2019/group-1/175', // not this topic (reviewed)
    '2013/group-4/103', // not this topic (reviewed)
    '2025/group-4-english/87', // not this topic (reviewed)
    '2018/group-4/160', // not this topic (reviewed)
    // general knowledge or chart reading, not arithmetic (reviewed)
    '2015/group-1/193', '2025/group-1/53', '2024/group-1/4', '2024/group-1/29', '2024/group-2/66', '2021/group-1/106',
    '2019/group-4/103', '2013/group-1/154', '2013/group-2/143', '2012/group-4/91', '2014/group-1/134',
  ]),
};
