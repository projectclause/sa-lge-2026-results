# Business Science company trackers: for each company in data/jse-trackers.json, the latest news about the company and
# about each of its directors (stories naming the person together with the company), from Google News RSS, last 30 days.
# Written to data/jse-tracker-news.json. Runs hourly with the other updates.
#   ruby tools/jse-tracker.rb
require "json"
require_relative "jse-news-lib"

ROOT = File.expand_path("..", __dir__)
CFG = JSON.parse(File.read(File.join(ROOT, "data/jse-trackers.json")))
TOP = JSON.parse(File.read(File.join(ROOT, "data/jse-top40.json")))["companies"].to_h { |c| [c["ticker"], c] }
OUT = File.join(ROOT, "data/jse-tracker-news.json")
old = (JSON.parse(File.read(OUT)) rescue { "trackers" => {} })

def pick(list, keep = 20)
  heads = {}
  list.select { |x| x["t"] && !x["h"].empty? && !x["url"].empty? && !(JseNews::JUNK =~ "#{x["h"]} | #{x["src"]}") }
      .sort_by { |x| x["t"] }.reverse
      .select { |x| k = x["h"].downcase.gsub(/[^a-z0-9 ]/, "").squeeze(" ").strip; heads[k] ? false : (heads[k] = true) }
      .then { |l| [l.size, l.first(keep)] }
end

out = { "updated" => Time.now.getlocal("+02:00").iso8601, "trackers" => {} }
# Google News refuses bursts, so each run refreshes a third of the trackers (by the hour) and keeps the rest;
# a tracker with no stories yet, or with people it has not searched, is always fetched. ALL=1 fetches everything.
SLOT = Time.now.utc.hour % 3
CFG["trackers"].each_with_index do |(tk, t), i|
  c = TOP[tk] || {}
  co = t["company"] || c["short"]
  prev = (old["trackers"][tk] || {})
  fresh = prev.empty? || t["people"].any? { |p| !(prev["people"] || {}).key?(p["name"]) }
  if ENV["ALL"].to_s.empty? && !fresh && i % 3 != SLOT
    out["trackers"][tk] = prev
    next
  end
  tr = { "company" => {}, "people" => {} }
  q = t["q"] || c["q"] || %("#{co}")
  xml = JseNews.get(JseNews.rss("#{q} when:30d"))
  if xml
    ex = (t["x"] || c["x"]) && Regexp.new(t["x"] || c["x"], Regexp::IGNORECASE)
    names = ([co, c["name"]] + Array(c["match"]) + Array(t["match"])).compact.uniq.map(&:downcase)
    l = JseNews.items(xml).select { |x| names.any? { |n| x["h"].downcase.include?(n) } && !(ex && ex.match?("#{x["h"]} | #{x["src"]}")) }
    n, keep = pick(l)
    tr["company"] = { "n" => n, "items" => keep }
  else
    tr["company"] = prev["company"] || {}
  end
  t["people"].each do |p|
    sleep 0.6
    xml = JseNews.get(JseNews.rss(%("#{p["name"]}" "#{co}" when:30d)))
    if xml
      # keep only stories whose headline names the company or the person (drops passing mentions)
      keys = (names + [p["name"].split(" ", 2)[1..].join(" "), p["name"].split.last]).compact.map(&:downcase).uniq
      n, keep = pick(JseNews.items(xml).select { |x| h = x["h"].downcase; keys.any? { |k| h.include?(k) } })
      tr["people"][p["name"]] = { "n" => n, "items" => keep }
    else
      tr["people"][p["name"]] = (prev["people"] || {})[p["name"]] || {}
    end
  end
  out["trackers"][tk] = tr
end

same = old["trackers"] == out["trackers"]
File.write(OUT, JSON.pretty_generate(same ? old : out) + "\n") unless same
out["trackers"].each { |tk, tr| puts "jse-tracker #{tk}: company #{tr["company"]["n"]}, " + tr["people"].map { |k, v| "#{k.split.last} #{v["n"]}" }.join(", ") + (same ? " (unchanged)" : "") }
