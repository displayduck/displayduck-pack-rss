// Run with: npx tsx src/feed-parser.test.ts
import assert from 'node:assert';
import { parseFeed } from './feed-parser';

const [a, b, c] = parseFeed(`<rss><channel><title>Feed</title><image><url>https://x/logo.png</url></image>
<item><media:title>no</media:title><title><![CDATA[A & <b>]]></title><link>https://x/1?a=1&amp;b=2</link><media:content type="image/png" url="https://x/a.png"/></item>
<item rdf:about="q"><title>It&#8217;s &amp;lt;</title><description>&lt;img src="https://x/d.png"&gt;</description></item>
<item><title>Plain</title><enclosure url="https://x/a.mp3" type="audio/mpeg"/></item></channel></rss>`);
assert.deepEqual([a.title, a.link, a.imageUrl], ['A & <b>', 'https://x/1?a=1&b=2', 'https://x/a.png']);
assert.deepEqual([b.title, b.imageUrl], ['It\u2019s &lt;', 'https://x/d.png']);
assert.deepEqual([c.title, c.imageUrl], ['Plain', 'https://x/logo.png']);
assert.deepEqual(parseFeed('<html></html>'), []);
console.log('ok');
