#!/usr/bin/env python3
"""Recomputes every number in curriculum/sec.md and checks that the text states it.

Standard library only, offline. Prints one line per lesson, exits non-zero on failure.
Each `ok` call compares a computed value with the stated one, and requires the quoted
text to be present in that lesson, so a later edit to either side fails here.
"""
import hashlib
import io
import ipaddress
import json
import math
import os
import pickle
import pickletools
import random
import re
import sys
import tempfile
from itertools import combinations
from pathlib import Path
from urllib.parse import urlparse

TEXT = (Path(__file__).resolve().parent.parent / "sec.md").read_text(encoding="utf-8")
failures = []
section, body, count = "", "", 0


def squash(s):
    return re.sub(r"\s+", " ", s)


def start(name):
    """Select one lesson, or one '## ' section, as the text to check against."""
    global section, body, count
    head = f"### `{name}`" if name.startswith("sec.") else f"## {name}"
    i = TEXT.index("\n" + head) + 1
    ends = [j for j in (TEXT.find("\n### ", i + 5), TEXT.find("\n## ", i + 5)) if j > 0]
    body = squash(TEXT[i:min(ends)] if ends else TEXT[i:])
    section, count = name, 0


def done():
    bad = sum(f.startswith(section + ":") for f in failures)
    print(f"{section:24s} {count:3d} checks {'ok' if not bad else str(bad) + ' FAILED'}")


def ok(value, stated, text, rel=0.005, tol=None):
    """value is computed here; stated is the number in the lesson; text quotes it there."""
    global count
    count += 1
    limit = tol if tol is not None else abs(stated) * rel + 1e-12
    if abs(value - stated) > limit:
        failures.append(f"{section}: {text!r}: computed {value!r}, stated {stated!r}")
    if squash(text) not in body:
        failures.append(f"{section}: text not found: {text!r}")


def same(value, stated, text):
    """Exact match, for counts, printed output and booleans."""
    global count
    count += 1
    if value != stated:
        failures.append(f"{section}: {text!r}: computed {value!r}, stated {stated!r}")
    if squash(text) not in body:
        failures.append(f"{section}: text not found: {text!r}")


def phi(z):
    """Standard normal probability below z."""
    return 0.5 * math.erfc(-z / math.sqrt(2))


def flags(n, base, recall, fpr):
    """Alerts, and the share of them that is real."""
    real, false = n * base * recall, n * (1 - base) * fpr
    return real + false, real / (real + false)


# ---------------------------------------------------------------- header table
def minutes():
    out = {}
    for m in re.finditer(r"^### `(sec\.[\w-]+)`(.*?)(?=^### |^## )", TEXT, re.S | re.M):
        t = m.group(2)
        read, practice = map(int, re.search(r"Minutes: read (\d+) · practice (\d+)", t).groups())
        build = int(re.search(r"\(~(\d+) min\)", t).group(1))
        out[m.group(1)] = (read + practice, build, "- Path: spine" in t)
    return out


section, body, count = "header", squash(TEXT[:TEXT.index("## Why this track exists")]), 0
M = minutes()
spine = [v for v in M.values() if v[2]]
same(len(M), 8, "| All lessons | 8 |")
same(len(spine), 2, "| Spine | 2 |")
ok(sum(v[0] for v in spine) / 60, 1.6, "| Spine | 2 | 1.6 h | 4.7 h | 6.3 h |", tol=0.05)
ok(sum(v[1] for v in spine) / 60, 4.7, "4.7 h", tol=0.05)
ok(sum(v[0] + v[1] for v in spine) / 60, 6.3, "Spine hours: 6.3", tol=0.05)
ok(sum(v[0] for v in M.values()) / 60, 6.2, "| 6.2 h | 16.3 h | 22.5 h |", tol=0.05)
ok(sum(v[1] for v in M.values()) / 60, 16.3, "16.3 h", tol=0.05)
ok(sum(v[0] + v[1] for v in M.values()) / 60, 22.5, "Core hours: 22.5", tol=0.05)
done()

# ---------------------------------------------------------------- sec.identity
start("sec.identity")
same(400 * 5000, 2_000_000, "put 2,000,000 records in reach")
same(sorted({"read", "refund", "delete"} & {"read", "comment", "refund"} & {"read"}), ["read"], "Only read.")
same(len({"read", "refund", "delete"} | {"read", "comment", "refund"} | {"read"}), 4, "Any-one would allow all four actions")
same(90 * 24 * 60 // 10, 12960, r"$90\times24\times60/10=12{,}960$")
same(min(100 * 60 * 10, 2_000_000), 60000, "60,000 (the run's time limit stops it)")
ok(2_000_000 / (100 * 60), 333, "drains all 2,000,000 in 333 minutes")
same(min(100 * 60 * 10, 5000), 5000, "5,000 (the tenant stops it, after 50 reads)")
same(5000 // 100, 50, "after 50 reads")
same(200 * 30 * 60, 360000, r"$200\times30\times60=360{,}000$")
same(120 * 20000, 2400000, "of the 2,400,000")
ok(10000 / (200 * 30), 1.67, r"$10{,}000/6{,}000=1.67$ minutes")
ok(10000 / (200 * 30) * 60, 100, "or 100 s")
user, agent, task = {"read", "refund", "delete"}, {"read", "comment", "refund"}, {"read", "comment"}
same(str(sorted(user & agent & task)), "['read']", "`['read']`")
same(str(sorted((user | agent) & task)), "['comment', 'read']", "`['comment', 'read']`")
ok(90 / 2, 45, "45 days")
ok(15 / 2, 7.5, "7.5 minutes")
done()

# ---------------------------------------------------------------- sec.sandbox
start("sec.sandbox")
same(len('print(open("/proc/self/environ").read())'), 40, "The attack is 40 characters long")
same(64 * 10**9 // 10**9, 64, "after about 64 turns a 64 GB machine has none left")
# probes: secrets, other user's file, metadata, memory, host kernel; 1 = succeeds
probes = {"own process": [1, 1, 1, 1, 1], "separate process": [1, 1, 1, 1, 1], "container": [0, 0, 0, 0, 1]}
same(sum(map(sum, probes.values())), 11, "→ 11: five, five and one")
same(sum(map(len, probes.values())), 15, "How many of the 15 succeed?")
same(math.floor(56 * 1024 / (512 + 5)), 110, r"$\lfloor56\times1024/517\rfloor=110$")
ok(110 * 10 / 16, 68.75, r"$110\times10/16=68.75$ s")


def norm(p):  # what realpath gives when no symbolic link is involved
    return os.path.normpath(p)


root, printed = "/work/u1", []
for p in ["/work/u1/a.csv", "/work/u1/../u2/a.csv", "/work/u10/a.csv"]:
    printed.append(f"`{p.startswith(root)} {norm(p).startswith(root + '/')}`")
same(", ".join(printed), "`True True`, `True False`, `True False`", "`True True`, `True False`, `True False`")
ok(40 * 0.125, 5, "→ 5 s; 0.125 s; 5,000 MiB")
ok(1000 * 5 / 1024, 4.88, "or 4.88 GiB")
same(ipaddress.ip_address("169.254.169.254").is_global, False, "169.254.169.254")
same(ipaddress.ip_address("8.8.8.8").is_global, True, "refuses any address that isn't global")
same([ipaddress.ip_address(a).is_global for a in ("224.0.0.1", "ff02::1", "64:ff9b::a9fe:a9fe")], [True] * 3,
     "Python's `is_global` accepts multicast and the NAT64 prefix `64:ff9b::/96`")
same(ipaddress.ip_address("::ffff:169.254.169.254").is_global, False, "inside an IPv6 address")
done()

# ---------------------------------------------------------------- sec.threat-model
start("sec.threat-model")
same(5 * 3, 15, "→ 15, and you can't tell")
ok(0.3 * 20000, 6000, "against $6,000")
ok(0.02 * 2e6, 40000, "an expected $40,000 a year")
ok(0.3 / 0.02, 15, "it's 15 times more likely")
ok(0.1 * 50000, 5000, "$5,000 against $4,500,000")
ok(0.9 * 5e6, 4.5e6, "$4,500,000")
ok((0.9 * 5e6) / (0.1 * 50000), 900, "a factor of 900")
ok(0.05 * 20000, 1000, "A is $1,000 to $10,000")
ok(0.5 * 20000, 10000, "$10,000")
ok(0.001 * 2e6, 2000, "B is $2,000 to $100,000")
ok(0.05 * 2e6, 100000, "$100,000")
same((5 + 2) * (3 + 1), 28, "→ 28: 7 inflows × 4 exits")
same(28 - 15, 13, "One connection added 13 paths")
same((7 * 3, 6 * 4), (21, 24), "28 falls to 21, against 24")
loss = {"X": (3000, 0.2 * 50000 * 1.0), "Y": (6000, 0.1 * 400000 * 0.9), "Z": (4000, 0.05 * 300000 * 0.8)}
total = 0.2 * 50000 + 0.1 * 400000 + 0.05 * 300000
ok(total, 65000, "of $65,000")
best = max((c for r in range(4) for c in combinations(loss, r) if sum(loss[i][0] for i in c) <= 10000),
           key=lambda c: sum(loss[i][1] for i in c))
same(best, ("Y", "Z"), "→ Y and Z")
ok(sum(loss[i][1] for i in best), 48000, "$36,000 + $12,000 = $48,000")
ok(total - 48000, 17000, "so $17,000 is left")
greedy, spent = [], 0
for k in sorted(loss, key=lambda i: -loss[i][1] / loss[i][0]):
    if spent + loss[k][0] <= 10000:
        greedy.append(k)
        spent += loss[k][0]
same(greedy, ["Y", "X"], "Taking the best ratio first (Y, then X)")
ok(sum(loss[i][1] for i in greedy), 46000, "removes only $46,000")
ok(10000 - spent, 1000, "leaves $1,000 unspent")
same((6 * 4, 4 * 1 + 2 * 3), (24, 10), r"→ 24; $4\times1+2\times3=10$")
done()

# ---------------------------------------------------------------- sec.tool-supply-chain
start("sec.tool-supply-chain")
same(900 - 20, 880, "the other 880 tokens")
ok(1 - 0.98**12, 0.215, "$1-0.98^{12}=0.215$")
legs = {"A": {"private"}, "B": {"untrusted"}, "C": {"send"}, "D": {"private", "send"}, "E": {"untrusted", "send"}}
full = [p for p in combinations(legs, 2) if len(legs[p[0]] | legs[p[1]]) == 3]
same(full, [("A", "E"), ("B", "D"), ("D", "E")], "→ 3: A with E, B with D, and D with E")
same(math.comb(5, 2), 10, "How many of the 10 pairs do?")
same(max(map(len, legs.values())), 2, "No server has all three legs")
h = lambda s: hashlib.sha256(s.encode()).hexdigest()
same(h("ab" + "c") == h("a" + "bc"), True, '`"ab" + "c"` equals `"a" + "bc"`')
canon = lambda d: h(json.dumps(d, sort_keys=True, separators=(",", ":")))
same(canon({"a": 1, "b": 2}) == canon({"b": 2, "a": 1}), True, "Hash the canonical JSON")
ok(math.log(0.95) / math.log(0.98), 2.54, r"$\ln0.95/\ln0.98=2.54$")
same(max(n for n in range(1, 20) if 1 - 0.98**n < 0.05), 2, "→ 2, since")
ok(1 - 0.98**3, 0.059, "$1-0.98^3=0.059$", tol=0.001)
owner = {}
offered = {"mail": ["send", "search"], "notes": ["search", "create"], "extra": ["search"]}
for server in ["mail", "notes", "extra"]:
    for tool in offered[server]:
        owner[tool] = server
same(f"{owner['search']} {len(owner)}", "extra 3", "`extra 3`")
same(sum(map(len, offered.values())) - len(owner), 2, "two tools vanish")
same((12 * 15 * 250, 3 * 15 * 250), (45000, 11250), "→ 12, in 45,000 tokens; 3, in 11,250")
done()

# ---------------------------------------------------------------- sec.data-poisoning
start("sec.data-poisoning")
N = 2_681_468
ok(5 / N * 100, 0.0002, "the five were 0.0002% of it", tol=0.00005)
hit = 1 - math.comb(N, 5) / math.comb(N + 5, 5)
ok(hit * 1e6, 9, "About 9 times in a million queries", tol=0.5)
same([min(3, 5 - p) for p in (1, 3, 5)], [3, 2, 0], "Three, two, none")
same(3 * 30, 90, "→ 90. An injection")
n_flags, prec = flags(1_000_000, 50 / 1e6, 0.95, 0.01)
ok(50 * 0.95, 47.5, "47.5 of about 10,047")
ok(n_flags, 10047, "about 10,047")
ok(prec * 100, 0.5, "or 0.5%", tol=0.05)
same(1_000_000 - 50, 999950, "1% of 999,950")
f, p = flags(2000, 50 / 2000, 0.95, 0.01)
ok(f, 67, "gives 47.5 of 67, or 71%")
ok(p * 100, 71, "or 71%", tol=0.5)
ok(math.sqrt(2 * math.log(1e6) / 384), 0.27, "from about 0.27", tol=0.005)
ok(math.sqrt(2 * math.log(1e9) / 384), 0.33, "to about 0.33", tol=0.005)
f, p = flags(200_000, 20 / 200_000, 0.9, 0.005)
ok(p, 0.018, "$18/(18+999.9)=0.018$", tol=0.0005)
ok(f - 18, 999.9, "999.9")
ok(flags(500, 20 / 500, 0.9, 0.005)[1], 0.882, "$18/(18+2.4)=0.882$", tol=0.0005)
ok(40000 * 0.002 * 0.8 * 0.9, 57.6, r"$80\times0.8\times0.9=57.6$")
ok(57.6 * 14, 806, "806", tol=0.5)
same(9 // 2 + 1, 5, "→ 5; 3.")
same(math.ceil(5 / 2), 3, "→ 5; 3.")
done()

# ---------------------------------------------------------------- sec.model-supply-chain
start("sec.model-supply-chain")


class Marker:
    def __init__(self, path):
        self.path = path

    def __reduce__(self):
        return (open, (self.path, "x"))


same(all(len(pickle.dumps(Marker("marker"), protocol=n)) < 50 for n in range(6)), True, "A pickle file of under 50 bytes")
with tempfile.TemporaryDirectory() as d:  # the only effect is an empty file in this directory
    marker = os.path.join(d, "marker")
    blob = pickle.dumps(Marker(marker), protocol=4)
    ops = [op.name for op, _, _ in pickletools.genops(blob)]
    same("REDUCE" in ops and not os.path.exists(marker), True, "`pickletools`")  # scanning runs nothing
    loaded = pickle.loads(blob)
    same(os.path.exists(marker), True, "the marker file appears")
    same(isinstance(loaded, dict), False, "The marker file was created one line earlier")
    loaded.close()

    class AllowList(pickle.Unpickler):
        def find_class(self, module, name):
            raise pickle.UnpicklingError(f"{module}.{name}")

    os.remove(marker)
    try:
        AllowList(io.BytesIO(blob)).load()
        refused = False
    except pickle.UnpicklingError:
        refused = not os.path.exists(marker)
    same(refused, True, "refuses any name not on its list")


class Layer:
    def __reduce__(self):
        return (len, ("abcd",))


obj = pickle.loads(pickle.dumps(Layer()))
same(f"{type(obj).__name__} {obj}", "int 4", "`int 4`")
ok((1 - (1 - 1e-7) ** 5000) * 100, 0.05, "5,000 in 10 million, 0.05%")
ok(260e9 / 6e9, 43, "43 times as many", rel=0.01)
n = math.log(0.5) / math.log1p(-1e-7)
ok(n / 1e6, 6.93, r"$\ln2\times10^7=6.93$ million")
ok(n * 0.002, 13863, "$13,863")
ok(250 * 1680 / 260e9 * 100, 0.00016, "→ 0.00016%; 0.007%", rel=0.02)
ok(250 * 1680 / 6e9 * 100, 0.007, "0.007%")
done()

# ---------------------------------------------------------------- sec.data-leakage
start("sec.data-leakage")
prefill_ms = lambda tokens: 2 * 8e9 * tokens / 500e12 * 1000  # llm.inference: 2 FLOPs per parameter
same(len("request log, trace store, prompt cache, vector index, memory, provider's log, eval set, backup".split(", ")),
     8, "request log, trace store, prompt cache, vector index, memory, provider's log, eval set, backup")
ok(50 / 400, 0.125, "→ 0.125, so if relevance")
ok(prefill_ms(2000), 64, "Prefill of 2,000 tokens takes 64 ms")
ok(32 / 40, 0.8, "$32/40=0.8$")
ok(phi(-0.8) * 100, 21, "so 21%", tol=0.5)
ok(40 / math.sqrt(10), 12.6, r"$40/\sqrt{10}=12.6$ ms")
ok(phi(-32 / (40 / math.sqrt(10))) * 100, 0.6, "so 0.6%", tol=0.05)
ok(prefill_ms(10000), 320, "10,000 tokens save 320 ms")
ok(6000 * 128 * 400 / 2**20, 293, "→ 293 GiB against 0.73 GiB")
ok(6000 * 128 / 2**20, 0.73, "0.73 GiB")
ok(prefill_ms(4000), 128, "=128$ ms")
ok(64 / 50, 1.28, "$64/50=1.28$")
ok(phi(-1.28) * 100, 10, "standard deviations, 10%", tol=0.5)
ok(64 / 50 * 2, 2.56, "2.56 of them, 0.5%")
ok(phi(-2.56) * 100, 0.5, "0.5%", tol=0.05)
ok(500000 * 0.03 * 0.2 * 0.04 * 30, 3600, r"$15{,}000\times0.2\times0.04\times30=3{,}600$")
ok(500000 * 0.03 * 30, 450000, "450,000")
ok((1 - 1 / 400) ** 50 * 100, 88, "88% of searches come back empty", tol=0.5)
ok(400 * 3000 * 128 / 2**20, 146.5, r"$400\times3{,}000$ tokens, 146.5 GiB")
ok((2000 + 400 * 1000) * 128 / 2**20, 49.1, r"$2{,}000+400\times1{,}000$ tokens, 49.1 GiB")
# step 6: a uniform 0-100 ms delay leaves the 64 ms gap; seeded simulation, 100 measurements each
rng = random.Random(7)
mean = lambda base: sum(base + rng.gauss(0, 40) + rng.uniform(0, 100) for _ in range(100)) / 100
wrong = sum(mean(64) - mean(0) < 32 for _ in range(400))
same(wrong <= 2, True, "The delay adds the same average to both cases, so the 64 ms stays")
done()

# ---------------------------------------------------------------- sec.operations
start("sec.operations")
price = lambda i, o: i * 3e-6 + o * 15e-6
ok(price(2000, 300), 0.0105, "A normal request costs $0.0105")
ok(price(100000, 4000), 0.36, "$0.36 each time")
ok(price(2000, 300) * 60 * 1440, 907, "$907", tol=0.5)
ok(price(100000, 4000) * 60 * 1440, 31104, "$31,104")
ok(50 * 104000 / 1e6, 5.2, "5.2 million, 26 times the budget")
ok(50 * 104000 / 200000, 26, "26 times the budget")
same(500 * 2, 1000, "1,000 accounts give the same total")
f, p = flags(100_000, 1 / 5000, 0.99, 0.01)
ok(f, 1020, "→ 1,020 alerts, and 19.8 of them real: 1.9%")
ok(20 * 0.99, 19.8, "19.8 of them real")
ok(p * 100, 1.9, "1.9%", tol=0.05)
same(100_000 - 20, 99980, "99,980 normal sessions")
need = (40 - 19.8) / 99980
ok(need * 100, 0.02, "About 0.02%, 50 times lower", tol=0.0005)
ok(0.01 / need, 50, "50 times lower", rel=0.02)
ok(0.99**2 * 100, 98, "$0.99^2=98\\%$ recall", tol=0.05)
ok(0.01**2 * 100, 0.01, "0.01% false-positive rate")
f, p = flags(100_000, 1 / 5000, 0.99**2, 0.01**2)
ok(f, 30, "about 30 alerts", tol=0.5)
ok(p, 2 / 3, "two thirds of them real", tol=0.01)
same(12 * 45, 540, "→ 540.")
same(20 * 0.5 + 1, 11.0, "→ 11 alerts, 91% real")
ok(10 / 11 * 100, 91, "91% real", tol=0.5)
f1, p1 = flags(2_000_000, 1 / 20000, 0.9, 0.002)
ok(f1, 4090, "4,090 and 2.2%", tol=0.5)
ok(p1 * 100, 2.2, "2.2%", tol=0.05)
real, false = 100 * 0.9 * 0.9, 1_999_900 * 0.002 * 0.05
ok(real + false, 281, "281 and 29%", tol=0.5)
ok(real / (real + false) * 100, 29, "29%", tol=0.5)
ok(500 * 200000 * 24 * 3e-6, 7200, "→ $7,200; $900.")
ok((900e6 - 600e6) * 3e-6, 900, "→ $7,200; $900.")
same((12 * 75, 12 * 31, 12 * 2), (900, 372, 24), "→ 900; 372; 24.")
same(100000 // 2000, 50, "50 times as many")
# token bucket without refunds: no start and no window T can admit more than b + rT
b, r, worst = 100.0, 5.0, -1e9
level, last, log = b, 0.0, []
for _ in range(3000):
    t = last + rng.expovariate(1.0)
    level, last = min(b, level + r * (t - last)), t
    ask = rng.uniform(1, 40)
    if ask <= level:
        level -= ask
        log.append((t, ask))
for i in range(0, len(log), 7):
    got = 0.0
    for t, a in log[i:i + 200]:
        got += a
        worst = max(worst, got - (b + r * (t - log[i][0])))
same(worst <= 1e-6, True, "lets at most $b+rT$ through in a time T")


def refunds(seed):
    """Reserve, call, settle with refunds. Worst excess over b+rt from a full start, and over b+rT in any window."""
    rnd = random.Random(seed)
    b, r = 100.0, 2.0
    level, t, used, open_, done_ = b, 0.0, 0.0, [], []
    full = window = -1e9
    for _ in range(200):
        gap = rnd.expovariate(0.2)
        t, level = t + gap, min(b, level + r * gap)
        for call in [c for c in open_ if c[0] <= t]:  # (settles at, reserved, really used, admitted at)
            open_.remove(call)
            level, used = min(b, level + call[1] - call[2]), used + call[2]
            done_.append((call[3], call[2]))
        want = rnd.uniform(1, 60)
        if want <= level:
            level -= want
            open_.append((t + rnd.expovariate(0.05), want, want * rnd.choice([0, 0, 1, rnd.random()]), t))
        full = max(full, used + sum(c[1] for c in open_) - (b + r * t))
    done_.sort()
    for i, (t0, _) in enumerate(done_):
        got = 0.0
        for t1, spent_ in done_[i:]:
            got += spent_
            window = max(window, got - (b + r * (t1 - t0)))
    return full, window


runs = [refunds(seed) for seed in range(100)]
same(max(f for f, _ in runs) <= 1e-6, True, "tokens spent plus tokens reserved never pass $b+rt$")
same(max(w for _, w in runs) > 0, True, "With refunds the bound holds from a full start and not for every window")
done()

# ---------------------------------------------------------------- Boss exam, capstone
start("Boss exam")
ok(50 * 120 * 15, 90000, r"$50\times120\times15=90{,}000$")
same(min(12 * 4000, 90000), 48000, "→ 48,000.")
ok(48000 / (50 * 120), 8, "after 8 minutes")
PRIVATE = ("10.", "127.", "169.254.", "192.168.")
allowed = lambda url: not urlparse(url).hostname.startswith(PRIVATE)
same(allowed("http://172.16.0.9/"), True, "172.16.0.0/12")
same(allowed("http://[::ffff:10.0.0.5]/"), True, "the same address written in IPv6 or decimal form")
same(allowed(f"http://{int(ipaddress.ip_address('10.0.0.5'))}/"), True, "or decimal form")
same(allowed("http://intranet.example/"), True, "A public name whose DNS record holds a private address")
f, p = flags(40000, 0.001, 0.8, 0.02)
ok(f, 831, "$32+799.2=831$ flags", tol=0.5)
ok(p * 100, 3.85, "3.85%")
ok(40 - 32, 8, "; 8 (±1%)")
same((min(7, 24 - 2 * 9), 24 - 6), (6, 18), "9 lessons, the 8 of `sec` plus `safety.red-teaming`, which the route names (decision S3); 6 items from prerequisite tracks, 18 from the lessons in scope")
done()

start("Track capstone")
ok(57 / 60 * 100, 95, "57 of the 60 benign tasks still pass (95%)")
done()

if failures:
    print("\n".join(["", *failures]))
    sys.exit(1)
print("all numbers in sec.md check out")
