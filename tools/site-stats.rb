#!/usr/bin/env ruby
# Counts the unique article links Preamble holds across data/**/*.json
# (JSE company filings left out) and writes data/site-stats.json.
require "json"
urls = {}; gn = 0
walk = lambda do |o|
  case o
  when Hash then o.each { |k, v| (%w[url u link href].include?(k) && v.is_a?(String) && v.start_with?("http")) ? (urls[v] ||= true) : walk.(v) }
  when Array then o.each { |v| walk.(v) }
  end
end
Dir.glob("data/**/*.json").each do |f|
  next if f.include?("jse-docs") || f.end_with?("site-stats.json")
  walk.(JSON.parse(File.read(f))) rescue nil
end
gn = urls.keys.count { |u| u.include?("news.google") }
out = { "articles" => urls.size, "google_news" => gn }
old = (JSON.parse(File.read("data/site-stats.json")) rescue {})
if old.slice("articles", "google_news") != out
  File.write("data/site-stats.json", JSON.pretty_generate(out.merge("updated" => Time.now.utc.iso8601)) + "\n")
end
puts "site-stats: #{out}"
