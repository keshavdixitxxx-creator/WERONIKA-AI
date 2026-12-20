import io
import unittest
from weronika_agent.web_search import parse_feed, search_web, validate_query, WebSearchError

FEED = b'''<?xml version="1.0"?><rss><channel>
<item><title>Apples &amp; pears</title><link>https://example.org/info?a=1&amp;b=2</link><description>Fruit &lt;b&gt;facts&lt;/b&gt;</description></item>
<item><title>bad</title><link>javascript:alert(1)</link></item>
<item><title>duplicate</title><link>https://example.org/info?a=1&amp;b=2</link></item>
</channel></rss>'''
class FakeResponse(io.BytesIO):
    pass
class FakeOpener:
    def open(self, request, timeout):
        self.url=request.full_url
        self.timeout=timeout
        return FakeResponse(FEED)
class SearchTests(unittest.TestCase):
    def test_parse(self):
        results=parse_feed(FEED)
        self.assertEqual(len(results),1)
        self.assertEqual(results[0]['title'],'Apples & pears')
        self.assertEqual(results[0]['url'],'https://example.org/info?a=1&b=2')
        self.assertEqual(results[0]['snippet'],'Fruit facts')
        self.assertEqual(parse_feed(b'<!DOCTYPE x [<!ENTITY a "hi">]><rss/>'),[])
    def test_fixed_provider(self):
        opener=FakeOpener()
        result=search_web('cats & dogs',opener=opener)
        self.assertTrue(opener.url.startswith('https://www.bing.com/search?'))
        self.assertIn('cats+%26+dogs',opener.url)
        self.assertEqual(opener.timeout,10)
        self.assertEqual(result['provider'],'Bing')
    def test_invalid_query(self):
        for query in ('', 'x'*301, None):
            with self.assertRaises(WebSearchError): validate_query(query)
if __name__ == '__main__': unittest.main()
