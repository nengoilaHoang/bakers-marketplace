import fs from 'node:fs';
import path from 'node:path';
import type { KnowledgeArticleSeed } from './ai-knowledge.js';

type FaqItem = {
  id: string;
  question: string;
  answer: string;
  steps?: string[];
  links?: Array<{ label: string; href: string }>;
};

type FaqSection = {
  id: string;
  title: string;
  paths?: string[];
  items: FaqItem[];
};

type VendorGuide = {
  id: string;
  title: string;
  description: string;
  duration: string;
  chapters: Array<{ at: number; title: string }>;
};

function resolveSharedKnowledgeDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'shared/vendor-knowledge'),
    path.resolve(process.cwd(), '../shared/vendor-knowledge'),
    path.resolve(import.meta.dirname, '../../../shared/vendor-knowledge'),
    path.resolve(import.meta.dirname, '../../../../shared/vendor-knowledge'),
  ];
  return candidates.find((dir) => fs.existsSync(dir)) ?? null;
}

function readJson<T>(dir: string, filename: string): T | null {
  const fullPath = path.join(dir, filename);
  if (!fs.existsSync(fullPath)) return null;
  return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
}

function formatFaqChunk(item: FaqItem): string {
  const parts = [`Q: ${item.question}`, `A: ${item.answer}`];
  if (item.steps?.length) {
    parts.push(
      'Steps:\n' + item.steps.map((step, i) => `${i + 1}. ${step}`).join('\n'),
    );
  }
  if (item.links?.length) {
    parts.push('Pages: ' + item.links.map((l) => l.label).join(', '));
  }
  return parts.join('\n');
}

export function loadVendorKnowledgeArticles(): KnowledgeArticleSeed[] {
  const dir = resolveSharedKnowledgeDir();
  if (!dir) {
    console.warn(
      '[vendor-knowledge] shared/vendor-knowledge directory not found; skipping vendor FAQ/guide articles.',
    );
    return [];
  }

  const articles: KnowledgeArticleSeed[] = [];

  for (const [locale, filename] of [
    ['en', 'vendorFaq.en.json'],
    ['vi', 'vendorFaq.vi.json'],
  ] as const) {
    const sections = readJson<FaqSection[]>(dir, filename);
    if (!sections) continue;
    for (const section of sections) {
      if (!section.items.length) continue;
      articles.push({
        title: `Vendor FAQ (${locale.toUpperCase()}): ${section.title}`,
        topic: 'VENDOR_OPERATIONS',
        relatedComponentTypes: [],
        contentMarkdown: section.items.map(formatFaqChunk).join('\n\n'),
        chunks: section.items.map((item) => ({
          content: formatFaqChunk(item),
          metadata: {
            source: 'vendorFaq',
            locale,
            sectionId: section.id,
            itemId: item.id,
          },
        })),
      });
    }
  }

  for (const [locale, filename] of [
    ['en', 'vendorGuides.en.json'],
    ['vi', 'vendorGuides.vi.json'],
  ] as const) {
    const guides = readJson<VendorGuide[]>(dir, filename);
    if (!guides) continue;
    for (const guide of guides) {
      const chaptersText = guide.chapters
        .map((ch, idx) => `${idx + 1}. ${ch.title} (${Math.round(ch.at)}s)`)
        .join('\n');
      const content = `${guide.title} (${guide.duration})\n${guide.description}\nChapters:\n${chaptersText}`;
      articles.push({
        title: `Vendor Guide (${locale.toUpperCase()}): ${guide.title}`,
        topic: 'VENDOR_OPERATIONS',
        relatedComponentTypes: [],
        contentMarkdown: content,
        chunks: [
          {
            content,
            metadata: {
              source: 'vendorGuides',
              locale,
              guideId: guide.id,
            },
          },
        ],
      });
    }
  }

  return articles;
}
