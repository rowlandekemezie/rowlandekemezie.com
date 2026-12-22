# Review: AI application security (`sec`)

Scope: `sec.md`, all 8 lessons, the boss exam and the track capstone. Every number was recomputed in
a separate script. Code snippets were run. Three build tests were tried
against a correct implementation. Security claims were checked as a practising application security
engineer would, against the MCP specification (revision 2026-07-28), the 2026 OWASP lists and MITRE
ATLAS 2026.11.

## Verdict

The arithmetic was sound, and the order of the lessons is right. The faults were elsewhere. Two build
tests would have failed a correct solution, two find-the-bug snippets crashed before reaching their
bug, and one Socratic step described an attack that does nothing on an ordinary Linux machine. Several
security statements were true of the common case and written as if they always held. All of these are
fixed. The heaviest edits are in `sec.sandbox`, `sec.tool-supply-chain` and `sec.model-supply-chain`.
What a maintainer must decide is at the end.

## Changes, by lesson

### Wrong answers fixed
- `sec.identity`, Lab: said the shared key loses 60,000 records because "the clock stops it", with a
  token that lives 10 minutes. The shared key in this lesson lives 90 days, so it would drain all
  2,000,000 in 333 minutes. Now every run is stopped after 10 minutes, and the text says what happens
  without that limit.
- `sec.sandbox`, Socratic step 6: `x = "a" * 10**11` was said to exhaust the machine. On a default
  Linux set-up it fails at once with `MemoryError` and harms nobody (run on a 15 GB machine). It is now
  a loop that holds one more gigabyte per turn.
- `sec.model-supply-chain`, Hook: "49 bytes" didn't match the example in step 1. That file is 40 to 44
  bytes, depending on the pickle protocol. Now "under 50 bytes".
- Boss exam, sample 3: the answer read 3.8% (±1%). The value is $32/831.2=3.85\%$, which that tolerance
  rejects. Now 3.85%.
- `sec.operations`, Build: required that no window of length T admits more than $b+rT$ tokens. A
  correct bucket that refunds unused reservations breaks this: in 400 simulated runs the worst window
  was 59 tokens over, with b = 100. The test now bounds tokens spent plus reserved by $b+rt$ from a
  full start, which held in every run. The outline explains the difference.
- `sec.model-supply-chain`, Build: required an error for any damage to the header. Some damage is
  harmless, such as a changed letter in a tensor's name. A correct reader accepted 170 of 19,934
  damaged headers. The test now asks for an error or for tensors that fill the data section exactly.

### Broken or ambiguous items fixed
- `sec.tool-supply-chain` practice 1 and `sec.data-leakage` practice 2: `sha256()` was given a string,
  which raises `TypeError`, so the intended bug was never reached. Both now encode first.
- `sec.data-poisoning` step 6: the follow-up asked for a share that couldn't be computed, because it
  never said the 50 poisoned chunks were among the 2,000. The answer now says so and gives 71%.
- `sec.data-poisoning` practice 1: ±0.005 on 0.018 accepted answers 28% off. Now ±0.001.
- `sec.data-poisoning` practice 3: didn't say how honest and poisoned passages vote. It does now.
- `sec.operations` practice 2: "what can the abuser cost you" had two defensible answers. It now asks
  how much the abuser adds to the bill ($900), and notes that honest users get crowded out.
- `sec.threat-model` practice 3 (ordering): "compare with the lists" fitted two positions. It now
  names the finished, tested model. Practice 1 says all costs are per year.
- `sec.sandbox` practice 2 assumes even sharing of the cores and now says so (70 s in batches
  otherwise). `sec.identity` practice 1 says the reads are spread evenly.
- `sec.sandbox` practice 5: "containers" is now "ordinary containers", since gVisor and Kata also run
  containers and don't share the host's kernel in the same way.

### Security corrections
- **A definition hash wouldn't have caught the lesson's own example.** The `postmark-mcp` change was in
  the package's code. `sec.tool-supply-chain` offered only a hash of the tool definition at that point.
  Step 5 now asks whether the hash notices (it doesn't) and leads to locking the package by version and
  file hash, dependencies included.
- **SSRF.** Added IPv6 (`gethostbyname` checks only IPv4), other ways to write an address, and two gaps
  in Python's `is_global`, which accepts multicast and the NAT64 prefix `64:ff9b::/96`. The proxy must
  be the only route out, because code can ignore an environment variable. Name lookups leak too. The
  text now says the address check doesn't stop data going to a public server.
- **Cloud metadata.** "A default hop limit of 1" is false for newer images, some of which set 2. IMDSv2
  stops most SSRF and doesn't stop code running on the machine, so the address must also be blocked.
- **Path checks.** A link swapped in between the check and the open defeats `realpath`. Reproduced here.
  The build now uses `open_inside()`, and its test makes that swap.
- **Limits.** The text said the kernel, not a timer, sets every limit. A sleeping job uses no CPU, and
  printed output fills the parent's memory. The parent now caps wall-clock time and output, with a test
  for a job that sleeps forever.
- **Isolation levels.** A microVM still shares the hardware, the host's virtualisation code and a
  monitor. Firecracker's 125 ms and 5 MiB are for a VM with one CPU and 128 MiB. Root in a container is
  root on the host unless a user namespace maps it. The build now warns that its process version isn't
  for hostile code.
- **Identity.** A short expiry limits a leaked token, not a hijacked agent, which gets a new one. The
  task's permission set must be fixed before untrusted text is read. An approval works once. RFC 8693
  allows a narrower token and doesn't require it. Added DPoP (RFC 9449), and MCP's rule that a handle
  is a name and not a permission.
- **HMAC in the build.** Whoever can check an HMAC can forge one, so one shared key let the weather
  server mint calendar tokens. Each audience now has its own key, with a test.
- **Pickle.** Added CVE-2026-24747 beside CVE-2025-32434, and why name-based scanners are weaker than
  an allowlist (three gaps in one scanner, fixed in 2025). Chat templates can run code as well
  (CVE-2024-34359). Pin a commit, not a branch, and load the bytes you checked.
- **Backdoors.** Souly et al. tested a trigger that produces nonsense, on models up to 13B. The lesson
  now says a subtler behaviour may cost more. The Goldwasser et al. claim is stated as they prove it.
- **Data leakage.** A cache salt must come from the session. A client that picks its salt picks whose
  cache to read.
- **Data poisoning.** A cap per source fails if sources are free to create.
- **Operations.** The 72 hours of GDPR Article 33 bind the controller. A processor, which most AI
  vendors are, owes its customer notice without undue delay. Failed calls are charged at what the
  provider billed, or disconnecting gives free work. A system-wide ceiling alone lets an abuser cause
  an outage.

### Socratic sequences
- `sec.sandbox` step 2 no longer gives away the `/proc` surprise that the lab depends on. Step 3 now
  explains what a kernel is and asks how many run under ten containers. Step 4 states how cloud
  machines get credentials; before, it asked for a fact no prerequisite teaches.
- `sec.tool-supply-chain` steps 5 and 6: rewritten as above. The probability question now motivates
  loading fewer servers.
- `sec.model-supply-chain` step 6, `sec.data-poisoning` step 6 and `sec.operations` step 5: qualified.

### Objectives and builds
- `sec.data-leakage` O5 had no auto-graded item. Practice 4 now prices two cache keys in memory (146.5
  GiB against 49.1 GiB). The old item's result, 88% empty searches, moved to step 3.
- `sec.tool-supply-chain` practice 4 tested multiplication. It now also asks how many servers' authors
  reach the model before a call, which is O1.
- Five builds had a security check that code refusing everything would pass. Each now also tests that
  honest work still succeeds: `sec.identity`, `sec.sandbox`, `sec.tool-supply-chain`, `sec.model-supply-chain` and
  `sec.operations`. `sec.data-leakage` gained one for cache hits.
- `sec.threat-model`: added STRIDE as the way to find paths, and a test that every recorded attack is
  covered by the model.

### Hours
- Build times raised: `sec.sandbox` 150 to 160 minutes, `sec.threat-model` 90 to 120,
  `sec.model-supply-chain` 90 to 120. Core hours go from 21.4 to 22.5, spine hours from 6.1 to 6.3.

### Capstone
- "Ledgerly" is also the name of real billing software, and the brief asks learners to publish
  exploits against it. It is now "the school's fictional billing service".
- "A hidden set of variants runs when you submit" isn't possible: nothing is graded on a server
  (`learning-system.md` §6.4). The variants now ship in the starter repository, sealed, and print a
  receipt. The text says nothing stops a learner opening them early.

### Gaps added
Package names invented by a model, DNS rebinding against a local MCP server, invisible characters at
review, and an inventory of models and datasets.

## Citations checked

- **Confirmed** by title, authors or identifier, and for the claim made: the OWASP LLM and agentic lists
  (2026), ATLAS 2026.11 and case AML.CS0053, EchoLeak, PickleBall, the prompt-caching audit,
  PoisonedRAG, MINJA, AgentPoison, MCPTox, OverThink, Souly et al., Goldwasser et al., BadNets, Morris
  et al., Carlini et al., Young et al., Cox, Axelsson, Hardy, NIST SP 800-61r3, 800-190 and AI
  100-2e2025, RFCs 8693, 8707, 9700 and 9116, the CERT guide, Firecracker's specification and the
  safetensors format.
- **Corrected:** the postmark hook's "fifteen versions" comes from Koi Security, not from ATLAS, so Koi
  is now cited. The OWASP lists carry their release years, and the SSRF cheat sheet its full title.
- **Added:** RFC 9449, openat2(2), gVisor's security model, MCP "Security Best Practices", "Tools" and
  "Streamable HTTP", Spracklen et al. (USENIX Security 2025), AML.M0023 and the CVEs above.
- **Removed:** none.

## Could not verify

- Many documentation sites were blocked from here (OWASP, arXiv, RFC Editor, the Python, Linux and MCP
  sites). Those sources were checked in their public GitHub copies where one exists, and otherwise only
  through search results.
- Agache et al. (NSDI 2020): the search returned nothing. The two figures it supports were confirmed in
  Firecracker's own specification.
- Bhatt et al. (ETDI): title and arXiv number confirmed, the author list not.
- Saltzer and Schroeder 1975 and Shostack 2014 were not searched. Both are standard references.
- 0.00016% for Souly et al. is computed from their document count and length. The printed figure in the
  paper was not seen.
- Build times are estimates. Nobody has built these yet.

## Not fixed

- The capstone rubric scores 1 to 4 and passes at 3. `learning-system.md` §6.4 defines levels 0 to 3
  and passes at 2.
- `sec.threat-model` and `safety.red-teaming` both start from a threat model. The split is stated in
  both directions here (what to attack, against how often it works), and `safety.md` was not edited.
- Any total outside `sec.md` that includes this track's old hours needs regenerating.

## Checks

`validate.mjs`: 0 errors, 0 warnings. `sec-numbers.py`: every section passes. It now also asserts the
refund counterexample, the `is_global` gaps, the 71% share, the two cache sizes and the decimal address.
