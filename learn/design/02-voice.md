# Voice

The reader is smart, busy and here to get good. Write the way a strong engineer explains something
to a colleague they respect: exact, concrete, no performance.

## Rules

1. **Start with the thing.** The first sentence of a lesson states the idea or the problem it solves.
   No "In this lesson we will explore". No scene-setting.
2. **Show the failure before the fix.** Every technique exists because something broke without it.
   Name what broke, with a number if there is one.
3. **Concrete over general.** A worked example with real numbers beats a paragraph of description.
   "A 7B model in fp16 needs 14 GB for weights alone" beats "large models need a lot of memory".
4. **Intuition, then equation, then numbers.** State what the equation says in words, write it, then
   plug in values the reader can check.
5. **Define a term once, where it is first needed.** Then use it consistently. No synonyms for variety.
6. **Cite what you claim.** A claim about a paper names the paper: authors, year, and arXiv id or
   venue. Cite only papers you are certain exist with the details you give. If unsure, leave it out.
7. **Say what is uncertain.** When the field does not know, say so plainly. Do not invent consensus.
8. **Short is a feature.** Cut any sentence the reader would not miss.
9. **Headings say something.** "Why attention divides by √d" not "Scaling". Never "Introduction",
   "Overview", "Conclusion", "Summary".
10. **Respect the reader.** Never "simply", "just", "easy", "obviously", "of course". If it were
    obvious they would not need the lesson.

## Banned

The lint rejects these in content. They are the fingerprints of filler.

- Words: delve, tapestry, landscape (figurative), realm, embark, journey (for learning), unlock,
  unleash, harness, leverage (verb), empower, elevate, seamless, cutting-edge, game-changer,
  revolutionize, paradigm shift, robust (unless the technical sense), crucial, pivotal, vital,
  myriad, plethora, intricate, meticulous, navigate (figurative), foster, holistic, synergy,
  supercharge, demystify, deep dive, dive in, buckle up, magic (for anything explainable).
- Openers: "In today's…", "In the world of…", "Have you ever wondered…", "Imagine…",
  "Let's explore", "Let's dive", "In this lesson, we will", "It's no secret".
- Constructions: "It's important to note that", "It's worth noting", "Not just X, but Y",
  "X isn't just Y — it's Z", "Whether you're X or Y", "In conclusion", "At the end of the day",
  "The key takeaway", "This is where X comes in".
- Reflex triads: lists of three adjectives or three parallel clauses written for rhythm, not content.
- Exclamation marks. Emoji. Rhetorical questions as transitions.
- Summaries that repeat the lesson. The practice items are the summary.

## Examples

Bad:
> In this lesson, we'll dive into attention, a game-changing mechanism that revolutionized NLP.
> Attention is crucial for understanding modern LLMs.

Good:
> An RNN reading a 2,000-token document has to squeeze everything it has seen into one fixed-size
> vector before it reaches the question at the end. Attention removes that bottleneck: every token
> can look up every earlier token directly, at a cost that grows with the square of the length.

Bad:
> It's important to note that the learning rate is a vital hyperparameter that can make or break
> your training.

Good:
> Set the learning rate to 1.0 on this surface and the loss goes to infinity in four steps. Set it to
> 0.001 and you are still descending after 10,000. The lab below lets you find the edge.

Bad heading: `## Overview of Gradient Descent`
Good heading: `## Why the steepest direction is not the fastest route`

## Interface copy

- Buttons say what happens: "Start review (12 cards)", not "Let's go".
- Empty states tell the learner what to do next, in one line.
- Errors say what went wrong and what to do about it.
- No marketing voice anywhere, including the landing page. Proof beats adjectives: show a lab,
  a real question, the map.
