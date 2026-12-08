---
template: post
title: The Alignment Tax
slug: /posts/the-alignment-tax/
draft: false
date: '2026-09-02T00:00:00.000Z'
description: Alignment helps teams move together, but it becomes expensive when shared context turns into shared control and every stakeholder becomes an approver.
category: Leadership
tags:
  - engineering leadership
  - product management
  - decision making
  - organizational design
  - software engineering
---

A team at a growing product company has a change that should take about a week to build. Engineering understands the work, Product understands the customer problem, and nobody thinks the change is especially controversial. That is usually when the alignment starts.

The engineering manager wants confidence in the delivery plan. A senior engineer raises an architectural concern. Support wants to understand what customers will see. Go-to-market wants to know how the change will be explained. A partner team might be affected, so someone from Partnerships should probably take a look. Each request makes sense on its own, and nobody is trying to slow the work down.

A week later, someone who missed the first discussion asks a question the group already answered. The proposal shifts. Someone else wants leadership to see it first. By the time everyone is comfortable, the small experiment has grown into a larger release, because after all that process, shipping something small feels like a waste.

I have seen this often enough that I call it the alignment tax.

I am not calling collaboration a tax. Large companies have real dependencies: existing customers, security requirements, contracts, shared platforms, regulatory obligations, and teams that affect each other in ways no single squad can see. Alignment prevents expensive mistakes. The tax starts when shared context turns into shared control. People who should give input become informal approvers, and the company spends so long getting comfortable internally that it gets slower at learning from customers. Most of that cost shows up as waiting, and customers are the ones who end up paying it.

## Every step makes sense on its own

The alignment tax is hard to push back on because almost every step can be defended. A support lead should explain how a change might affect customers. A security engineer should flag a security risk. A partner manager should raise a commitment made to a customer. A senior engineer should challenge an architectural choice that creates a long-term problem.

Growing companies need all of those perspectives. The mistake is assuming that if some alignment is good, more must be better.

Alignment has diminishing returns. Early on, it exposes dependencies, clarifies the customer problem, and stops teams from pulling in opposite directions. Past a certain point, each new person brings less new information and one more chance for delay, disagreement, context switching, and rework.

![Conceptual alignment value curve](./images/alignment-value-curve.svg)

Where that point sits depends on the decision. A payment migration, an A/B test, a pricing change, and a new internal tool deserve different amounts of attention. Give them all the same treatment and the low-risk work ends up paying for scrutiny it never needed.

There is some data on this at the company level. McKinsey's 2018 global survey on decision-making covered 1,259 participants in 91 countries. People at organizations with fewer reporting layers were more likely to say decisions were both high quality and quick. With one to three layers, 70% said decisions were high quality. That fell to 53% at four to six layers and 45% at seven or more. For quick decisions, the numbers were 61%, 47%, and 38%.[1]

![Decision quality and speed by reporting layers](./images/decision-speed-quality.svg)

*This is a correlation, so it does not prove that layers alone made decisions slower or worse. It is still a good reason not to treat another layer between a team and its decisions as free.*

The same survey found that respondents spent an average of 37% of their time making decisions, and 61% said most of their decision-making time was used ineffectively.[1] Companies still need to decide things together, but deciding takes real time, and organizations rarely count it when they add another review, another stakeholder, or another layer of approval.

## Input is not approval

A lot of this starts with loose words. We use alignment, consultation, coordination, approval, and consensus as if they meant the same thing, but they give people very different amounts of control. A person can be consulted without owning the decision. Two teams can understand each other's direction without agreeing on every implementation detail. Someone can disagree strongly with a choice and still have no authority to block it.

An approver should exist because they own a specific risk or responsibility, not because they were invited into the discussion early and slowly picked up a veto.

The difference matters more as the list of stakeholders grows. Two people have one possible communication path between them. Five people have ten. Ten have 45. Fifteen have 105. Twenty have 190.

![Possible communication paths as stakeholder count grows](./images/coordination-paths.svg)

Not every one of those paths becomes a meeting. But the numbers explain why "let's just include these three people" adds more coordination than it seems to. A well-run organization keeps those paths from turning into required approvals. It gives one person ownership, names the people whose input matters, and makes it clear when a decision is closed.

Without that, people do the safe thing, and the safe thing is predictable. They copy more stakeholders. They walk proposals around before the real decision meeting. Product managers learn who must be comfortable before anything can move. Engineers learn which changes draw attention and start avoiding them. Nobody built the bureaucracy in one step, but everyone has a reason to keep feeding it.

## Most of the cost is waiting

Engineering teams find it easier to measure effort than elapsed time, and the alignment tax is mostly paid in elapsed time. A security review may take thirty minutes of work and sit in a queue for four days. A platform team might need one hour to confirm an integration constraint but cannot get to it until next week. Product updates the proposal, then waits for another calendar slot to get everyone back in the room. A release can hold five days of engineering effort and still take a month to reach a customer.

You would expect all that approval to make software safer. DORA's research on change approval does not support that. Heavyweight external approvals, such as change advisory boards or senior-management gates, hurt software delivery performance, and DORA found no evidence that these formal reviews were associated with lower change failure rates.[2]

DORA also explains why. Slower approvals push teams to release less often and in larger batches. Larger batches raise the impact of each release, which can increase the very risk the approval process was meant to reduce.[2]

![The approval paradox](./images/approval-loop.svg)

That loop is a more useful test than arguing about whether a company has too much process. For any control, ask whether it reduces risk, or whether it creates waiting that makes teams batch more work, widens the blast radius, and leads to calls for even more control.

## Customers pay for it

We usually talk about too much alignment as a problem for employees. Engineers complain about meetings, product managers complain about stakeholder management, and leaders complain that decisions take too long. The bigger cost lands on customers.

Every release can be a question asked of the market. Does this workflow reduce drop-off? Will customers use the new capability? Does the pricing make sense? Did the change improve conversion? Can we remove a step completely? Every unnecessary week before a safe experiment reaches customers is another week before the company can know the answer.

Imagine a team that can build an experiment in four days, but internal discussion and approval take three weeks. The experiment then needs two weeks in production before the team learns anything. On paper, the company runs two-week experiments. In practice, each learning cycle takes closer to six weeks.

A competitor that makes the same reversible decision in two days finishes a loop in about three weeks. Over a year, that is roughly eighteen loops against nine. By the end of that year, the two companies know different amounts about what customers want, what they ignore, what they will pay for, and which of their assumptions were wrong. That knowledge compounds.

DORA's research on user focus points the same way. Teams with a strong user focus were associated with 40% higher organizational performance, and the research stresses short feedback loops, visible user metrics, and changing priorities based on what teams learn.[3]

There is a quieter cost as well. An organization teaches people what to optimize for, even when nobody writes it down. If getting a small change in front of customers is expensive and internal agreement is mandatory, people get good at internal agreement. They learn to write documents that address the customer problem and also lower the political risk of moving forward.

Nobody needs bad intentions for this to happen. It is a rational response to the system. The danger is that internal confidence starts to replace evidence from customers. Instead of asking, "How cheaply can we test whether customers want this?" teams spend their energy asking, "How do we get everyone comfortable with this direction?" The two questions sound related, but they lead to very different work.

The customer never sees the alignment work. They only see what eventually ships, what arrives too late, what gets watered down on the way through the organization, and what never survives long enough to be tested.

## Startups are not magically better at this

The obvious comparison is a startup where five people can make a product decision around one table and ship the change the same afternoon. Startups often are faster, but part of that speed comes from their situation: fewer existing customers to disrupt, fewer integrations, contracts, reporting layers, and shared systems, and much less history. One founder may also hold the product context, the customer context, and the final say.

Some of that speed is deferred cost. Teams can move quickly while piling up security problems, weak controls, undocumented decisions, duplicated infrastructure, fragmented architecture, and founder bottlenecks that hurt later.

A large company cannot fix this by pretending to be a ten-person startup. The question is how to keep decisions fast while adding the controls that scale requires. That is an organizational design problem more than a meeting problem. I would start with four changes: give each decision an owner, match the review to the decision, move repeat checks into the system, and measure the wait.

## Give each decision an owner

Alignment should reduce how much coordination a team needs once the work starts. If a team understands the customer problem, the business goal, the technical boundaries, the acceptable risks, and the success metrics, it should be able to make many implementation decisions without pulling the whole organization back into the room.

Netflix calls this "context, not control." Its culture memo says managers should give teams enough context and clarity to make good decisions, and that significant decisions have an "informed captain" instead of being made by committee.[4] GitLab is even more explicit. It pushes decisions to the lowest possible level and assigns a directly responsible individual, or DRI.[5]

You do not need to copy either company's details. The part that transfers is that many people can give input while one person decides. Before a discussion gets large, someone should be able to answer these questions:

- What decision are we actually making?
- Who owns it?
- Who has information that the owner needs?
- Who owns a risk that can genuinely block the decision?
- When does the decision close?
- What new evidence would justify reopening it?

None of these are hard questions, but answering them early clears up a lot of confusion before it turns into coordination work.

## Match the review to the decision

Amazon's one-way-door and two-way-door model still works because it starts with reversibility rather than hierarchy. One-way-door decisions have significant consequences that are hard to reverse. Two-way-door decisions can be reversed or corrected at relatively little cost.[6]

A payment architecture migration, a major contract, or a change with regulatory consequences deserves more scrutiny than an experiment behind a feature flag. A practical version looks something like this:

| Decision | Useful default |
| --- | --- |
| Local and reversible | One owner decides after getting the context they need |
| Cross-team but reversible | One owner, time-boxed input, parallel dependency checks |
| Difficult to reverse | Formal review with clearly named approvers and one final decider |
| Regulated, security-sensitive, or financially material | Mandatory specialist controls, automated where possible |

Spend alignment where a wrong decision is expensive to undo, and use experiments where the organization can learn safely.

## Move repeat checks into the system

Engineering already has a model for this. If every service had to understand the internals of every other service before it could change, the software would be almost impossible to evolve. So we build interfaces, contracts, ownership boundaries, automated tests, observability, and deployment controls, and parts of the system can change without coordinating with everything around them.

Organizations can do the same. If every team has to remember the same security requirements, logging standards, deployment steps, rollback expectations, access controls, and service metadata before shipping, those requirements do not all need to stay conversations. Some belong in templates, CI checks, platform tooling, policies, feature flags, automated rollbacks, and paved roads.

Spotify's Golden Paths are a good example. As its autonomous teams grew, Spotify found that fragmented developer tooling and what it called "rumour-driven development" no longer scaled. Golden Paths gave teams opinionated, supported routes for common engineering work, and teams could still leave the path when they had a good reason.[7]

DORA recommends the same for change approval: move validation into peer review, continuous testing, monitoring, and the development platform, instead of relying on people far from the change to inspect every release by hand.[2]

In regulated environments, this distinction matters even more. A payments, banking, healthcare, or insurance team cannot treat compliance, privacy, segregation of duties, or auditability as a matter of preference. Some changes really do need specialist review or explicit sign-off. But many requirements define controls, evidence, and accountability without saying that every change must pass through the same manual sequence. Teams can pre-approve common architectures, put policy checks into CI and infrastructure, generate audit evidence automatically, and keep extra human review for changes that leave the approved path or meaningfully change the risk.

The organization keeps the control. It stops asking a person for permission every time, puts what it already knows into the system, and saves human attention for the cases that need judgment. In engineering organizations, some of the alignment that scales best is simply better infrastructure.

## Measure the wait

Companies often measure engineering work in detail while the time spent deciding stays mostly invisible. If a feature takes five engineering days but forty calendar days to reach production, something used up the other thirty-five. If nobody measures that gap, the organization can keep pushing engineers to move faster while the real bottleneck stays untouched.

Lead time for changes and cycle time are still useful, but they can miss part of this when the biggest delay happens before implementation starts, or while work waits outside the engineering workflow. I would pair them with a few measures that show where the elapsed time goes:

| Metric | What it reveals |
| --- | --- |
| Decision latency | First serious proposal to a decision that lets the team proceed |
| Approval wait time | Time spent waiting for required reviewers, separate from the time they spend reviewing |
| Code-complete-to-production | How long ready work waits before customers can use it |
| Experiment lead time | Product hypothesis to the first usable customer evidence |
| Decision reopen rate | How often closed decisions are reopened without material new evidence |
| Wait share | Calendar days with no active work, as a share of total elapsed days |

These do not need to become another dashboard that teams optimize for. They are for diagnosis. Count a day as active if anyone worked on the change that day. Parallel work does not add extra days. In the earlier example, five active days out of forty gives a wait share of nearly 90%. That is a very different story from a change where most of the forty days went into building and testing the product.

Over time, they show whether the organization is getting easier or harder to move through, and they change the conversation. Instead of "Engineering needs to deliver faster," leaders can ask why a five-day implementation took forty days to reach customers. Sometimes the answer will be a legitimate constraint. Other times it will be an approval queue, unclear ownership, reviews that run one after another, or a control that is still there because nobody has asked why it was created.

## What alignment is for

Alignment matters more as a company grows, because independent decisions carry bigger consequences. I do not think the answer is fewer conversations for their own sake, and I do not think every company should copy startup informality. The goal is to make alignment produce autonomy.

Teams should share the mission, the customer problem, the constraints, the interfaces, and the measures of success. People with relevant expertise should challenge assumptions and raise risks. Decisions with large or irreversible consequences should get the scrutiny they deserve. Once that context is in place, let people act.

Alignment has done its job when the next decision can be made without everyone in the room. If every decision still needs another round of alignment, the company has not reduced uncertainty. It has spread decision authority so widely that nobody can move without permission.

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
