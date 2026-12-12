# Shared helpers for the Business Science news scripts (Google News RSS through the proxy, item parsing).
require "net/http"
require "cgi"
require "time"

module JseNews
  JUNK = /stock price, news, quote|seasonal returns chart|major holders|latest stock news|stock analysis|stock forecast|net worth|obituar|wikipedia|horoscope|quiz|lyrics|tickets|vacanc|jobs? at|careers?\b|learnership|bursar|internship|promo code|coupon|specials? this week|catalogue/i

  module_function

  def rss(q) = "https://news.google.com/rss/search?q=#{CGI.escape(q)}&hl=en-ZA&gl=ZA&ceid=ZA:en"

  def get(url)
    3.times do |n|
      uri = URI(url)
      pv = ENV["https_proxy"] || ENV["HTTPS_PROXY"]
      px = pv.to_s.empty? ? nil : URI(pv)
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

  def items(xml)
    xml.scan(%r{<item>(.*?)</item>}m).map do |(b)|
      src = tag(b, "source")
      t = (Time.parse(tag(b, "pubDate")) rescue nil)
      h = tag(b, "title").sub(/\s+-\s+#{Regexp.escape(src)}\z/, "")
      { "h" => h, "url" => tag(b, "link"), "src" => src, "t" => t&.getlocal("+02:00")&.iso8601 }
    end.reject { |x| x["src"] =~ /[\p{Han}\p{Hiragana}\p{Katakana}\p{Hangul}]/ }
  end
end
