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
    obvious they would not need the lesson. The review grade names Again, Hard, Good and Easy are labels, not this word.

## Socratic questions

The school teaches by questioning, so questions are the main instrument of the voice. They are not
the rhetorical questions banned below. The difference:

- A **rhetorical question** asks nothing. The writer answers it in the next sentence, and the reader
  never had to think. ("So why does this matter? Because…") Banned.
- A **Socratic question** asks the learner to commit to an answer before reading on, and the text
  that follows depends on what a learner would have answered. Required.

Rules for Socratic questions:

1. **Answerable from what the learner already knows.** If they cannot reason to it, it is a quiz on
   unseen material, not a Socratic question. Give them the setup, the numbers, the code.
2. **One step at a time.** Each question makes the next one necessary. Five small questions that
   lead somewhere beat one big question that stalls.
3. **Concrete.** "If you double every logit, does the softmax output get sharper, flatter, or stay
   the same?" not "What do you think temperature does?"
4. **Wrong answers get a question, not a correction.** "If that were true, what would a logit of 0
   for every token give you?" lets the learner find the flaw. Corrections come after.
5. **Predict before you see.** Before a lab, a plot or a result, ask what will happen. The reveal
   then confirms or surprises, and a surprise is remembered.
6. **Then state it plainly.** After the questions, give the clean explanation. The questions earn
   it; they do not replace it.

Example sequence (attention):

> Before reading on: a model reads "The trophy did not fit in the suitcase because **it** was too
> big." To predict the next word it needs to know what "it" refers to. An RNN has carried the
> sentence in one 512-number vector. Which earlier word does that vector store most precisely?
>
> *Most learners say "trophy". Follow-up for them: the vector is overwritten a little at every
> step. After "suitcase because it was too", which word has been overwritten the fewest times?*
>
> Now suppose "it" could look back at every earlier word directly and score how relevant each is.
> What two things would each word need to provide: one to be scored, one to be retrieved?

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
