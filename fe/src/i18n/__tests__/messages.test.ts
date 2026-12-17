import { describe, expect, it } from 'vitest';

import { messages } from '../messages';

type Tree = { [key: string]: string | Tree };

// Mọi chuỗi lá: 'a.b.c' → giá trị
function leaves(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else for (const [p, v] of leaves(value, path)) out.set(p, v);
  }
  return out;
}

// Tên biến ICU: {name}, {count, plural, …}; bỏ qua nhánh plural/select (one, other, =0…)
function icuArgs(message: string): string[] {
  const names = new Set<string>();
  const re = /\{\s*([A-Za-z_][\w]*)\s*(?:,|\})/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(message))) names.add(match[1]);
  return [...names].sort();
}

const namespaces = Object.keys(messages.vi) as Array<keyof typeof messages.vi>;

describe('messages', () => {
  it('vi và en có cùng các namespace', () => {
    expect(Object.keys(messages.en).sort()).toEqual([...namespaces].sort());
  });

  it.each(namespaces)('%s: en có đúng bộ key như vi', (ns) => {
    const vi = leaves(messages.vi[ns] as Tree);
    const en = leaves(messages.en[ns] as Tree);
    expect([...en.keys()].sort()).toEqual([...vi.keys()].sort());
  });

  it.each(namespaces)('%s: không chuỗi rỗng, biến ICU khớp nhau', (ns) => {
    const vi = leaves(messages.vi[ns] as Tree);
    const en = leaves(messages.en[ns] as Tree);
    for (const [key, viText] of vi) {
      const enText = en.get(key) ?? '';
      expect(viText.trim(), `vi ${ns}.${key}`).not.toBe('');
      expect(enText.trim(), `en ${ns}.${key}`).not.toBe('');
      expect(icuArgs(enText), `${ns}.${key}`).toEqual(icuArgs(viText));
    }
  });
});
