import React, { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useIsPresent } from 'framer-motion';
import {
  ArrowDownWideNarrow, ArrowUpRight, Check, ChevronDown, CircleHelp,
  Code2, Copy, FolderOpen, Heart, LayoutGrid, List, ListFilter, Menu, PanelLeftClose, PanelLeftOpen, Plus, Star,
  Search, SlidersHorizontal, SquareCheck, X, Zap,
} from 'lucide-react';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import { buildPrompt, categories, categoryById, promptTargets, resourceBadge, resources } from './catalogue';
import { useResourceWindow } from './useResourceWindow';
import { homeTitle, readRoute, routeUrl } from './categoryRoutes';
import { Dialog, glassSpring, Segmented, Spotlight, SuggestResource, tap } from './PowerFeatures';
import { findResources, licenseOptions, readPreference, readResourceSet, resourceTags, similarResources, stackOptions, storePreference, toggleResource } from './resourceSearch';
import './styles.css';
import './power.css';

const assetBase = import.meta.env.BASE_URL;
const logoOrigin = import.meta.env.VITE_APPDEX_LOGO_ORIGIN || 'https://appdex.thrivinglapis64.chatgpt.site';
const number = new Intl.NumberFormat('en');
const alphabet = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const views = [['grid', 'App Icon Grid', LayoutGrid], ['detailed', 'Detailed Cards', List]];
const favoriteCategory = { id: 'favorites', label: 'Favorites', icon: Star };
const favoritePreference = 'appdex-favorites-v1';
const viewPreference = 'appdex-view-v1';
const targetPreference = 'appdex-prompt-target-v1';
const sorts = [['featured', 'Featured'], ['az', 'Name A–Z'], ['za', 'Name Z–A'], ['category', 'Category']];
const selectedPreference = 'appdex-selection-v1';
const resourcesById = new Map(resources.map(resource => [resource.id, resource]));
const spring = { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 };

function Dropdown({ icon: Icon, label, value, options, onChange, className = '' }) {
  return (
    <label className={`dropdown ${className}`}>
      <Icon size={15} aria-hidden="true" />
      <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
      <ChevronDown size={13} className="dropdown-chevron" aria-hidden="true" />
    </label>
  );
}

function BrandMark({ resource, large = false }) {
  const [failed, setFailed] = useState(false);
  const CategoryIcon = categoryById[resource.category].icon;
  const showMark = resource.mark && !failed;
  return (
    <span
      className={`brand-mark${large ? ' brand-mark-large' : ''}${showMark && resource.markOnLight ? ' brand-mark-light' : ''}${resource.font ? ` specimen-${resource.font}` : ''}`}
      style={{ '--mark-color': resource.tone || '#C2C4CC' }}
    >
      {showMark ? <img src={new URL(resource.mark, logoOrigin).href} alt={`${resource.name} logo`} loading="lazy" decoding="async" onError={() => setFailed(true)} /> :
        resource.font ? <span aria-hidden="true">Aa</span> :
        resource.brand ? <span className="initials" aria-hidden="true">{resource.name.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).map(part => part[0]).join('').slice(0, 2) || '·'}</span> :
        <CategoryIcon size={large ? 32 : 26} strokeWidth={1.6} aria-hidden="true" />}
    </span>
  );
}

const badgeStyles = {
  'Open-Source': 'license-open',
  Free: 'license-free',
  Tool: 'badge-tool',
  Reference: 'badge-reference',
  Asset: 'badge-asset',
};

function ResourceBadge({ resource }) {
  const label = resourceBadge(resource);
  return <span className={`license ${badgeStyles[label] || 'license-unknown'}`}>{label}</span>;
}

function CopyButton({ copied, className, onClick, label, accessibleLabel, icon: Icon = Zap, size = 16 }) {
  return (
    <motion.button
      type="button"
      className={`${className}${copied ? ' copy-confirmed' : ''}`}
      onClick={onClick}
      aria-label={copied ? `${accessibleLabel || label} · Copied` : accessibleLabel}
      title={copied ? 'Copied' : label}
      whileTap={tap}
    >
      <motion.span
        key={copied ? 'copied' : 'ready'}
        className="copy-button-content"
        initial={copied ? { scale: 0.88, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
      >
        {copied ? <><span className="copy-label">Copied</span><Check size={size} strokeWidth={2.4} /></> :
          <><Icon size={size} /><span className="copy-label">{label}</span></>}
      </motion.span>
    </motion.button>
  );
}

function FavoriteButton({ resource, favorite, onToggle, className = '' }) {
  const label = `${favorite ? 'Remove from' : 'Add to'} favorites · ${resource.name}`;
  return (
    <motion.button type="button" className={`icon-button favorite-button ${className}`} aria-pressed={favorite}
      aria-label={label} title={label} onClick={() => onToggle(resource.id)} whileTap={tap}>
      <Heart size={15} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
    </motion.button>
  );
}

function Tags({ resource, limit }) {
  const tags = resourceTags(resource.id);
  if (!tags.length) return null;
  return <ul className="stack-tags" aria-label="Stack tags">{tags.slice(0, limit).map(tag => <li key={tag}>{tag}</li>)}</ul>;
}

const Card = forwardRef(function Card({
  resource, selected, favorite, selectionMode, view, copiedSource, onOpen, onSelect, onFavorite, onCopy, animateEntry, results,
}, ref) {
  const category = categoryById[resource.category];
  const isPresent = useIsPresent();
  const detailed = view === 'detailed';

  function moveSpotlight(event) {
    if (event.pointerType === 'touch') return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--pointer-x', `${(event.clientX - bounds.left) / bounds.width * 100}%`);
    card.style.setProperty('--pointer-y', `${(event.clientY - bounds.top) / bounds.height * 100}%`);
  }

  return (
    <motion.article
      ref={ref}
      className={`resource-card${selected ? ' is-selected' : ''}${selectionMode ? ' select-mode' : ''}`}
      inert={!isPresent}
      tabIndex={-1}
      layout="position"
      layoutDependency={results}
      initial={animateEntry ? { scale: 0.96, opacity: 0 } : false}
      animate="visible"
      exit="removed"
      variants={{
        visible: { scale: 1, opacity: 1 },
        removed: ids => ids?.has(resource.id)
          ? { opacity: 0, transition: { duration: 0 } }
          : { scale: 0.96, opacity: 0 },
      }}
      whileHover={{ y: -3, scale: 1.015 }}
      whileTap={tap}
      onPointerMove={moveSpotlight}
    >
      <motion.button type="button" className="card-primary" onClick={() => selectionMode ? onSelect(resource.id) : onOpen(resource)}
        aria-label={selectionMode ? `${selected ? 'Deselect' : 'Select'} ${resource.name}` : `Open ${resource.name} details`}
        aria-pressed={selectionMode ? selected : undefined} data-resource-id={resource.id}
        onKeyDown={event => {
          if (event.code !== 'Space') return;
          event.preventDefault();
          if (!event.repeat) onOpen(resource);
        }} whileTap={tap} />
      <BrandMark resource={resource} />
      <div className="card-controls">
        <FavoriteButton resource={resource} favorite={favorite} onToggle={onFavorite} />
        <motion.button className="card-check" type="button" onClick={() => onSelect(resource.id)} role="checkbox" aria-checked={selected}
          aria-label={`${selected ? 'Deselect' : 'Select'} ${resource.name}`} title={`${selected ? 'Deselect' : 'Select'} ${resource.name}`}
          tabIndex={selectionMode ? -1 : 0} whileTap={tap}>
          {selected && <Check size={12} strokeWidth={2.8} />}
        </motion.button>
      </div>
      <div className="card-text">
        <h3 title={resource.name}>{resource.name}</h3>
        <p>{category.short}</p>
        {detailed && <p className="card-description" lang="fr">{resource.description}</p>}
      </div>
      <div className="card-footer">
        <div className="card-meta"><ResourceBadge resource={resource} />{detailed && <Tags resource={resource} limit={2} />}</div>
        <div className="card-copy-actions">
          {detailed && resource.snippet && (
            <CopyButton className="card-copy snippet-quick-copy" copied={copiedSource === `card-snippet-${resource.id}`}
              icon={Copy} label="Copy snippet" size={13} accessibleLabel={`Copy snippet · ${resource.name}`}
              onClick={() => onCopy(resource.snippet, 'Snippet copied', `card-snippet-${resource.id}`)} />
          )}
          <CopyButton className="card-copy" copied={copiedSource === `card-${resource.id}`} label="Copy for AI" size={13}
            accessibleLabel={`Prompt for AI · ${resource.name}`}
            onClick={() => onCopy(buildPrompt([resource]), undefined, `card-${resource.id}`)} />
        </div>
      </div>
    </motion.article>
  );
});

function ResourceGrid({ items, selected, favorites, selectionMode, view, copiedSource, onOpen, onSelect, onFavorite, onCopy }) {
  const gridRef = useRef(null);
  const committedItems = useRef(items);
  const animateEntry = committedItems.current !== items;
  const ids = useMemo(() => new Set(items.map(resource => resource.id)), [items]);
  const { start, end, before, after } = useResourceWindow(gridRef, items, view);
  const layoutDependency = useMemo(() => ({ items, view }), [items, view]);

  useLayoutEffect(() => { committedItems.current = items; }, [items]);

  return (
    <motion.div ref={gridRef} layout="position" className={`resource-grid grid view-${view}`} style={{ paddingTop: before, paddingBottom: after }}>
      <AnimatePresence initial={false} mode="popLayout" custom={ids}>
        {items.slice(start, end).map(resource =>
          <Card key={resource.id} resource={resource} selected={selected.has(resource.id)} favorite={favorites.has(resource.id)}
            selectionMode={selectionMode} view={view} copiedSource={copiedSource} onOpen={onOpen} onSelect={onSelect}
            onFavorite={onFavorite} onCopy={onCopy} animateEntry={animateEntry} results={layoutDependency} />)}
      </AnimatePresence>
    </motion.div>
  );
}

function App() {
  const [{ category, query }, setRoute] = useState(() => readRoute(window.location.href));
  const [license, setLicense] = useState('all');
  const [stack, setStack] = useState('all');
  const [view, setView] = useState(() => readPreference(viewPreference, 'grid') === 'detailed' ? 'detailed' : 'grid');
  const [favorites, setFavorites] = useState(() => readResourceSet(favoritePreference));
  const [sort, setSort] = useState('featured');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [selected, setSelected] = useState(() => readResourceSet(selectedPreference));
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [moreCategories, setMoreCategories] = useState(() => categories.findIndex(item => item.id === category) >= 7);
  const [detail, setDetail] = useState(null);
  const [promptOpen, setPromptOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [target, setTarget] = useState(() => {
    const saved = readPreference(targetPreference, 'Universal');
    return promptTargets.includes(saved) ? saved : 'Universal';
  });
  const [copiedSource, setCopiedSource] = useState(null);
  const [notice, setNotice] = useState(null);
  const cartDrawer = useRef(null);
  const hasSelection = selected.size > 0;
  const toastTimer = useRef(null);
  const copyTimer = useRef(null);

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (spotlightOpen) { setSpotlightOpen(false); return; }
        setDetail(null);
        setSuggestOpen(false);
        setFilterOpen(false);
        setPromptOpen(false);
        setSpotlightOpen(true);
      }
      if (event.code !== 'Space' || event.repeat || event.defaultPrevented || detail || filterOpen || promptOpen || spotlightOpen || suggestOpen) return;
      if (event.target.closest?.('button, summary, input, select, textarea, a, [contenteditable]')) return;
      const hovered = document.querySelector('.resource-card:hover .card-primary[data-resource-id]');
      const resource = hovered && resourcesById.get(hovered.dataset.resourceId);
      if (resource) {
        event.preventDefault();
        setDetail(resource);
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [detail, filterOpen, promptOpen, spotlightOpen, suggestOpen]);

  useEffect(() => { storePreference(selectedPreference, [...selected]); }, [selected]);
  useEffect(() => { storePreference(favoritePreference, [...favorites]); }, [favorites]);
  useEffect(() => { storePreference(viewPreference, view); }, [view]);
  useEffect(() => { storePreference(targetPreference, target); }, [target]);

  useEffect(() => () => {
    clearTimeout(toastTimer.current);
    clearTimeout(copyTimer.current);
  }, []);

  useEffect(() => {
    if (!hasSelection) return;

    function dismissCart(event) {
      const drawer = cartDrawer.current;
      if (!drawer?.open || document.querySelector('dialog[open]')) return;
      if (event.type === 'pointerdown' && !drawer.contains(event.target)) drawer.open = false;
      if (event.key === 'Escape') {
        drawer.open = false;
        drawer.querySelector('summary')?.focus();
      }
    }

    document.addEventListener('pointerdown', dismissCart);
    document.addEventListener('keydown', dismissCart);
    return () => {
      document.removeEventListener('pointerdown', dismissCart);
      document.removeEventListener('keydown', dismissCart);
    };
  }, [hasSelection]);

  useEffect(() => {
    function restoreRoute() {
      const route = readRoute(window.location.href);
      setRoute(route);
      setSelectedOnly(false);
      if (categories.findIndex(item => item.id === route.category) >= 7) setMoreCategories(true);
    }
    window.addEventListener('popstate', restoreRoute);
    return () => window.removeEventListener('popstate', restoreRoute);
  }, []);

  useEffect(() => {
    const categoryLabel = category === 'favorites' ? favoriteCategory.label : categoryById[category]?.label;
    if (query) document.title = `Search: ${query} — AppDex`;
    else if (selectedOnly) document.title = 'Selected resources — AppDex';
    else document.title = category === 'all' ? homeTitle : `${categoryLabel} — AppDex`;
  }, [category, query, selectedOnly]);

  const selectionFilter = selectedOnly ? selected : null;
  const filtered = useMemo(() => {
    const results = findResources(query).filter(resource => {
      if (selectionFilter && !selectionFilter.has(resource.id)) return false;
      if (license !== 'all' && resource.access !== license) return false;
      return stack === 'all' || resourceTags(resource.id).includes(stack);
    });
    const counts = results.reduce((total, resource) => {
      total[resource.category] = (total[resource.category] || 0) + 1;
      return total;
    }, { all: results.length });
    const visible = category === 'all' ? results : results.filter(resource =>
      category === 'favorites' ? favorites.has(resource.id) : resource.category === category);
    if (sort === 'az') visible.sort((a, b) => alphabet.compare(a.name, b.name));
    if (sort === 'za') visible.sort((a, b) => alphabet.compare(b.name, a.name));
    if (sort === 'category') visible.sort((a, b) => alphabet.compare(categoryById[a.category].label, categoryById[b.category].label) || alphabet.compare(a.name, b.name));
    return { counts, visible };
  }, [category, favorites, license, query, selectionFilter, sort, stack]);

  const selectedResources = useMemo(() => resources.filter(resource => selected.has(resource.id)), [selected]);
  const prompt = useMemo(() => buildPrompt(selectedResources, target), [selectedResources, target]);

  function updateFilter(setter, value) {
    setter(value);
    window.scrollTo({ top: 0 });
  }

  function navigate(nextCategory, nextQuery) {
    const current = window.location.href;
    const next = routeUrl(current, nextCategory, nextQuery);
    if (next.href !== current) window.history.pushState(null, '', next);
    setRoute(readRoute(next));
    window.scrollTo({ top: 0 });
  }

  function showDirectory(nextQuery = '') {
    navigate('all', nextQuery);
    setLicense('all');
    setStack('all');
    setSort('featured');
    setSelectedOnly(false);
    setMobileNav(false);
  }

  function resetFilters() {
    showDirectory();
  }

  function toggleSelection(id) {
    setSelected(previous => toggleResource(previous, id));
  }

  function toggleFavorite(id) {
    setFavorites(previous => toggleResource(previous, id));
  }

  function openSpotlightResource(resource) {
    setSpotlightOpen(false);
    setDetail(resource);
  }

  function toggleSelectedOnly() {
    if (!selectedOnly) {
      navigate('all', '');
      setLicense('all');
      setStack('all');
    }
    setSelectedOnly(!selectedOnly);
    setMobileNav(false);
    window.scrollTo({ top: 0 });
  }

  function clearSelection() {
    setSelected(new Set());
    setSelectedOnly(false);
  }

  function showNotice(message, success, source) {
    clearTimeout(toastTimer.current);
    setNotice({ message, success });
    if (success && source) {
      clearTimeout(copyTimer.current);
      setCopiedSource(source);
      copyTimer.current = setTimeout(() => setCopiedSource(null), 1500);
    }
    toastTimer.current = setTimeout(() => setNotice(null), 2800);
  }

  async function copyText(text, message = 'Prompt context copied', source) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(text);
      showNotice(message, true, source);
    } catch {
      const element = document.createElement('textarea');
      element.value = text;
      element.className = 'clipboard-fallback';
      (document.querySelector('dialog[open]') || document.body).append(element);
      const previous = document.activeElement;
      element.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Display a clipboard error below. */ }
      element.remove();
      previous?.focus();
      showNotice(copied ? message : 'Clipboard unavailable in this browser', copied, source);
    }
  }

  const activeCategory = category === 'favorites' ? favoriteCategory : categoryById[category];
  const heading = selectedOnly ? 'Selected resources' : category === 'all' ? 'All resources' : activeCategory.label;
  const related = detail ? similarResources(detail) : [];
  const filterCount = Number(license !== 'all') + Number(stack !== 'all') + Number(sort !== 'featured');
  const hasTechnicalDetails = detail && (detail.snippet || detail.license || resourceTags(detail.id).length > 0);
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';

  function categoryButton(item) {
    const Icon = item.icon;
    const active = item.id === category && !selectedOnly;
    return (
      <motion.a key={item.id} whileTap={tap} className={`nav-item${active ? ' nav-active' : ''}`}
        href={routeUrl(window.location.href, item.id, query).href}
        onClick={event => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate(item.id, query);
          setSelectedOnly(false);
          setMobileNav(false);
        }} aria-current={active ? 'page' : undefined} title={item.label}>
        {active && <motion.span className="active-category-pill" layoutId="activeSidebarPill" transition={glassSpring} aria-hidden="true" />}
        <Icon size={17} strokeWidth={1.75} />
        <span className="nav-name">{item.label}</span>
        <span className="nav-count">{number.format(item.id === 'favorites' ? favorites.size : filtered.counts[item.id] || 0)}</span>
      </motion.a>
    );
  }

  return (
    <MotionConfig reducedMotion="user" transition={spring}>
      <div className="atmosphere" aria-hidden="true">
        <span className="ambient-orb orb-slate" />
        <span className="ambient-orb orb-silver" />
        <span className="ambient-orb orb-indigo" />
      </div>
      <div className={`app-shell${collapsed ? ' is-collapsed' : ''}${mobileNav ? ' mobile-open' : ''}`}>
        {mobileNav && <motion.button whileTap={tap} className="mobile-shadow" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
        <motion.aside className="sidebar" aria-label="Resource categories" layoutRoot>
          <div className="brand-row">
            <motion.button whileTap={tap} className="wordmark" onClick={resetFilters} aria-label="AppDex home">
              <svg className="wordmark-filter" aria-hidden="true" width="0" height="0">
                <defs>
                  <filter id="appdex-logo-transparency" colorInterpolationFilters="sRGB">
                    {/* The blue channel separates the dark matte from the white and blue artwork. */}
                    <feColorMatrix in="SourceGraphic" type="matrix" values="
                      0 0 0 0 0
                      0 0 0 0 0
                      0 0 0 0 0
                      0 0 4 0 -0.4" result="logoMask" />
                    <feComposite in="SourceGraphic" in2="logoMask" operator="in" />
                  </filter>
                </defs>
              </svg>
              <img className="wordmark-full" src={`${assetBase}branding/appdex-logo-fond-sombre.png`} alt="" width="1536" height="768"
                style={{ filter: 'url(#appdex-logo-transparency)' }} />
              <img className="wordmark-icon" src={`${assetBase}branding/appdex-icone-192.png`} alt="" width="36" height="36"
                style={{ filter: 'url(#appdex-logo-transparency)' }} />
            </motion.button>
            <motion.button whileTap={tap} className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={19} /></motion.button>
          </div>

          <LayoutGroup id="appdex-sidebar">
            <motion.div className="sidebar-scroll" layoutScroll>
              <nav aria-label="Categories">
                <p className="side-heading">Browse</p>
                {categoryButton(favoriteCategory)}
                {categories.slice(0, 7).map(categoryButton)}
                <motion.button whileTap={tap} className={`nav-item more-button${moreCategories ? ' more-open' : ''}`} aria-expanded={moreCategories}
                  onClick={() => { if (collapsed) setCollapsed(false); setMoreCategories(value => !value); }} title="More categories">
                  <ChevronDown size={17} strokeWidth={1.8} />
                  <span className="nav-name">More categories</span>
                </motion.button>
                {moreCategories && <div className="extra-categories">{categories.slice(7).map(categoryButton)}</div>}
              </nav>

              <details className="workspace-nav drawer">
                <summary className="nav-item">
                  <Zap size={17} strokeWidth={1.75} /><span className="nav-name">Workspace</span>
                  <ChevronDown className="drawer-chevron" size={14} aria-hidden="true" />
                </summary>
                <nav aria-label="Workspace" className="workspace-options">
                  <motion.button whileTap={tap} className={`nav-item${selectedOnly ? ' nav-active' : ''}`} onClick={toggleSelectedOnly}
                    aria-current={selectedOnly ? 'page' : undefined} title="Selected resources">
                    {selectedOnly && <motion.span className="active-category-pill" layoutId="activeSidebarPill" transition={glassSpring} aria-hidden="true" />}
                    <SquareCheck size={17} strokeWidth={1.75} />
                    <span className="nav-name">Selected resources</span>
                    <span className="nav-count">{selected.size}</span>
                  </motion.button>
                  <motion.button whileTap={tap} className="nav-item" onClick={() => { setPromptOpen(true); setMobileNav(false); }} title="Prompt context">
                    <Zap size={17} strokeWidth={1.75} />
                    <span className="nav-name">Prompt context</span>
                  </motion.button>
                  <motion.button whileTap={tap} className="nav-item" aria-pressed={selectionMode} title="Toggle multi-select mode"
                    onClick={() => { setSelectionMode(value => !value); setMobileNav(false); }}>
                    <SquareCheck size={17} strokeWidth={1.75} />
                    <span className="nav-name">{selectionMode ? 'Exit selection mode' : 'Multi-select mode'}</span>
                  </motion.button>
                </nav>
              </details>
            </motion.div>
          </LayoutGroup>

          <div className="side-bottom">
            <motion.button whileTap={tap} className="nav-item suggest-trigger" onClick={() => setSuggestOpen(true)} title="Suggest a Site" aria-label="Suggest a Site">
              <Plus size={17} /><span className="nav-name">Suggest a Site</span>
            </motion.button>
            <motion.button whileTap={tap} className="nav-item collapse-trigger" onClick={() => setCollapsed(value => !value)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
              <span className="nav-name">Collapse sidebar</span>
            </motion.button>
          </div>
        </motion.aside>

        <header className="command-bar">
          <motion.button whileTap={tap} className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21} /></motion.button>
          <div className="header-search">
            <motion.button type="button" className="search-field" aria-label="Search resources" aria-haspopup="dialog"
              onClick={() => setSpotlightOpen(true)} whileTap={tap}>
              <Search size={17} aria-hidden="true" />
              <span>{query || `Search ${resources.length} resources…`}</span>
              {!query && <kbd>{shortcut}</kbd>}
            </motion.button>
            {query && <motion.button type="button" className="icon-button search-clear" whileTap={tap}
              onClick={() => navigate(category, '')} aria-label="Clear search"><X size={15} /></motion.button>}
          </div>
          <Segmented id="view" label="View mode" options={views} value={view} onChange={value => updateFilter(setView, value)} className="view-toggle" />
          {selectionMode && <motion.button whileTap={tap} className="icon-button selection-done" aria-label="Exit selection mode"
            onClick={() => setSelectionMode(false)} title="Exit selection mode"><Check size={16} /></motion.button>}
        </header>

        <main className="stage">
          <div className="stage-inner">
            <section aria-labelledby="results-heading">
              <div className="results-bar">
                <div className="results-heading">
                  <h1 id="results-heading">{heading}</h1>
                  <span className="results-count" aria-live="polite">{number.format(filtered.visible.length)}</span>
                </div>
                <motion.button whileTap={tap} className={`button filter-trigger${filterCount ? ' button-on' : ''}`}
                  aria-haspopup="dialog" onClick={() => setFilterOpen(true)}>
                  <SlidersHorizontal size={15} aria-hidden="true" /><span>Filters</span>
                  {filterCount > 0 && <span className="filter-count" aria-label={`${filterCount} active`}>{filterCount}</span>}
                </motion.button>
              </div>

              <ResourceGrid items={filtered.visible} selected={selected} favorites={favorites} selectionMode={selectionMode} view={view}
                copiedSource={copiedSource} onOpen={setDetail} onSelect={toggleSelection} onFavorite={toggleFavorite} onCopy={copyText} />
              {!filtered.visible.length && (
                <div className="empty-state">
                  {selectedOnly ? <FolderOpen size={27} /> : <Search size={27} />}
                  <h3>{selectedOnly && !selected.size ? 'No resources selected' : category === 'favorites' && !favorites.size ? 'No favorites yet' : 'No matching resources'}</h3>
                  <p>{selectedOnly && !selected.size ? 'Select cards to collect resources for an AI prompt.' : category === 'favorites' && !favorites.size ? 'Tap the heart on any card to save it here.' : 'Try a different search or reset the filters.'}</p>
                  <motion.button whileTap={tap} className="button" onClick={resetFilters}>{selectedOnly ? 'Browse resources' : 'Reset filters'}</motion.button>
                </div>
              )}
            </section>
          </div>
        </main>

        <AnimatePresence>
          {hasSelection && <motion.footer className="action-wrap" aria-label="Selection actions"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <div className="action-bar">
              <details className="cart-drawer drawer" ref={cartDrawer}>
                <summary className="button">
                  <SquareCheck size={15} aria-hidden="true" />
                  <span><strong>{selected.size}</strong> selected</span>
                  <ChevronDown className="drawer-chevron" size={14} aria-hidden="true" />
                </summary>
                <div className="cart-options">
                  <label className="cart-target-label">
                    <span>AI target</span>
                    <select className="cart-target" aria-label="Stack target" value={target} onChange={event => setTarget(event.target.value)}>
                      {promptTargets.map(option => <option key={option}>{option}</option>)}
                    </select>
                  </label>
                  <motion.button whileTap={tap} className="button" onClick={() => {
                    toggleSelectedOnly();
                    const drawer = cartDrawer.current;
                    drawer.open = false;
                    drawer.querySelector('summary')?.focus({ preventScroll: true });
                  }} aria-pressed={selectedOnly}>
                    <ListFilter size={15} />{selectedOnly ? 'Show all' : 'Show selected'}
                  </motion.button>
                  <motion.button whileTap={tap} className="button" onClick={() => setPromptOpen(true)}><Code2 size={15} />Preview Markdown</motion.button>
                  <motion.button whileTap={tap} className="button" onClick={clearSelection}><X size={15} />Clear selection</motion.button>
                </div>
              </details>
              <CopyButton className="button button-accent cart-copy" copied={copiedSource === 'stack'}
                label={target === 'Universal' ? 'Copy AI stack' : `Copy for ${target}`} accessibleLabel="Copy AI Stack Context"
                onClick={() => copyText(prompt, 'AI stack context copied', 'stack')} />
            </div>
          </motion.footer>}
        </AnimatePresence>
      </div>

      {filterOpen && (
        <Dialog label="Filters" className="filter-drawer" onClose={() => setFilterOpen(false)}>
          <h2 className="power-dialog-title">Filters</h2>
          <div className="filter-drawer-fields">
            <div className="filter-group">
              <h3>License</h3>
              <Segmented id="license" label="License" options={licenseOptions} value={license} onChange={value => updateFilter(setLicense, value)} />
            </div>
            <div className="filter-group">
              <h3>Stack / format</h3>
              <Segmented id="stack" label="Stack or format" options={stackOptions} value={stack} onChange={value => updateFilter(setStack, value)} />
            </div>
            <div className="filter-group">
              <h3>Sort</h3>
              <Dropdown className="sort-filter" label="Sort resources" icon={ArrowDownWideNarrow} value={sort} options={sorts}
                onChange={value => updateFilter(setSort, value)} />
            </div>
          </div>
          <div className="filter-drawer-actions">
            {filterCount > 0 && <motion.button whileTap={tap} className="button" onClick={() => {
              setLicense('all');
              setStack('all');
              updateFilter(setSort, 'featured');
            }}>Reset filters</motion.button>}
            <motion.button whileTap={tap} className="button button-accent" onClick={() => setFilterOpen(false)}>
              Show {number.format(filtered.visible.length)} results
            </motion.button>
          </div>
        </Dialog>
      )}

      {detail && (
        <Dialog label={detail.name} onClose={() => setDetail(null)} className="quick-look-dialog compact-quick-look">
          <div className="detail-heading">
            <BrandMark key={detail.id} resource={detail} large />
            <div>
              <p className="detail-category">{categoryById[detail.category].label}</p>
              <h2>{detail.name}</h2>
              <div className="detail-licenses"><ResourceBadge resource={detail} /></div>
            </div>
          </div>
          <p className="detail-description" lang="fr">{detail.description}</p>
          <div className="detail-links">
            <motion.a href={detail.url} className="button" target="_blank" rel="noreferrer" whileTap={tap}>
              Visit website <ArrowUpRight size={14} />
            </motion.a>
            <CopyButton className="button button-accent" copied={copiedSource === `detail-${detail.id}`} label="Copy for AI"
              onClick={() => copyText(buildPrompt([detail]), undefined, `detail-${detail.id}`)} />
            <FavoriteButton resource={detail} favorite={favorites.has(detail.id)} onToggle={toggleFavorite} />
            <motion.button type="button" whileTap={tap} className="icon-button" aria-pressed={selected.has(detail.id)}
              aria-label={selected.has(detail.id) ? 'Remove from AI stack' : 'Add to AI stack'}
              title={selected.has(detail.id) ? 'Remove from AI stack' : 'Add to AI stack'} onClick={() => toggleSelection(detail.id)}>
              {selected.has(detail.id) ? <Check size={15} /> : <SquareCheck size={15} />}
            </motion.button>
          </div>
          <div className="detail-drawers" key={detail.id}>
            {hasTechnicalDetails && (
              <details className="detail-drawer drawer">
                <summary><Code2 size={15} aria-hidden="true" /><span>Technical details</span><ChevronDown className="drawer-chevron" size={15} aria-hidden="true" /></summary>
                <div className="detail-drawer-body">
                  <div className="detail-licenses">
                    {detail.license && <span className="license license-unknown">{detail.license}</span>}
                    <Tags resource={detail} />
                  </div>
                  {detail.snippet && (
                    <div className="snippet-code"><code>{detail.snippet}</code><CopyButton className="button" label="Copy" icon={Copy} accessibleLabel="Copy snippet"
                      copied={copiedSource === `detail-snippet-${detail.id}`} onClick={() => copyText(detail.snippet, 'Snippet copied', `detail-snippet-${detail.id}`)} /></div>
                  )}
                </div>
              </details>
            )}
            {related.length > 0 && (
              <details className="detail-drawer drawer">
                <summary><LayoutGrid size={15} aria-hidden="true" /><span>Similar resources</span><ChevronDown className="drawer-chevron" size={15} aria-hidden="true" /></summary>
                <div className="related-list detail-drawer-body">{related.map(item => (
                  <motion.button type="button" key={item.id} onClick={() => setDetail(item)} whileTap={tap} title={item.name}>
                    <BrandMark resource={item} /><span>{item.name}</span>
                  </motion.button>
                ))}</div>
              </details>
            )}
          </div>
          <Notice notice={notice} inside />
        </Dialog>
      )}

      {spotlightOpen && <Spotlight initialQuery={query} onClose={() => setSpotlightOpen(false)} onOpen={openSpotlightResource}
        onCopy={item => copyText(buildPrompt([item], target), undefined, `spotlight-${item.id}`)}
        onShowResults={value => { showDirectory(value); setSpotlightOpen(false); }} Mark={BrandMark}
        CopyControl={CopyButton} copiedSource={copiedSource} notice={notice} />}
      {suggestOpen && <SuggestResource onClose={() => setSuggestOpen(false)} />}

      {promptOpen && (
        <Dialog label="Prompt context" onClose={() => setPromptOpen(false)} className="prompt-dialog">
          <div className="detail-heading">
            <span className="brand-mark brand-mark-large prompt-mark"><Zap size={30} /></span>
            <div><p className="detail-category">{selected.size} selected</p><h2>Prompt context</h2></div>
          </div>
          {selected.size ? (
            <>
              <div className="prompt-targets" role="group" aria-label="Target AI assistant">
                {promptTargets.map(option => <motion.button whileTap={tap} key={option} className={`button${target === option ? ' button-on' : ''}`}
                  aria-pressed={target === option} onClick={() => {
                    if (option !== target && copiedSource === 'markdown') setCopiedSource(null);
                    setTarget(option);
                  }}>{option}</motion.button>)}
              </div>
              <textarea className="prompt-preview" readOnly aria-label="Markdown prompt preview" value={prompt} />
              <div className="dialog-actions">
                <motion.button whileTap={tap} className="button" onClick={() => setPromptOpen(false)}>Close</motion.button>
                <CopyButton className="button button-accent dialog-copy" copied={copiedSource === 'markdown'} label="Copy Markdown" icon={Copy}
                  onClick={() => copyText(prompt, undefined, 'markdown')} />
              </div>
            </>
          ) : (
            <>
              <p className="detail-description">Select one or more resources to generate Markdown context for your AI assistant.</p>
              <div className="dialog-actions"><motion.button whileTap={tap} className="button button-accent" onClick={() => { setSelectionMode(true); setPromptOpen(false); }}>Select resources</motion.button></div>
            </>
          )}
          <Notice notice={notice} inside />
        </Dialog>
      )}
      {!promptOpen && !detail && !spotlightOpen && !suggestOpen && !filterOpen && <Notice notice={notice} />}
    </MotionConfig>
  );
}

function Notice({ notice, inside = false }) {
  return (
    <AnimatePresence>
      {notice && <motion.div className={`toast${inside ? ' toast-inside' : ''}${notice.success ? ' toast-success' : ''}`} role="status"
        initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}>
        {notice.success ? <Check size={17} /> : <CircleHelp size={17} />} {notice.message}
      </motion.div>}
    </AnimatePresence>
  );
}

createRoot(document.getElementById('root')).render(<App />);
