import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ThemeToggle } from '../components/theme/ThemeToggle';
import { LEGAL_DOCUMENT_META, LEGAL_SECTIONS } from '../data/legalDocument';

export const LegalPage: React.FC = () => {
  useDocumentTitle('solsticeQuiz - Điều khoản sử dụng & Chính sách bảo vệ dữ liệu');
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [location.hash]);

  return (
    <div className="min-h-dvh bg-[var(--color-background)] text-[var(--color-text)] font-sans">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-xs px-4 sm:px-6 py-3 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
        >
          <ArrowLeft size={16} />
          <span>Về trang chủ solsticeQuiz</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="max-w-3xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <article className="space-y-8">
          {/* Document Title & Metadata */}
          <header className="space-y-4 pb-6 border-b border-[var(--color-border)]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary-text)]">
              {LEGAL_DOCUMENT_META.brand} • {LEGAL_DOCUMENT_META.version} • Ngày soạn:{' '}
              {LEGAL_DOCUMENT_META.draftDate}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)]">
              {LEGAL_DOCUMENT_META.title}
            </h1>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-[var(--color-text-secondary)] pt-1">
              <div>
                <dt className="inline font-semibold text-[var(--color-text)]">Website: </dt>
                <dd className="inline">{LEGAL_DOCUMENT_META.website}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-[var(--color-text)]">Chủ thể vận hành: </dt>
                <dd className="inline">{LEGAL_DOCUMENT_META.operator}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-[var(--color-text)]">Địa chỉ liên hệ: </dt>
                <dd className="inline">{LEGAL_DOCUMENT_META.address}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-[var(--color-text)]">Email hỗ trợ & bảo vệ dữ liệu: </dt>
                <dd className="inline">{LEGAL_DOCUMENT_META.email}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-[var(--color-text)]">Ngày hiệu lực: </dt>
                <dd className="inline">{LEGAL_DOCUMENT_META.effectiveDate}</dd>
              </div>
            </dl>

            <p className="text-xs text-[var(--color-text-secondary)] italic leading-relaxed border-l-2 border-[var(--color-border)] pl-3.5">
              {LEGAL_DOCUMENT_META.notice}
            </p>
          </header>

          {/* Table of Contents */}
          <nav
            aria-label="Mục lục"
            className="space-y-2 pb-6 border-b border-[var(--color-border)]"
          >
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
              Mục lục
            </h2>
            <ol className="space-y-1.5 text-xs sm:text-sm">
              {LEGAL_SECTIONS.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="text-[var(--color-primary-text)] hover:underline"
                  >
                    {sec.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* Continuous Document Body */}
          <div className="space-y-10">
            {LEGAL_SECTIONS.map((sec) => (
              <section
                key={sec.id}
                id={sec.id}
                className="scroll-mt-20 space-y-4 pb-8 border-b border-[var(--color-border)] last:border-b-0"
              >
                <h2 className="text-lg sm:text-xl font-bold text-[var(--color-text)]">
                  {sec.title}
                </h2>

                {sec.subsections && (
                  <div className="space-y-4">
                    {sec.subsections.map((sub) => (
                      <div key={sub.id} className="space-y-1">
                        <h3 className="text-sm font-bold text-[var(--color-text)]">
                          {sub.heading}
                        </h3>
                        {sub.paragraphs.map((p, idx) => (
                          <p
                            key={idx}
                            className="text-sm text-[var(--color-text-secondary)] leading-relaxed"
                          >
                            {p}
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {sec.bullets && (
                  <ul className="list-disc pl-5 space-y-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {sec.bullets.map((b, idx) => (
                      <li key={idx}>
                        <span>{b.text} </span>
                        {b.url && (
                          <a
                            href={b.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[var(--color-primary-text)] hover:underline break-all"
                          >
                            <span>{b.url}</span>
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {sec.checklist && (
                  <ul className="space-y-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {sec.checklist.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-1 w-3.5 h-3.5 rounded-xs border border-[var(--color-border)] shrink-0 inline-block" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
};
