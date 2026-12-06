import { ArrowUpRight, Check, FileText } from 'lucide-react';
import type { Evidence, Language, Source } from './api';

export function sourceHref(url: string): string | undefined {
  if (url === '/#library') return url;
  try {
    const link = new URL(url);
    if (link.protocol === 'http:' || link.protocol === 'https:') return link.href;
  } catch {
    // A citation remains identifiable by the publication title and page.
  }
}

export function sourceLabel(evidence: Pick<Evidence, 'title' | 'page'>, language: Language) {
  const page = evidence.page;
  return page === null || page === undefined
    ? evidence.title
    : `${evidence.title} · ${language === 'kn' ? 'ಪುಟ' : 'Page'} ${page}`;
}

export default function EvidenceList({ items, sources, language, onCheck, checked }: {
  items: Evidence[];
  sources: Source[];
  language: Language;
  onCheck?: (id: string) => void;
  checked?: ReadonlySet<string>;
}) {
  return <ol className="evidence-list">
    {items.map((item, index) => {
      const href = sourceHref(item.url);
      const local = href === '/#library';
      const source = sources.find((candidate) => candidate.id === item.source_id);
      const isChecked = checked?.has(item.id) ?? false;
      const excerpt = source?.excerpt?.trim();
      const showExcerpt = excerpt && !item.text.replace(/\s+/g, ' ').includes(excerpt.replace(/\s+/g, ' '));
      const evidenceLabel = language === 'kn' ? 'ಮೂಲವನ್ನು ನೋಡಿ' : 'View evidence';
      return <li className={`evidence-item ${isChecked ? 'evidence-checked' : ''}`} key={item.id}>
        {onCheck ? <button className="evidence-check" type="button" onClick={() => onCheck(item.id)} aria-label={`${language === 'kn' ? 'ಪರಿಶೀಲನೆ' : 'Field check'} ${index + 1}`} aria-pressed={isChecked}>{isChecked && <Check size={15} />}</button>
          : <span className="evidence-number" aria-hidden="true">{index + 1}</span>}
        <div className="evidence-copy">
          <p className="evidence-text" lang={item.language}>{item.text}</p>
          <details className="evidence-detail">
            <summary><FileText size={13} aria-hidden="true" />{evidenceLabel}</summary>
            <div className="evidence-reference">
              {href ? <a href={href} target={local ? undefined : '_blank'} rel={local ? undefined : 'noreferrer'}>{sourceLabel(item, language)}<ArrowUpRight size={13} aria-hidden="true" /></a> : <strong>{sourceLabel(item, language)}</strong>}
              {showExcerpt && <p lang={source?.language ?? item.language}>{excerpt}</p>}
            </div>
          </details>
        </div>
      </li>;
    })}
  </ol>;
}
