// Widgets run in a Web Worker, where DOMParser does not exist.

export type FeedEntry = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  imageUrl: string;
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

const decode = (value: string): string =>
  value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, name: string) => {
    if (name[0] !== '#') {
      return ENTITIES[name.toLowerCase()] ?? match;
    }
    const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });

/** Text of the first `<tag>`; CDATA is kept as is, everything else is unescaped. */
const text = (xml: string, tag: string): string => {
  const inner = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}\\s*>`, 'i'))?.[1] ?? '';
  return inner
    .split(/(<!\[CDATA\[[\s\S]*?\]\]>)/)
    .map((part) => (part.startsWith('<![CDATA[') ? part.slice(9, -3) : decode(part)))
    .join('')
    .trim();
};

const attribute = (tag: string, name: string): string =>
  decode(tag.match(new RegExp(`\\s${name}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, 'i'))?.[2] ?? '').trim();

/** `name` of the first `<tag>` (with or without a namespace prefix) that has it. */
const tagAttribute = (xml: string, tag: string, name: string): string => {
  for (const [match] of xml.matchAll(new RegExp(`<(?:\\w+:)?${tag}\\s[^>]*>`, 'gi'))) {
    const value = attribute(match, name);
    if (value) {
      return value;
    }
  }
  return '';
};

const imageUrl = (item: string, description: string): string => {
  const markup = item.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  const enclosure = [...markup.matchAll(/<enclosure\s[^>]*>/gi)]
    .map(([match]) => match)
    .find((match) => attribute(match, 'type').toLowerCase().startsWith('image/'));
  return tagAttribute(markup, 'content', 'url')
    || tagAttribute(markup, 'thumbnail', 'url')
    || tagAttribute(markup, 'image', 'href')
    || (enclosure ? attribute(enclosure, 'url') : '')
    || (description.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ?? '');
};

export const parseFeed = (xml: string): FeedEntry[] => {
  const itemPattern = /<item(?:\s[^>]*)?>[\s\S]*?<\/item\s*>/gi;
  const channelImage = text(xml.replace(itemPattern, '').match(/<image(?:\s[^>]*)?>[\s\S]*?<\/image\s*>/i)?.[0] ?? '', 'url');
  return (xml.match(itemPattern) ?? []).map((item) => {
    const description = text(item, 'description');
    return {
      title: text(item, 'title'),
      link: text(item, 'link'),
      description,
      pubDate: text(item, 'pubDate'),
      imageUrl: imageUrl(item, description) || channelImage,
    };
  });
};
