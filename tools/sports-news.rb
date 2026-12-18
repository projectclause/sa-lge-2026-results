# South African Sports Data: MTN 8 news topics.
# Reads Google News for MTN 8 coverage, keeps real news (no betting blogs), groups headlines from different outlets
# that cover the same story into one topic, tags the clubs and people each headline names, and marks every report as
# South African or International by outlet. Writes data/sports/mtn8-news.json, which samples/sports.html reads.
#
# Topic headlines, leads and key details:
# - with ANTHROPIC_API_KEY set (the hourly GitHub job), Claude writes them from the headlines only;
# - otherwise the simple rules below are used (the earliest result headline, a plain list of who reported it);
# - anything in data/sports/mtn8-news-edits.json (written by a person) wins and is never overwritten.
# Nothing is invented: every detail must come from a linked report.
#
# Usage: ruby tools/sports-news.rb            (fetches Google News, a few seconds apart)
#        SPORTS_NEWS_CACHE=dir ruby tools/sports-news.rb   (reads saved RSS files *.xml from dir instead)
require "json"
require "net/http"
require "time"
require "cgi"

ROOT = File.expand_path("..", __dir__)
# One run per competition: SPORTS_COMP=mtn8 (default), prem, carling or derby. Each writes its own stories file.
COMP = (ENV["SPORTS_COMP"] || "mtn8").downcase
TODAY = Time.now.utc.strftime("%F")
CFG = {
  "mtn8" => { name: "MTN 8", season: { from: "2026-07-15", to: "2026-10-25" },
              queries: ["MTN8 semi-final", "MTN8 Golden Arrows", "MTN8 final", "MTN8 quarter-final", "MTN8"],
              must: /\bMTN ?8\b/i, rounds: ["Quarter-finals", "Semi-finals", "Final"] },
  "prem" => { name: "Betway Premiership", season: { from: "2026-08-01", to: TODAY },
              queries: ["Betway Premiership", "Betway Premiership result", "Betway Premiership Sundowns", "Betway Premiership Orlando Pirates", "Betway Premiership Kaizer Chiefs", "PSL log"],
              must: /\b(Betway Premiership|Premiership)\b/i, rounds: :months },
  "carling" => { name: "Carling Knockout", season: { from: "2026-10-10", to: "2026-12-20" },
                 queries: ["Carling Knockout", "Carling Knockout final", "Carling Knockout semi-final", "Carling Knockout quarter-final", "Carling Knockout last 16"],
                 must: /\b(Carling|Knockout|CKO)\b/i, rounds: ["Round of 16", "Quarter-finals", "Semi-finals", "Final"] },
  "derby" => { name: "Soweto Derby", season: { from: "2026-10-20", to: TODAY },
               queries: ["Soweto Derby", "Soweto derby Pirates Chiefs", "Pirates Chiefs derby"],
               must: /\b(Soweto derby|derby)\b/i, rounds: :months }
}.fetch(COMP) { abort "SPORTS_COMP must be one of mtn8, prem, carling, derby" }
OUT = File.join(ROOT, "data/sports/#{COMP}-news.json")
EDITS = File.join(ROOT, "data/sports/#{COMP}-news-edits.json")
SEASON = CFG[:season]
QUERIES = CFG[:queries]
MUST = CFG[:must]
ROUNDS = CFG[:rounds] == :months ? nil : CFG[:rounds]
round_of = ->(d) { ROUNDS ? nil : Time.parse(d).strftime("%B %Y") } # leagues: stories by month

CLUBS = {
  "SUN" => /\b(Mamelodi Sundowns|Sundowns|Downs|Masandawana)\b/i,
  "ORL" => /\b(Orlando Pirates|Pirates|Bucs|Buccaneers)\b/i,
  "KAI" => /\b(Kaizer Chiefs|Chiefs|Amakhosi)\b/i,
  "SEK" => /\b(Sekhukhune United|Sekhukhune|Babina Noko)\b/i,
  "AMA" => /\b(AmaZulu|Usuthu)\b/i,
  "DUR" => /\b(Durban City)\b/i,
  "POL" => /\b(Polokwane City|Rise and Shine)\b/i,
  "ARR" => /\b(Golden Arrows|Arrows|Abafana Bes.?thende)\b/i,
  "STE" => /\b(Stellenbosch)\b/i, "TSG" => /\b(TS Galaxy|Rockets)\b/i, "CHI" => /\b(Chippa United|Chippa|Chilli Boys)\b/i,
  "RIC" => /\b(Richards Bay|Natal Rich Boyz)\b/i, "MAR" => /\b(Marumo Gallants|Gallants)\b/i, "SIW" => /\b(Siwelele)\b/i,
  "MIL" => /\b(Milford)\b/i, "KRU" => /\b(Kruger United)\b/i
}.freeze

# People are added only with the club and role a report states; "img" is a photo Preamble supplied (a person's tags in data/sports/mtn8-found-reports.json
# come from reading the article); nobody is added from memory. club nil = not a club (e.g. police).
PEOPLE = [
  { "k" => "mokoena", "n" => "Teboho Mokoena", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/teboho-mokoena.jpg", "re" => /\bTeboho Mokoena\b|\bT\. Mokoena\b/ },
  { "k" => "rayners", "n" => "Iqraam Rayners", "club" => "SUN", "role" => "Player", "img" => "assets/sports/players/mamelodi-sundowns/iqraam-rayners.jpg", "re" => /\bRayners\b/ },
  { "k" => "williams", "n" => "Ronwen Williams", "club" => "SUN", "role" => "Goalkeeper", "img" => "assets/sports/players/mamelodi-sundowns/ronwen-williams.jpg", "re" => /\bRonwen Williams\b/ },
  { "k" => "matthews", "n" => "Tashreeq Matthews", "club" => "SUN", "role" => "Winger", "img" => "assets/sports/players/mamelodi-sundowns/tashreeq-matthews.jpg", "re" => /\bTashreeq Matthews\b/ },
  { "k" => "matuludi", "n" => "Thabang Matuludi", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/thabang-matuludi.jpg", "re" => /\bMatuludi\b/ },
  { "k" => "mailula", "n" => "Cassius Mailula", "club" => "SUN", "role" => "Player", "img" => "assets/sports/players/mamelodi-sundowns/cassius-mailula.jpg", "re" => /\bMailula\b/ },
  { "k" => "vanwyk", "n" => "Antonio van Wyk", "club" => "SUN", "role" => "Player", "img" => "assets/sports/players/mamelodi-sundowns/antonio-van-wyk.jpg", "re" => /\b[Vv]an Wyk\b/ },
  { "k" => "allende", "n" => "Marcelo Allende", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/marcelo-allende.jpg", "re" => /\bAllende\b/ },
  { "k" => "modiba", "n" => "Aubrey Modiba", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/aubrey-modiba.jpg", "re" => /\bModiba\b/ },
  { "k" => "ndlovu", "n" => "Siyanda Ndlovu", "club" => "SUN", "role" => "Player", "img" => "assets/sports/players/mamelodi-sundowns/siyanda-ndlovu.jpg", "re" => /\bSiyanda Ndlovu\b|\bNdlovu:/ },
  { "k" => "cardoso", "n" => "Miguel Cardoso", "club" => "SUN", "role" => "Coach", "re" => /(?<!Daniel )\bCardoso\b/ },
  { "k" => "ouaddou", "n" => "Abdeslam Ouaddou", "club" => "ORL", "role" => "Coach", "img" => "assets/sports/staff/orlando-pirates/abdeslam-ouaddou.jpg", "re" => /\bOuaddou\b/ },
  { "k" => "chaine", "n" => "Sipho Chaine", "club" => "ORL", "role" => "Goalkeeper", "img" => "assets/sports/players/orlando-pirates/sipho-chaine.jpg", "re" => /\bChaine\b/ },
  { "k" => "lungu", "n" => "Gamphani Lungu", "club" => "ORL", "role" => "Forward", "img" => "assets/sports/players/orlando-pirates/gamphani-lungu.jpg", "re" => /\bLungu\b/ },
  { "k" => "mbuthuma", "n" => "Yanela Mbuthuma", "club" => "ORL", "role" => "Striker", "img" => "assets/sports/players/orlando-pirates/yanela-mbuthuma.jpg", "re" => /\bMbuthuma\b/ },
  { "k" => "mokobodi", "n" => "Thapelo Mokobodi", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/thapelo-mokobodi.jpg", "re" => /\bMokobodi\b/ },
  { "k" => "sebelebele", "n" => "Kamogelo Sebelebele", "club" => "ORL", "role" => "Right-back", "img" => "assets/sports/players/orlando-pirates/kamogelo-sebelebele.jpg", "re" => /\bSebelebele\b/ },
  { "k" => "hotto", "n" => "Deon Hotto", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/deon-hotto.jpg", "re" => /\bHotto\b/ },
  { "k" => "maswanganyi", "n" => "Patrick Maswanganyi", "club" => "ORL", "role" => "Player", "img" => "assets/sports/players/maswanganyi.jpg", "re" => /\bMaswanganyi\b/ },
  { "k" => "padime", "n" => "Mpho Padime", "club" => "ORL", "role" => "Player", "re" => /\bPadime\b/ },
  { "k" => "nduli", "n" => "Sihle Nduli", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/sihle-nduli.jpg", "re" => /\bNduli\b/ },
  { "k" => "mariko", "n" => "Abdoulaye Mariko", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/mariko.jpg", "re" => /\bMariko\b/ }, # Soccer Laduma, 18 Aug 2026; no MTN 8 report names him yet
  { "k" => "sibisi", "n" => "Nkosinathi Sibisi", "club" => "ORL", "role" => "Captain", "img" => "assets/sports/players/orlando-pirates/nkosinathi-sibisi.jpg", "re" => /\bSibisi\b/ },
  { "k" => "seema", "n" => "Lebone Seema", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/lebone-seema.jpg", "re" => /\bSeema\b/ },
  { "k" => "makhaula", "n" => "Makhehleni Makhaula", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/makhehleni-makhaula.jpg", "re" => /\bMakhaula\b/ }, # on the squad page; no MTN 8 report names him yet
  { "k" => "moremi", "n" => "Tshepang Moremi", "club" => "ORL", "role" => "Winger", "img" => "assets/sports/players/orlando-pirates/tshepang-moremi.jpg", "re" => /\bMoremi\b/ },
  { "k" => "dejong", "n" => "Andre de Jong", "club" => "ORL", "role" => "Forward", "img" => "assets/sports/players/orlando-pirates/andre-de-jong.jpg", "re" => /\b[Dd]e Jong\b/ }, # on the squad page; no MTN 8 report names him yet
  { "k" => "nemtajela", "n" => "Masindi Nemtajela", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/masindi-nemtajela.jpg", "re" => /\bNemtajela\b/ }, # on the squad page; no MTN 8 report names him yet
  { "k" => "makgopa", "n" => "Evidence Makgopa", "club" => "ORL", "role" => "Forward", "img" => "assets/sports/players/orlando-pirates/evidence-makgopa.jpg", "re" => /\bMakgopa\b/ },
  { "k" => "rapoo", "n" => "Neo Rapoo", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/neo-rapoo.jpg", "re" => /\bRapoo\b/ },
  { "k" => "mbatha", "n" => "Thalente Mbatha", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/thalente-mbatha.jpg", "re" => /(?<!Phabonke )\bMbatha\b/ },
  { "k" => "kdlamini", "n" => "Kabelo Dlamini", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/kabelo-dlamini.jpg", "re" => /\bKabelo Dlamini\b/ },
  { "k" => "luthuli", "n" => "Sifiso Luthuli", "club" => "ORL", "role" => "Forward", "img" => "assets/sports/players/orlando-pirates/sifiso-luthuli.jpg", "re" => /\bLuthuli\b/ },
  { "k" => "radiopane", "n" => "Boitumelo Radiopane", "club" => "ORL", "role" => "Forward", "img" => "assets/sports/players/orlando-pirates/boitumelo-radiopane.jpg", "re" => /\bRadiopane\b/ },
  { "k" => "mmolai", "n" => "Matome Mmolai", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/matome-mmolai.jpg", "re" => /\bMmolai\b/ },
  { "k" => "xoki", "n" => "Tapelo Xoki", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/tapelo-xoki.jpg", "re" => /\bXoki\b/ },
  { "k" => "pedersen", "n" => "Sebastian Pedersen", "club" => "ORL", "role" => "Forward", "img" => "assets/sports/players/orlando-pirates/sebastian-pedersen.jpg", "re" => /\bPedersen\b/ },
  { "k" => "appollis", "n" => "Oswin Appollis", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/oswin-appollis.jpg", "re" => /\bAppollis\b/ },
  { "k" => "mthiyane", "n" => "Mthetheleli Mthiyane", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/mthetheleli-mthiyane.jpg", "re" => /\bMthiyane\b/ },
  { "k" => "boon", "n" => "Dublin Boon", "club" => "ORL", "role" => "Goalkeeper", "img" => "assets/sports/players/orlando-pirates/dublin-boon.jpg", "re" => /\bDublin Boon\b/ },
  { "k" => "szulu", "n" => "Sbangani Zulu", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/sbangani-zulu.jpg", "re" => /\bSbangani Zulu\b/ },
  { "k" => "padime", "n" => "Mpho Padime", "club" => "ORL", "role" => "Winger", "img" => "assets/sports/players/orlando-pirates/mpho-padime.jpg", "re" => /\bP h?adime\b/x },
  { "k" => "monyepao", "n" => "Zoëy Monyepao", "club" => "ORL", "role" => "Goalkeeper", "img" => "assets/sports/players/orlando-pirates/zoey-monyepao.jpg", "re" => /\bMonyepao\b/ },
  { "k" => "braithwaite", "n" => "Reece Braithwaite", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/reece-braithwaite.jpg", "re" => /\bBraithwaite\b/ },
  { "k" => "chabatsane", "n" => "Mpho Chabatsane", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/mpho-chabatsane.jpg", "re" => /\bChabatsane\b/ },
  { "k" => "derbyshire", "n" => "Cristian Derbyshire", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/cristian-derbyshire.jpg", "re" => /\bDerbyshire\b/ },
  { "k" => "msendami", "n" => "Daniel Msendami", "club" => "ORL", "role" => "Player", "img" => "assets/sports/players/msendami.jpg", "re" => /\bMsendami\b/ },
  { "k" => "dansin", "n" => "Cemran Dansin", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/cemran-dansin.jpg", "re" => /\bDansin\b/ },
  { "k" => "ngwato", "n" => "Bohlale Ngwato", "club" => "ORL", "role" => "Forward", "img" => "assets/sports/players/orlando-pirates/bohlale-ngwato.jpg", "re" => /\bNgwato\b/ },
  { "k" => "masilela", "n" => "Simphiwe Masilela", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/simphiwe-masilela.jpg", "re" => /\bSimphiwe Masilela\b/ },
  { "k" => "kgositsile", "n" => "Kabelo Kgositsile", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/kabelo-kgositsile.jpg", "re" => /\bKgositsile\b/ },
  { "k" => "sigomoshe", "n" => "Bulelani Sigomoshe", "club" => "ORL", "role" => "Defender", "img" => "assets/sports/players/orlando-pirates/bulelani-sigomoshe.jpg", "re" => /\bSigomoshe\b/ },
  { "k" => "nkota", "n" => "Mohau Nkota", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/mohau-nkota.jpg", "re" => /\bNkota\b/ },
  { "k" => "mabuza", "n" => "Bheki Mabuza", "club" => "ORL", "role" => "Midfielder", "img" => "assets/sports/players/orlando-pirates/bheki-mabuza.jpg", "re" => /\bBheki Mabuza\b/ },
  { "k" => "vanrooyen", "n" => "Deano van Rooyen", "club" => "ORL", "role" => "Player", "img" => "assets/sports/players/vanrooyen.jpg", "re" => /\bDeano van Rooyen\b/i },
  { "k" => "mashiloane", "n" => "Tshepo Mashiloane", "club" => "ORL", "role" => "Right-back, on loan at Sekhukhune", "img" => "assets/sports/players/mashiloane.jpg", "re" => /\bMashiloane\b/ },
  { "k" => "andiswabooysen", "n" => "Andiswa Booysen", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/andiswa-booysen.jpg", "re" => /\bAndiswa\s+Booysen\b/ },
  { "k" => "athandilemoniso", "n" => "Athandile Moniso", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/athandile-moniso.jpg", "re" => /\bAthandile\s+Moniso\b/ },
  { "k" => "gcinankosi", "n" => "Gcina Nkosi", "club" => "ARR", "role" => "Forward", "img" => "assets/sports/players/golden-arrows/gcina-nkosi.jpg", "re" => /\bGcina\s+Nkosi\b/ },
  { "k" => "hlumelomandla", "n" => "Hlumelo Mandla", "club" => "ARR", "role" => "Forward", "img" => "assets/sports/players/golden-arrows/hlumelo-mandla.jpg", "re" => /\bHlumelo\s+Mandla\b/ },
  { "k" => "jonahfabisch", "n" => "Jonah Fabisch", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/jonah-fabisch.jpg", "re" => /\bJonah\s+Fabisch\b/ },
  { "k" => "katlegomoloi", "n" => "Katlego Moloi", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/katlego-moloi.jpg", "re" => /\bKatlego\s+Moloi\b/ },
  { "k" => "ousmanebarry", "n" => "Ousmane Barry", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/ousmane-barry.jpg", "re" => /\bOusmane\s+Barry\b/ },
  { "k" => "sedejuniordion", "n" => "Sede Junior Dion", "club" => "ARR", "role" => "Forward", "img" => "assets/sports/players/golden-arrows/sede-junior-dion.jpg", "re" => /\bSede\s+Junior\s+Dion\b/ },
  { "k" => "sifisomazibuko", "n" => "Sifiso Mazibuko", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/sifiso-mazibuko.jpg", "re" => /\bSifiso\s+Mazibuko\b/ },
  { "k" => "siphesihlebuthelezi", "n" => "Siphesihle Buthelezi", "club" => "ARR", "role" => "Forward", "img" => "assets/sports/players/golden-arrows/siphesihle-buthelezi.jpg", "re" => /\bSiphesihle\s+Buthelezi\b/ },
  { "k" => "tyresemncube", "n" => "Tyrese Mncube", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/tyrese-mncube.jpg", "re" => /\bTyrese\s+Mncube\b/ },
  { "k" => "asenelevelebayi", "n" => "Asenele Velebayi", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/asenele-velebayi.jpg", "re" => /\bAsenele\s+Velebayi\b/ },
  { "k" => "takalanimazhamba", "n" => "Takalani Mazhamba", "club" => "KAI", "role" => "Goalkeeper", "img" => "assets/sports/players/kaizer-chiefs/takalani-mazhamba.jpg", "re" => /\bTakalani\s+Mazhamba\b/ },
  { "k" => "katlegontsabeleng", "n" => "Katlego Ntsabeleng", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/katlego-ntsabeleng.jpg", "re" => /\bKatlego\s+Ntsabeleng\b/ },
  { "k" => "kutlwanolethlaku", "n" => "Kutlwano Lethlaku", "club" => "SUN", "role" => "Forward", "img" => "assets/sports/players/mamelodi-sundowns/kutlwano-lethlaku.jpg", "re" => /\bKutlwano\s+Lethlaku\b/ },
  { "k" => "thabocele", "n" => "Thabo Cele", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/thabo-cele.jpg", "re" => /\bThabo\s+Cele\b/ },
  { "k" => "ricardogoss", "n" => "Ricardo Goss", "club" => "SUN", "role" => "Goalkeeper", "img" => "assets/sports/players/mamelodi-sundowns/ricardo-goss.jpg", "re" => /\bRicardo\s+Goss\b/ },
  { "k" => "wandiledube", "n" => "Wandile Dube", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/wandile-dube.jpg", "re" => /\bWandile\s+Dube\b/ },
  { "k" => "bennetmokoena", "n" => "Bennet Mokoena", "club" => "SUN", "role" => "Forward", "img" => "assets/sports/players/mamelodi-sundowns/bennet-mokoena.jpg", "re" => /\bBennet\s+Mokoena\b/ },
  { "k" => "lazolamaku", "n" => "Lazola Maku", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/lazola-maku.jpg", "re" => /\bLazola\s+Maku\b/ },
  { "k" => "eliasmokwana", "n" => "Elias Mokwana", "club" => "KAI", "role" => "Forward", "img" => "assets/sports/players/kaizer-chiefs/elias-mokwana.jpg", "re" => /\bElias\s+Mokwana\b/ },
  { "k" => "nduduzomoli", "n" => "Nduduzo Moli", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/nduduzo-moli.jpg", "re" => /\bNduduzo\s+Moli\b/ },
  { "k" => "shandu", "n" => "Bandile Shandu", "club" => "DUR", "role" => "Defender", "img" => "assets/sports/players/durban-city/bandile-shandu.jpg", "re" => /\bBandile\s+Shandu\b/ },
  { "k" => "sirino", "n" => "Gastón Sirino", "club" => "DUR", "role" => "Midfielder", "img" => "assets/sports/players/durban-city/leandro-gaston-sirino-rodriguez.jpg", "re" => /\bSirino\b/ },
  { "k" => "koapeng", "n" => "Letsie Koapeng", "club" => "DUR", "role" => "Forward", "img" => "assets/sports/players/durban-city/letsie-koapeng.jpg", "re" => /\bLetsie\s+Koapeng\b/ },
  { "k" => "sifumba", "n" => "Luphumlo Sifumba", "club" => "DUR", "role" => "Midfielder", "img" => "assets/sports/players/durban-city/luphumlo-sifumba.jpg", "re" => /\bLuphumlo\s+Sifumba\b/ },
  { "k" => "ncanana", "n" => "Siphamandla Ncanana", "club" => "DUR", "role" => "Defender", "img" => "assets/sports/players/durban-city/siphamandla-ncanana.jpg", "re" => /\bSiphamandla\s+Ncanana\b/ },
  { "k" => "morris", "n" => "Tashreeq Morris", "club" => "DUR", "role" => "Forward", "img" => "assets/sports/players/durban-city/tashreeq-morris.jpg", "re" => /\bTashreeq\s+Morris\b/ },
  { "k" => "domingo", "n" => "Haashim Domingo", "club" => "DUR", "role" => "Midfielder", "img" => "assets/sports/players/durban-city/haashim-domingo.jpg", "re" => /\bHaashim\s+Domingo\b/ },
  { "k" => "nodada", "n" => "Thabo Nodada", "club" => "DUR", "role" => "Midfielder", "img" => "assets/sports/players/durban-city/thabo-nodada.jpg", "re" => /\bThabo\s+Nodada\b/ },
  { "k" => "ndaba", "n" => "Nkosikhona Ndaba", "club" => "ORL", "role" => "Player", "img" => "assets/sports/players/orlando-pirates/nkosikhona-ndaba.jpg", "re" => /\bNdaba\b/ },
  { "k" => "dladla", "n" => "Pitso Dladla", "club" => "ARR", "role" => "Coach", "re" => /\bDladla\b/ },
  { "k" => "dion", "n" => "Junior Dion", "club" => "ARR", "role" => "Striker", "re" => /\bJunior Dion\b|\bDion\b/ },
  { "k" => "shezi", "n" => "Khulekani Shezi", "club" => "ARR", "role" => "Right-back", "img" => "assets/sports/players/golden-arrows/khulekani-shezi.jpg", "re" => /\bShezi\b/ },
  { "k" => "pkhumalo", "n" => "Philani Khumalo", "club" => "ARR", "role" => "Player", "img" => "assets/sports/players/golden-arrows/philani-khumalo.jpg", "re" => /\bPhilani Khumalo\b/ },
  { "k" => "dacruz", "n" => "Fernando Da Cruz", "club" => "KAI", "role" => "Coach", "re" => /\bDa Cruz\b/ },
  { "k" => "petersen", "n" => "Brandon Petersen", "club" => "KAI", "role" => "Goalkeeper", "img" => "assets/sports/players/kaizer-chiefs/brandon-petersen.jpg", "re" => /\bBrandon Petersen\b/ },
  { "k" => "mtasingwa", "n" => "Adolf Mtasingwa", "club" => "KAI", "role" => "Player", "img" => "assets/sports/players/kaizer-chiefs/adolf-bitegeko.jpg", "re" => /\bMtasingwa\b/ },
  { "k" => "ngcobo", "n" => "Nkosingiphile Ngcobo", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/nkosingiphile-ngcobo.jpg", "re" => /(?<!Xolani |Minenhle )\bNgcobo\b/ },
  { "k" => "kaze", "n" => "Cedric Kaze", "club" => "SEK", "role" => "Coach", "re" => /\bKaze\b/ },
  { "k" => "letlapa", "n" => "Vuyo Letlapa", "club" => "SEK", "role" => "Player", "img" => "assets/sports/players/sekhukhune-united/vuyo-letlapa.jpg", "re" => /\bLetlapa\b/ },
  { "k" => "khupe", "n" => "Givemore Khupe", "club" => "SEK", "role" => "Player", "re" => /\bKhupe\b/ },
  { "k" => "rammala", "n" => "Ellis Rammala", "club" => "SEK", "role" => "Winger", "re" => /\bRammala\b/ },
  { "k" => "mokoane", "n" => "Tshepo Mokoane", "club" => "SEK", "role" => "Player", "img" => "assets/sports/players/sekhukhune-united/tshepo-mokoane.jpg", "re" => /\bMokoane\b/ },
  { "k" => "ngwenya", "n" => "Thandolwenkosi Ngwenya", "club" => "AMA", "role" => "Forward", "img" => "assets/sports/players/amazulu/thandolwenkosi-ngwenya.jpg", "re" => /\bNgwenya\b/ },
  { "k" => "fielies", "n" => "Taariq Fielies", "club" => "AMA", "role" => "Defender", "img" => "assets/sports/players/amazulu/taariq-fielies.jpg", "re" => /\bFielies\b/ },
  { "k" => "lwamba", "n" => "Jean Lwamba", "club" => "DUR", "role" => "Player", "img" => "assets/sports/players/durban-city/jean-lwamba.jpg", "re" => /\bLwamba\b/ },
  { "k" => "poggenpoel", "n" => "Brooklyn Poggenpoel", "club" => "DUR", "role" => "Midfielder", "re" => /\bPoggenpoel\b/ },
  { "k" => "benyoussef", "n" => "Khalil Ben Youssef", "club" => "DUR", "role" => "Coach", "re" => /\bBen Youssef\b/ },
  { "k" => "bdlamini", "n" => "Bonginkosi Dlamini", "club" => "POL", "role" => "Player", "img" => "assets/sports/players/polokwane-city/bonginkosi-dlamini.jpg", "re" => /\bBonginkosi Dlamini\b/ },
  { "k" => "molokwane", "n" => "Tidimalo Molokwane", "club" => "POL", "role" => "Striker", "img" => "assets/sports/players/polokwane-city/tidimalo-molokwane.jpg", "re" => /\bMolokwane\b/ },
  { "k" => "moloto", "n" => "Willy Moloto", "club" => "POL", "role" => "Coach", "re" => /\bMoloto\b/ },
  { "k" => "netshiunda", "n" => "Robert Netshiunda", "club" => nil, "role" => "KZN police spokesperson", "re" => /\bNetshiunda\b/ },
  { "k" => "mosikili", "n" => "Tebello Mosikili", "club" => nil, "role" => "NATJOINTS co-chair", "re" => /\bMosikili\b/ },
  # players with a club photo on the Squad tab (13 Dec 2026); a full-name regex wherever the surname is shared with someone else here or is an ordinary word
  { "k" => "onyango", "n" => "Denis Onyango", "club" => "SUN", "role" => "Goalkeeper", "img" => "assets/sports/players/mamelodi-sundowns/denis-onyango.jpg", "re" => /\bDenis Onyango\b/ },
  { "k" => "pieterse", "n" => "Reyaad Pieterse", "club" => "SUN", "role" => "Goalkeeper", "img" => "assets/sports/players/mamelodi-sundowns/reyaad-pieterse.jpg", "re" => /\bPieterse\b/ },
  { "k" => "ndamane", "n" => "Khulumani Ndamane", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/khulumani-ndamane.jpg", "re" => /\bNdamane\b/ },
  { "k" => "khoza", "n" => "Malibongwe Khoza", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/malibongwe-khoza.jpg", "re" => /\bKhoza\b/ },
  { "k" => "lunga", "n" => "Divine Lunga", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/divine-lunga.jpg", "re" => /\bDivine Lunga\b/ },
  { "k" => "kekana", "n" => "Grant Kekana", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/grant-kekana.jpg", "re" => /\bGrant Kekana\b/ },
  { "k" => "basadien", "n" => "Fawaaz Basadien", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/fawaaz-basadien.jpg", "re" => /\bBasadien\b/ },
  { "k" => "cupido", "n" => "Keanu Cupido", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/keanu-cupido.jpg", "re" => /\bCupido\b/ },
  { "k" => "mudau", "n" => "Khuliso Mudau", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/khuliso-mudau.jpg", "re" => /\bKhuliso Mudau\b/ },
  { "k" => "morena", "n" => "Thapelo Morena", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/thapelo-morena.jpg", "re" => /\bThapelo Morena\b/ },
  { "k" => "mdunyelwa", "n" => "Zuko Mdunyelwa", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/zuko-mdunyelwa.jpg", "re" => /\bMdunyelwa\b/ },
  { "k" => "johannes", "n" => "Kegan Johannes", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/kegan-johannes.jpg", "re" => /\bKegan Johannes\b/ },
  { "k" => "mvala", "n" => "Mothobi Mvala", "club" => "SUN", "role" => "Defender", "img" => "assets/sports/players/mamelodi-sundowns/mothobi-mvala.jpg", "re" => /\bMvala\b/ },
  { "k" => "santos", "n" => "Nuno Santos", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/nuno-santos.jpg", "re" => /\bNuno Santos\b/ },
  { "k" => "aubaas", "n" => "Bathusi Aubaas", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/bathusi-aubaas.jpg", "re" => /\bBathusi Aubaas\b/ },
  { "k" => "zwane", "n" => "Themba Zwane", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/themba-zwane.jpg", "re" => /\bThemba Zwane\b/ },
  { "k" => "mkhulise", "n" => "Sphelele Mkhulise", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/sphelele-mkhulise.jpg", "re" => /\bMkhulise\b/ },
  { "k" => "gkekana", "n" => "Gomolemo Kekana", "club" => "SUN", "role" => "Midfielder", "img" => "assets/sports/players/mamelodi-sundowns/gomolemo-kekana.jpg", "re" => /\bGomolemo Kekana\b/ },
  { "k" => "sales", "n" => "Arthur Sales", "club" => "SUN", "role" => "Forward", "img" => "assets/sports/players/mamelodi-sundowns/arthur-sales.jpg", "re" => /\bArthur Sales\b/ },
  { "k" => "leon", "n" => "Brayan León", "club" => "SUN", "role" => "Forward", "img" => "assets/sports/players/mamelodi-sundowns/brayan-leon.jpg", "re" => /\bBrayan León\b/ },
  { "k" => "saleng", "n" => "Monnapule Saleng", "club" => "SUN", "role" => "Forward", "img" => "assets/sports/players/mamelodi-sundowns/monnapule-saleng.jpg", "re" => /\bSaleng\b/ },
  { "k" => "mothiba", "n" => "Lebo Mothiba", "club" => "SUN", "role" => "Forward", "img" => "assets/sports/players/mamelodi-sundowns/lebo-mothiba.jpg", "re" => /\bMothiba\b/ },
  { "k" => "leaner", "n" => "Renaldo Leaner", "club" => "KAI", "role" => "Goalkeeper", "img" => "assets/sports/players/kaizer-chiefs/renaldo-leaner.jpg", "re" => /\bRenaldo Leaner\b/ },
  { "k" => "bvuma", "n" => "Bruce Bvuma", "club" => "KAI", "role" => "Goalkeeper", "img" => "assets/sports/players/kaizer-chiefs/bruce-bvuma.jpg", "re" => /\bBvuma\b/ },
  { "k" => "monyane", "n" => "Thabiso Monyane", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/thabiso-monyane.jpg", "re" => /\bMonyane\b/ },
  { "k" => "kwinika", "n" => "Zitha Kwinika", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/zitha-kwinika.jpg", "re" => /\bKwinika\b/ },
  { "k" => "solomons", "n" => "Dillan Solomons", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/dillan-solomons.jpg", "re" => /\bSolomons\b/ },
  { "k" => "dortley", "n" => "Rushwin Dortley", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/rushwin-dortley.jpg", "re" => /\bDortley\b/ },
  { "k" => "mako", "n" => "Paseka Mako", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/paseka-mako.jpg", "re" => /\bPaseka Mako\b/ },
  { "k" => "nkgwesa", "n" => "Kabelo Nkgwesa", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/kabelo-nkgwesa.jpg", "re" => /\bNkgwesa\b/ },
  { "k" => "frosler", "n" => "Reeve Frosler", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/reeve-frosler.jpg", "re" => /\bReeve Frosler\b/ },
  { "k" => "moloisane", "n" => "Thabo Moloisane", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/thabo-moloisane.jpg", "re" => /\bMoloisane\b/ },
  { "k" => "cross", "n" => "Bradley Cross", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/bradley-cross.jpg", "re" => /\bBradley Cross\b/ },
  { "k" => "shinga", "n" => "Nkanyiso Shinga", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/nkanyiso-shinga.jpg", "re" => /\bShinga\b/ },
  { "k" => "miguel", "n" => "Inacio Miguel", "club" => "KAI", "role" => "Defender", "img" => "assets/sports/players/kaizer-chiefs/inacio-miguel.jpg", "re" => /\bInacio Miguel\b/ },
  { "k" => "mthethwa", "n" => "Sibongiseni Mthethwa", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/sibongiseni-mthethwa.jpg", "re" => /\bSibongiseni Mthethwa\b/ },
  { "k" => "maboe", "n" => "Lebohang Maboe", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/lebohang-maboe.jpg", "re" => /\bLebohang Maboe\b/ },
  { "k" => "shabalala", "n" => "Mduduzi Shabalala", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/mduduzi-shabalala.jpg", "re" => /\bShabalala\b/ },
  { "k" => "sndlovu", "n" => "Siphesihle Ndlovu", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/siphesihle-ndlovu.jpg", "re" => /\bSiphesihle Ndlovu\b/ },
  { "k" => "mmodi", "n" => "Pule Mmodi", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/pule-mmodi.jpg", "re" => /\bMmodi\b/ },
  { "k" => "chislett", "n" => "Ethan Chislett", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/ethan-chislett.jpg", "re" => /\bChislett\b/ },
  { "k" => "vilakazi", "n" => "Mfundo Vilakazi", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/mfundo-vilakazi.jpg", "re" => /\bVilakazi\b/ },
  { "k" => "mabaso", "n" => "Thulani Mabaso", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/thulani-mabaso.jpg", "re" => /\bThulani Mabaso\b/ },
  { "k" => "abrahams", "n" => "Faiz Abrahams", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/faiz-abrahams.jpg", "re" => /\bAbrahams\b/ },
  { "k" => "duba", "n" => "Wandile Duba", "club" => "KAI", "role" => "Midfielder", "img" => "assets/sports/players/kaizer-chiefs/wandile-duba.jpg", "re" => /\bWandile Duba\b/ },
  { "k" => "mayo", "n" => "Khanyisa Mayo", "club" => "KAI", "role" => "Forward", "img" => "assets/sports/players/kaizer-chiefs/khanyisa-mayo.jpg", "re" => /\bKhanyisa Mayo\b/ },
  { "k" => "baartman", "n" => "Luke Baartman", "club" => "KAI", "role" => "Forward", "img" => "assets/sports/players/kaizer-chiefs/luke-baartman.jpg", "re" => /\bLuke Baartman\b/ },
  { "k" => "ighodaro", "n" => "Etiosa Ighodaro", "club" => "KAI", "role" => "Forward", "img" => "assets/sports/players/kaizer-chiefs/etiosa-ighodaro.jpg", "re" => /\bIghodaro\b/ },
  { "k" => "phili", "n" => "Langelihle Phili", "club" => "KAI", "role" => "Forward", "img" => "assets/sports/players/kaizer-chiefs/langelihle-phili.jpg", "re" => /\bLangelihle Phili\b/ },
  { "k" => "silva", "n" => "Flavio Silva", "club" => "KAI", "role" => "Forward", "img" => "assets/sports/players/kaizer-chiefs/flavio-silva.jpg", "re" => /\bFlavio Silva\b/ },
  { "k" => "msibi", "n" => "Dumisani Msibi", "club" => "ARR", "role" => "Goalkeeper", "img" => "assets/sports/players/golden-arrows/dumisani-msibi.jpg", "re" => /\bMsibi\b/ },
  { "k" => "mbanjwa", "n" => "Thakasani Mbanjwa", "club" => "ARR", "role" => "Goalkeeper", "img" => "assets/sports/players/golden-arrows/thakasani-mbanjwa.jpg", "re" => /\bThakasani Mbanjwa\b/ },
  { "k" => "xngcobo", "n" => "Xolani Ngcobo", "club" => "ARR", "role" => "Goalkeeper", "img" => "assets/sports/players/golden-arrows/xolani-ngcobo.jpg", "re" => /\bXolani Ngcobo\b/ },
  { "k" => "maova", "n" => "Edward Maova", "club" => "ARR", "role" => "Goalkeeper", "img" => "assets/sports/players/golden-arrows/edward-maova.jpg", "re" => /\bMaova\b/ },
  { "k" => "jiyane", "n" => "Ayanda Jiyane", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/ayanda-jiyane.jpg", "re" => /\bJiyane\b/ },
  { "k" => "maluleke", "n" => "Osborn Maluleke", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/osborn-maluleke.jpg", "re" => /\bMaluleke\b/ },
  { "k" => "agnikoi", "n" => "Eroine Agnikoi", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/eroine-agnikoi.jpg", "re" => /\bAgnikoi\b/ },
  { "k" => "cele", "n" => "Sbonelo Cele", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/sbonelo-cele.jpg", "re" => /\bSbonelo Cele\b/ },
  { "k" => "mantshiyane", "n" => "Themba Mantshiyane", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/themba-mantshiyane.jpg", "re" => /\bMantshiyane\b/ },
  { "k" => "nmabaso", "n" => "Ntandoyenkosi Mabaso", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/ntandoyenkosi-mabaso.jpg", "re" => /\bNtandoyenkosi Mabaso\b/ },
  { "k" => "pmbatha", "n" => "Phabonke Mbatha", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/phabonke-mbatha.jpg", "re" => /\bPhabonke Mbatha\b/ },
  { "k" => "madonsela", "n" => "Sboniso Madonsela", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/sboniso-madonsela.jpg", "re" => /\bMadonsela\b/ },
  { "k" => "mafuleka", "n" => "Mfanuvele Mafuleka", "club" => "ARR", "role" => "Defender", "img" => "assets/sports/players/golden-arrows/mfanuvele-mafuleka.jpg", "re" => /\bMafuleka\b/ },
  { "k" => "ndwandwe", "n" => "Velemseni Ndwandwe", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/velemseni-ndwandwe.jpg", "re" => /\bNdwandwe\b/ },
  { "k" => "angelovanrooi", "n" => "Angelo Van Rooi", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/angelo-van-rooi.jpg", "re" => /\bAngelo Van Rooi\b/ },
  { "k" => "dlamini", "n" => "Nqobeko Dlamini", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/nqobeko-dlamini.jpg", "re" => /\bNqobeko Dlamini\b/ },
  { "k" => "maxwele", "n" => "Ayabulela Maxwele", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/ayabulela-maxwele.jpg", "re" => /\bMaxwele\b/ },
  { "k" => "sithole", "n" => "Sabelo Sithole", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/sabelo-sithole.jpg", "re" => /\bSabelo Sithole\b/ },
  { "k" => "nzwane", "n" => "Nhlanhla Zwane", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/nhlanhla-zwane.jpg", "re" => /\bNhlanhla Zwane\b/ },
  { "k" => "radzhadzhi", "n" => "Tshenzheleni Radzhadzhi", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/tshadzheleni-radzhadzhi.jpg", "re" => /\bRadzhadzhi\b/ },
  { "k" => "rakosa", "n" => "Keabetswe Rakosa", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/keabetswe-rakosa.jpg", "re" => /\bRakosa\b/ },
  { "k" => "msomi", "n" => "Siphesihle Msomi", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/siphesihle-msomi.jpg", "re" => /\bSiphesihle Msomi\b/ },
  { "k" => "gasa", "n" => "Nhlanhla Gasa", "club" => "ARR", "role" => "Midfielder", "img" => "assets/sports/players/golden-arrows/nhlanhla-gasa.jpg", "re" => /\bNhlanhla Gasa\b/ },
  { "k" => "khumalo", "n" => "Thokozani Khumalo", "club" => "ARR", "role" => "Forward", "img" => "assets/sports/players/golden-arrows/thokozani-khumalo.jpg", "re" => /\bThokozani Khumalo\b/ },
  { "k" => "karelse", "n" => "Jerome Karelse", "club" => "ARR", "role" => "Forward", "img" => "assets/sports/players/golden-arrows/jerome-karelse.jpg", "re" => /\bKarelse\b/ },
  { "k" => "ronaldovanneel", "n" => "Ronaldo Van Neel", "club" => "ARR", "role" => "Forward", "img" => "assets/sports/players/golden-arrows/ronaldo-van-neel.jpg", "re" => /\bRonaldo Van Neel\b/ },
  { "k" => "nguse", "n" => "Lungelo Nguse", "club" => "ARR", "role" => "Forward", "img" => "assets/sports/players/golden-arrows/lungelo-nguse.jpg", "re" => /\bNguse\b/ },
  { "k" => "dcardoso", "n" => "Daniel Cardoso", "club" => "SEK", "role" => "Defender", "img" => "assets/sports/players/sekhukhune-united/daniel-cardoso.jpg", "re" => /\bDaniel Cardoso\b/ },
  { "k" => "ndlozi", "n" => "Siyabonga Ndlozi", "club" => "SEK", "role" => "Defender", "img" => "assets/sports/players/ndlozi.jpg", "re" => /\bNdlozi\b/ },
  { "k" => "mkhize", "n" => "Siphesihle Mkhize", "club" => "SEK", "role" => "Midfielder", "img" => "assets/sports/players/sekhukhune-united/siphesihle-mkhize.jpg", "re" => /\bSiphesihle Mkhize\b/ },
  { "k" => "mncube", "n" => "Vusimuzi Mncube", "club" => "SEK", "role" => "Midfielder", "img" => "assets/sports/players/sekhukhune-united/vusimuzi-mncube.jpg", "re" => /\bVusimuzi Mncube\b/ },
  { "k" => "ohizu", "n" => "Chibuike Ohizu", "club" => "SEK", "role" => "Forward", "img" => "assets/sports/players/sekhukhune-united/chibuike-ohizu.jpg", "re" => /\bOhizu\b/ },
].freeze

# Outlets based outside South Africa. Everything else counts as South African.
INTERNATIONAL = /\A(ESPN|Goal\.com|Flashscore\.com|TribalFootball|BBC|Reuters|AFP|Associated Press|The Guardian|Al Jazeera)\b/i
# Not news: bookmakers' blogs and preview pages written to sell bets, and template pages.
SKIP_SRC = /Hollywoodbets|Bet\.co\.za|Betway|Supabets|Inside Politic|Afrik-Foot|Flashscore|Sofascore|LiveScore|FotMob|Besoccer|AiScore|Sportskeeda/i
SKIP_HEAD = /NEWS TEMPLATE|\bprediction\b|how to watch|players to watch|betting tips|\bodds\b|live score|scores? & highlights|\blive -|\blive stream|cricket|Pakistan Super League|Hyderabad|Karachi|Lahore|Peshawar|Quetta|Islamabad|Multan/i
RESULT = /\b(beat|beats|stun|stuns|stunned|edge|edges|survive|survives|rout|routs|win|wins|won|triumph|exit|fall|falls|march|storm|ease|cruise|book|books|reach|reaches|seize|end|ends|\d\s*-\s*\d|\d\s*–\s*\d)\b/i

def get(url)
  uri = URI(url)
  px = (ENV["https_proxy"] || ENV["HTTPS_PROXY"]).to_s.empty? ? nil : URI(ENV["https_proxy"] || ENV["HTTPS_PROXY"])
  http = px ? Net::HTTP.new(uri.host, uri.port, px.host, px.port, px.user, px.password) : Net::HTTP.new(uri.host, uri.port)
  http.use_ssl = true; http.open_timeout = 15; http.read_timeout = 25
  res = http.start { |h| h.get(uri.request_uri, "User-Agent" => "Mozilla/5.0 (compatible; preamble-tracker/1.0)") }
  body = res.is_a?(Net::HTTPSuccess) ? res.body.force_encoding("UTF-8") : nil
  body && body.include?("<rss") ? body : (warn("  Google News refused #{url[0, 90]}…"); nil)
rescue StandardError => e
  warn "  #{e.class} for #{url}"
  nil
end

feeds = if ENV["SPORTS_NEWS_CACHE"]
  Dir[File.join(ENV["SPORTS_NEWS_CACHE"], "*.xml")].map { |f| File.read(f, encoding: "UTF-8") }.select { |x| x.include?("<rss") }
else
  QUERIES.each_with_index.map do |q, i|
    sleep 4 if i.positive? # Google News blocks quick bursts
    get("https://news.google.com/rss/search?q=#{CGI.escape("#{q} after:#{SEASON[:from]} before:#{SEASON[:to]}")}&hl=en-ZA&gl=ZA&ceid=ZA:en")
  end.compact
end
if feeds.empty? # e.g. Google News refused this run: keep the old file, and do not fail the hourly job
  warn "No feeds could be read; keeping the old file."
  exit 0
end

items = {}
all_items = {} # every news headline in the season, even ones that do not say "MTN 8": a person's topic may claim them
feeds.each do |xml|
  xml.scan(%r{<item>(.*?)</item>}m).each do |(it)|
    t = CGI.unescapeHTML(it[%r{<title>(.*?)</title>}m, 1].to_s)
    src = CGI.unescapeHTML(it[%r{<source[^>]*>(.*?)</source>}m, 1].to_s).strip
    src = src.sub(/\s*\|.*\z/, "") # "Vodacom Soccer | News" -> "Vodacom Soccer"
    h = t.sub(/ - [^-]+\z/, "").sub(/\ANews \| /, "").strip # Vodacom Soccer titles start "News | "
    next if h.empty? || src =~ SKIP_SRC || h =~ SKIP_HEAD
    d = (Time.parse(it[%r{<pubDate>(.*?)</pubDate>}m, 1]).utc rescue nil) or next
    next unless d.strftime("%F").between?(SEASON[:from], SEASON[:to])
    clubs = CLUBS.select { |_, re| h =~ re }.keys
    key = "#{src.downcase}|#{h.downcase.gsub(/[^a-z0-9]+/, " ").strip}" # same headline from two outlets = two reports
    x = all_items[key] ||= { "h" => h, "src" => src, "url" => it[%r{<link>(.*?)</link>}m, 1].to_s.strip, "d" => d.iso8601,
                     "scope" => src =~ INTERNATIONAL ? "International" : "South Africa", "clubs" => clubs,
                     "who" => PEOPLE.select { |p| h =~ p["re"] }.map { |p| p["k"] }, "result" => !!(h =~ RESULT) }
    items[key] ||= x if h =~ MUST || clubs.size >= 2 # league games between the same clubs are dropped further down
  end
end
# Reports found by searching the web for each match (data/sports/mtn8-found-reports.json): added, or merged into the
# same headline from Google News, with the reporter and the people each article names.
FOUND = File.join(ROOT, "data/sports/#{COMP}-found-reports.json")
found = (JSON.parse(File.read(FOUND)) rescue {})
keyof = ->(h, src) { "#{src.downcase}|#{h.downcase.gsub(/[^a-z0-9]+/, " ").strip}" }
(found["reports"] || []).each do |r|
  h = r["h"]; clubs = CLUBS.select { |_, re| h =~ re }.keys
  x = all_items[keyof.(h, r["src"])] ||= { "h" => h, "src" => r["src"], "url" => r["url"], "d" => Time.parse(r["d"]).utc.iso8601,
                                 "scope" => r["src"] =~ INTERNATIONAL ? "International" : "South Africa", "clubs" => clubs,
                                 "who" => PEOPLE.select { |p| h =~ p["re"] }.map { |p| p["k"] }, "result" => !!(h =~ RESULT) }
  x["by"] ||= r["by"]; x["who"] |= r["who"].to_a
  items[keyof.(h, r["src"])] ||= x if h =~ MUST || clubs.size >= 2
end
(found["bylines"] || []).each do |r|
  x = all_items[keyof.(r["h"], r["src"])] or (warn("  byline for a headline not in the feeds: #{r["h"][0, 70]}"); next)
  x["by"] ||= r["by"]; x["who"] |= r["who"].to_a
end
known = PEOPLE.map { |p| p["k"] }
all_items.each_value { |x| bad = x["who"] - known; warn("  unknown person key #{bad.join(", ")}") if bad.any? }

list = items.values.sort_by { |x| x["d"] }
people_by = PEOPLE.to_h { |p| [p["k"], p.reject { |k, _| k == "re" }] }

# 1. Topics written by a person claim their headlines first and are never changed by this script.
edits = (JSON.parse(File.read(EDITS)) rescue {})
claimed = {}
editor_topics = (edits["topics"] || []).map do |e|
  rs = all_items.values.select { |x| !claimed[x["h"]] && e["match"].any? { |m| x["h"].downcase.include?(m.downcase) } }
  rs.each { |x| claimed[x["h"]] = true }
  next if rs.empty?
  e.reject { |k, _| k == "match" }.merge("reports" => rs, "written_by" => "editor")
end.compact
rest = list.reject { |x| claimed[x["h"]] }

# 2. The rest: Claude groups and summarises them (hourly job), or the simple rules below do.
# Rules: headlines about the same clubs within two days of each other, results apart from previews. about the same clubs within two days of each other, results apart from previews.
topics = []
rest.each do |x|
  day = Time.parse(x["d"])
  t = topics.reverse.find do |tp|
    (day - Time.parse(tp["last"])) <= 2 * 86_400 && tp["result"] == x["result"] &&
      (x["clubs"].empty? ? x["h"] =~ MUST && tp["clubs"].empty? : (x["clubs"] & tp["clubs"]).any? && (x["clubs"].size < 2 || (x["clubs"] - tp["clubs"]).empty? || tp["clubs"].size < 2))
  end
  t ||= (topics << { "clubs" => [], "reports" => [], "result" => x["result"] }).last
  t["reports"] << x; t["last"] = x["d"]; t["clubs"] |= x["clubs"]
end
topics.select! { |t| t["reports"].any? { |r| r["h"] =~ MUST } } # a group must name the competition at least once

topics.each do |t|
  t["id"] = "#{t["last"][0, 10]}-#{t["clubs"].sort.join("-").downcase}#{t["result"] ? "-result" : ""}".sub(/-\z/, "")
  first = t["reports"].find { |r| r["result"] } || t["reports"].first
  t["h"] = first["h"]; t["brief"] = []; t["written_by"] = "rules"; t["round"] ||= round_of.(t["last"]) unless ROUNDS
  %w[last result clubs].each { |k| t.delete(k) }
end

# Claude writes the headline, lead and key details when the hourly job has a key (same approach as auto-update.rb).
if ENV["ANTHROPIC_API_KEY"].to_s != ""
  begin
    require "anthropic"
    schema = { type: "object", additionalProperties: false, required: %w[topics],
               properties: { topics: { type: "array", items: { type: "object", additionalProperties: false, required: %w[id round h dek brief reports],
                 properties: { id: { type: "string" }, round: { type: "string", enum: (ROUNDS || (0..6).map { |i| (Time.now.utc - i * 30 * 86_400).strftime("%B %Y") }.uniq) + ["Other"] }, h: { type: "string" }, dek: { type: "string" },
                               brief: { type: "array", items: { type: "string" } }, reports: { type: "array", items: { type: "integer" } } } } } } }
    system = <<~SYS
      You write topic summaries for Preamble's South African Sports Data pages about the #{CFG[:name]} (South African football, 2026/27).
      You get numbered headlines and a rough suggested grouping. Group the headlines that report the same story (the same
      match result, the same row, the same announcement) into topics; previews of a match are a different story from its result.
      Leave out headlines that fit no story reported by at least two outlets. For each topic return:
      - id: short lowercase words with hyphens; round: #{ROUNDS ? "the round it belongs to" : "the month of the story"}; reports: the numbers of its headlines;
      - h: a short headline in sentence case, in your own words;
      - dek: one or two sentences saying what happened;
      - brief: 2 to 4 key details, each ending with the outlet that reported it in brackets, e.g. "(IOL)".
      Use only what the headlines say. Never add a score, scorer, date, venue or quote that is not in a headline.
      If outlets disagree, say so. Plain South African English, neutral, attribute opinions ("Cardoso says…").
      You also get "existing_stories", written by an editor. Never make a new topic for something one of them already covers
      (the same match, result, row or announcement): return a topic with that story's id and the numbers of the headlines
      that belong to it, with h, dek and brief left empty. They are added to the editor's story.
      Each key detail must be a fact from a headline; never write details about the coverage itself (e.g. "the same report ran elsewhere").
    SYS
    # Claude regroups everything the editor has not claimed: the rules' groups are only a starting suggestion.
    ctx = { headlines: rest.each_with_index.map { |r, i| "#{i}. #{r["h"]} (#{r["src"]}, #{r["d"][0, 10]})" },
            suggested_groups: topics.map { |t| t["reports"].map { |r| rest.index(r) } },
            existing_stories: editor_topics.map { |t| { id: t["id"], round: t["round"], h: t["h"], dek: t["dek"] } } }
    msg = Anthropic::Client.new(max_retries: 3, timeout: 300).beta.messages.create(
      model: (ENV["AUTO_MODEL"] || "claude-opus-5-5").to_sym, max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
      output_config: { effort: :medium, format_: { type: :json_schema, schema: schema } },
      system_: system, messages: [{ role: "user", content: JSON.generate(ctx) }]
    )
    raise "Claude declined (#{msg.stop_reason})" if %w[refusal max_tokens].include?(msg.stop_reason.to_s)
    by_editor = editor_topics.to_h { |t| [t["id"], t] }
    topics = JSON.parse(msg.content.select { |b| b.type.to_s == "text" }.map(&:text).join)["topics"].filter_map do |w|
      rs = w["reports"].uniq.filter_map { |i| rest[i] }
      next if rs.empty?
      if (e = by_editor[w["id"]]) then e["reports"] |= rs; next end # more reports for a story the editor wrote: no duplicate card
      w.slice("id", "round", "h", "dek", "brief").merge("reports" => rs, "written_by" => "claude")
    end
  rescue LoadError, StandardError => e
    warn "Claude could not write the summaries (#{e.class}: #{e.message[0, 160]}); keeping the simple rules."
  end
end

# 3. Finish every topic the same way: newest report first, outlets, people named, South African vs international.
topics = (editor_topics + topics).map do |t|
  rs = t["reports"].sort_by { |r| r["d"] }.reverse
  outlets = rs.map { |r| r["src"] }.uniq
  counts = Hash.new(0); rs.each { |r| r["who"].each { |k| counts[k] += 1 } }
  t.merge("reports" => rs, "outlets" => outlets, "date" => rs.first["d"], "first" => rs.last["d"], "clubs" => rs.flat_map { |r| r["clubs"] }.uniq,
          "dek" => t["dek"].to_s.empty? ? "Reported by #{outlets.first(4).join(", ")}#{outlets.size > 4 ? " and #{outlets.size - 4} more" : ""}." : t["dek"],
          "people" => counts.sort_by { |k, n| [-n, k] }.map { |k, n| people_by[k].merge("reports" => n) },
          # reporters named on the reports (newest first); reports without a named reporter count under their outlet
          "voices" => rs.select { |r| r["by"] }.group_by { |r| [r["by"], r["src"]] }.map { |(n, o), g| { "n" => n, "o" => o, "reports" => g.size } })
end
# Every outlet a summary names in brackets, e.g. "(IOL)", must be one of the topic's linked reports.
topics.each do |t|
  named = ([t["dek"]] + t["brief"].to_a).join(" ").scan(/\(([^)]+)\)/).flatten.flat_map { |g| g.split(/,\s*/) }.map(&:strip)
  missing = named.reject { |o| t["outlets"].any? { |x| x.casecmp?(o) || x.sub(/ ZA\z/, "").casecmp?(o) } }
  warn "  #{t["id"]}: summary names #{missing.join(", ")} but no linked report from #{missing.size == 1 ? "it" : "them"}" if missing.any?
end
# One outlet alone is not yet a topic, unless a person chose to show it (e.g. a result only one outlet has reached so far).
topics.select! { |t| t["written_by"] == "editor" || t["outlets"].size >= 2 }
topics.sort_by! { |t| [t["lead"] ? 1 : 0, t["date"]] }.reverse! # a topic marked "lead" by a person comes first, then newest

out = { "updated" => Time.now.utc.iso8601, "competition" => CFG[:name], "comp" => COMP, "season" => COMP == "mtn8" ? 2026 : "2026/27",
        "note" => "Grouped from Google News headlines. Every topic links to the original reports; summaries use only what those reports say.",
        "topics" => topics }
# Save only when the stories changed, so the hourly job does not publish a new copy just for a new "updated" time.
old = (JSON.parse(File.read(OUT)) rescue {})
if old["topics"] == JSON.parse(JSON.generate(topics))
  puts "No change in the #{CFG[:name]} stories; files left as they are."
  exit 0
end
File.write(OUT, JSON.pretty_generate(out) + "\n")
File.write(OUT.sub(/\.json\z/, ".js"), "// Made by tools/sports-news.rb from #{File.basename(OUT)}; loaded by samples/sports.html.\n#{COMP == "mtn8" ? "window.MTN8_NEWS" : "(window.SP_NEWS = window.SP_NEWS || {}).#{COMP}"} = #{JSON.generate(out)};\n")
used = (list + editor_topics.flat_map { |t| t["reports"] }).uniq.size
puts "#{topics.size} topics from #{used} headlines (#{topics.sum { |t| t["reports"].size }} grouped) -> #{OUT.sub(ROOT + "/", "")}"
