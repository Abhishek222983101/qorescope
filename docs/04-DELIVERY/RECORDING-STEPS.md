# Your recording steps (3 short clips, no talking)

**What you are showing.** Qorescope rates every QoreChain rollup, re-checks its proofs, and lets a person sign a post-quantum "verdict" in QoreX that a contract checks on chain. I record everything that needs no wallet myself. You record only the three parts that need your QoreX wallet or your Telegram. The voice is added later, so **do not talk**.

OBS is already set: 1920×1080, 30 fps, files go to `~/Videos/qorescope-clips`. It records your **whole screen**.

---

## Before any clip (5 minutes, once)

1. **Mute the sound in OBS.** In the OBS "Audio Mixer", click the speaker icon on **Mic/Aux** and on **Desktop Audio** so both turn red. (The voice-over comes later.)
2. **Turn on Do Not Disturb** on your computer, so no notification pops up on screen.
3. **Unlock QoreX first.** Click the QoreX icon, type your password, then close the popup. Your password must never be typed while recording.
4. **QoreX on testnet.** The popup should show the orange "TESTNET" bar. The account should be `qor12wdah9zy…tst9j7` (it has 2.54 QOR).
5. **A clean Chrome window.** Press **Ctrl+N** for a new window with only one tab, maximise it, press **Ctrl+Shift+B** to hide the bookmarks bar, and **Ctrl+0** for 100% zoom. This hides your other tabs.
6. **Light theme.** On qorescope.vercel.app, if the page is dark, click the moon/sun button at the top right once.
7. **Telegram Desktop** open in another window (for clip B).

**How to record each clip.** In OBS press **Start Recording**, wait 2 seconds, do the steps slowly, wait 2 seconds at the end, press **Stop Recording**. Move the mouse calmly. After every result appears, **stop and count to two** before the next click. If you make a mistake, don't stop: wait 3 seconds and do that step again. I will cut it out. After each clip, tell me "A done" (B, C), so I know which file is which.

---

## Clip A: sign in with QoreX and watch a rollup (about 40 s)

*Before you press record:* open https://qorescope.vercel.app/watchlist. If the top right shows your address (`qor12wda…t9j7`), click it once to sign out. The page should say "Sign in to keep a watchlist".

1. **Start Recording.** Wait 2 s.
2. Click **Sign in with QoreX**.
3. A QoreX window appears asking you to sign a message. Pause 1 s on it so it can be read, then click **Approve / Sign**. (It is free and sends nothing.)
4. The page now shows your watchlist and your address at the top right. Pause 2 s.
5. In the left menu click **Rollups**.
6. Find **bergwacht-1** in the table and click the **star** to its left. It turns orange. Pause 2 s.
7. In the left menu click **My watchlist**. bergwacht-1 is in the list. Pause 2 s.
8. **Stop Recording.** Say "A done".

## Clip B: connect Telegram alerts (about 40 s)

*Before you press record:* on https://qorescope.vercel.app/watchlist, in the card "Alerts in Telegram", click **Turn alerts off** (we reconnect it on camera). The card now shows a black **Connect Telegram** button. Have Telegram Desktop open but behind Chrome.

1. **Start Recording.** Wait 2 s.
2. Click **Connect Telegram**.
3. Telegram opens on the Qorescope bot chat (if your browser asks "Open Telegram?", click Open). Press **START** at the bottom.
4. The bot replies "Connected to qor12wdah9…st9j7". Pause 2 s on that message.
5. In Telegram, type **/list** and press Enter. The bot lists the rollups you watch. Pause 2 s.
6. Switch back to Chrome (Alt+Tab). The card now says **Connected**. Pause 2 s.
7. **Stop Recording.** Say "B done".

## Clip C: publish a real post-quantum verdict (about 90 s; costs 0.25 QOR plus a small fee)

*Before you press record:* open https://qorescope.vercel.app/verify?rollup=bergwacht-1&batch=5 and wait for the green **VALID** stamp with "6 of 6 checks pass".

1. **Start Recording.** Wait 2 s on the VALID result.
2. Scroll down slowly to **Publish a signed verdict**.
3. If you see **Connect QoreX**, click it and approve. If it already says "Connected as qor12wdah9zy…", go on.
4. Click **Prepare my verdict**. The exact text to sign appears in a box (it starts "Qorescope verdict v1"). Pause 2 s so it can be read.
5. Click **Sign in QoreX**. In the QoreX window, pause 1 s, then **Approve / Sign** (free).
6. The page says "Signed. The signature verified against your key registered on chain." Pause 2 s.
7. Click **Pay 0.25 QOR in QoreX**. In the QoreX window you'll see 0.25 QOR going to Qorescope's publisher. Pause 1 s, then **Approve**.
8. The button says "Publishing on chain…". Just wait (up to about 20 s).
9. You see **Published on chain** with the VALID stamp and two links. Pause 3 s.
10. Click the **explorer** link next to "Verdict contract call (EVM)". The explorer page opens. Pause 3 s, then come back to the Qorescope tab.
11. Click **See it in the feed**. Your verdict is at the top of "Signed verdicts". Pause 3 s.
12. **Stop Recording.** Say "C done".

If anything shows red text, stop recording and send me a screenshot. Nothing is lost.

---

## What I record myself (you don't need to do anything)

The landing page, the rollup board, a rollup's risk analysis with sources, the stage checklist, independent re-execution, the receipt check and "Change one digit", the Proof page, the watchers page, the developers page, the badge, the MCP and API calls, and the block explorer pages. All recorded with a script at 2× sharpness, so they look crisper than a screen recording and I can retake them for free.
