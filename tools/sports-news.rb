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
OUT = File.join(ROOT, "data/sports/mtn8-news.json")
EDITS = File.join(ROOT, "data/sports/mtn8-news-edits.json")
SEASON = { from: "2026-07-15", to: "2026-10-25" } # the 2026 MTN 8, with a little room either side
QUERIES = ["MTN8 semi-final", "MTN8 Golden Arrows", "MTN8 final", "MTN8 quarter-final", "MTN8"]

CLUBS = {
  "SUN" => /\b(Mamelodi Sundowns|Sundowns|Downs|Masandawana)\b/i,
  "ORL" => /\b(Orlando Pirates|Pirates|Bucs|Buccaneers)\b/i,
  "KAI" => /\b(Kaizer Chiefs|Chiefs|Amakhosi)\b/i,
  "SEK" => /\b(Sekhukhune United|Sekhukhune|Babina Noko)\b/i,
  "AMA" => /\b(AmaZulu|Usuthu)\b/i,
  "DUR" => /\b(Durban City)\b/i,
  "POL" => /\b(Polokwane City|Rise and Shine)\b/i,
  "ARR" => /\b(Golden Arrows|Arrows|Abafana Bes.?thende)\b/i
}.freeze

# People are listed only when a headline itself says which club they belong to; nobody is added from memory.
PEOPLE = [
  { "k" => "dladla", "n" => "Pitso Dladla", "club" => "ARR", "role" => "Coach", "re" => /\bDladla\b/ },
  { "k" => "dion", "n" => "Junior Dion", "club" => "ARR", "role" => "Player", "re" => /\bJunior Dion\b/ },
  { "k" => "cardoso", "n" => "Miguel Cardoso", "club" => "SUN", "role" => "Coach", "re" => /\bCardoso\b/ },
  { "k" => "ndlovu", "n" => "Siyanda Ndlovu", "club" => "SUN", "role" => "Player", "re" => /\bSiyanda Ndlovu\b|\bNdlovu:/ },
  { "k" => "modiba", "n" => "Aubrey Modiba", "club" => "SUN", "role" => "Player", "re" => /\bModiba\b/ },
  { "k" => "allende", "n" => "Allende", "club" => "SUN", "role" => "Player", "re" => /\bAllende\b/ },
  { "k" => "matthews", "n" => "Tashreeq Matthews", "club" => "SUN", "role" => "Player", "re" => /\bTashreeq Matthews\b/ },
  { "k" => "ouaddou", "n" => "Abdeslam Ouaddou", "club" => "ORL", "role" => "Coach", "re" => /\bOuaddou\b/ },
  { "k" => "mbuthuma", "n" => "Yanela Mbuthuma", "club" => "ORL", "role" => "Player", "re" => /\bMbuthuma\b/ },
  { "k" => "padime", "n" => "Mpho Padime", "club" => "ORL", "role" => "Player", "re" => /\bPadime\b/ },
  { "k" => "nduli", "n" => "Sihle Nduli", "club" => "ORL", "role" => "Player", "re" => /\bNduli\b/ },
  { "k" => "lungu", "n" => "Lungu", "club" => "ORL", "role" => "Player", "re" => /\bLungu\b/ },
  { "k" => "mtasingwa", "n" => "Mtasingwa", "club" => "KAI", "role" => "Player", "re" => /\bMtasingwa\b/ },
  { "k" => "ngcobo", "n" => "Ngcobo", "club" => "KAI", "role" => "Player", "re" => /\bNgcobo\b/ }
].freeze

# Outlets based outside South Africa. Everything else counts as South African.
INTERNATIONAL = /\A(ESPN|Goal\.com|Flashscore\.com|TribalFootball|BBC|Reuters|AFP|Associated Press|The Guardian|Al Jazeera)\b/i
# Not news: bookmakers' blogs and preview pages written to sell bets, and template pages.
SKIP_SRC = /Hollywoodbets|Bet\.co\.za|Betway|Supabets|Inside Politic/i
SKIP_HEAD = /NEWS TEMPLATE|\bprediction\b|how to watch|players to watch/i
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
abort "No feeds could be read; keeping the old file." if feeds.empty?

items = {}
all_items = {} # every news headline in the season, even ones that do not say "MTN 8": a person's topic may claim them
feeds.each do |xml|
  xml.scan(%r{<item>(.*?)</item>}m).each do |(it)|
    t = CGI.unescapeHTML(it[%r{<title>(.*?)</title>}m, 1].to_s)
    src = CGI.unescapeHTML(it[%r{<source[^>]*>(.*?)</source>}m, 1].to_s).strip
    src = src.sub(/\s*\|.*\z/, "") # "Vodacom Soccer | News" -> "Vodacom Soccer"
    h = t.sub(/ - [^-]+\z/, "").strip
    next if h.empty? || src =~ SKIP_SRC || h =~ SKIP_HEAD
    d = (Time.parse(it[%r{<pubDate>(.*?)</pubDate>}m, 1]).utc rescue nil) or next
    next unless d.strftime("%F").between?(SEASON[:from], SEASON[:to])
    clubs = CLUBS.select { |_, re| h =~ re }.keys
    key = h.downcase.gsub(/[^a-z0-9]+/, " ").strip
    x = all_items[key] ||= { "h" => h, "src" => src, "url" => it[%r{<link>(.*?)</link>}m, 1].to_s.strip, "d" => d.iso8601,
                     "scope" => src =~ INTERNATIONAL ? "International" : "South Africa", "clubs" => clubs,
                     "who" => PEOPLE.select { |p| h =~ p["re"] }.map { |p| p["k"] }, "result" => !!(h =~ RESULT) }
    items[key] ||= x if h =~ /\bMTN ?8\b/i || clubs.size >= 2 # league games between the same clubs are dropped further down
  end
end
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
      (x["clubs"].empty? ? x["h"] =~ /\bMTN ?8\b/i && tp["clubs"].empty? : (x["clubs"] & tp["clubs"]).any? && (x["clubs"].size < 2 || (x["clubs"] - tp["clubs"]).empty? || tp["clubs"].size < 2))
  end
  t ||= (topics << { "clubs" => [], "reports" => [], "result" => x["result"] }).last
  t["reports"] << x; t["last"] = x["d"]; t["clubs"] |= x["clubs"]
end
topics.select! { |t| t["reports"].any? { |r| r["h"] =~ /\bMTN ?8\b/i } } # a group must name the MTN 8 at least once

topics.each do |t|
  t["id"] = "#{t["last"][0, 10]}-#{t["clubs"].sort.join("-").downcase}#{t["result"] ? "-result" : ""}".sub(/-\z/, "")
  first = t["reports"].find { |r| r["result"] } || t["reports"].first
  t["h"] = first["h"]; t["brief"] = []; t["written_by"] = "rules"
  %w[last result clubs].each { |k| t.delete(k) }
end

# Claude writes the headline, lead and key details when the hourly job has a key (same approach as auto-update.rb).
if ENV["ANTHROPIC_API_KEY"].to_s != ""
  begin
    require "anthropic"
    schema = { type: "object", additionalProperties: false, required: %w[topics],
               properties: { topics: { type: "array", items: { type: "object", additionalProperties: false, required: %w[id round h dek brief reports],
                 properties: { id: { type: "string" }, round: { type: "string", enum: ["Quarter-finals", "Semi-finals", "Final", "Other"] }, h: { type: "string" }, dek: { type: "string" },
                               brief: { type: "array", items: { type: "string" } }, reports: { type: "array", items: { type: "integer" } } } } } } }
    system = <<~SYS
      You write topic summaries for Preamble's South African Sports Data pages about the 2026 MTN 8 football cup.
      You get numbered headlines and a rough suggested grouping. Group the headlines that report the same story (the same
      match result, the same row, the same announcement) into topics; previews of a match are a different story from its result.
      Leave out headlines that fit no story reported by at least two outlets. For each topic return:
      - id: short lowercase words with hyphens; round: the MTN 8 round it belongs to; reports: the numbers of its headlines;
      - h: a short headline in sentence case, in your own words;
      - dek: one or two sentences saying what happened;
      - brief: 2 to 4 key details, each ending with the outlet that reported it in brackets, e.g. "(IOL)".
      Use only what the headlines say. Never add a score, scorer, date, venue or quote that is not in a headline.
      If outlets disagree, say so. Plain South African English, neutral, attribute opinions ("Cardoso says…").
    SYS
    # Claude regroups everything the editor has not claimed: the rules' groups are only a starting suggestion.
    ctx = { headlines: rest.each_with_index.map { |r, i| "#{i}. #{r["h"]} (#{r["src"]}, #{r["d"][0, 10]})" },
            suggested_groups: topics.map { |t| t["reports"].map { |r| rest.index(r) } } }
    msg = Anthropic::Client.new(max_retries: 3, timeout: 300).beta.messages.create(
      model: (ENV["AUTO_MODEL"] || "claude-opus-5-5").to_sym, max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
      output_config: { effort: :medium, format_: { type: :json_schema, schema: schema } },
      system_: system, messages: [{ role: "user", content: JSON.generate(ctx) }]
    )
    raise "Claude declined (#{msg.stop_reason})" if %w[refusal max_tokens].include?(msg.stop_reason.to_s)
    topics = JSON.parse(msg.content.select { |b| b.type.to_s == "text" }.map(&:text).join)["topics"].filter_map do |w|
      rs = w["reports"].uniq.filter_map { |i| rest[i] }
      rs.empty? ? nil : w.slice("id", "round", "h", "dek", "brief").merge("reports" => rs, "written_by" => "claude")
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
          "people" => counts.sort_by { |k, n| [-n, k] }.map { |k, n| people_by[k].merge("reports" => n) })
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

out = { "updated" => Time.now.utc.iso8601, "competition" => "MTN 8", "season" => 2026,
        "note" => "Grouped from Google News headlines. Every topic links to the original reports; summaries use only what those reports say.",
        "topics" => topics }
File.write(OUT, JSON.pretty_generate(out) + "\n")
File.write(OUT.sub(/\.json\z/, ".js"), "// Made by tools/sports-news.rb from #{File.basename(OUT)}; loaded by samples/sports.html.\nwindow.MTN8_NEWS = #{JSON.generate(out)};\n")
used = (list + editor_topics.flat_map { |t| t["reports"] }).uniq.size
puts "#{topics.size} topics from #{used} headlines (#{topics.sum { |t| t["reports"].size }} grouped) -> #{OUT.sub(ROOT + "/", "")}"
