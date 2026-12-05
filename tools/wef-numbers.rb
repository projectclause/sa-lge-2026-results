# Fetches the figures for the SA at WEF results strip (js/wef-ticker.js) from free, keyless public APIs and writes
# data/sa-wef-numbers.json. Run by .github/workflows/auto-update.yml every hour; a source that fails keeps its last
# good card, so the strip never goes blank.
#   - South African Reserve Bank web API (custom.resbank.co.za): CPI inflation, the SARB policy (repo) rate, rand per US dollar
#   - IMF World Economic Outlook DataMapper (www.imf.org): real GDP growth, unemployment, government debt (Stats SA and
#     Treasury data; the current year is the IMF's estimate)
#   - World Bank (api.worldbank.org): foreign direct investment, net inflows
require "json"
require "net/http"
require "uri"
require "date"

OUT = File.expand_path("../data/sa-wef-numbers.json", __dir__)
OLD = (JSON.parse(File.read(OUT)) rescue { "cards" => [] })
OLD["cards"] = [] if OLD["placeholder"] # never carry placeholder cards forward
TODAY = Date.today

def get(url)
  uri = URI(url)
  res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 20, read_timeout: 40) { |h| h.get(uri.request_uri, "User-Agent" => "Mozilla/5.0 (compatible; preamble-wef-numbers/1.0; +https://preamble.co.za)", "Accept" => "application/json") }
  raise "#{res.code} #{url}" unless res.is_a?(Net::HTTPSuccess)
  JSON.parse(res.body)
end

def sarb(code, from)
  get("https://custom.resbank.co.za/SarbWebApi/WebIndicators/Shared/GetTimeseriesObservations/#{code}/#{from}/#{TODAY}")
    .map { |o| [Date.parse(o["Period"]), o["Value"].to_f] }.sort_by(&:first)
end

def imf(ind)
  get("https://www.imf.org/external/datamapper/api/v1/#{ind}/ZAF")["values"][ind]["ZAF"].map { |y, v| [y.to_i, v.to_f] }.sort_by(&:first)
end

# one reading per month (the last of each month), for daily series
def monthly(rows)
  rows.group_by { |d, _| [d.year, d.month] }.map { |_, r| r.last }.sort_by(&:first)
end

def mon(d) = d.strftime("%b %Y")
def pct(v, n = 1) = format("%.#{n}f%%", v)

cards = {}
def card(cards, k)
  cards[k] = yield
rescue StandardError => e
  warn "#{k}: #{e.message}"
end

# IMF annual series: actual years plus the current year's estimate
weo = {}
card(cards, "gdp") do
  s = imf("NGDP_RPCH").select { |y, _| y.between?(TODAY.year - 8, TODAY.year) }
  weo["gdp"] = s
  y, v = s.last
  { "k" => "gdp", "h" => "GDP growth", "l" => "Real GDP growth", "v" => pct(v), "s" => "#{y}, IMF estimate · gold line: 3%",
    "src" => "IMF · Stats SA", "series" => s.map(&:last), "g" => "area", "tgt" => 3, "pitch" => "Pitch: above 3%" }
end
card(cards, "jobs") do
  s = imf("LUR").select { |y, _| y.between?(TODAY.year - 8, TODAY.year) }
  y, v = s.last
  { "k" => "jobs", "h" => "Jobs", "l" => "Unemployment rate", "v" => pct(v), "s" => "#{y}, IMF estimate", "src" => "IMF · Stats SA",
    "series" => s.map(&:last), "g" => "area", "pitch" => "Pitch: 1m jobs by 2030" }
end
card(cards, "cpi") do
  s = sarb("CPI1000F", (TODAY << 24).to_s)
  d, v = s.last
  { "k" => "cpi", "h" => "Inflation", "l" => "CPI inflation", "v" => pct(v), "s" => "#{mon(d)} · gold line: 3% target", "src" => "Stats SA · SARB",
    "series" => s.last(24).map(&:last), "g" => "area", "tgt" => 3 }
end
card(cards, "repo") do
  s = sarb("MMRD002A", (TODAY << 24).to_s)
  d, v = s.last
  { "k" => "repo", "h" => "Interest rates", "l" => "SARB policy rate", "v" => pct(v, 2), "s" => "As at #{d.strftime('%-d %b %Y')}", "src" => "SARB",
    "series" => monthly(s).last(24).map(&:last), "g" => "area" }
end
card(cards, "zar") do
  s = sarb("EXCX135D", (TODAY << 12).to_s)
  d, v = s.last
  { "k" => "zar", "h" => "Rand", "l" => "Rand per US dollar", "v" => format("R%.2f", v), "s" => "#{d.strftime('%-d %b %Y')} · 12 months", "src" => "SARB",
    "series" => s.each_slice(5).map { |w| w.last.last }, "g" => "area" }
end
card(cards, "fdi") do
  rows = get("https://api.worldbank.org/v2/country/ZAF/indicator/BX.KLT.DINV.CD.WD?format=json&per_page=12")[1]
  s = rows.reject { |r| r["value"].nil? }.map { |r| [r["date"].to_i, r["value"] / 1e9] }.sort_by(&:first)
  y, v = s.last
  { "k" => "fdi", "h" => "Investment", "l" => "Foreign direct investment", "v" => format("%sUS$%.1f bn", v.negative? ? "−" : "", v.abs), "s" => "Net inflows, #{y}",
    "src" => "World Bank", "series" => s.map { |_, x| x.round(2) }, "g" => "area", "pitch" => "Pitch: “a solid investment case”" }
end
card(cards, "debt") do
  s = imf("GGXWDG_NGDP").select { |y, _| y.between?(TODAY.year - 8, TODAY.year) }
  y, v = s.last
  { "k" => "debt", "h" => "Public finances", "l" => "Government debt", "v" => pct(v), "s" => "Of GDP, #{y}, IMF estimate", "src" => "IMF · National Treasury",
    "series" => s.map(&:last), "g" => "area" }
end
card(cards, "growth-target") do
  y, v = weo.fetch("gdp").last
  { "k" => "growth-target", "h" => "Growth target", "l" => "Growth above 3%", "v" => pct(v), "s" => "#{y} growth, IMF estimate · gold line: 3%",
    "src" => "IMF · SAnews", "bar" => [[v / 4.0 * 100, 0].max, 100].min.round(1), "mark" => 75 }
end

order = %w[gdp jobs cpi repo zar fdi debt growth-target]
old = OLD["cards"].to_h { |c| [c["k"], c] }
list = order.map { |k| cards[k] || old[k] }.compact
abort "no figures fetched; keeping #{OUT}" if cards.empty?
out = { "note" => "Written by tools/wef-numbers.rb from the SARB web API, the IMF DataMapper and the World Bank API. Do not edit by hand.",
        "updated" => (list == OLD["cards"] && OLD["updated"]) || TODAY.to_s, "cards" => list } # date moves only when a figure does
File.write(OUT, JSON.pretty_generate(out) + "\n")
puts "#{list.size} cards (#{cards.size} fetched now)"
