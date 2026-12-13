# MTN 8 2026 squads: report (13 Dec 2026)

The Squad tab in `samples/sports.html` now shows the real squad for all eight clubs. The Orlando Pirates squad was done earlier and is unchanged. Each club's tab carries its own source note, and the yellow banner names all eight clubs.

Who is in each squad was checked as of 13 Dec 2026. Each club's list started from the user's spreadsheet (`tournament-players.json`). It was then checked against the club site, the PSL match-centre line-ups for 2026/27 and the club's own transfer news.

Bio values follow this order: the club's player page first, then the PSL, then Transfermarkt only where neither gives the value. A dash means no allowed source gives it. A few values found only on ESPN, worldfootball.net or FotMob were dropped, so those cells show a dash. They were five Durban City weights, Siyabonga Msomi's date of birth (Durban City) and Khumoetsile Rathokolo's nationality (Sekhukhune).

Photos are only the existing files in `assets/sports/players/`, each checked against `player-photos-status.json` and each used once. No photo was downloaded, generated or cropped. Nothing in `_held/` was used, and no Pirates photo was changed.

| Club | Players | With photo | Date of birth | Height | Weight |
|---|---|---|---|---|---|
| Mamelodi Sundowns | 40 | 29 | 40 | 36 | 0 |
| Kaizer Chiefs | 34 | 30 | 33 | 29 | 9 |
| Golden Arrows | 41 | 28 | 41 | 41 | 41 |
| Sekhukhune United | 37 | 7 | 34 | 18 | 0 |
| AmaZulu | 32 | 0 | 32 | 11 | 0 |
| Polokwane City | 32 | 0 | 27 | 17 | 0 |
| Durban City | 31 | 0 | 25 | 12 | 0 |

`still_need_photo` in `player-photos-status.json` now lists exactly the 153 players on these seven squads who have no photo. AmaZulu has none because all 27 archive files were half-face promo graphics, as already noted in `archive_problems`.

## Mamelodi Sundowns
- **Who is current.** The club's squad page (sundownsfc.co.za) still shows 2025/26 and has none of the mid-2026 signings. The current squad and shirt numbers come from the PSL line-ups for Oct–Dec 2026 and from transfer news of 22–23 Sep 2026.
- **Bio sources.**
  - Date of birth: the club's player page for 15 players, Transfermarkt for the other 25.
  - Height: all from Transfermarkt, because the club gives none.
  - Weight: no source gives one.
- **Changes from the sheet.**
  - Seven MTN 8 players were added: Mailula, Goss, Siyanda Ndlovu, Matuludi, Thabo Cele, van Wyk and Letlhaku.
  - Also added: Bennet Mokoena (#46) and Lazola Maku (#47), from PSL matchday squads.
  - Also added: Wandile Dube (#45, a number that only Transfermarkt gives) and Deano van Rooyen (no number). Both signed in Sep 2026, and the existing `vanrooyen.jpg` is used for him.
  - Jody February has left: he is on loan at Siwelele.
- **Doubtful.**
  - Khoza is shown as #42 (club page and PSL); the sheet says #2.
  - Lunga is shown as #5 (PSL); the club page says #29.
  - Mvala is shown as #40, Defender (PSL); his club page is stale.
  - The club's live site spells "Lethlaku"; the PSL spells "Letlhaku".
  - Mdunyelwa's date of birth: the club says 2001-07-06 (used), Transfermarkt says 1999-06-06.
  - Siyanda Ndlovu (born Mthanti) has his date of birth from Transfermarkt only, and FotMob gives a different year.
  - Pieterse, Saleng, van Rooyen and Dube have played no 2026/27 matchday squad yet.

## Kaizer Chiefs
- **Who is current.** The club squad page (kaizerchiefs.com/senior-team) is current. It was checked against the Carling Knockout final line-up of 12 Dec 2026. Elias Mokwana (#14, signed 4 Nov) was added.
- **Bio sources.** Height, weight and date of birth come from the club's player pages. Where a page says N/A, the height or date of birth comes from Transfermarkt. That covers nine heights, Mabaso's date of birth, and Mokwana's height and date of birth. Weights appear only where the club gives one.
- **Names resolved.**
  - "Mtasingwa" is Adolf Mtasingwa Bitegeko (#22).
  - The goalkeeper's spelling is Petersen.
  - Renaldo Leaner is at Chiefs (#16, from Sekhukhune, Jul 2026).
- **Changes from the sheet.**
  - Dortley now wears #24, not #14.
  - The club lists Flavio Silva as Portugal.
  - Shabalala, Duba and Mmodi are grouped as midfielders, as the club groups them.
- **Doubtful.**
  - Solomons: the club and Transfermarkt disagree on his date of birth and height. The club values are used.
  - Mokwana's date of birth is 8 Sep 1999 on Transfermarkt; a SAFA citation gives 25 Jul.
  - Shinga and Mazhamba have no 2026/27 appearances.

## Golden Arrows
- **Who is current.** The club's 1st-team page (goldenarrowsfc.com) was used, plus six players with live club profiles who are missing from it: Dion, Van Neel, Nguse, Mandla, Nkosi and Buthelezi. Each has 2026/27 games or a 2026 signing. Nduduzo Moli (#11) was added from the squad page.
- **Bio sources.** Every value comes from the club's player profiles. Transfermarkt was not used.
- **Names resolved.**
  - "Angnikoi" is Eroine Agnikoi; his profile spells it "Erione".
  - "Ousmane" is Ousmane Barry.
  - Junior Dion and Sede Junior Dion are one player. The club calls him Ivorian; the sheet said Chad.
  - The club spells "Tshenzheleni Radzhadzhi" on his profile and "Tshadzheleni" on the squad page.
- **Doubtful.**
  - Fabisch's club height of 1.60 m looks wrong (ESPN gives about 1.78 m). It is shown as the club gives it.
  - Moniso and Agnikoi both show #26 on the club site.
  - Shezi is #3 on the club site and #52 elsewhere.
  - Ngcobo is #31, not the sheet's #32.
  - Positions come from each profile's abbreviation, so Gasa and Sithole are midfielders.

## Sekhukhune United
- **Who is current.** The club's squad page is several seasons out of date, and the source note says so. The squad comes from the 2026/27 MTN 8 and league line-ups up to 5 Dec, the Transfermarkt 2026/27 squad list and the club's transfer statements from Jun–Sep 2026. The PSL site could not be reached for this club.
- **Who left.** 24 players in the sheet are gone, including Leaner (Chiefs), Makgalwa (Simba SC), Mntambo (retired), Monare, Langa, Mohamme, Boyeli, Baartman and Mbule. Eight more appear only on the stale page.
- **Names resolved.** All twelve surname-only MTN 8 rows, for example Ndlozi is Siyabonga Ndlozi and Khupe is Givemore Khuphe.
  - The sheet's "Sphiwe Mahlangu" row is Thabang Mahlangu (#9); Sphiwe left in Jul 2026.
  - The sheet's "Tshepo Mokoena" is Tshepo Mokoane (#31).
  - Mashiloane is listed "on loan from Orlando Pirates", using his existing photo. Ndlozi uses his existing photo, which shows him in a Pirates kit.
- **Bio sources.** The club's player pages give a date of birth only for Ohizu and Mncube. All other dates of birth and heights come from Transfermarkt. No source gives weights.
- **Doubtful.**
  - Letlapa: his club page (from 2021) gives 1992-11-30, which conflicts with his age. Transfermarkt's 2003-08-08 is used.
  - Mokoane: the club's old "tshepo-mokoena" page looks like a different, earlier player. Transfermarkt's date of birth is used, and the `tshepo-mokoena.jpg` photo is **not** used for him (see `photos_not_used_left_club`).
  - Mojela's and Kazeem's Transfermarkt dates of birth look like a copy error and a placeholder, so they are left blank.
  - Ohizu's club page says South Africa; the sheet and FotMob say Nigeria.
  - Diomandé (no number) and Mampuru have played no 2026/27 games.
  - Sangweni's first name is unconfirmed (also seen as "Siphelele").

## AmaZulu
- **Who is current.** The club's "Our Players" archive (amazulufc.com, 31 profiles) matches the PSL line-ups to 5 Dec. Thapelo Matlhoko (#21) was added from the PSL line-ups. Nobody in the sheet has left.
- **Bio sources.**
  - Date of birth: the club's player pages.
  - Height: the club for seven players; Transfermarkt for Allan, Hanamub, Fielies and Ekstein.
  - Weight: no source gives one.
- **Names resolved to the club's spelling:** Maqokolo, Kgomotjo Lekoloane, Sphamandla Zikhali and Faveur Kouassi.
- **Doubtful.**
  - The club and Transfermarkt disagree on several dates of birth (club values used). The biggest gap is Maqokolo: 2004 at the club, 2002 on Transfermarkt.
  - Johnson's height is printed "1.82cm" (taken as 1.82 m).
  - Ryan Moon has an old profile but is not in the archive, so he was left out.

## Polokwane City
- **Who is current.** polokwanecityfc.co.za errors, and polokwanecity.com shows the 2025/26 squad. The squad and numbers come from the PSL line-ups for Aug–Dec 2026. Eleven surname-only rows were resolved (e.g. "Kelp" is Sapholwethu Kelepu, "Nikon" is Bulelani Nikani). Twelve players have left, including Matuludi to Sundowns and Ramabu to Sekhukhune.
- **Bio sources.** Dates of birth and heights all come from Transfermarkt, because neither the club nor the PSL gives them. No source gives weights.
- **Doubtful.**
  - Modise is Malebogo on the PSL and Gadinkame on Transfermarkt; they are assumed to be the same player.
  - Mosotho's name differs between sources, so his date of birth is left blank.
  - Sthabiso Ngwenya (no number), Gwangqa and Marema (also called Tlolane) have no 2026/27 line-up appearance.
  - Kopamotse has no date of birth or height.
  - Ayanda Ngwenya wears #60 in the PSL line-ups; the sheet says #1.

## Durban City
- **Who is current.** The club site (durbancityfc.com) has no squad page. The squad is everyone in Durban City's 2026/27 PSL line-ups, 8 Aug to 8 Dec, checked against the club's signings and departures posts.
  - "Lubumba" is Jean Lwamba.
  - "Mokone" is John Mokone.
  - "Msomi" is Siyabonga Msomi.
  - Keet and Mtshali retired, Jalai is on loan and Kamatuka has left.
- **Bio sources.** Dates of birth and heights come from Transfermarkt. No allowed source gives weights; the ESPN weights were dropped.
- **Doubtful.**
  - Ethan Brooks's date of birth is blank because sources conflict.
  - Mxolisi Bhengu's date of birth is 12 Oct 2004 (Transfermarkt); 10 Dec also appears.
  - Kabelo Mofokeng is shown at Siwelele by Transfermarkt but was still on Durban City's bench on 8 Dec, so he is kept.
  - Eleven older names on stats sites (Jodwana, Zondi and others) are in no 2026/27 matchday squad and were left out.

## News people (`tools/sports-news.rb`)
- 81 photo players were added to PEOPLE with their club, position and photo. Wherever a surname is shared with another person on any squad or in PEOPLE, or is an ordinary word, the regex uses the full name. Examples: Daniel Cardoso next to coach Miguel Cardoso, Kekana, Zwane, Ndlovu, Ngcobo, Cross, Sales and Silva.
- The existing "Adolf Mtasingwa" entry got the Bitegeko photo.
- `data/sports/mtn8-news.json` and `.js` were not regenerated or committed.
- **Left for a decision:**
  - Three older entries use surname-only regexes that now also match players on these squads: Miguel Cardoso `/Cardoso/` matches Daniel Cardoso, Thalente Mbatha `/Mbatha/` matches Phabonke Mbatha, and Nkosingiphile Ngcobo `/Ngcobo/` matches Xolani and Minenhle Ngcobo.
  - The `padime` key appears twice in PEOPLE (already there before).
  - Deano van Rooyen's PEOPLE entry still says ORL.

## Checks
Playwright (Chromium, file://, `--allow-file-access-from-files`) loaded every club's Squad tab at 360, 390 and 1440 px: 24 of 24 pass. There are no JS errors, no broken images and no page-level horizontal scroll.
