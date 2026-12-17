import Markdown, { type Components } from 'react-markdown';

const markdownComponents: Components = {
  p: ({ children }) => (
    <p className='mb-2 leading-relaxed last:mb-0'>{children}</p>
  ),
  ul: ({ children }) => (
    <ul className='mb-2 list-disc space-y-1 pl-4 last:mb-0'>{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className='mb-2 list-decimal space-y-1 pl-4 last:mb-0'>{children}</ol>
  ),
  li: ({ children }) => <li className='leading-relaxed'>{children}</li>,
  strong: ({ children }) => (
    <strong className='text-ink font-semibold'>{children}</strong>
  ),
  h1: ({ children }) => (
    <h1 className='text-ink mb-1.5 text-sm font-semibold'>{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className='text-ink mb-1.5 text-xs font-semibold'>{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className='text-ink mb-1 text-xs font-semibold'>{children}</h3>
  ),
  hr: () => <hr className='border-line my-2.5' />,
  code: ({ children }) => (
    <code className='bg-highlight rounded px-1 py-0.5 font-mono text-[11px]'>
      {children}
    </code>
  ),
};

export default function ChatMarkdown({ content }: Readonly<{ content: string }>) {
  return <Markdown components={markdownComponents}>{content}</Markdown>;
}
