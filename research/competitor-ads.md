# Competitor ads: what keeps running, and the format to make (9 December 2026)

> Every active US Meta ad of 17 calorie-tracking and menu apps (3,814 ads; three more checked had none), the top-reach
> TikTok ads they run in Europe, their TikTok and Instagram accounts, and creator posts about them, pulled with ScrapeCreators on
> 9 December 2026 between 17:33 and 18:29 UTC (540 calls, 528 credits). Brands are named; creators are not.
> The pick: **the side-by-side calorie comparison** (two orders or plates, each with its number on screen, then the
> app). It is the one format that outlasts its own brand's other ads on Meta and gets put into more of them, and it
> holds most of MyFitnessPal's and Foodvisor's top-reach TikTok ads: four brands on two platforms agree. Section 7 turns it into three Weight Class ads
> built on real app screens, one of them on the chains' own numbers.

## 1. Method

**Meta Ad Library (US, active).** For each brand's Facebook page, every page of the Ad Library's US active list,
sorted by impressions as the Ad Library sorts it (`/v1/facebook/adLibrary/company/ads`). Pages were found with the
Ad Library's company search (Lose It! under "loseit"); Welmi and FoodPilot turned up in keyword searches. Fields used per ad: start date, platforms,
display format, copy, CTA, partnership label, and the video files.

- **One creative = one video.** Each Meta video URL carries Meta's own asset id, length and the asset's age in
  days. Ads sharing an asset id use the same video. Re-uploads (new asset id, same video) were joined when the preview
  images matched (perceptual hash within 4 bits) and the lengths were within a second. 4,676 video assets → 2,387
  creatives.
- **Success signals**, per creative: **days running** (9 December minus the earliest start among its active ads),
  **duplication** (how many active ads use it, the sign an advertiser is scaling it), **impression rank** (its best
  position in the Ad Library's impressions sort for that page) and **video age** (days since the file was first
  uploaded; a video much older than its ad has been relaunched).
- **Why the comparison is made within each brand.** 72% of the 3,539 active video ads started in the last 30 days
  (a New Year ramp), and brands differ in rhythm: Welmi keeps ads for months, while MenuFit's are mostly a few days
  old. A format one brand uses would win or lose on raw days for that reason alone. So each creative's days and ad
  count are also expressed as a percentile within its own brand, and a **brand winner** is a creative in its brand's
  top quarter for days running that also runs in 2 or more ads.
- **Labels.** 428 creatives were labelled by format: a seeded random sample of 213 across 17 brands, the 40
  longest-running duplicated ones, each brand's 10 highest-impression ones (72 more) from contact sheets of six
  frames each, plus speech-to-text (faster-whisper on our machine; machine transcripts, translated where quoted),
  and all 129 MenuFit creatives from their first frame. Pacing was measured with ffmpeg scene cuts (threshold 0.3).

**TikTok.** 18 keyword searches (most liked, last six months), the latest 30 videos of 13 brand accounts, the latest
20 of 16 creator accounts with the biggest app posts, and TikTok's Ads Library for 10 brands. TikTok's Ads Library
covers ads shown in the EU, EEA, UK and Switzerland only (the US is not offered), so it is used as a longevity
cross-check, not as the US picture. 192 TikTok videos and 34 TikTok Ads Library videos were downloaded and labelled
the same way. **Instagram:** one page of reels from 12 brand accounts.

Downloaded media and the scripts are kept outside the repo; nothing here reuses anyone's footage.

## 2. The brands on Meta (US, active, 9 December 2026)

| Brand | Active US ads | 29 Nov | Video · image · dynamic | Video ads running 30+ days | Oldest video ad | Video creatives · in 3+ ads (most) | Partnership ads | Store link | House style (formats of its 10 highest-impression creatives) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Welmi (4 pages) | 1,277 | – | 1,150 · 0 · 127 | 565 (44%) | 230 days | 584 · 233 (57) | 0 | Web funnel | Voiceover over body and gym b-roll (7), 3D body animation (3). 23% English; the rest Spanish, Russian, Ukrainian, Portuguese, Turkish and more |
| Cal AI | 873 | 1,134 | 747 · 126 · 0 | 296 (40%) | 189 days | 657 · 16 (6) | 316 | App Store | Text over a clip (3), food-scan demo (2), TV news about the founder (2), talking head (2), 3D (1) |
| FoodPilot | 483 | – | 418 · 64 · 0 | 53 (13%) | 49 days | 366 · 4 (3) | 0 | Web funnel | AI-generated people at a restaurant scanning food (9), food-scan demo (1); localized for many countries |
| BitePal | 443 | 294 | 44 · 1 · 398 | 61 (15%) | 131 days | 410 · 65 (11) | 32 | App Store, Google Play, web | Text over a clip: POV memes and skits with the raccoon mascot (9), mascot card (1); dynamic ads mixing English, Spanish, French, Portuguese |
| MenuFit | 250 | – | 250 · 0 · 0 | 2 (1%) | 42 days | 129 · 21 (13) | 154 | Web funnel, App Store | Side-by-side chain order swaps (6), talking heads with an order (4) |
| Foodvisor | 193 | – | 193 · 0 · 0 | 0 | 26 days | 56 · 31 (9) | 0 | Both stores, web | Animated mascot cards (7), text-over-clip memes (3) |
| Cronometer | 70 | – | 19 · 51 · 0 | 7 (37%) | 253 days | 10 · 2 (5) | 3 | Both stores | Talking head with the face over app screens (8) |
| Calories AI Counter | 60 | – | 60 · 0 · 0 | 6 (10%) | 33 days | 18 · 8 (9) | 0 | Google Play | Same-calorie plate splits (4), talking heads (2), food-scan demos (2) |
| Shotsy (GLP-1) | 49 | 6 | 49 · 0 · 0 | 0 | 3 days | 47 · 0 (2) | 0 | Web | GLP-1 talking heads (8); every ad is 3 days old or less |
| Joule | 28 | – | 28 · 0 · 0 | 0 | 2 days | 14 · 0 (2) | 0 | Web | AI-animated stories (7) |
| Fitia (2 pages) | 25 | – | 25 · 0 · 0 | 0 | 28 days | 19 · 0 (2) | 0 | Both stores | 3D body animation (9); half in Spanish |
| Calora | 22 | – | 22 · 0 · 0 | 5 (23%) | 37 days | 21 · 0 (2) | 0 | Google Play | Plate splits (4), talking heads (3) |
| MyFitnessPal | 19 | 17 | 6 · 7 · 6 | 9 of 11 | 110 days | 10 · 0 (2) | 10 | App Store | Text over a clip (4), green screen (2), screen recording (2), voiceover over b-roll (1), the "This is 150 calories" plate lineup (1) |
| Calife | 11 | – | 2 · 0 · 9 | 1 | 34 days | 31 · 0 (1) | 0 | Web | Talking heads with plate comparisons |
| Lifesum | 5 | – | 0 · 0 · 5 | 0 | 1 day | 10 · 0 (1) | 0 | Web | Brand motion graphics with app screens |
| Yazio | 3 | – | 3 · 0 · 0 | 0 | 5 days | 3 · 0 (1) | 0 | Google Play | Food choice then phone scan |
| Welling | 3 | – | 2 · 1 · 0 | 0 | 0 days | 2 · 0 (1) | 0 | App Store | Talking head over app screens (names two competitors) |
| Lose It!, MacroFactor, SnapCalorie | 0 | – | | | | | | | No active US Meta ads |

- Every brand runs on Facebook and Instagram; most also on Threads; Cal AI and BitePal put most of their ads on WhatsApp
  too; 12 of the 17 use Audience Network.
- Welmi and FoodPilot weren't on the 29 November list: they surfaced from Meta keyword searches ("calorie tracker",
  "AI calorie", "count calories"): Welmi now runs more US ads than Cal AI, and FoodPilot is third. Welling was
  matched to the page "Welling.ai".
- Cal AI keeps its oldest videos alive by relaunching them: 58% of its active creatives are videos at least 60 days
  older than the ad they run in, and its 2nd, 3rd, 6th and 10th highest-impression ads use 550 to 630-day-old
  videos (two before-and-after body transformations and two TV news segments about its founder).

## 3. The 20 longest-running, most duplicated video creatives

Rule: video creatives with 30+ days running and 2+ active US ads, ranked by days × log2(1 + ads), at most four per
brand, variants of the same edit counted once. Days and ads as of 9 December 2026. "Rank" is the creative's best
position in its page's Ad Library impressions sort (page size in brackets). Hooks in other languages are translated.

| # | Brand · Ad Library ID (oldest active ad) | Started · days · active ads · video age | Rank | Format | Length · first cut | Hook: first line of copy / first 3 seconds | App screens | Person · voice | CTA |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Welmi · [1242805261006025](https://www.facebook.com/ads/library/?id=1242805261006025) | 7 May · 216 · 6 · 216 d | 1 (20) | 3D body animation, then real b-roll | 36.5 s · 3.4 s | "You can eat pizza and drink beer on Fridays and still lose weight" (Spanish); a 3D body burning fat on a treadmill, one word per caption | Onboarding, scan, day total, 18–30 s (~35%) | 3D, then a man · voiceover the whole way | Download |
| 2 | Welmi · [946142654791737](https://www.facebook.com/ads/library/?id=946142654791737) | 6 May · 217 · 5 · 217 d | 1 (24) | 3D body animation | 39.3 s · 5.0 s | "To lose weight you don't need strict diets… only one thing matters, the calorie deficit" (Spanish) | Weight entry, day total, 18–30 s (~33%) | 3D, then a man · voiceover | Download |
| 3 | Welmi · [1466903351789365](https://www.facebook.com/ads/library/?id=1466903351789365) | 16 Jun · 176 · 7 · 202 d | 3 (20) | Voiceover over food b-roll | 45.9 s · 1.4 s | "Today I found out I eat almost 4,000 calories a day without realizing" (Ukrainian); sauce poured over food | Scan results and deficit, ~30% | Shirtless man, scale · voiceover | Download |
| 4 | Welmi · [1579443070541710](https://www.facebook.com/ads/library/?id=1579443070541710) | 16 Jun · 176 · 6 · 191 d | 5 (20) | 3D bodies, same script as #3 | 45.9 s · 4.9 s | "I finally understood why I couldn't lose my belly" (Ukrainian); 3D bodies with cheese pouring | ~30% | 3D, then a man · voiceover | Download |
| 5 | Cronometer · [2268174230590995](https://www.facebook.com/ads/library/?id=2268174230590995) | 7 Jul · 155 · 5 · 155 d | 33 (70) | Talking head with his face cut out over app screens | 23.4 s · 1.8 s | "Stop guessing and start knowing!" / "If tracking your food felt like a chore…" | Photo log, barcode, nutrient report, ~80% | Man · talking | Install now |
| 6 | Cronometer · [1583085270197649](https://www.facebook.com/ads/library/?id=1583085270197649) | 22 Jun · 170 · 3 · 340 d | 5 (70) | Gym selfie text, then app screens with voiceover | 30.1 s · 0.0 s | "Not sure if you're really hitting your nutrition goals?" | Reports, ~70% | Man · voiceover | Install now |
| 7 | MyFitnessPal · [916912974809352](https://www.facebook.com/ads/library/?id=916912974809352) | 21 Aug · 110 · 2 · 121 d | 1 (19) | **Side by side: "This is 150 calories" plate lineup**, one take | 29.8 s · 26.4 s | "This is 150 calories. This is 150 calories…" one big word per caption | Phone shown once (~10%) | Woman at a table of plates · talking | Install now |
| 8 | MyFitnessPal · [1549827920488430](https://www.facebook.com/ads/library/?id=1549827920488430) | 21 Aug · 110 · 2 · 174 d | 5 (19) | Green screen: talking over app screen recordings | 45.2 s · 5.3 s | "The #1 thing that completely changed my body" / "Okay, this is me eating healthy… eyeballing my calories" | Diary, food log, weight chart, ~50% | Woman (opens in a bra) · talking | Install now |
| 9 | MyFitnessPal · [1050822474532705](https://www.facebook.com/ads/library/?id=1050822474532705) | 21 Aug · 110 · 2 · 174 d | 9 (19) | Screen recording with stat captions | 22.6 s · 1.2 s | "Users who met their goal are 3.4 times more likely to use the barcode scanner" (on screen) | ~65%, then an end card | None · music | Install now |
| 10 | BitePal · [1597928071702847](https://www.facebook.com/ads/library/?id=1597928071702847) | 27 Aug · 104 · 2 · 104 d | 137 (443) | Selfie weight-loss story, captions over clips | 56.9 s · 2.1 s | "Feeling stuck with your weight loss?" (Spanish copy); mirror and body shots | Phone in hand, ~15%, end card | Woman · song | Learn more |
| 11 | Cal AI · [2543700556142849](https://www.facebook.com/ads/library/?id=2543700556142849) | 16 Oct · 54 · 6 · 428 d | 5 (873) | Talking head, then app screens | 21.0 s · 7.4 s | "How to finally get in a caloric deficit" / "A 17-year-old just changed the fitness industry…" | Home and a food result, 9–18 s (~45%) | Man · talking | Download |
| 12 | Cal AI · [1619809689836733](https://www.facebook.com/ads/library/?id=1619809689836733) | 16 Oct · 54 · 5 · 411 d | 46 (873) | Street interview, one big word per caption | 38.3 s · 0.0 s | "If you guys can tell me how many calories are in each of your meals, I'll give you $20" | Scan on a phone, App Store page, ~15% | Interviewer and strangers · talking | Learn more |
| 13 | BitePal · [1743573040703427](https://www.facebook.com/ads/library/?id=1743573040703427) | 28 Oct · 42 · 9 · 49 d | 17 (443) | Text over a clip | 10.1 s · 2.1 s | "I eat clean, train and stay around 1,200 calories, so why doesn't it show?" over a belly pinch | Mascot screen, ~15%, end card | Woman · music | Install now |
| 14 | MenuFit · [1854703959283237](https://www.facebook.com/ads/library/?id=1854703959283237) | 28 Oct · 42 · 8 · 60 d | 4 (250) | **Side by side: two people compare chain orders**, one take | 20.8 s · none | "Bro, I really want Cane's." Labels "1,250 cal · 61 g protein" vs "520 cal · 52 g protein", then Taco Bell | Restaurant list and a dish, 12–18 s (~30%) | Two men · talking | Download |
| 15 | BitePal · [1119247227393539](https://www.facebook.com/ads/library/?id=1119247227393539) | 28 Oct · 42 · 7 · 45 d | 59 (443) | Text over a mirror selfie | 12.0 s · 6.6 s | "Lost 5 kg and it's only September" (Portuguese) | None | Woman · music | Install now |
| 16 | BitePal · [1146800287952770](https://www.facebook.com/ads/library/?id=1146800287952770) | 2 Nov · 37 · 9 · 42 d | 2 (443) | POV skit | 12.8 s · 3.2 s | "My fast ends at 6 pm / Me at 5:59 pm" | Fasting timer, ~15% | Woman · song | Install now |
| 17 | Cal AI · [1084293354372923](https://www.facebook.com/ads/library/?id=1084293354372923) | 18 Oct · 52 · 4 · 145 d | 145 (873) | Text over a gym clip, then app screens | 22.1 s · 5.3 s | "Being healthy isn't just about being strong" | Home, scan result, 6–18 s (~55%) | Woman · music | Learn more |
| 18 | Cal AI · [1481884800672265](https://www.facebook.com/ads/library/?id=1481884800672265) | 18 Oct · 52 · 4 · 155 d | 326 (873) | Phone-over-food scan demo | 10.9 s · 2.5 s | "But I don't know how to track calories" over eggs in a pan | Camera, result, 3–11 s (~70%) | Hands · music | Learn more |
| 19 | MenuFit · [996182002789823](https://www.facebook.com/ads/library/?id=996182002789823) | 5 Nov · 34 · 10 · 61 d | **1** (250) | **Side by side: two people compare Panda Express orders** | 14.4 s · 8.1 s | "Hey, I'm hungry. Let's go get some Panda Express." Labels "2,070 cals · 42 g protein" vs "585 cals · 52 g protein" | Restaurant list and dish, 9–14 s (~35%) | A man and a woman · talking | Download |
| 20 | Calories AI Counter · [1900283421129906](https://www.facebook.com/ads/library/?id=1900283421129906) | 6 Nov · 33 · 9 · 99 d | 15 (60) | Voiceover over gym b-roll | 21.6 s · 4.0 s | "Most guys think they're in a calorie deficit, but they actually aren't" | Scan result, ~30% | Shirtless man · voiceover | Install now |

What the list shows:

- **Welmi's voiceover explainers hold the top four places** (176–217 days, 5–7 ads each). They share one build: a
  visual hook in the first seconds (3D body or food macro), a continuous voiceover that "explains" the deficit, cuts
  every 1.5–3 s, the app's onboarding and day total in the last third. They also lean on bellies, scales and fat-burning
  bodies, which is why we can't use them (section 8).
- **Body-focused visuals are everywhere among the long runners**: 10 of the 20 show a belly, a physique, a bra or
  bathroom-scale shots. The ones that don't are the talking heads, the screen recording, the food-scan demo, the
  street interview, a fasting skit and the three side-by-side comparisons.
- **Partnership ads carry Cal AI and MenuFit**: 36% of Cal AI's and 62% of MenuFit's active ads run under a
  creator's name with the brand as partner.

## 4. TikTok and Instagram

**Brand accounts on TikTok** (latest 30 videos, which include pinned ones; read 9 December 2026):

| Brand | Followers | Median views | Biggest video: views (× median), format |
| --- | --- | --- | --- |
| Foodvisor | 29,592 | 2,346 | 2,881,116 (1,228×), **same-plate side-by-side split** (pinned, Oct 2025) |
| MenuFit | 26,596 | 996 | 413,658 (415×), slideshow on one Chick-fil-A item's protein and calories |
| MyFitnessPal | 256,961 | 3,729 | 1,127,835 (302×), talking head (pinned, Jan 2025) |
| Cal AI | 62,430 | 13,656 | 469,788 (34×), text over a clip (pinned, Jun 2025) |
| BitePal | 238,928 | 3,583 | 106,390 (30×), slideshow |
| Yazio | 48,515 | 54,602 | 1,318,510 (24×), meme without the app |
| SnapCalorie | 1,132 | 758 | 16,426 (22×), app tutorial |
| Fitia | 15,785 | 1,116 | 15,522 (14×), slideshow |
| Lose It! | 1,514 | 1,040 | 10,168 (10×), app tutorial |
| MacroFactor, Shotsy, Lifesum, Cronometer | 362–36,924 | 252–1,639 | 2–5× at most |

- Foodvisor's three pinned TikToks are all same-plate splits ("weight loss vs weight gain", the same ingredients
  portioned two ways): 2.88M, 676K and 507K views against a 2,346-view median. Its two newest splits (November and
  December 2026) got 2.6K and 3.9K, about its median: the format produced the account's biggest hits, not a hit every
  time.

**Creator posts about the apps.** 18 searches found 114 creator videos that name an app in the caption (most liked,
last six months). 66 of them (58%) carry TikTok's paid-partnership label, an ad flag or #ad/#partner. The outliers,
by views ÷ the creator's own median of their latest 20 videos:

| Creator account | App | Views | × creator median | × followers | Format | Labelled paid |
| --- | --- | --- | --- | --- | --- | --- |
| ~6.8M followers | Cal AI | 13.1M | 1,013× | 1.9× | Vlog with a promo code | Yes |
| ~153 followers | MyFitnessPal | 282K | 734× | 1,840× | Talking head ("every banana is 100 calories") | No |
| ~341K followers | MenuFit | 7.1M | 725× | 20.9× | Street interview: "I'll pay for your food if we go somewhere healthier" | No (the other 13 in the series are) |
| ~79K followers | MenuFit | 600K | **258×** | 7.6× | **Side-by-side In-N-Out order comparison** | Yes |
| ~6K followers | Cal AI | 110K | 144× | 17.6× | Business story about the founder | No |
| ~47K followers | MacroFactor | 875K | 93× | 18.4× | Green screen over a Chick-fil-A nutrition chart | Yes |

- The street-interview series is one creator's (14 videos, median 467K views, top three 7.1M, 3.1M and 3.0M): it is a
  creator's show, sponsored, not a repeatable brand format, and costly to make.
- Restaurant orders run through the outliers: MenuFit's item slideshows, the order comparison, the Chick-fil-A
  nutrition green screen, and MenuFit's street series all sell "what to order".

**TikTok's Ads Library (EU only, last 12 months, sorted by reach).** Advertisers found: Foodvisor (93,176 ads), MyFitnessPal
(53,437), Yazio (14,050), Lifesum (13,729) and BitePal's ads under Kairion GmbH (825, the raccoon mascot is in them); a
search for FoodPilot returned 735 ads from AppLabs Limited (not checked). Cal AI, Welmi, MenuFit and Fitia returned no
advertiser. Of the 34 top-reach videos labelled (up to 8 per brand), **12 are
side-by-side comparisons: 7 of MyFitnessPal's 8** ("old me / new me": the same person twice, the same meal weighed two
ways, 579 vs 329 calories), 4 of Foodvisor's 8 and 1 of Yazio's 6. Each reached an estimated 600K–10M people; median 33
days shown, against 26 for the other top-reach ads.

**Instagram brand reels** (one page each): MacroFactor's "Same 100 calories, but very different portion sizes"
2,486,521 plays (60× its median), Lose It!'s "#ad Restaurants every night and zero stress about it" 158,929 (46×), a
MyFitnessPal partner reel 320,275 (31×), a Yazio creator collab 2.36M (15×). Cal AI's first page of reels held nothing newer
than June 2025.

## 5. Formats compared

Meta numbers: the seeded random sample plus all MenuFit creatives (327 creatives; the top-40 and top-impression picks are
left out so winners aren't over-counted). TikTok Ads Library: the 34 top-reach videos. TikTok brand posts: labelled
brand videos, views ÷ the account's median.

| Format | Meta creatives (brands) | Median days running | Running 30+ / 60+ / 90+ days | Median longevity percentile within its brand | In brand's top quarter for days | In 3+ active ads | **Brand winners** (top-quarter days and 2+ ads) | TikTok EU top-reach ads (median days shown) | TikTok brand posts: median views ÷ account median (n) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Side-by-side calorie or order comparison** | 37 (7) | 7 | 8% / 3% / 3% | **0.75** | 27% | 22% | **27%** (all others: 12%) | **12 (33 d)** | **216× (5)** |
| Green screen / face over app screens | 8 (4) | 1 | 25% / 25% / 25% | 0.46 | 25% | 0% | 25% (2 of 8) | 0 | – |
| Static card, screen recording, motion graphics | 14 (5) | 22 | 36% / 21% / 21% | 0.74 | 50% | 7% | 14% | 2 (44 d) | 8× (6) |
| Voiceover over body and gym b-roll | 29 (5) | 36 | 55% / 7% / 3% | 0.48 | 14% | 41% | 14% | 3 (101 d) | 1.5× (2) |
| Talking head to camera | 126 (8) | 1 | 8% / 5% / 5% | 0.34 | 19% | 11% | 13% | 11 (26 d) | 1.2× (19) |
| AI-generated people skit | 24 (1) | 5 | 8% / 0% / 0% | 0.48 | 17% | 0% | 12% | 0 | – |
| Text over a clip (POV, meme, skit, no talking) | 41 (8) | 19 | 34% / 10% / 7% | 0.48 | 29% | 20% | 12% | 5 (12 d) | 3.5× (3) |
| Phone-over-food scan demo | 20 (5) | 20 | 35% / 5% / 5% | 0.54 | 15% | 5% | 5% | 0 | 22× (1) |
| 3D / AI animation | 28 (6) | 2 | 18% / 0% / 0% | 0.33 | 7% | 14% | 4% | 0 | 4.6× (1) |

- **Raw days mislead.** Voiceover over b-roll has the longest raw median (36 days) because 28 of its 29 creatives are
  Welmi's, and Welmi keeps everything running; within Welmi it is no better than Welmi's other ads (median percentile
  0.48). The side-by-side format's raw median (7 days) is low because most of its creatives are MenuFit's, whose
  whole library is days old; within MenuFit it is the best (below).
- **Cross-checks that showed no effect:** voice (voiceover, talking on camera, or music and text only: brand winners
  9–12% each), how long the app is on screen (8–12%), and Meta's own top-10 by impressions per brand (each brand's top
  10 mirrors its usual mix, lifts 0.8–1.5).
- **The green-screen row is 2 creatives out of 8**, too few to call.

## 6. The pick: the side-by-side calorie comparison

**What it is.** Two (or more) orders or plates in one locked-off frame, each with its calories (and usually protein)
on screen from the first second; people talk over it or a caption carries it; the app comes in for the last third to
show where the numbers come from or how to find the better pick.

**The numbers.**

- **Meta, within each brand:** 27% of side-by-side creatives are brand winners against 12% for every other format
  combined (**2.3×**). Their median longevity percentile is 0.75 against 0.38 (they outlast three quarters of their
  own brand's creatives; the others outlast fewer than two in five). 22% run in 3+ ads (14% for the rest), and 35% are
  in their brand's oldest quarter of videos, i.e. relaunched (22%).
- **MenuFit, every creative counted:** the 26 order swaps are 20% of its creatives but carry 88 of its 250 active ads
  (35%). Median 7 days running against 1 for its talking heads; 31% are in 3+ ads (12% for the talking heads); its #1
  and #2 ads by impressions and its oldest active creative (42 days) are swaps.
- **MyFitnessPal:** its #1 ad by impressions is the "This is 150 calories" plate lineup (110 days).
- **TikTok, Europe:** 12 of the 34 top-reach videos of the brands that advertise there (7 of MyFitnessPal's 8),
  median 33 days shown against 26.
- **Organic:** Foodvisor's three biggest TikToks ever (507K–2.88M, 216–1,228× its median), a creator's In-N-Out order
  comparison at 258× their median, and MacroFactor's "Same 100 calories" reel at 60× on Instagram.

**The limit, plainly:** 9 of the 10 Meta brand winners in this format are MenuFit's. Outside MenuFit the Meta plate
splits (Calora, Calories AI Counter, Calife, BitePal, Shotsy) are average on longevity (median percentile 0.40),
though Calories AI Counter keeps relaunching its plate-split videos (two of its three oldest videos in active ads). The case
rests on four brands across two platforms agreeing, not on one big number.

**Why it fits Weight Class.** The format's point is a number you can see and compare, and our differentiator is the
number with a source: every item at 100 chains with the chain's own figure, the "Source: [chain] nutrition
information" line, and What to order for picking what fits.

**The strongest examples** (keyframes are in the owner's ad package, `research/reference/`, not in this repository;
structure only; we don't reuse anyone's footage):

| # | Example | Where · ID | Dates · days · ads | Measured |
| --- | --- | --- | --- | --- |
| 1 | MenuFit: a man and a woman at a counter compare Panda Express orders, labels "2,070 cals · 42 g protein" vs "585 cals · 52 g protein", then the app's restaurant list and the dish | Meta · [996182002789823](https://www.facebook.com/ads/library/?id=996182002789823) | Since 5 Nov · 34 days · 10 ads · MenuFit's #1 by impressions | 14.4 s; cuts at 8.1 s and 13.3 s; app 9–14 s |
| 2 | MenuFit: two guys compare Raising Cane's, then Taco Bell orders ("1,250 cal · 61 g" vs "520 cal · 52 g"), app on a phone overlay | Meta · [1854703959283237](https://www.facebook.com/ads/library/?id=1854703959283237) | Since 28 Oct · 42 days · 8 ads · rank 4 | 20.8 s, one take, chain switch at ~6 s, app 12–18 s |
| 3 | MyFitnessPal: "This is 150 calories" ×9, a woman fills nine plates, one big word per caption | Meta · [916912974809352](https://www.facebook.com/ads/library/?id=916912974809352) | Since 21 Aug · 110 days · 2 ads · MyFitnessPal's #1 by impressions | 29.8 s, one take until 26.4 s |
| 4 | MyFitnessPal: "old me / new me", the same person twice in one frame weighing the same meal two ways, 579 vs 329 calories, phones up at the end | TikTok Ads Library (EU) · 1858089579434194 | 25 Feb–30 Apr 2026 · 65 days · 1M–10M reached | 32.8 s, one take |
| 5 | Foodvisor: one plate, top half vs bottom half, filled with the same ingredients in two portions | TikTok Ads Library (EU) · 1856845714275490 | 11 Feb–23 Mar 2026 · 41 days · 1M–10M reached | 15.0 s, one take, overhead |

The most duplicated MenuFit creatives (13 ads each, "Fat order vs Fit order" and a heavier man next to a muscular one)
are the same structure with framing we will not use (section 8).

**Measured pacing.** Side-by-side ads on Meta hold their first shot a median 6.8 s (all other ads: 2.8 s) and average
5.2 s per shot (2.8 s). The TikTok Ads Library ones are single 15–33 s takes. Median length 25 s. The labels, not
the cuts, hold attention: in four of the five examples both numbers are on screen from the first frame; in the plate
lineup a new plate and number land every 2–3 s.

## 7. Production spec: three Weight Class ads in this format

Shared rules for all three:

- **9:16, 1080 × 1920, 25–30 fps, 15–30 s.** Shot on a phone on a tripod, natural light, real food bought that day.
- **One locked-off frame for the comparison.** First cut no earlier than 5 s; the app comes in after the halfway
  point and stays 6–9 s (MenuFit's winners: 5–6 s of app in 14–21 s).
- **Real app screens only:** iPhone screen recordings of the production app on a demo account, filmed as a phone in a
  hand or inserted full screen. No mock-ups. A wait that's cut or sped up says so on screen ("Sped up ×6"). Record each
  screen twice: clean and with a tap.
- **Numbers.** A chain's own published number is shown as is, with the chain named and "Source: [chain] nutrition
  information" visible in the app. Every other number (photo scan, typed description) is labelled "≈" and "estimate".
  Re-read every number in the app on shoot day; the figures below are from the app's data as checked on
  21–23 October 2026.
- **No chain logos as graphics** (name in plain text); a small "Not affiliated with [chain]" line, which the dish
  sheet already shows.
- **Captions:** bold white sans with a black outline or box; labels sit right above each tray or plate; one big word
  at a time for spoken lines (the MyFitnessPal and Cal AI winners).
- **Safe zones** (third-party measurements of TikTok's and Meta's templates, checked 9 December 2026; confirm in each
  Ads Manager preview): keep text and numbers inside x 120–930 px and y 270–1,250 px. TikTok covers the right edge
  (~150 px) with buttons and the bottom ~35% with the caption; Reels covers the top 14% and bottom 35%.
- **Sound:** a quiet track from TikTok's Commercial Music Library or Meta's Sound Collection under the dialogue.
- **CTA**, spoken and on the end card: "Search Weight Class on the App Store." Meta button: Download. Never "free",
  never a trial promise (the App Store decides who gets one).
- **People:** adults, everyday clothes, no bodies, no weight talk. Creator posts carry the paid-partnership label.

### Variant 1: "Same Chick-fil-A run, two orders" (chains' own numbers) · 25 s

Two friends at a kitchen counter, each with their own Chick-fil-A tray, one fixed wide shot.

| Time | Picture | On screen | Spoken |
| --- | --- | --- | --- |
| 0–3 s | Both trays on the counter, friends behind them | Top: "Same Chick-fil-A run." Over left tray: "1,200 cal · 45 g protein". Over right: "330 cal · 39 g protein" | A: "Wait. How is yours 330?" |
| 3–8 s | A points at each item on her tray, then B on his | Item labels pop on: nuggets 12 ct 380 · waffle fries (125 g) 420 · lemonade 260 · Chick-fil-A Sauce 140; grilled nuggets 12 ct 200 · fruit cup 70 · diet lemonade 60 | A: "Twelve nuggets, fries, lemonade, sauce." B: "Twelve grilled nuggets, fruit cup, diet lemonade." |
| 8–11 s | B picks up his phone | "Chick-fil-A's own numbers" | A: "Where are these numbers from?" B: "Chick-fil-A. They're all in Weight Class." |
| 11–19 s | Phone in hand, screen recording: search "grilled nuggets chick fil a", open Grilled Nuggets, choose 12 ct: 200 cal, 38 g protein; slow push on "Source: Chick-fil-A nutrition information · checked …" (hold 2 s); then What to order for Chick-fil-A with its "Fits well" group | "What to order · Weight Class Premium" while the list shows | B: "And it shows what fits what I have left today." |
| 19–25 s | Back to the wide shot; A takes one of B's grilled nuggets | End card in the safe zone: "Weight Class. Search it on the App Store." | A: "Okay. Yours next time." |

Totals from Chick-fil-A's own figures in the app: 380 + 420 + 260 + 140 = 1,200 cal and 40 + 5 + 0 + 0 = 45 g
protein; 200 + 70 + 60 = 330 cal and 38 + 1 + 0 = 39 g. Meta primary text: "Same chain, two orders. Both sets of
numbers are Chick-fil-A's own, and Weight Class shows the source." Headline: "Know your order before you go."

### Variant 2: "This is about 400 calories" (chains' own numbers, protein ranking) · 28 s

One presenter behind five plates, MyFitnessPal's plate-lineup structure with our chain data.

| Time | Picture | On screen | Spoken |
| --- | --- | --- | --- |
| 0–2 s | Presenter, five empty plates | "This is about 400 calories." | "This is about 400 calories." |
| 2–12 s | She sets one item on each plate, one every 2 s | Label per plate, chain in plain text: "Chick-fil-A 12-ct nuggets · 380 cal · 40 g protein" / "McDonald's McDouble · 390 · 22 g" / "Panera Fireside Chili, bowl · 410 · 19 g" / "Dunkin' Multigrain Bagel · 380 · 15 g" / "Raising Cane's crinkle-cut fries · 420 · 5 g" | "And this. And this. And this. And this." (one word per caption) |
| 12–16 s | Wide on all five | "Same calories. 40 g of protein… or 5." | "Same calories. Forty grams of protein, or five." |
| 16–24 s | Phone in hand: search "mcdouble", open the dish (390 cal, 22 g, Source line held 2 s); then Home's day summary with protein so far | "Each chain's own numbers, with the source" | "So I check before I order." |
| 24–28 s | She takes the nuggets plate | End card: "Weight Class. Search it on the App Store." | "Weight Class." |

Numbers from the app's chain data (each chain's own page, checked 21–23 October 2026). No "estimate" needed for
these; "about 400" covers the rounding. Speaks to "hit my protein" (`MARKETING.md` §3) without a weight claim.

### Variant 3: "Same plate, two ways" (photo scan, estimates) · 18 s

Foodvisor's top/bottom split: one overhead shot of two identical plates, top and bottom of the frame.

| Time | Picture | On screen | Spoken |
| --- | --- | --- | --- |
| 0–1 s | Two empty white plates | Top: "Same ingredients." Labels "Plate A" / "Plate B" | None (music) |
| 1–9 s | Two pairs of hands fill both in sync: rice, salmon, salad, dressing (one ingredient each 2 s); plate B gets the larger scoop of rice and the creamy dressing | "Which one's more?" | None |
| 9–13 s | Phone over plate A: Weight Class camera, scan, result screen; then plate B | "≈ [A] cal (estimate)" and "≈ [B] cal (estimate)", the app's own results from that day | None |
| 13–16 s | On plate B's result, change the rice amount in one tap; the total updates | "Fix anything in a tap" | None |
| 16–18 s | Overhead again, both numbers on their plates | End card: "Weight Class. Search it on the App Store." | Optional single line: "Weight Class." |

Use only the numbers the app shows on the day, always with "≈" and "estimate". Never say the scan is right; show the
fix.

**Testing order:** Variant 1 first (our differentiator, MenuFit's winning structure), then 2, then 3. Run each as a
creator post first and Spark the ones that pass `MARKETING.md` §7's bar; on Meta, run the winner as a partnership ad
and duplicate it across ad sets as it holds, the way MenuFit does.

**What was made (9 December 2026).** Four brand ads in this format, with no people, from the app's real screens.
The files, their compliance check and their test plan went to the owner as a package, not into this repository.
- Ads 1A and 1B are Variant 1 as screens: the two logged orders side by side. They're an A/B test of the hook, "Same
  Chick-fil-A run. Two orders." against "The lemonade and sauce are 400 calories."
- Ad 2 is Variant 2 as the app's dish cards.
- Ad 3 is a photo version of Variant 3: two CC0 photos (a Caesar salad and a poke bowl), each scanned once, shown as
  "≈ … estimate".

Brand ads skip the organic step. Test them on TikTok after version 1.2 is live and trial starts reach TikTok
(`MARKETING.md` §7 and §12): one ad group per ad, $20 a day each for 7 days. Hand the winning format to creators as
the filmed version above.

## 8. Compliance

Policies read on 9 December 2026:

- **Meta, Health and Wellness** ([transparency.meta.com/…/health-wellness](https://transparency.meta.com/policies/ad-standards/restricted-goods-services/health-wellness),
  latest dated entry 22 July 2026): ads for dietary, health or weight-loss products "must be targeted to people at least
  18 years or older"; no "side-by-side comparison after the use of a product or transformation for weight loss"; "ads
  must not imply or attempt to generate negative self-perception"; no "distasteful messaging that could make people feel
  negatively about the way they look". Calorie-tracking apps aren't named; we target 18+ regardless.
- **Meta, Privacy Violations and Personal Attributes** ([transparency.meta.com/…/privacy-violations-personal-attributes](https://transparency.meta.com/policies/ad-standards/objectionable-content/privacy-violations-personal-attributes/)):
  "Ads must not contain content that asserts or implies personal attributes", including physical health ("Do you
  have diabetes?" is the page's example of what's not allowed). So no hooks like "Struggling with your weight?".
- **TikTok, Weight Management and Body Image** ([ads.tiktok.com/help/article/tiktok-ads-policy-weight-management](https://ads.tiktok.com/help/article/tiktok-ads-policy-weight-management?lang=en),
  last updated September 2026): no "exaggerated or harmful weight loss or muscle gain claims", nothing promoting
  disordered eating, no suggestion that losing weight is "easy or guaranteed"; weight claims only to "audiences aged 18
  years or older"; no body shaming, no "ideal body type", no claim that appearance decides confidence. The page doesn't
  mention before-and-after images; Meta's rule and ours ban them anyway.
- **House rules** (`MARKETING.md` §6, this brief): no competitor names; never "free" (new accounts need Weight Class
  Premium, and a trial isn't promised); never "healthy", "guilt-free", "safe", "accurate" or "verified"; no weight-loss
  results or promises; every number is an estimate except a chain's own published one; adults only; paid creator
  posts labelled.

What the competitors do that we won't copy: before-and-after bodies and weights (Cal AI's "350 lbs to 217 lbs" and
"315 lbs to 219 lbs" among its top-impression ads; Welmi's bathroom scale going from 76.6 to 62.9 kg), belly close-ups,
fat-burning 3D bodies, "Fat order vs Fit order" and "She won't / She will get results" (MenuFit), "this is why you're
fat" (Cal AI), "Limited Time Free Trial" headlines (Cal AI), "Download today for free" (Cronometer), "It's about
accuracy" (MyFitnessPal), and naming competitors (Welling). The three variants above avoid all of it: no bodies, no
weight, labelled sources and estimates, adults, and a neutral CTA.

## 9. Limits

- **A snapshot.** Ad counts and days running are as of 9 December 2026; 72% of active video ads were under 30 days
  old, so the long-run numbers lean on fewer, older ads. Days running counts from the earliest active ad's start; an
  ad paused and restarted keeps its first date.
- **Ads, not spend.** The Ad Library shows no US spend or reach; duplication, longevity and impression rank are signs
  of what advertisers keep paying for, not results.
- **Labels are one reviewer's judgment** from six frames and a transcript per video; 428 Meta creatives were labelled,
  not all 2,387. Transcripts are machine-made.
- **Small cells.** The side-by-side Meta result rests mostly on MenuFit (9 of 10 winners); the green-screen row is 8
  creatives. Read the format table as direction, not precision.
- **TikTok's Ads Library is Europe-only**, and its name search found no advertiser for Cal AI, Welmi, MenuFit or Fitia.
  Four of its 38 video links had expired. 17 TikTok videos were photo slideshows (no frames to measure).
- **Pinned posts** are in the brand accounts' "latest 30" and inflate the biggest-video ratios (marked in §4).
- **Motion's creative library** was not used (its trial had ended). Welmi's ads mostly target non-English speakers
  reaching the US; Lose It!, MacroFactor and SnapCalorie had no active US Meta ads.
