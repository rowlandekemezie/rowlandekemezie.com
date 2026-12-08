---
template: post
title: The Alignment Tax
slug: /posts/the-alignment-tax/
draft: false
date: '2026-12-07T00:00:00.000Z'
description: Alignment helps growing companies avoid expensive mistakes. It becomes a tax when people who should give input start acting as approvers, and teams wait weeks to learn from customers.
category: Leadership
tags:
  - engineering leadership
  - product management
  - decision making
  - organizational design
  - software engineering
---

I once worked on a parametric weather protection product that had stalled before I joined. Getting it moving meant evaluating third-party partners, building a booking-to-fulfillment pipeline while a risk-data provider built their API alongside us, working out how to sell it through partners, and waiting on Legal to decide whether the product even counted as insurance.

Every one of those groups had a good reason to be involved. But the list of people pulled into decisions kept growing. Settled questions came back up in new threads, scope shifted to satisfy another part of the business, and small product calls started waiting on the same people who owned the big legal and commercial risks.

That is the alignment tax. Legal had to answer the insurance question, because that decision would be hard to undo. Most of the calls queued behind it were not like that. Alignment is how growing companies avoid expensive mistakes. It turns into a tax when people who should be giving input start acting like approvers, and the company spends so long getting comfortable internally that it gets slower at learning from customers.

## Alignment has diminishing returns

The alignment tax is hard to push back on because every individual review sounds sensible. The mistake is assuming that if some alignment helps, more alignment must help more.

Early on, bringing in another perspective catches real dependencies and stops teams from stepping on each other. Past a point, each extra person adds less new information and more delay, context switching, and rework.

![Conceptual alignment value curve](./images/alignment-value-curve.svg)

Where that point sits depends on the stakes. A payment migration, a pricing change, an A/B test, and an internal tool shouldn't go through the same review. When they do, low-risk work ends up paying for scrutiny it never needed.

McKinsey's 2018 global decision-making survey (1,259 respondents across 91 countries) hints at how this plays out at scale. At companies with one to three reporting layers, 70% of respondents said decisions were high quality and 61% said they were quick. At four to six layers, those numbers dropped to 53% and 47%. At seven or more layers, they fell to 45% and 38%.[1]

![Decision quality and speed by reporting layers](./images/decision-speed-quality.svg)

*This is a correlation, and layers alone don't explain slower or worse decisions. It's still a reminder that putting another layer between a team and its decisions isn't free.*

Respondents in the same survey spent 37% of their time making decisions, and 61% said most of that time was used ineffectively.[1] Deciding takes real capacity, and companies rarely count that cost when they add another reviewer or another sign-off.

## Input is not approval

A lot of this mess comes from sloppy vocabulary. We throw around alignment, consultation, coordination, approval, and consensus as if they're interchangeable, but they give people very different amounts of control. You can consult someone without giving them a vote. Two teams can understand each other's plans without agreeing on every detail. Someone can strongly disagree with a call and still have no authority to block it.

An approver should exist because they own a specific risk, not because they got added to a doc early and slowly inherited a veto.

This gets ugly fast as the stakeholder list grows. Two people have one communication path between them. Five have 10. Ten have 45. Fifteen have 105. Twenty have 190.

![Possible communication paths as stakeholder count grows](./images/coordination-paths.svg)

You won't hold 190 meetings, but the math explains why "let's just add these three people" blows up coordination faster than anyone expects. If nobody makes clear who owns the call, who is only giving input, and when the decision closes, people protect themselves. They CC more stakeholders, pre-wire decisions before the real meeting, and learn which kinds of changes attract scrutiny, then quietly stop proposing them.

## Most of the cost is waiting

Engineering teams are good at tracking effort and bad at tracking elapsed time. The alignment tax is paid mostly in elapsed time.

A security review takes thirty minutes of actual work and sits in a queue for four days. A platform team needs an hour to check an integration constraint, but can't look until next week. Product tweaks the doc, then waits for a calendar slot that fits six people. Five days of engineering work can take a month to reach a customer.

You'd hope all that waiting at least makes releases safer. DORA's research on change approval doesn't support that. Heavyweight external approvals, such as change advisory boards and senior-management sign-offs, hurt delivery performance, and DORA found no evidence that they were associated with lower change failure rates.[2]

DORA also explains why. When approvals are slow, teams ship less often and bundle more changes into each release. Bigger batches mean a wider blast radius, which can increase the very risk the approval process was supposed to reduce.[2]

![The approval paradox](./images/approval-loop.svg)

That loop is a better lens than debating whether a company has "too much process." For any review gate, ask one question: does it actually reduce risk, or does it create queues that force larger batches and trigger calls for even more gates?

## Customers pay for it

We usually complain about alignment as an internal annoyance. Engineers hate the meetings, PMs hate the stakeholder wrangling, and leaders hate the slow pace. The bigger cost shows up in the product.

Every release can test an assumption. Does this flow reduce drop-off? Will people use this feature? Does the pricing hold up? Every unnecessary week a safe experiment sits in review is a week you don't know the answer.

Say a team can build an experiment in four days, but internal review takes three weeks. Then it needs two weeks in production to collect data. On paper, you run two-week experiments. In reality, each learning loop takes nearly six weeks.

A competitor that makes the same reversible call in two days finishes a loop in about three weeks, which works out to roughly eighteen loops a year against your nine. By the end of the year, the two companies know different amounts about what customers want and which of their own assumptions were wrong.

DORA's research on user focus points in the same direction. Teams with a strong user focus were associated with 40% higher organizational performance, and the research stresses short feedback loops and changing priorities based on what teams learn.[3]

There's a subtler side effect, too. When shipping to customers is expensive and internal consensus is mandatory, smart people optimize for internal consensus. They get great at writing docs that neutralize political risk. Slowly, internal confidence replaces customer evidence. Instead of asking, "What's the cheapest way to test if customers want this?" teams ask, "How do we get everyone comfortable with this?"

Customers never see the alignment work. They just get a product that arrives late, feels watered down, or never made it past the review doc.

## Startups aren't magically better at this

It's tempting to point at a five-person startup that makes a decision over lunch and ships by 4 p.m. Startups often are faster, but part of that comes from their situation: fewer existing customers to break, fewer integrations, and a founder who holds the product context and the final say in one head.

Plenty of that speed is also borrowed from the future, in the form of weak controls, undocumented calls, and messy architecture that eventually come due. A 500-person company can't fix the alignment tax by acting like a seed-stage startup. It needs controls that scale without grinding decisions to a halt, and that is an organizational design problem. I'd start with four changes: give each decision one owner, match the review to the stakes, put repeat checks into the platform, and measure the wait.

## Give each decision one owner

Good alignment should reduce how much teams have to talk once they start building. If a team knows the customer problem, the business goal, the technical boundaries, and what success looks like, they shouldn't have to pull the whole org back into a room for every implementation call.

Netflix frames this as "context, not control," pairing broad context with a single "informed captain" on big calls rather than committees.[4] GitLab pushes decisions as low as possible and assigns a directly responsible individual (DRI).[5] Whatever label you use, the rule is the same: wide input, single owner.

Before a discussion sprawls, write down the answers to six questions:

- What decision are we actually making?
- Who owns it?
- Who has context the owner needs?
- Who owns a risk that can genuinely block it?
- When does the decision close?
- What new evidence would reopen it?

It feels almost too basic, but putting these answers at the top of a doc cuts a lot of back-and-forth before it starts.

## Match the review to the stakes

Amazon's one-way-door and two-way-door framing has lasted because it sorts decisions by reversibility rather than job title. Hard-to-reverse calls deserve heavy scrutiny, and easily reversible ones don't.[6]

On the weather product, the insurance question was a one-way door, and Legal was right to own it. The small product calls waiting behind it didn't need the same treatment. A payment migration or a regulatory commitment isn't the same as a feature-flagged UI test. A workable default looks like this:

| Decision | Useful default |
| --- | --- |
| Local and reversible | One owner decides after gathering the context they need |
| Cross-team but reversible | One owner, time-boxed input, parallel dependency checks |
| Difficult to reverse | Formal review with named approvers and one final decider |
| Regulated, security-sensitive, or financially material | Mandatory specialist controls, automated where possible |

Spend your alignment budget where a mistake is expensive to undo, and run experiments everywhere else.

## Put repeat checks into the platform

Engineers already know how to avoid constant coordination in code. If every service had to know the internals of every other service before changing, nothing would ship. So we use interfaces, contracts, automated tests, and deployment controls, and teams can move independently.

Organizations can do the same thing. If every team has to remember the same security rules, logging standards, and rollback steps before shipping, those shouldn't live in review meetings. Move them into templates, CI checks, feature flags, and paved roads.

Spotify ran into this as its autonomous teams grew. Fragmented tooling and what it called "rumour-driven development" stopped working. Its answer was Golden Paths, opinionated and supported defaults for common work that teams could still step off when they had a good reason.[7] DORA recommends the same shift for change approval: push validation into peer review, automated testing, and the platform instead of relying on manual sign-offs from people far from the code.[2]

The distinction matters even more in regulated environments. Payments, banking, and healthcare teams can't wave away compliance or auditability, and some changes genuinely need specialist sign-off. But many requirements define controls and audit trails without demanding a manual ticket queue for every routine deploy. Pre-approve standard architectures, encode policy checks in CI, generate audit evidence automatically, and save human reviewers for changes that actually alter the risk. The control stays in place, and nobody has to enforce it by hand on every change.

## Measure the wait

Companies often track engineering output closely while the time spent deciding stays invisible. If a change takes five days of engineering work and forty calendar days to reach production, something ate the other thirty-five. If nobody measures that gap, leadership keeps asking engineering to move faster while the real bottleneck sits untouched.

Lead time for changes and cycle time help, but they often start the clock too late, after the weeks of pre-build alignment are already over. I'd pair them with a few diagnostic metrics that show where the calendar time goes:

| Metric | What it reveals |
| --- | --- |
| Decision latency | First serious proposal to a decision that lets the team proceed |
| Approval wait time | Time spent waiting for reviewers, separate from time spent reviewing |
| Code-complete-to-production | How long ready work sits before customers can use it |
| Experiment lead time | Product hypothesis to first usable customer evidence |
| Decision reopen rate | How often closed decisions get reopened without new evidence |
| Wait share | Calendar days with no active work, as a share of total elapsed days |

Don't turn these into OKRs people game. Use them to find where work stalls. Count a day as active if anyone worked on the change that day, so parallel work doesn't double-count. Five active days out of forty is a wait share of nearly 90%, which is a very different story from forty days of hard engineering.

Once those numbers are visible, the conversation shifts. Instead of "Why is engineering so slow?", leaders start asking why a five-day build took forty days to ship. Sometimes there's a real constraint. More often, you'll find a serial review queue, fuzzy ownership, or a gate nobody remembers why you added.

---

As a company grows, alignment matters more because mistakes cost more. I don't think the answer is fewer conversations for their own sake. The point of alignment is to let teams act without coming back for permission at every step. Share the problem, the constraints, and the stakes, challenge assumptions where the downside is real, and then get out of the way.

If every next decision still needs another round of alignment, the organization has spread veto power so thin that nobody can move.

## References

- [McKinsey - Decision making in the age of urgency][1]
- [DORA - Streamlining change approval][2]
- [DORA - User-centric focus][3]
- [Netflix - Culture Memo][4]
- [GitLab - Decision Velocity][5]
- [AWS - Elements of Amazon's Day 1 Culture][6]
- [Spotify Engineering - How We Use Golden Paths to Solve Fragmentation in Our Software Ecosystem][7]

[1]: https://www.mckinsey.com/capabilities/people-and-organizational-performance/our-insights/decision-making-in-the-age-of-urgency
[2]: https://dora.dev/capabilities/streamlining-change-approval/
[3]: https://dora.dev/capabilities/user-centric-focus/
[4]: https://jobs.netflix.com/culture
[5]: https://handbook.gitlab.com/teamops/decision-velocity/
[6]: https://aws.amazon.com/executive-insights/content/how-amazon-defines-and-operationalizes-a-day-1-culture/
[7]: https://engineering.atspotify.com/2020/8/how-we-use-golden-paths-to-solve-fragmentation-in-our-software-ecosystem
