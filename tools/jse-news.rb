# Business Science, JSE Top 40: the latest news about each company in data/jse-top40.json, from Google News RSS,
# written to data/jse-news.json. Runs hourly with the Coalitions Tracker update.
#   ruby tools/jse-news.rb
# Per company, optional fields in data/jse-top40.json tighten the search where a short name means other things too:
#   "q"  the Google News query (default: the short name in quotes)
#   "re" a case-sensitive pattern every kept headline must match (default: the headline names the company)
#   "x"  a pattern (any case) that drops a headline or outlet: other teams, towns or shops with the same name
# Only headlines that name the company (its "short" name, or any of its "match" names) are kept, five per company,
# one per outlet, from the last 14 days. Each is tagged with a kind (Results, Trading statement, Dividend, Deal…)
# from words in the headline, for the filter chips on the page.
# Counts for the "Company & CEO Reports" cards: how many different headlines in the last 30 days name the company,
# and how many mention its chief executive by full name together with the company (from data/jse-ceos.json), under "counts".
require "json"
require "net/http"
require "cgi"
require "time"

ROOT = File.expand_path("..", __dir__)
TOP = JSON.parse(File.read(File.join(ROOT, "data/jse-top40.json")))
OUT = File.join(ROOT, "data/jse-news.json")
CEOS = ((JSON.parse(File.read(File.join(ROOT, "data/jse-ceos.json")))["ceos"] rescue []) || []).to_h { |x| [x["ticker"], x] }
old = (JSON.parse(File.read(OUT)) rescue { "companies" => {} })

def get(url)
  3.times do |n|
    uri = URI(url)
    px = (ENV["https_proxy"] || ENV["HTTPS_PROXY"]).to_s.empty? ? nil : URI(ENV["https_proxy"] || ENV["HTTPS_PROXY"])
    http = px ? Net::HTTP.new(uri.host, uri.port, px.host, px.port, px.user, px.password) : Net::HTTP.new(uri.host, uri.port)
    http.use_ssl = true
    http.open_timeout = 15
    http.read_timeout = 20
    res = http.start { |h| h.get(uri.request_uri, "User-Agent" => "Mozilla/5.0 (compatible; preamble-jse/1.0)") }
    return res.body.force_encoding("UTF-8") if res.is_a?(Net::HTTPSuccess)
    warn "  #{res.code} for #{uri.host}"
  rescue StandardError => e
    warn "  #{e.class} for #{url}"
    sleep(2 * (n + 1))
  end
  nil
end

def tag(b, n)
  v = b[%r{<#{n}(?:\s[^>]*)?>(.*?)</#{n}>}m, 1].to_s.strip.sub(/\A<!\[CDATA\[(.*)\]\]>\z/m, '\1')
  CGI.unescapeHTML(v).strip
end

JUNK = /stock price, news, quote|seasonal returns chart|major holders|latest stock news|stock analysis|stock forecast|net worth|obituar|wikipedia|horoscope|quiz|lyrics|tickets|vacanc|jobs? at|careers?\b|learnership|bursar|internship|promo code|coupon|specials? this week|catalogue/i

KINDS = [
  ["Results", /\b(results?|earnings|profits?|headline earnings|HEPS|revenue|interim|half[- ]year|full[- ]year|annual figures)\b/i],
  ["Trading statement", /\btrading (statement|update)|operational update|production (report|update)|quarterly update\b/i],
  ["Dividend", /\bdividends?|payout|buy-?backs?|share repurchase/i],
  ["Deal", /\b(acqui\w+|takeover|merger|buys?|sells?|sale of|stake|bid|offer for|disposal|deal|unbundl\w+|listing|delist\w*)\b/i],
  ["Leadership", /\b(CEO|CFO|chief executive|chair(man|woman|person)?|appoint\w*|resign\w*|steps down|board)\b/i],
  ["Regulation", /\b(Competition (Commission|Tribunal)|regulator|court|fine[sd]?|lawsuit|probe|investigation|tax|Sars|Nersa|Icasa|Prudential Authority)\b/i]
].freeze

def kind(h) = (KINDS.find { |_, re| h =~ re } || ["News"])[0]

def items(xml)
  xml.scan(%r{<item>(.*?)</item>}m).map do |(b)|
    src = tag(b, "source")
    t = (Time.parse(tag(b, "pubDate")) rescue nil)
    h = tag(b, "title").sub(/\s+-\s+#{Regexp.escape(src)}\z/, "")
    { "h" => h, "url" => tag(b, "link"), "src" => src, "t" => t&.getlocal("+02:00")&.iso8601, "k" => kind(h) }
  end
end

# different stories, not the same headline syndicated to several outlets
def distinct(list) = list.map { |x| x["h"].downcase.gsub(/[^a-z0-9 ]/, "").squeeze(" ").strip }.uniq.size

out = { "updated" => Time.now.getlocal("+02:00").iso8601, "companies" => {}, "counts" => {} }
since14 = Time.now - 14 * 86_400
TOP["companies"].each do |c|
  names = ([c["short"], c["name"]] + Array(c["match"])).compact.uniq
  q = c["q"] || %("#{c["short"]}")
  re = c["re"] && Regexp.new(c["re"])
  ex = c["x"] && Regexp.new(c["x"], Regexp::IGNORECASE)
  tk = c["ticker"]
  prev = (old["counts"] || {})[tk] || {}
  xml = get("https://news.google.com/rss/search?q=#{CGI.escape("#{q} when:30d")}&hl=en-ZA&gl=ZA&ceid=ZA:en")
  if xml.nil?
    out["companies"][tk] = old["companies"][tk] || [] # keep the last good list when Google fails
    out["counts"][tk] = prev
    next
  end
  seen = {}
  list = items(xml).select do |x|
    x["t"] && !x["h"].empty? && !x["url"].empty? && !(JUNK =~ "#{x["h"]} | #{x["src"]}") &&
      (re ? re.match?(x["h"]) : names.any? { |n| x["h"].downcase.include?(n.downcase) }) && !(ex && ex.match?("#{x["h"]} | #{x["src"]}")) && x["src"] !~ /[\p{Han}\p{Hiragana}\p{Katakana}\p{Hangul}]/
  end
  out["counts"][tk] = { "co" => distinct(list) }
  recent = list.select { |x| Time.parse(x["t"]) >= since14 }
  out["companies"][tk] = recent.sort_by { |x| x["t"] }.reverse.select { |x| seen[x["src"]] ? false : (seen[x["src"]] = true) }.first(5)
  ceo = CEOS[tk]
  if ceo && ceo["name"] && ceo["surname"]
    sleep 0.6
    # stories that mention the chief executive by full name together with the company, so others with the same name don't count
    cx = get("https://news.google.com/rss/search?q=#{CGI.escape(%("#{ceo["q"] || ceo["name"]}" "#{c["short"]}" when:30d))}&hl=en-ZA&gl=ZA&ceid=ZA:en")
    if cx
      cl = items(cx).select { |x| x["t"] && !x["h"].empty? && !(JUNK =~ "#{x["h"]} | #{x["src"]}") && !(ex && ex.match?("#{x["h"]} | #{x["src"]}")) }
      out["counts"][tk]["ceo"] = distinct(cl)
    elsif prev["ceo"]
      out["counts"][tk]["ceo"] = prev["ceo"]
    end
  end
  sleep 0.6
end

n = out["companies"].values.sum(&:size)
same = old["companies"] == out["companies"] && old["counts"] == out["counts"]
File.write(OUT, JSON.pretty_generate(same ? old : out) + "\n") unless same
puts "jse-news: #{n} articles for #{out["companies"].count { |_, v| v.any? }} of #{TOP["companies"].size} companies#{same ? " (unchanged)" : ""}"
