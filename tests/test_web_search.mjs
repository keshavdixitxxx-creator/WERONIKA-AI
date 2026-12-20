import assert from 'node:assert/strict';
import { parseWebSearch, safeWebResults, browserSearchFallback } from '../public/web-search.js';
assert.equal(parseWebSearch('Search the web for photosynthesis'), 'photosynthesis');
assert.equal(parseWebSearch('Weronika, search for JavaScript tutorials'), 'JavaScript tutorials');
assert.equal(parseWebSearch('look up current Mars missions'), 'current Mars missions');
assert.equal(parseWebSearch('search for file report.pdf'), null);
assert.equal(parseWebSearch('search for cats and then open the first result'), null);
assert.equal(parseWebSearch('search for cats on YouTube'), null);
assert.equal(parseWebSearch('what is photosynthesis'), null);
const results = safeWebResults([{title:'Example',url:'https://example.com/',snippet:'<script>text</script>'}, {title:'bad',url:'javascript:alert(1)'}, {title:'bad',url:'https://user:pass@example.com/'}]);
assert.equal(results.length, 1);
assert.equal(results[0].snippet, '<script>text</script>'); // rendered via textContent, not HTML
assert.equal(new URL(browserSearchFallback('cats & dogs')[0].url).searchParams.get('q'), 'cats & dogs');
console.log('Web search command and result safety checks passed');
