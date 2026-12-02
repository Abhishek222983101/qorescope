---
doc: video-plan
status: draft for owner approval
last_updated: 2026-12-03
---

# Video plan: Qorescope (and a template for the other two projects)

Nothing has been recorded or rendered. This is the research and the plan.

## 1. What the evidence says

| Source | Finding that matters for us |
|---|---|
| Fest jury rubric (FAQ) | Works as described 25%, QoreChain tech verified on chain 25%, post-quantum correctness 20%, originality 15%, clarity/UX/docs 15%. The video is how a judge with 3 to 5 minutes checks the first three. |
| hackathontracker.com, "A 3-minute video judges finish" (Nov 2026) | Get the working product on screen within about 20 s. Problem 0:00–0:15, demo 0:15–1:45, how it works to 2:30, why it matters to 3:00. Record in sections. Cut waiting. Zoom on what matters. Captions. Never fake a feature. |
| launchscene.app, 584 tech launch videos measured (Nov 2026) | Median length 70 s; developer tools run longer (median 94 s, 87% have a voice). The most common opening is hook → problem → product (20%). 54% open on a hook, 9% on the problem. Features take more than half the runtime. Animated type is in 88% of films, UI zooms in 63%, a cursor demo in 59%. Music median 123 BPM. |
| launchvideo.com report (Notion) | Viral launch videos win on distribution as much as on the film: start from who must see it, map the accounts they follow, time the post. Relevant for the X launch cut, not the judge cut. |
| The "ARCHIVE" reel and Novitckii's guide | The trending look (grainy public-domain film, slow voice, huge words) is how AI labs launch now. Claude finds b-roll on archive.org from the script; pick frames, it downloads only the seconds needed. **Rights: public domain films only, checked per film.** |
| Claude launch-video teardowns (posts.design, BUCK, Babou) | Two speeds: rapid archival collages, or a quiet single take. Hard cuts on the beat, type that lands on the beat, a return to the opening shot at the end. |
| aashishpahwa.com, 4 repos | Bang Motion (kinetic type, openers, product promos), Vox Explainer (paid per film via Atlas Cloud), Huashu Art Motion and Claude Drawing (painted looks). Only Bang Motion fits a dev tool; install only after reading the repo. |
| Notion "100+ Opus 5.5 Motion Prompts" | A list of prompt libraries (skillry.dev, prompt-motion.com, claudevideo.org, promptmotion.org, jasonzhu.ai), for inspiration, not a tool. |
| Your NiryatIQ playbook (`~/niryatiq-video/VIDEO-PLAYBOOK.md`) | A proven pipeline: script.json → Fish TTS best-of-3 by Whisper → timeline with human gaps → Playwright CDP screencast at 2× → Remotion 1080p → QA (stills, loudness, black/freeze detect). Its lessons: no fragments in the script, numbers as words, every claim must match the footage, no hold over about 4 s, a human must listen once. |
| ElevenLabs credits | About 1 credit per character, about 1,000 per minute. 10,000 credits is about 10 minutes of audio. Three 3-minute narrations (about 2,800 characters each) use about 8,500, which leaves almost nothing for retakes. |

## 2. Recommendation: the structure

**Not** 1 to 1.5 minutes of cinematic intro. A judge who sees no product for 90 s may stop watching, and the rubric pays for "works as described" and "verified on chain", which only the product shows. Keep the cinematic part as a **20 to 25 second cold open**, then the product, then proof. The cold open is our signature; the demo is our score.

Target length **3:00 to 3:30** (judges have 3 to 5 minutes; leave them time to open links).

| # | Time | Beat | What is on screen | What it earns |
|---|---|---|---|---|
| 1 | 0:00–0:22 | **Cold open (archive style)** | Grainy public-domain film: codebreakers, punch cards, a vault door, a 1940s computer room. Huge words land on the beat: "Every code gets broken eventually." "Q-Day is when ours do." Slow voice. | Retention, originality, the Q-Day theme in one image |
| 2 | 0:22–0:40 | **The problem** | Hard cut to colour. Two rollups that look identical on paper side by side; then the chain says otherwise: one caught posting bad batches, one never anchored. | Clarity |
| 3 | 0:40–0:50 | **The reveal** | "So we built Qorescope." Logo, then the live board fills in. | |
| 4 | 0:50–1:20 | **Rate every rollup** | The board, then bergwacht-1: the rosette, a petal's reason, click a source link to the chain. "Every number links to its source." | Originality, clarity |
| 5 | 1:20–1:40 | **We re-run it ourselves** | Independent re-execution: "79 of 79 batches match the chain". | Works, tech |
| 6 | 1:40–2:05 | **Break a receipt** | Verify: six checks pass. "Change one digit." Five fail, with the chain's own reason. | Post-quantum correctness, the memorable moment |
| 7 | 2:05–2:45 | **Sign it with QoreX** (owner records this part) | Connect QoreX, prepare the verdict, sign in QoreX (ML-DSA-87), pay 0.25 QOR (hybrid), "Published on chain", open the explorer. | Tech usage, the track's QoreX requirement |
| 8 | 2:45–3:05 | **Proof, and it keeps watching** | The Proof page all green; a Telegram alert arriving on the phone; one MCP call. | Works, verified |
| 9 | 3:05–3:20 | **Close** | Back to the opening film for one second, then: "Check it yourself." URL, repo, `pnpm verify`. | |

Captions burned in for every line. Light theme, browser zoom 100%, 1920×1080.

A second, **launch cut for X** (45 to 60 s) comes from the same assets: cold open, beats 4, 6 and 7 at speed, URL. This is the "product launch" version.

## 3. Options considered

| Style | Verdict for Qorescope |
|---|---|
| **Archive cold open + live demo (recommended)** | On-trend, fits the Q-Day story, and leaves most of the time for the product. Cost: about 30 to 40 minutes to find and clear public-domain clips. |
| Motion-graphics heavy (Remotion, optionally Bang Motion) | We use it anyway for type, zooms, callouts and transitions. Remotion is already proven in the playbook; Bang Motion only after reading its repo. |
| Cartoon / TOON storytelling | Charming for consumer stories, but it reads as an explainer, not a product, for a developer tool, and it is slow to make well. Not for this one. |
| Vox-style explainer (Vox Explainer skill) | Costs money per film (Atlas Cloud) and looks generic. No. |
| Full 1 to 1.5 min cinematic first half | Strong for an X launch, risky for judges. Use it only in the launch cut. |

## 4. Who records what

I cannot use the QoreX extension: it needs your password and your approval on every popup, and I must not hold either. So:

- **I record** everything without a wallet, scripted with Playwright at 2× resolution (crisper than a screen recording): the board, rollup page, re-execution, receipt and tamper, proof page, API and MCP. Recording is repeatable, so retakes cost nothing.
- **You record** the wallet beats with OBS, in short clips, while I tell you each click (about 3 clips, 20 to 40 s each): (1) connect QoreX and prepare the verdict; (2) sign and pay in the popups, then "Published on chain"; (3) the Telegram alert arriving (phone or desktop). Unlock QoreX before you press record, so no password is ever on screen.
- **I assemble** everything in Remotion with the voice, captions, zooms, music and sound, and send you stills to approve before the final render.
- OBS needs its output switched to 1920×1080 first (it is 1280×720 now).

## 5. Voice and sound

- Draft every line with **Fish Audio** (your key, the free `s2.1-pro-free` model worked last time), best of 3 takes by Whisper.
- Use **ElevenLabs only for the final take of the most important video**, or not at all: 10,000 credits barely covers three narrations with no retakes. A 2-line A/B test costs about 200 credits.
- The cold-open voice is slower and lower than the demo voice. Write the script for the ear: contractions, 15 to 25 words a sentence, no one-word fragments, numbers as words, about 135 to 145 words a minute. The playbook's gap rules fix last time's pacing problem: about 250 to 450 ms between lines, no static hold over about 4 s.
- Music: original (synthesised, as in the playbook) or clearly licensed, around 120 BPM for the demo part, ducked under the voice. Sound effects only on cuts and on "Published on chain".

## 6. Time (honest)

It is about 02:15 IST; submission closes at 05:29. One video with this pipeline takes about 2 to 2.5 hours of work. Three videos only fit if each project's own session makes its own video in parallel. For Qorescope, the safe order is: script and voice → my footage and your three wallet clips → edit → stills check → render by about 04:40 → upload. The archive cold open is the first thing to drop if we run late; the plain version is ready in its place.

## 7. Missing inputs

- "[Pasted text #274 +16 lines]" did not come through, so I have not seen it. Paste it again if it matters (it sounded like sound and SFX rules).
- The fest FAQ we saved says nothing about video length or format; check the project page's video field (YouTube link, length cap) before uploading.
