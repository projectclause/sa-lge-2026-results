# encoding: utf-8
# Hourly news for the trackers on the Beta page (Presidency, GNU, US–SA, Mayors, WEF and the issue trackers).
# Run by .github/workflows/auto-update.yml every hour, after the Coalitions Tracker's own job. You can also run it
# yourself from the site folder:   ruby tools/tracker-news.rb            (add --dry-run to see what it would add)
#                                   ruby tools/tracker-news.rb uct-gaza   (only the trackers named)
#
# What it does, for each tracker in data/tracker-sources.json:
#   1. Searches Google News (South Africa edition, last 3 days) with the tracker's searches, and keeps headlines that
#      match its 'must' pattern, are not on the tracker already and were not looked at in an earlier run.
#   2. Adds each one to the tracker's data file as a report (outlet, date, headline, link, and the tracker's people whose
#      names the headline carries), marked "auto": true.
#   3. Files each report under a story:
#        - with ANTHROPIC_API_KEY set, Claude puts it in the existing story it belongs to, or writes a new story
#          (headline, summary and bullet points, from the headlines and Google's snippets only), or leaves it out;
#        - without the key, simple rules: the story whose reports share the most rare words with the headline, or else
#          a "Latest coverage" story that lists the newest reports by outlet (headline unchanged) until an editor
#          writes it up.
#      The Mayors Tracker files a report under the metro whose mayor or city the headline names.
#   4. Writes the data file, and remembers what it looked at in data/tracker-news-seen.json.
# It never rewrites a story an editor wrote: it only adds reports to it. A story it wrote itself carries "auto": true;
# to keep one for good, remove that flag (and edit it as you like).
Encoding.default_external = Encoding::UTF_8
Encoding.default_internal = Encoding::UTF_8
require "json"
require "net/http"
require "uri"
require "time"
require "digest"
require "cgi"
require "set"

ROOT = File.expand_path("..", __dir__)
SOURCES = JSON.parse(File.read(File.join(ROOT, "data/tracker-sources.json")))
CFG = SOURCES["trackers"]
SEEN_PATH = File.join(ROOT, "data/tracker-news-seen.json")
DRY = ARGV.include?("--dry-run")
ONLY = ARGV.reject { |a| a.start_with?("--") }
NOW = Time.now.getlocal("+02:00")
TODAY = NOW.strftime("%F")
MAX_AGE = 3      # days
MAX_NEW = 6      # reports added per tracker per run
MODEL = ENV["AUTO_MODEL"] || "claude-opus-5-5"
FIXTURES = ENV["AUTO_FIXTURES"]
INTERNATIONAL = /Reuters|Associated Press|\bAP\b|AFP|Bloomberg|BBC|Financial Times|\bFT\b|Al Jazeera|Guardian|New York Times|Washington Post|CNN|Middle East Eye|Times of Israel|DW|Deutsche Welle|Wisevoter|Economist|Politico|Semafor|Fox News|NPR|CNBC|Wall Street Journal|Haaretz|Jerusalem Post|Forbes|Axios|The Hill/i

def log(s) = $stderr.puts(s)
def key(h) = h.to_s.downcase.gsub(/[^a-z0-9]+/, " ").strip
def slug(s) = s.to_s.downcase.gsub(/[^a-z0-9]+/, "-").gsub(/\A-|-\z/, "")[0, 60]
def norm_src(s) = s.to_s.downcase.sub(/\Ahttps?:\/\//, "").sub(/\A(the|www\.)\s*/, "").sub(/\Ajohannesburg (?=sunday world)/, "").gsub(/[^a-z0-9]/, "")
TRUSTED = SOURCES["outlets"].map { |o| norm_src(o) }.to_set

def http_get(url, fixture = nil, tries = 3)
  if FIXTURES
    f = File.join(FIXTURES, "#{fixture}.xml")
    return File.exist?(f) ? File.read(f) : nil
  end
  uri = URI(url)
  tries.times do |n|
    begin
      res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 20) do |h|
        h.get(uri.request_uri, "User-Agent" => "Mozilla/5.0 (compatible; PreambleTracker/1.0; +https://preamble.co.za)", "Accept-Language" => "en-ZA,en")
      end
      return res.body.force_encoding("UTF-8") if res.is_a?(Net::HTTPSuccess)
      log "  #{res.code} from #{uri.host}"
      return nil if res.code.to_i == 404
    rescue StandardError => e
      log "  #{e.class} for #{uri.host}"
    end
    sleep(3 * (n + 1)) unless FIXTURES
  end
  nil
end

def tag(b, n)
  v = b[%r{<#{n}(?:\s[^>]*)?>(.*?)</#{n}>}m, 1].to_s.strip
  CGI.unescapeHTML(v.sub(/\A<!\[CDATA\[(.*)\]\]>\z/m, '\1')).strip
end
def text(html) = CGI.unescapeHTML(html.to_s.gsub(/<[^>]+>/, " ")).gsub(/\s+/, " ").strip

def gnews(q)
  url = "https://news.google.com/rss/search?q=#{CGI.escape("#{q} when:#{MAX_AGE}d")}&hl=en-ZA&gl=ZA&ceid=ZA:en"
  xml = http_get(url, "gnews-#{slug(q)}") or return []
  xml.scan(%r{<item>(.*?)</item>}m).map do |(b)|
    src = tag(b, "source")
    t = (Time.parse(tag(b, "pubDate")) rescue nil)
    { "h" => tag(b, "title").sub(/\s+-\s+#{Regexp.escape(src)}\z/, ""), "url" => tag(b, "link"), "src" => src,
      "d" => t&.getlocal("+02:00")&.strftime("%F"), "t" => t&.utc&.iso8601, "desc" => text(tag(b, "description"))[0, 400] }
  end
end

# the file's own JSON layout (indent and final newline), so a run changes only the lines it adds
# (written like Python's json.dumps: empty lists and objects stay on one line)
def pretty(d, ind) = JSON.pretty_generate(d, indent: " " * ind).gsub(/\[\s*\]/, "[]").gsub(/\{\s*\}/, "{}")
def layout(raw)
  d = JSON.parse(raw)
  ind = [1, 2].find { |i| s = pretty(d, i); s == raw || s == raw.chomp } || 2
  [ind, raw.end_with?("\n")]
end
def write_json(path, d, ind, nl)
  File.write(path, pretty(d, ind) + (nl ? "\n" : ""))
end

def people_of(d)
  %w[president deputy minister].map { |k| d[k] }.select { |p| p.is_a?(Hash) } +
    %w[team people mayors].flat_map { |k| d[k].is_a?(Array) ? d[k] : [] }
end

STOPW = %w[south africa african says said with from about that this what will after over their have been into they more than
           when which would could should there where while just also only very some other most such them then were your
           against amid ahead first last next court news report reports].to_set
def toks(s) = s.to_s.downcase.gsub(/[’']s\b/, "").scan(/[a-z][a-z-]{2,}/).reject { |w| STOPW.include?(w) }.to_set

# outlet logos and scopes the site already uses, from every tracker file
LOGO = {}
SCOPE = {}
Dir[File.join(ROOT, "data/{presidency,gnu,mayors-tracker,sa-wef}.json"), File.join(ROOT, "data/issues/*.json")].each do |f|
  (JSON.parse(File.read(f))["reports"] || []).each do |r|
    LOGO[norm_src(r["src"])] ||= r["logo"] if r["logo"]
    SCOPE[norm_src(r["src"])] ||= r["scope"] if r["scope"]
  end rescue nil
end

seen_all = File.exist?(SEEN_PATH) ? JSON.parse(File.read(SEEN_PATH)) : {}
claude = nil
if ENV["ANTHROPIC_API_KEY"].to_s.strip != ""
  begin
    require "anthropic"
    claude = Anthropic::Client.new(max_retries: 3, timeout: 300)
  rescue LoadError
    log "The anthropic gem is not installed (gem install anthropic); using the simple rules"
  end
end

def sort_with_claude(client, name, stories, people, xs)
  ctx = {
    "tracker" => name,
    "stories" => stories.map { |s| { "id" => s["id"], "cat" => s["cat"], "h" => s["h"], "dek" => s["dek"], "written_by" => s["auto"] ? "hourly job (you may rewrite it)" : "editor (do not rewrite)" } },
    "people" => people.map { |p| { "key" => p["k"], "name" => p["n"], "role" => p["role"] } },
    "new_results" => xs.each_with_index.map { |x, n| { "n" => n, "date" => x["d"], "outlet" => x["src"], "headline" => x["h"], "text" => x["desc"] } }
  }
  schema = {
    type: "object", additionalProperties: false, required: %w[results stories],
    properties: {
      results: { type: "array", items: { type: "object", additionalProperties: false, required: %w[n keep story who],
        properties: { n: { type: "integer" }, keep: { type: "boolean" }, story: { type: "string" }, who: { type: "array", items: { type: "string" } } } } },
      stories: { type: "array", items: { type: "object", additionalProperties: false, required: %w[id cat h dek brief],
        properties: { id: { type: "string" }, cat: { type: "string" }, h: { type: "string" }, dek: { type: "string" }, brief: { type: "array", items: { type: "string" } } } } }
    }
  }
  system = <<~SYS
    You sort news for one of Preamble's trackers ("#{name}"), a South African news site.
    You get the tracker's stories, its people, and new search results. For every result return one entry in "results":
    - keep: true only if the result is news about what this tracker follows. Drop unrelated items, opinion pieces on other topics and duplicates of each other (keep the first).
    - story: the id of the existing story it belongs to, or the id of a new story you add to "stories", or "" if kept but it fits no story.
    - who: keys from "people" who are named or clearly meant in the headline or text. Never guess.
    Add a new story only for news no existing story covers. Give it a short lowercase id with hyphens, a cat (a short section label like the existing ones), a headline (h) in sentence case, a one or two sentence dek that names its source outlets ("..., News24 reports"), and 1 to 4 brief bullet points. State only what the results say; attribute claims. You may rewrite a story written by the hourly job (same id) when new results change it. Never return stories written by the editor.
    Write in plain British/South African English, factual and neutral, like the existing stories.
  SYS
  msg = client.beta.messages.create(
    model: MODEL.to_sym, max_tokens: 8_000,
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    output_config: { effort: :medium, format_: { type: :json_schema, schema: schema } },
    system_: system, messages: [{ role: "user", content: JSON.generate(ctx) }]
  )
  raise "Claude declined (#{msg.stop_reason})" if msg.stop_reason.to_s == "refusal"
  raise "answer cut off" if msg.stop_reason.to_s == "max_tokens"
  JSON.parse(msg.content.select { |b| b.type.to_s == "text" }.map(&:text).join)
end

total = 0
CFG.each do |tk, c|
  next if ONLY.any? && !ONLY.include?(tk)
  path = File.join(ROOT, c["file"])
  raw = File.read(path)
  ind, nl = layout(raw)
  d = JSON.parse(raw)
  d["reports"] ||= []
  d["stories"] ||= []
  seen = (seen_all[tk] || []).to_set
  known = d["reports"].map { |r| r["url"] }.to_set
  known_h = d["reports"].map { |r| key(r["h"]) }.to_set
  must = Regexp.new(c["must"])
  context = c["context"] && Regexp.new(c["context"])
  oldest = (NOW - MAX_AGE * 86_400).strftime("%F")

  cands = {}
  c["queries"].each do |q|
    gnews(q).each do |x|
      next if x["url"].to_s.empty? || x["h"].to_s.empty? || x["d"].nil? || x["d"] < oldest || x["d"] > TODAY
      hk = "#{norm_src(x["src"])}|#{key(x["h"])}"
      next if known.include?(x["url"]) || known_h.include?(key(x["h"])) || cands.values.any? { |y| key(y["h"]) == key(x["h"]) }
      sig = Digest::SHA1.hexdigest(hk)[0, 12]
      next if seen.include?(sig)
      seen << sig
      next unless TRUSTED.include?(norm_src(x["src"])) # known outlets only (data/tracker-sources.json "outlets")
      next unless "#{x["h"]} #{x["desc"]}" =~ must && x["h"] =~ must
      next if context && "#{x["h"]} #{x["desc"]}" !~ context
      cands[hk] = x.merge("sig" => sig)
    end
    sleep 1 unless FIXTURES
  end
  xs = cands.values.sort_by { |x| x["t"].to_s }.reverse.first(MAX_NEW)
  seen_all[tk] = seen.to_a.last(3000)
  if xs.empty?
    log "#{tk}: nothing new"
    next
  end

  people = people_of(d)
  surname = ->(p) { p["n"].to_s.split(/\s+/).last.to_s.gsub(/[^\p{L}-]/, "") }
  who_of = ->(x) { people.select { |p| s = surname.(p); s.size > 3 && "#{x["h"]} #{x["desc"]}".include?(s) }.map { |p| p["k"] } }
  by_id = d["reports"].to_h { |r| [r["id"], r] }
  next_n = d["reports"].map { |r| r["id"].to_s[/\A#{c["prefix"]}(\d+)\z/, 1].to_i }.max.to_i

  plan = {} # sig -> { story:, who: }
  new_stories = []
  if c["cities"]
    names = c["city_names"] || {}
    xs.each do |x|
      city = people.find { |p| s = surname.(p); (s.size > 3 && x["h"].include?(s)) || (names[p["k"]] && x["h"] =~ Regexp.new(names[p["k"]])) }
      plan[x["sig"]] = city ? { story: city["k"], who: [city["k"]] } : nil
    end
  elsif claude
    begin
      out = sort_with_claude(claude, tk, d["stories"], people, xs)
      out["results"].each do |r|
        x = xs[r["n"]] or next
        plan[x["sig"]] = r["keep"] ? { story: r["story"].to_s, who: r["who"] & people.map { |p| p["k"] } } : nil
      end
      editor = d["stories"].reject { |s| s["auto"] }.map { |s| s["id"] }.to_set
      new_stories = out["stories"].reject { |s| editor.include?(slug(s["id"])) || s["h"].to_s.empty? }
      log "#{tk}: Claude sorted #{xs.size} results"
    rescue StandardError => e
      log "#{tk}: Claude could not sort (#{e.class}: #{e.message[0, 160]}); using the simple rules"
      plan = {}
    end
  end
  if plan.empty? && !c["cities"]
    docs = d["stories"].reject { |s| s["id"] == "latest" }.map { |s| [s["id"], toks("#{s["h"]} " + (s["r"] || []).map { |id| by_id[id]&.dig("h") }.compact.join(" "))] }
    df = Hash.new(0); docs.each { |_, t| t.each { |w| df[w] += 1 } }
    idf = ->(w) { Math.log((docs.size + 1.0) / (df[w] + 1)) }
    xs.each do |x|
      q = toks(x["h"])
      best = docs.map { |sid, t| i = q & t; [sid, i.sum { |w| idf.(w) } / (Math.sqrt(q.sum { |w| idf.(w) } * t.sum { |w| idf.(w) }) + 1e-9)] }.max_by { |_, v| v }
      plan[x["sig"]] = { story: best && best[1] >= 0.25 ? best[0] : "latest", who: who_of.(x) }
    end
  end

  # write: new or rewritten stories first, then the reports
  new_stories.each do |s|
    id = slug(s["id"])
    st = d["stories"].find { |y| y["id"] == id }
    fields = { "cat" => s["cat"], "h" => s["h"], "dek" => s["dek"], "brief" => s["brief"], "auto" => true }
    st ? st.merge!(fields) : d["stories"].unshift({ "id" => id }.merge(fields).merge("r" => []))
  end
  added = 0
  xs.each do |x|
    pl = plan[x["sig"]] or next
    sid = pl[:story].to_s
    next if sid.empty?
    st = d["stories"].find { |y| y["id"] == sid }
    if st.nil? && sid == "latest"
      st = { "id" => "latest", "cat" => "Latest", "h" => "", "dek" => "", "brief" => [], "r" => [], "auto" => true }
      d["stories"].unshift(st)
    end
    next unless st
    next_n += 1
    r = { "id" => "#{c["prefix"]}#{next_n}", "d" => x["d"], "t" => x["t"],
          "scope" => SCOPE[norm_src(x["src"])] || (x["src"] =~ INTERNATIONAL ? "International" : "South Africa"),
          "src" => x["src"], "logo" => LOGO[norm_src(x["src"])], "h" => x["h"], "url" => x["url"], "who" => pl[:who] || [], "auto" => true }
    d["reports"].unshift(r)
    (st["r"] ||= []).unshift(r["id"])
    log "  + #{r["d"]} #{r["src"]}: #{r["h"][0, 100]}  → #{sid}"
    added += 1
  end
  # the rules' "Latest coverage" story: the newest report's headline, and what each outlet reported
  if (st = d["stories"].find { |y| y["id"] == "latest" && y["auto"] })
    st["r"] = st["r"].first(8)
    rs = st["r"].map { |id| d["reports"].find { |r| r["id"] == id } }.compact
    if rs.any?
      outlets = rs.map { |r| r["src"] }.uniq
      st["h"] = rs.first["h"]
      st["dek"] = "Latest coverage from #{outlets.first(3).join(", ")}#{outlets.size > 3 ? " and others" : ""}. Preamble’s editors have not yet summarised this story; the newest reports are listed below."
      st["brief"] = rs.first(5).map { |r| "#{r["src"]}: #{r["h"]}" }
    end
  end
  if added.zero?
    log "#{tk}: #{xs.size} new results, none added"
    next
  end
  d["updated"] = TODAY if d.key?("updated")
  total += added
  log "#{tk}: added #{added} report#{added == 1 ? "" : "s"}#{new_stories.any? ? ", #{new_stories.size} new or updated stories" : ""}"
  write_json(path, d, ind, nl) unless DRY
end

if DRY
  log "Dry run: nothing written (#{total} reports would be added)."
else
  File.write(SEEN_PATH, JSON.generate(seen_all) + "\n")
  log "Added #{total} reports across the trackers."
end
