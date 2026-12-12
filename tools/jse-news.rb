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
require "json"
require "net/http"
require "cgi"
require "time"

ROOT = File.expand_path("..", __dir__)
TOP = JSON.parse(File.read(File.join(ROOT, "data/jse-top40.json")))
OUT = File.join(ROOT, "data/jse-news.json")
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

out = { "updated" => Time.now.getlocal("+02:00").iso8601, "companies" => {} }
TOP["companies"].each do |c|
  names = ([c["short"], c["name"]] + Array(c["match"])).compact.uniq
  q = c["q"] || %("#{c["short"]}")
  re = c["re"] && Regexp.new(c["re"])
  ex = c["x"] && Regexp.new(c["x"], Regexp::IGNORECASE)
  xml = get("https://news.google.com/rss/search?q=#{CGI.escape("#{q} when:14d")}&hl=en-ZA&gl=ZA&ceid=ZA:en")
  if xml.nil?
    out["companies"][c["ticker"]] = old["companies"][c["ticker"]] || [] # keep the last good list when Google fails
    next
  end
  seen = {}
  list = xml.scan(%r{<item>(.*?)</item>}m).map do |(b)|
    src = tag(b, "source")
    t = (Time.parse(tag(b, "pubDate")) rescue nil)
    h = tag(b, "title").sub(/\s+-\s+#{Regexp.escape(src)}\z/, "")
    { "h" => h, "url" => tag(b, "link"), "src" => src, "t" => t&.getlocal("+02:00")&.iso8601, "k" => kind(h) }
  end
  list = list.select do |x|
    x["t"] && !x["h"].empty? && !x["url"].empty? && !(JUNK =~ "#{x["h"]} | #{x["src"]}") &&
      (re ? re.match?(x["h"]) : names.any? { |n| x["h"].downcase.include?(n.downcase) }) && !(ex && ex.match?("#{x["h"]} | #{x["src"]}")) && x["src"] !~ /[\p{Han}\p{Hiragana}\p{Katakana}\p{Hangul}]/
  end
  out["companies"][c["ticker"]] = list.sort_by { |x| x["t"] }.reverse.select { |x| seen[x["src"]] ? false : (seen[x["src"]] = true) }.first(5)
  sleep 0.6
end

n = out["companies"].values.sum(&:size)
same = old["companies"] == out["companies"]
File.write(OUT, JSON.pretty_generate(same ? old : out) + "\n") unless same
puts "jse-news: #{n} articles for #{out["companies"].count { |_, v| v.any? }} of #{TOP["companies"].size} companies#{same ? " (unchanged)" : ""}"
