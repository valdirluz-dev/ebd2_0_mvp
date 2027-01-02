import React, { useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import { ehUrlExternaHttp, sanitizarUrlMarkdown } from '../../utils/markdownHelpers';

export interface MarkdownRendererProps {
  content: string | null | undefined;
  variant?: 'default' | 'compact';
  className?: string;
}

const ELEMENTOS_BLOQUEADOS = ['script', 'iframe', 'style', 'object', 'embed', 'img'] as const;

function criarComponentes(compacto: boolean): Components {
  return {
    p: ({ children }) => (
      <p className={compacto ? 'my-1 first:mt-0 last:mb-0 leading-relaxed' : 'my-2 first:mt-0 last:mb-0 leading-relaxed'}>
        {children}
      </p>
    ),
    h1: ({ children }) => (
      <h1
        className={
          compacto
            ? 'text-sm font-bold text-[var(--color-text)] my-1 first:mt-0 leading-snug'
            : 'text-xl font-bold text-[var(--color-text)] mt-4 mb-2 first:mt-0 leading-snug'
        }
      >
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2
        className={
          compacto
            ? 'text-sm font-bold text-[var(--color-text)] my-1 first:mt-0 leading-snug'
            : 'text-lg font-bold text-[var(--color-text)] mt-3.5 mb-1.5 first:mt-0 leading-snug'
        }
      >
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3
        className={
          compacto
            ? 'text-sm font-semibold text-[var(--color-text)] my-1 first:mt-0 leading-snug'
            : 'text-base font-bold text-[var(--color-text)] mt-3 mb-1 first:mt-0 leading-snug'
        }
      >
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4
        className={
          compacto
            ? 'text-sm font-semibold text-[var(--color-text)] my-0.5 first:mt-0 leading-snug'
            : 'text-sm font-bold text-[var(--color-text)] mt-2.5 mb-1 first:mt-0 leading-snug'
        }
      >
        {children}
      </h4>
    ),
    h5: ({ children }) => (
      <h5 className="text-sm font-semibold text-[var(--color-text)] my-1 first:mt-0 leading-snug">
        {children}
      </h5>
    ),
    h6: ({ children }) => (
      <h6 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] my-1 first:mt-0 leading-snug">
        {children}
      </h6>
    ),
    strong: ({ children }) => (
      <strong className="font-bold text-[var(--color-text)]">{children}</strong>
    ),
    em: ({ children }) => <em className="italic">{children}</em>,
    ul: ({ children }) => (
      <ul
        className={
          compacto
            ? 'list-disc pl-4 my-1 first:mt-0 last:mb-0 space-y-0.5'
            : 'list-disc pl-5 my-2 first:mt-0 last:mb-0 space-y-1'
        }
      >
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol
        className={
          compacto
            ? 'list-decimal pl-4 my-1 first:mt-0 last:mb-0 space-y-0.5'
            : 'list-decimal pl-5 my-2 first:mt-0 last:mb-0 space-y-1'
        }
      >
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    blockquote: ({ children }) => (
      <blockquote
        className={
          compacto
            ? 'border-l-2 border-[var(--color-primary)] pl-2.5 my-1 first:mt-0 last:mb-0 italic text-[var(--color-text-muted)]'
            : 'border-l-4 border-[var(--color-primary)] bg-[var(--color-surface-muted)]/60 pl-3.5 pr-3 py-2 my-2.5 first:mt-0 last:mb-0 rounded-r-[var(--radius-sm)] italic text-[var(--color-text-muted)]'
        }
      >
        {children}
      </blockquote>
    ),
    a: ({ href, children }) => {
      const urlSegura = sanitizarUrlMarkdown(href);
      if (!urlSegura) {
        return <span className="underline decoration-dotted text-[var(--color-text-muted)]">{children}</span>;
      }
      const externa = ehUrlExternaHttp(urlSegura);
      return (
        <a
          href={urlSegura}
          target={externa ? '_blank' : undefined}
          rel={externa ? 'noopener noreferrer' : undefined}
          className="text-[var(--color-primary)] font-medium underline underline-offset-2 hover:opacity-80 break-words"
        >
          {children}
        </a>
      );
    },
    code: ({ children }) => (
      <code className="px-1.5 py-0.5 rounded bg-[var(--color-surface-muted)] text-[var(--color-text)] text-[0.85em] font-mono break-words">
        {children}
      </code>
    ),
    pre: ({ children }) => (
      <pre className="my-2.5 first:mt-0 last:mb-0 p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] border border-[var(--color-border)] overflow-x-auto text-xs font-mono text-[var(--color-text)] [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-xs">
        {children}
      </pre>
    ),
    hr: () => <hr className="my-3 border-[var(--color-border)]" />,
  };
}

/**
 * Renderiza texto Markdown de forma segura (sem HTML arbitrário e sem dangerouslySetInnerHTML),
 * preservando compatibilidade com descrições em texto simples e quebras de linha.
 */
export function MarkdownRenderer({
  content,
  variant = 'default',
  className = '',
}: MarkdownRendererProps) {
  const compacto = variant === 'compact';
  const texto = typeof content === 'string' ? content.trim() : '';

  const componentes = useMemo(() => criarComponentes(compacto), [compacto]);

  if (!texto) {
    return null;
  }

  return (
    <div
      className={`text-sm text-[var(--color-text-muted)] break-words min-w-0 ${className}`.trim()}
    >
      <ReactMarkdown
        remarkPlugins={[remarkBreaks]}
        urlTransform={sanitizarUrlMarkdown}
        disallowedElements={[...ELEMENTOS_BLOQUEADOS]}
        components={componentes}
      >
        {texto}
      </ReactMarkdown>
    </div>
  );
}
