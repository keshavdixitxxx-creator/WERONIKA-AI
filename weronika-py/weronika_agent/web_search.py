"""Search via the fixed Bing RSS endpoint; do not fetch or execute result pages."""
import re
import urllib.error
import urllib.request
from urllib.parse import urlencode, urlsplit
from xml.etree import ElementTree as ET

MAX_BYTES = 1_000_000

class WebSearchError(ValueError):
    pass

class WebSearchUnavailable(RuntimeError):
    pass


def validate_query(value):
    if not isinstance(value, str):
        raise WebSearchError('Enter a search topic.')
    query = ' '.join(value.split())
    if not query or len(query) > 300 or any(ord(c) < 32 or ord(c) == 127 for c in query):
        raise WebSearchError('Enter a search topic of up to 300 characters.')
    return query


def parse_feed(content):
    if len(content) > MAX_BYTES or b'<!DOCTYPE' in content.upper() or b'<!ENTITY' in content.upper():
        return []
    try:
        root = ET.fromstring(content)
    except ET.ParseError:
        return []
    results, seen = [], set()
    for item in root.findall('./channel/item'):
        title = ' '.join(''.join(item.findtext('title', default='')).split())[:240]
        url = item.findtext('link', default='').strip()
        snippet = ' '.join(re.sub(r'<[^>]*>', ' ', item.findtext('description', default='')).split())[:360]
        try:
            parsed = urlsplit(url)
            valid = parsed.scheme in {'https', 'http'} and bool(parsed.hostname) and not parsed.username and not parsed.password and len(url) <= 2048
        except ValueError:
            valid = False
        if not valid or not title or url in seen:
            continue
        seen.add(url)
        results.append({'title':title, 'url':url, 'snippet':snippet})
        if len(results) >= 6:
            break
    return results


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def search_web(value, *, opener=None):
    query = validate_query(value)
    url = 'https://www.bing.com/search?' + urlencode({'q':query, 'format':'rss'})
    request = urllib.request.Request(url, headers={'Accept':'application/rss+xml, application/xml, text/xml', 'User-Agent':'Mozilla/5.0 (compatible; Weronika/1.0)'})
    try:
        with (opener or urllib.request.build_opener(NoRedirect())).open(request, timeout=10) as response:
            content = response.read(MAX_BYTES + 1)
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise WebSearchUnavailable('Web search is unavailable right now. Try again or open a search in your browser.') from exc
    if len(content) > MAX_BYTES:
        raise WebSearchUnavailable('The search response was too large.')
    return {'query':query, 'provider':'Bing', 'results':parse_feed(content)}
