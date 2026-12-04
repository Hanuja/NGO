import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ArrowRight, FileText, Heart } from 'lucide-react';
import { campaignService } from '../../services/campaignService';
import { newsService } from '../../services/newsService';

export default function SearchBar({ isOpen, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ campaigns: [], news: [] });
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Reset when closed
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults({ campaigns: [], news: [] });
      setSearched(false);
    }
  }, [isOpen]);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setSearched(true);

    try {
      const [campaignsRes, newsRes] = await Promise.all([
        campaignService.list({ search: trimmed, per_page: 5, status: 'active' }),
        newsService.list({ search: trimmed, per_page: 5 }),
      ]);

      setResults({
        campaigns: campaignsRes.data || [],
        news: newsRes.data || [],
      });
    } catch (err) {
      console.error('Search error:', err);
      setResults({ campaigns: [], news: [] });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearch(e);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const goToCampaign = (id) => {
    onClose();
    navigate(`/campaigns/${id}`);
  };

  const goToNews = (slug) => {
    onClose();
    navigate(`/news/${slug}`);
  };

  const goToAllResults = () => {
    onClose();
    navigate(`/campaigns?search=${encodeURIComponent(query.trim())}`);
  };

  const hasResults = results.campaigns.length > 0 || results.news.length > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Click-catcher — transparent, no blur or dimming */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100]"
            aria-hidden="true"
          />

          {/* Search Panel — horizontal bar, sharp background */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.18 }}
            className="fixed left-0 right-0 top-20 z-[101] border-b border-navy-100 bg-white shadow-lg md:absolute md:top-full md:right-0 md:left-auto md:w-[480px] md:border md:rounded-2xl md:shadow-card"
          >
            <div className="p-4">
              {/* Input */}
              <form onSubmit={handleSearch} className="relative">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search campaigns, news..."
                  className="w-full rounded-xl border border-navy-200 bg-sky/50 px-12 py-3 text-base text-ink placeholder:text-muted/60 transition focus:border-royal focus:outline-none focus:ring-4 focus:ring-royal/15"
                  aria-label="Search"
                />
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-navy-100 hover:text-navy"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>

              {/* Results */}
              <div className="mt-4 max-h-[400px] overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-8 text-muted">
                    <span className="text-sm">Searching...</span>
                  </div>
                ) : searched && !hasResults ? (
                  <div className="py-8 text-center text-muted">
                    <p className="text-sm">No results found for "{query}"</p>
                  </div>
                ) : !searched ? (
                  <div className="py-4 text-center text-muted">
                    <p className="text-sm">Type to search campaigns and news</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Campaigns */}
                    {results.campaigns.length > 0 && (
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Campaigns</p>
                        <ul className="space-y-2">
                          {results.campaigns.map((c) => (
                            <li key={c.id}>
                              <button
                                onClick={() => goToCampaign(c.id)}
                                className="flex w-full items-start gap-3 rounded-lg p-2 text-left transition hover:bg-sky"
                              >
                                <Heart className="mt-0.5 h-4 w-4 shrink-0 text-care-red" aria-hidden="true" />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-ink">{c.title}</p>
                                  <p className="truncate text-xs text-muted">{c.description}</p>
                                </div>
                                <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* News */}
                    {results.news.length > 0 && (
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">News</p>
                        <ul className="space-y-2">
                          {results.news.map((n) => (
                            <li key={n.id}>
                              <button
                                onClick={() => goToNews(n.slug)}
                                className="flex w-full items-start gap-3 rounded-lg p-2 text-left transition hover:bg-sky"
                              >
                                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-ink">{n.title}</p>
                                  <p className="truncate text-xs text-muted">{n.excerpt}</p>
                                </div>
                                <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* View All */}
                    {hasResults && (
                      <button
                        onClick={goToAllResults}
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-navy-200 py-2 text-sm font-semibold text-navy transition hover:bg-sky"
                      >
                        View all results
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
