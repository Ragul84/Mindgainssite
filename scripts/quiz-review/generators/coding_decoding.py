"""Builds a verified SSC-style coding-decoding set. Every answer and distractor is computed, never typed.
Usage: python scripts/quiz-review/generators/coding_decoding.py > out.json"""
import json, random, sys
R = random.Random(20261225)
A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
pos = lambda c: A.index(c) + 1
sh = lambda c, k: A[(A.index(c) + k) % 26]
opp = lambda c: A[25 - A.index(c)]
WORDS = ['MOTHER','SISTER','FRIEND','GARDEN','PENCIL','WINDOW','BRIDGE','CAMERA','FLOWER','SILVER','MARKET','PLANET','RIVER','TIGER','LEMON','CHAIR','TABLE','HOUSE','PAPER','WATER','LIGHT','STONE','CLOUD','BREAD','GREEN','MANGO','QUEEN','SMILE','TRAIN','PLANT','NIGHT','EARTH','DREAM','HONEY','FIELD','BRAIN','CROWN','SWEET','POWER','MUSIC','OCEAN','SPORT','TRUCK','CANDLE','SCHOOL','DOCTOR','FARMER','PRINCE','TEMPLE','BOTTLE','ORANGE','PURPLE','MIRROR','ROCKET','ISLAND','JUNGLE','MONKEY','BUTTER','COTTON','VALLEY']
def word_pair(n_min=4):
    a, b = R.sample([w for w in WORDS if len(w) >= n_min], 2); return a, b
def mutate(s, used):
    for _ in range(50):
        i = R.randrange(len(s)); d = R.choice([-1, 1])
        if s[i].isalpha(): t = s[:i] + sh(s[i], d) + s[i+1:]
        else: continue
        if t not in used: return t
    return None
def build(q, ans, wrongs, expl):
    opts = [ans]; seen = {ans}
    for w in wrongs:
        if w and w not in seen: opts.append(w); seen.add(w)
    return q, opts, expl
def t_shift():
    k = R.choice([1, 2, 3, -1, -2]); a, b = word_pair()
    enc = lambda w: ''.join(sh(c, k) for c in w); ans = enc(b)
    wr = [''.join(sh(c, k + (1 if k > 0 else -1)) for c in b), enc(b)[::-1], mutate(ans, {ans}), ''.join(sh(c, -k) for c in b), mutate(ans, {ans})]
    d = f"{'+' if k > 0 else '−'}{abs(k)}"
    steps = ', '.join(f"{c}{d}={sh(c,k)}" for c in b)
    return build(f"In a certain code language, '{a}' is written as '{enc(a)}'. How will '{b}' be written in that code?", ans, wr,
                 f"Each letter moves {abs(k)} place{'s' if abs(k)>1 else ''} {'forward' if k>0 else 'back'} in the alphabet ({a[0]}{d}={sh(a[0],k)}, {a[1]}{d}={sh(a[1],k)}, ...). For {b}: {steps}. So {b} is written as {ans}.")
def t_alt():
    a, b = word_pair()
    enc = lambda w: ''.join(sh(c, 1 if i % 2 == 0 else -1) for i, c in enumerate(w)); ans = enc(b)
    wr = [''.join(sh(c, -1 if i % 2 == 0 else 1) for i, c in enumerate(b)), ''.join(sh(c, 1) for c in b), mutate(ans, {ans}), mutate(ans, {ans})]
    steps = ', '.join(f"{c}{'+1' if i%2==0 else '−1'}={sh(c, 1 if i%2==0 else -1)}" for i, c in enumerate(b))
    return build(f"In a certain code, '{a}' is coded as '{enc(a)}'. How is '{b}' coded?", ans, wr,
                 f"Letters in odd places move one step forward and letters in even places move one step back (+1, −1, +1, −1, ...). For {b}: {steps}. Answer: {ans}.")
def t_incr():
    a, b = R.sample([w for w in WORDS if len(w) == 5], 2)
    enc = lambda w: ''.join(sh(c, i + 1) for i, c in enumerate(w)); ans = enc(b)
    wr = [''.join(sh(c, i) for i, c in enumerate(b)), ''.join(sh(c, 1) for c in b), mutate(ans, {ans}), ''.join(sh(c, i + 2) for i, c in enumerate(b))]
    steps = ', '.join(f"{c}+{i+1}={sh(c,i+1)}" for i, c in enumerate(b))
    return build(f"If '{a}' is coded as '{enc(a)}', then how will '{b}' be coded in the same way?", ans, wr,
                 f"The first letter moves 1 place forward, the second 2, the third 3, and so on. For {b}: {steps}. Answer: {ans}.")
def t_rev_shift():
    a, b = word_pair(); k = R.choice([1, 2])
    enc = lambda w: ''.join(sh(c, k) for c in w[::-1]); ans = enc(b)
    wr = [''.join(sh(c, k) for c in b), b[::-1], mutate(ans, {ans}), ''.join(sh(c, -k) for c in b[::-1])]
    return build(f"In a certain code language, '{a}' is written as '{enc(a)}'. How will '{b}' be written in that language?", ans, wr,
                 f"The word is written in reverse order and then each letter moves {k} place{'s' if k>1 else ''} forward. {b} reversed is {b[::-1]}; moving each letter +{k} gives {ans}.")
def t_opp():
    a, b = word_pair()
    enc = lambda w: ''.join(opp(c) for c in w); ans = enc(b)
    wr = [''.join(opp(c) for c in b[::-1]), ''.join(sh(opp(c), 1) for c in b), mutate(ans, {ans}), mutate(ans, {ans})]
    steps = ', '.join(f"{c}→{opp(c)}" for c in b)
    return build(f"In a certain code, '{a}' is written as '{enc(a)}'. How will '{b}' be written in that code?", ans, wr,
                 f"Each letter is replaced by its opposite letter (A↔Z, B↔Y, C↔X, ...): a letter at position n becomes the letter at position 27 − n. For {b}: {steps}. Answer: {ans}.")
def t_sum():
    a, b = R.sample([w for w in WORDS if len(w) <= 5], 2)
    s = lambda w: sum(pos(c) for c in w); ans = str(s(b))
    wr = [str(s(b) + d) for d in (1, -1, 2, -2, 3, 10)]
    R.shuffle(wr)
    return build(f"If '{a}' is coded as {s(a)} (the sum of the alphabet positions of its letters), what is the code for '{b}'?", ans, wr,
                 f"Add the alphabet positions: " + ' + '.join(f"{c}({pos(c)})" for c in b) + f" = {ans}.")
def t_pos():
    a, b = R.sample([w for w in WORDS if len(w) <= 5], 2)
    enc = lambda w: '-'.join(str(pos(c)) for c in w); ans = enc(b)
    wr = ['-'.join(str(pos(c) + 1) for c in b), '-'.join(str(27 - pos(c)) for c in b), '-'.join(str(pos(c)) for c in b[::-1]), '-'.join(str(pos(c) - 1) for c in b)]
    return build(f"In a certain code, '{a}' is written as '{enc(a)}'. How will '{b}' be written in that code?", ans, wr,
                 f"Each letter is written as its position in the alphabet (A=1, B=2, ..., Z=26). For {b}: " + ', '.join(f"{c}={pos(c)}" for c in b) + f". Answer: {ans}.")
def t_rpos():
    a, b = R.sample([w for w in WORDS if len(w) <= 5], 2)
    enc = lambda w: '-'.join(str(27 - pos(c)) for c in w); ans = enc(b)
    wr = ['-'.join(str(pos(c)) for c in b), '-'.join(str(26 - pos(c)) for c in b), '-'.join(str(27 - pos(c)) for c in b[::-1]), '-'.join(str(28 - pos(c)) for c in b)]
    return build(f"In a certain code, '{a}' is written as '{enc(a)}'. How will '{b}' be written in that code?", ans, wr,
                 f"Each letter is written as its position counted from Z (Z=1, Y=2, ..., A=26), i.e. 27 minus its usual position. For {b}: " + ', '.join(f"{c}={27-pos(c)}" for c in b) + f". Answer: {ans}.")
def t_decode():
    k = R.choice([1, 2, 3]); w = R.choice(WORDS); code = ''.join(sh(c, k) for c in w)
    ans = w; wr = [''.join(sh(c, 2*k) for c in w), w[::-1], mutate(w, {w}), ''.join(sh(c, -1) for c in w)]
    return build(f"In a code language every letter is written as the letter {k} place{'s' if k>1 else ''} after it in the alphabet. Which word is written as '{code}'?", ans, wr,
                 f"To decode, move each letter of {code} {k} place{'s' if k>1 else ''} back: " + ', '.join(f"{c}−{k}={sh(c,-k)}" for c in code) + f". The word is {w}.")
TYPES = [(t_shift, 22), (t_alt, 14), (t_incr, 14), (t_rev_shift, 14), (t_opp, 14), (t_sum, 12), (t_pos, 10), (t_rpos, 10), (t_decode, 10)]
out, seenq = [], set()
for fn, n in TYPES:
    made = 0
    while made < n:
        q, opts, ex = fn()
        if q in seenq or len(opts) < 4: continue
        opts = opts[:4]; seenq.add(q)
        out.append({'question': q, 'options': opts, 'answer_index': 0, 'explanation': ex, 'difficulty': 'medium', 'source': 'mindgains-verified-generator-2026-12-25'})
        made += 1
R.shuffle(out)
for i, q in enumerate(out):  # balanced answer positions
    a = q['options'][0]; rest = q['options'][1:]; R.shuffle(rest); t = i % 4
    q['options'] = rest[:t] + [a] + rest[t:]; q['answer_index'] = t
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
