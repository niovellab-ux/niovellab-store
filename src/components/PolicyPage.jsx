import { useEffect } from 'react';
import { ArrowLeft, Mail, MapPin, Clock } from 'lucide-react';
import { businessInfo, policyPages } from '../data/policies';

const PolicyPage = ({ policy, onNavigate }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const prevTitle = document.title;
    if (policy?.title) {
      document.title = `${policy.title} | ${businessInfo.tradeName}`;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [policy]);

  if (!policy) return null;

  const handleLinkClick = (e, path) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-offwhite text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-md">
        <div className="section-shell flex h-16 items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-ink transition-colors hover:text-muted"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Store
          </a>

          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="font-serif text-lg font-bold tracking-widest text-ink sm:text-xl"
          >
            NIOVEL LAB
          </a>
        </div>
      </header>

      {/* Main Legal Document Card */}
      <main className="section-shell py-10 sm:py-14">
        <article className="mx-auto max-w-3xl rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-10">
          <p className="type-eyebrow mb-2">Official Store Policy</p>
          <h1 className="type-h2">{policy.title}</h1>
          <p className="type-meta mt-2">
            Last updated: {businessInfo.lastUpdated} • Operated by {businessInfo.tradeName} ({businessInfo.location})
          </p>

          {policy.intro && (
            <p className="type-body mt-6 border-b border-line pb-6 font-medium text-ink">
              {policy.intro}
            </p>
          )}

          <div className="mt-6 space-y-6">
            {policy.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="type-h4 mb-2">{sec.heading}</h2>
                {sec.body && <p className="type-body">{sec.body}</p>}
                {Array.isArray(sec.bullets) && sec.bullets.length > 0 && (
                  <ul className="mt-2 list-disc space-y-2.5 pl-5 text-[13px] leading-relaxed text-muted sm:text-sm">
                    {sec.bullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* Verified Business Contact Block */}
          <div className="mt-10 rounded-2xl border border-line bg-offwhite p-5">
            <h2 className="type-eyebrow mb-3 text-ink">Business &amp; Support Details</h2>
            <div className="space-y-2 text-xs text-muted sm:text-sm">
              <p className="font-semibold text-ink">{businessInfo.tradeName}</p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                <span>{businessInfo.location}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                <a
                  href={`mailto:${businessInfo.email}`}
                  className="font-semibold text-ink underline hover:text-muted"
                >
                  {businessInfo.email}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                <span>Support Hours: {businessInfo.workingHours}</span>
              </p>
            </div>
          </div>

          {/* Cross-navigation to all other policies */}
          <nav
            aria-label="Other store policies"
            className="mt-8 flex flex-wrap items-center gap-2 border-t border-line pt-6"
          >
            {policyPages.map((p) => {
              const active = p.key === policy.key;
              return (
                <a
                  key={p.key}
                  href={p.path}
                  onClick={(e) => handleLinkClick(e, p.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`pill ${active ? 'pill-active' : 'pill-outline'}`}
                >
                  {p.label}
                </a>
              );
            })}
          </nav>
        </article>
      </main>
    </div>
  );
};

export default PolicyPage;