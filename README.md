# BrainFunGames site

A static website. Upload the contents of `site/` to the root of your domain.

Preview locally, from this folder:

    python -m http.server 8357 --directory site

## Flow

`/` (2-question welcome quiz) → `/intro/success` → `/home` → quiz entry → play → result.
Also: games (6), blog (10 posts), sign-up, FAQ, rules, contact, partner and legal pages.

## Ads

Publisher `ca-pub-3425709319024255`. The unit codes are in `AD_UNITS` in `build/build.py`; `site/ads.txt` is filled in.

| Unit | Slot | Where |
|---|---|---|
| bfg_top | 6947300571 | Top of home, welcome questions, quiz questions |
| bfg_quiz_home | 8260382248 | Home, 3 positions in the quiz list |
| bfg_quiz_start | 3023533286 | Quiz start page |
| bfg_result | 3008055566 | Home, welcome result, quiz result |
| bfg_content | 4017371550 | Games list and game pages, info pages that had a banner |

Interstitial and rewarded ads use the Ad Placement API (no unit code) and need H5 Games Ads approval.
Anchor ads are switched on in AdSense under Auto ads. Local previews ask for test ads only.

## Needs a real server before launch

Coins, scores, sign-in and forms are not real. `site/js/mock-api.js` keeps coins and scores in the
visitor's browser, and sign-in and forms only say they are not connected.

## Check before publishing

- Legal, About and Contact pages: replace `[Your company name]`, `[Your city]`, and set up the
  `@brainfungames.com` email addresses they list.
- Social links point to `#`.
- Claims such as "20M+ players" came from the original. Change them to what is true for you.
- As on the original, the first answer option is always the correct one.
