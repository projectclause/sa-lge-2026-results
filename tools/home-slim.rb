#!/usr/bin/env ruby
# frozen_string_literal: true
# Writes data/coalition-home.json: the part of data/coalition-auto.json the home page reads (each story's headline,
# summary line and report list, and the reports), without the per-story coverage lists and the seen-links log,
# which only the Coalitions Tracker needs. About a quarter of the size, so the home page loads faster.
require "json"

ROOT = File.expand_path("..", __dir__)
src = JSON.parse(File.read(File.join(ROOT, "data/coalition-auto.json")))
slim = {
  "edition" => src["edition"],
  "items" => src["items"] || [],
  "events" => (src["events"] || []).map { |e| e.slice("id", "cat", "h", "dek", "items", "first", "auto", "sec") },
}
out = File.join(ROOT, "data/coalition-home.json")
json = JSON.generate(slim) + "\n"
if !File.exist?(out) || File.read(out) != json
  File.write(out, json)
  puts "home-slim: wrote data/coalition-home.json (#{json.bytesize / 1024} KB)"
end
