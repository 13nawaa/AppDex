import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useIsPresent } from 'framer-motion';
import {
  ArrowDownWideNarrow, ArrowUpRight, Check, ChevronDown,
  Code2, Copy, FolderOpen, Heart, LayoutGrid, List, ListFilter, Menu, PanelLeftClose, PanelLeftOpen, Plus, Star,
  Search, Settings, SlidersHorizontal, SquareCheck, X, Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import { buildPrompt, categories, categoryById, promptTargets, resourceBadge, resources } from './catalogue';
import { useResourceWindow } from './useResourceWindow';
import { readRoute, routeUrl } from './categoryRoutes';
import { Dialog, glassSpring, Segmented, Spotlight, SuggestResource, suggestionKey, tap } from './PowerFeatures';
import { findResources, licenseOptions, readPreference, readResourceSet, resourceTags, similarResources, stackOptions, storePreference, toggleResource } from './resourceSearch';
import { categoryKeys, copyFormats, lightweight, preferenceKeys, RecentResources, SettingsDialog } from './DeveloperTools';
import { AppToaster } from './Notifications';
import './styles.css';
import './power.css';
import './developer.css';

const assetBase = import.meta.env.BASE_URL;
const logoOrigin = import.meta.env.VITE_APPDEX_LOGO_ORIGIN;
const markUrl = path => logoOrigin ? new URL(path, logoOrigin).href : assetBase + path.slice(1);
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
const categoryCounts = resources.reduce((counts, resource) => {
  counts.set(resource.category, (counts.get(resource.category) ?? 0) + 1);
  return counts;
}, new Map([['all', resources.length]]));
const categoryShortcuts = new Map(Object.entries(categoryKeys).map(([key, id]) => [id, key]));
const isApple = /Mac|iPhone|iPad/.test(navigator.platform);
const modifier = isApple ? '⌘' : 'Ctrl';
const localState = (key, fallback, normalize = value => value) => normalize(readPreference(preferenceKeys[key], fallback));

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
  const [failed, setFailed] = useState(null);
  const local = resource.mark && failed !== resource.mark && failed !== 'remote';
  const remote = !local && !resource.font && failed !== 'remote'
    ? `https://unavatar.io/${new URL(resource.url).hostname}?fallback=false`
    : null;
  const initials = resource.name.match(/[\p{L}\p{N}]+/gu)?.slice(0, 2).map(word => Array.from(word)[0]).join('') || '?';
  return (
    <span
      className={`brand-mark${large ? ' brand-mark-large' : ''}${local && resource.markOnLight ? ' brand-mark-light' : ''}${resource.font ? ` specimen-${resource.font}` : ''}`}
      style={{ '--mark-color': resource.tone || '#C2C4CC' }}
    >
      {local || remote ? <img src={local ? markUrl(resource.mark) : remote} alt={`${resource.name} logo`} loading="lazy"
        decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(local ? resource.mark : 'remote')} /> :
        <span className="initials" aria-hidden="true">{resource.font ? 'Aa' : initials}</span>}
    </span>
  );
}

const licenseStyles = {
  'Open-Source': 'license-open',
  Free: 'license-free',
};

function ResourceBadge({ resource }) {
  const label = resourceBadge(resource);
  return <span className={`license ${licenseStyles[label] || 'license-unknown'}`}>{label}</span>;
}

function CopyButton({ copied, className, onClick, label, accessibleLabel, icon: Icon = Zap, size = 16 }) {
  return (
    <motion.button
      type="button"
      className={`${className}${copied ? ' copy-confirmed' : ''}`}
      onClick={onClick}
      aria-label={accessibleLabel || label}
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

function FavoriteButton({ resource, favorite, onToggle }) {
  const label = `${favorite ? 'Remove from' : 'Add to'} favorites · ${resource.name}`;
  return (
    <motion.button type="button" className="icon-button favorite-button" aria-pressed={favorite}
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
  resource, selected, favorite, selectionMode, view, copiedSource, onOpen, onSelect, onFavorite, onCopy, animateEntry, results, hints,
}, ref) {
  const category = categoryById[resource.category];
  const isPresent = useIsPresent();
  const detailed = view === 'detailed';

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
      whileTap={tap}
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
      {hints && <kbd className="keycap card-keycap" aria-hidden="true">C</kbd>}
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
        <div className="card-meta"><ResourceBadge resource={resource} />{lightweight(resource) && <LightweightTag />}{detailed && <Tags resource={resource} limit={2} />}</div>
        <div className="card-copy-actions">
          {detailed && resource.snippet && (
            <CopyButton className="card-copy snippet-quick-copy" copied={copiedSource === `card-snippet-${resource.id}`}
              icon={Copy} label="Copy snippet" size={13} accessibleLabel={`Copy snippet · ${resource.name}`}
              onClick={() => onCopy(resource.snippet, 'Snippet copied', `card-snippet-${resource.id}`, { context: false })} />
          )}
          <CopyButton className="card-copy" copied={copiedSource === `card-${resource.id}`} label="Copy for AI" size={13}
            accessibleLabel={`Prompt for AI · ${resource.name}`}
            onClick={() => onCopy(buildPrompt([resource]), undefined, `card-${resource.id}`)} />
        </div>
      </div>
    </motion.article>
  );
});

function ResourceGrid({ items, selected, favorites, selectionMode, view, copiedSource, onOpen, onSelect, onFavorite, onCopy, hints }) {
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
            onFavorite={onFavorite} onCopy={onCopy} animateEntry={animateEntry} results={layoutDependency} hints={hints} />)}
      </AnimatePresence>
    </motion.div>
  );
}

function LightweightTag() {
  return <span className="lightweight-tag" title="SVG file size on AppDex">&lt; 5kB</span>;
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [zen, setZen] = useState(() => localState('zen', false, value => value === true));
  const [hints, setHints] = useState(() => localState('hints', true, value => value !== false));
  const [welcome, setWelcome] = useState(() => localState('welcome', false, value => value === true));
  const [copyFormat, setCopyFormat] = useState(() => localState('copyFormat', 'markdown',
    value => copyFormats.some(([id]) => id === value) ? value : 'markdown'));
  const [recent, setRecent] = useState(() => localState('recent', [],
    value => Array.isArray(value) ? [...new Set(value.filter(id => resourcesById.has(id)))].slice(0, 5) : []));
  const [copiedCount, setCopiedCount] = useState(() => localState('copied', 0,
    value => Number.isSafeInteger(value) && value >= 0 ? value : 0));
  const [onlyLightweight, setOnlyLightweight] = useState(false);
  const cartDrawer = useRef(null);
  const hasSelection = selected.size > 0;
  const copyTimer = useRef(null);

  useEffect(() => {
    function handleShortcut(event) {
      if (event.repeat || event.defaultPrevented || event.isComposing || event.altKey) return;
      const key = event.key.toLowerCase();
      const modified = event.metaKey || event.ctrlKey;
      const editing = event.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
      if ((modified && key === ',') || (!modified && key === '?' && !editing)) {
        event.preventDefault();
        closeDialogs();
        setSettingsOpen(!settingsOpen);
        return;
      }
      if (modified && key === 'k') {
        event.preventDefault();
        closeDialogs();
        setSpotlightOpen(!spotlightOpen);
        return;
      }
      if (modified || document.querySelector('dialog[open]')) return;
      if (key === 'escape') {
        if (mobileNav) setMobileNav(false);
        else if (hasSelection) clearSelection();
        else if (selectionMode) setSelectionMode(false);
        return;
      }
      if (editing) return;
      if (categoryKeys[key]) {
        event.preventDefault();
        navigate(categoryKeys[key], query);
        setSelectedOnly(false);
        setMobileNav(false);
        return;
      }
      if (key === 'f') {
        event.preventDefault();
        toggleZen();
        return;
      }
      if (key !== 'c' && event.code !== 'Space') return;
      if (event.code === 'Space' && event.target.closest?.('button, summary, a')) return;
      const card = document.querySelector('.resource-card:not([inert]):hover') ||
        document.activeElement?.closest('.resource-card:not([inert])');
      const resource = resourcesById.get(card?.querySelector('.card-primary')?.dataset.resourceId);
      if (!resource) return;
      event.preventDefault();
      if (key === 'c') quickCopy(resource);
      else openResource(resource);
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [copyFormat, hasSelection, mobileNav, query, selectionMode, settingsOpen, spotlightOpen, target]);

  useEffect(() => { storePreference(selectedPreference, [...selected]); }, [selected]);
  useEffect(() => { storePreference(favoritePreference, [...favorites]); }, [favorites]);
  useEffect(() => { storePreference(viewPreference, view); }, [view]);
  useEffect(() => { storePreference(targetPreference, target); }, [target]);
  useEffect(() => { storePreference(preferenceKeys.copyFormat, copyFormat); }, [copyFormat]);
  useEffect(() => { storePreference(preferenceKeys.hints, hints); }, [hints]);
  useEffect(() => { storePreference(preferenceKeys.welcome, welcome); }, [welcome]);
  useEffect(() => { storePreference(preferenceKeys.zen, zen); }, [zen]);
  useEffect(() => { storePreference(preferenceKeys.recent, recent); }, [recent]);
  useEffect(() => { storePreference(preferenceKeys.copied, copiedCount); }, [copiedCount]);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  useEffect(() => {
    if (!hasSelection) return;

    function dismissCart(event) {
      const drawer = cartDrawer.current;
      if (!drawer?.open || document.querySelector('dialog[open]')) return;
      if (event.type === 'pointerdown' && !drawer.contains(event.target)) drawer.open = false;
      if (event.key === 'Escape') {
        event.preventDefault();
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
    if (query) document.title = `Search: ${query} | AppDex`;
    else if (selectedOnly) document.title = 'Selected resources | AppDex';
    else document.title = category === 'all' ? 'AppDex' : `${categoryLabel} | AppDex`;
  }, [category, query, selectedOnly]);

  const selectionFilter = selectedOnly ? selected : null;
  const visibleResources = useMemo(() => {
    const results = findResources(query).filter(resource => {
      if (selectionFilter && !selectionFilter.has(resource.id)) return false;
      if (license !== 'all' && resource.access !== license) return false;
      if (onlyLightweight && !lightweight(resource)) return false;
      return stack === 'all' || resourceTags(resource.id).includes(stack);
    });
    const visible = category === 'all' ? results : results.filter(resource =>
      category === 'favorites' ? favorites.has(resource.id) : resource.category === category);
    if (sort === 'az') visible.sort((a, b) => alphabet.compare(a.name, b.name));
    if (sort === 'za') visible.sort((a, b) => alphabet.compare(b.name, a.name));
    if (sort === 'category') visible.sort((a, b) => alphabet.compare(categoryById[a.category].label, categoryById[b.category].label) || alphabet.compare(a.name, b.name));
    return visible;
  }, [category, favorites, license, onlyLightweight, query, selectionFilter, sort, stack]);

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
    setOnlyLightweight(false);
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

  function closeDialogs() {
    setDetail(null);
    setSpotlightOpen(false);
    setSuggestOpen(false);
    setFilterOpen(false);
    setPromptOpen(false);
    setSettingsOpen(false);
  }

  function toggleZen() {
    setZen(previous => !previous);
    setMobileNav(false);
  }

  function openResource(resource) {
    setSpotlightOpen(false);
    setMobileNav(false);
    setDetail(resource);
    setRecent(previous => [resource.id, ...previous.filter(id => id !== resource.id)].slice(0, 5));
  }

  function resetLocalData() {
    clearSelection();
    setSelectionMode(false);
    setFavorites(new Set());
    setRecent([]);
    setCopiedCount(0);
    setCopyFormat('markdown');
    setHints(true);
    setWelcome(false);
    setZen(false);
    setView('grid');
    setTarget('Universal');
    storePreference(suggestionKey, []);
  }

  function toggleSelectedOnly() {
    if (!selectedOnly) {
      navigate('all', '');
      setLicense('all');
      setStack('all');
      setOnlyLightweight(false);
    }
    setSelectedOnly(!selectedOnly);
    setMobileNav(false);
    window.scrollTo({ top: 0 });
  }

  function clearSelection() {
    setSelected(new Set());
    setSelectedOnly(false);
  }

  function quickCopy(resource) {
    const snippet = copyFormat === 'snippet';
    const context = copyFormat === 'markdown';
    if (snippet && !resource.snippet) {
      toast.error(`No install command for ${resource.name}`, { toasterId: 'app' });
      return;
    }
    const value = context ? buildPrompt([resource], target) : snippet ? resource.snippet : resource.url;
    const label = context ? `Copied ${resource.name} for AI` : `Copied ${resource.name} ${snippet ? 'snippet' : 'URL'}`;
    void copyText(value, label, `card-${resource.id}`, { context, announce: true });
  }

  async function copyText(text, message = 'Prompt context copied', source, { context = true, announce = false } = {}) {
    const dialog = document.querySelector('dialog[open]');
    const notification = { toasterId: dialog ? 'dialog' : 'app' };
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const element = document.createElement('textarea');
      element.value = text;
      element.className = 'clipboard-fallback';
      const previous = document.activeElement;
      (dialog || document.body).append(element);
      element.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Report the failure through the toaster. */ }
      element.remove();
      previous?.focus({ preventScroll: true });
      if (!copied) {
        toast.error('Clipboard unavailable', notification);
        return;
      }
    }
    if (context) setCopiedCount(previous => previous + 1);
    if (announce) toast.success(message, notification);
    if (source) {
      clearTimeout(copyTimer.current);
      setCopiedSource(source);
      copyTimer.current = setTimeout(() => setCopiedSource(null), 1500);
    }
  }

  const activeCategory = category === 'favorites' ? favoriteCategory : categoryById[category];
  const heading = selectedOnly ? 'Selected resources' : category === 'all' ? 'All resources' : activeCategory.label;
  const related = detail ? similarResources(detail) : [];
  const filterCount = Number(license !== 'all') + Number(stack !== 'all') + Number(sort !== 'featured') + Number(onlyLightweight);
  const hasTechnicalDetails = detail && (detail.snippet || detail.license || resourceTags(detail.id).length > 0);
  const settingsShortcut = isApple ? '⌘,' : 'Ctrl+,';

  function categoryButton(item) {
    const Icon = item.icon;
    const active = item.id === category && !selectedOnly;
    const key = categoryShortcuts.get(item.id);
    const count = item.id === 'favorites' ? favorites.size : categoryCounts.get(item.id) ?? 0;
    return (
      <motion.a key={item.id} whileTap={tap} className={`nav-item${active ? ' nav-active' : ''}`}
        href={routeUrl(window.location.href, item.id, query).href}
        onClick={event => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate(item.id, query);
          setSelectedOnly(false);
          setMobileNav(false);
        }} aria-current={active ? 'page' : undefined} aria-keyshortcuts={key}
        title={hints && key ? `${item.label} (${key})` : item.label}>
        {active && <motion.span className="active-category-pill" layoutId="activeSidebarPill" transition={glassSpring} aria-hidden="true" />}
        <Icon size={17} strokeWidth={1.75} />
        <span className="nav-name">{item.label}</span>
        <span className="nav-count">{number.format(count)}</span>
      </motion.a>
    );
  }

  return (
    <MotionConfig reducedMotion="user" transition={glassSpring}>
      <div className={`app-shell${collapsed ? ' is-collapsed' : ''}${mobileNav ? ' mobile-open' : ''}${zen ? ' zen' : ''}`}>
        {mobileNav && <motion.button whileTap={tap} className="mobile-shadow" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
        <motion.aside className="sidebar" aria-label="Resource categories" inert={zen} layoutRoot>
          <div className="brand-row">
            <motion.button whileTap={tap} className="wordmark" onClick={resetFilters} aria-label="AppDex home">
              <img className="wordmark-icon" src={assetBase + 'branding/appdex-mark.svg'} alt="" width="36" height="36" />
              <span className="wordmark-name" aria-hidden="true">App<span>Dex</span></span>
            </motion.button>
            <motion.button whileTap={tap} className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={19} /></motion.button>
          </div>

          <LayoutGroup id="appdex-sidebar">
            <motion.div className="sidebar-scroll" layoutScroll>
              <nav aria-label="Categories">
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
                    <span className="nav-name">Selected</span>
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
              <RecentResources items={recent.map(id => resourcesById.get(id))} onOpen={openResource} Mark={BrandMark} />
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
            <div className="local-footer">
              <motion.button type="button" whileTap={tap} className="icon-button settings-trigger" aria-label="Settings"
                title={`Settings (${settingsShortcut})`} aria-haspopup="dialog" onClick={() => { setMobileNav(false); setSettingsOpen(true); }}>
                <Settings size={16} />
              </motion.button>
              <span className="local-counter" title="Successful Markdown copies on this device" role="status">
                <span className="counter-dot" aria-hidden="true" />
                <motion.span key={copiedCount} initial={copiedCount ? { opacity: 0.55, y: 3 } : false}
                  animate={{ opacity: 1, y: 0 }}>{number.format(copiedCount)}</motion.span>
                <span>AI {copiedCount === 1 ? 'context' : 'contexts'} copied</span>
              </span>
            </div>
          </div>
        </motion.aside>

        <header className="command-bar">
          <motion.button whileTap={tap} className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21} /></motion.button>
          {zen && <motion.button type="button" whileTap={tap} className="icon-button zen-exit" onClick={toggleZen}
            aria-label="Exit Zen mode" title="Exit Zen mode (F)"><PanelLeftOpen size={18} /></motion.button>}
          <div className="header-search">
            <motion.button type="button" className="search-field" aria-label="Search resources" aria-haspopup="dialog"
              onClick={() => setSpotlightOpen(true)} whileTap={tap}>
              <Search size={17} aria-hidden="true" />
              <span>{query || 'Search resources…'}</span>
              {!query && hints && <kbd>{modifier} K</kbd>}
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
            <AnimatePresence initial={false}>
              {welcome && !zen && category === 'all' && !query && !selectedOnly && (
                <motion.section className="welcome-banner" aria-label="Welcome to AppDex"
                  initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <div><img src={assetBase + 'branding/appdex-mark.svg'} alt="" width="24" height="24" /><span>Icons, logos, fonts & UI for developers</span></div>
                </motion.section>
              )}
            </AnimatePresence>
            <section aria-labelledby="results-heading">
              <div className="results-bar">
                <div className="results-heading">
                  <h1 id="results-heading">{heading}</h1>
                  <span className="results-count" aria-live="polite">{number.format(visibleResources.length)}</span>
                </div>
                <motion.button whileTap={tap} className={`button filter-trigger${filterCount ? ' button-on' : ''}`}
                  aria-haspopup="dialog" onClick={() => setFilterOpen(true)}>
                  <SlidersHorizontal size={15} aria-hidden="true" /><span>Filters</span>
                  {filterCount > 0 && <span className="filter-count" aria-label={`${filterCount} active`}>{filterCount}</span>}
                </motion.button>
              </div>

              <ResourceGrid items={visibleResources} selected={selected} favorites={favorites} selectionMode={selectionMode} view={view}
                copiedSource={copiedSource} hints={hints} onOpen={openResource} onSelect={toggleSelection} onFavorite={toggleFavorite} onCopy={copyText} />
              {!visibleResources.length && (
                <div className="empty-state">
                  {selectedOnly ? <FolderOpen size={27} /> : <Search size={27} />}
                  <h3>{selectedOnly && !selected.size ? 'No resources selected' : category === 'favorites' && !favorites.size ? 'No favorites yet' : 'No matching resources'}</h3>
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
              <h3>Asset size</h3>
              <motion.button type="button" whileTap={tap} className={`button${onlyLightweight ? ' button-on' : ''}`}
                aria-pressed={onlyLightweight} onClick={() => updateFilter(setOnlyLightweight, !onlyLightweight)}
                title="SVG file size on AppDex"><Zap size={14} />Lightweight (&lt; 5kB)</motion.button>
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
              setOnlyLightweight(false);
              updateFilter(setSort, 'featured');
            }}>Reset filters</motion.button>}
            <motion.button whileTap={tap} className="button button-accent" onClick={() => setFilterOpen(false)}>
              Show {number.format(visibleResources.length)} results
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
              <div className="detail-licenses"><ResourceBadge resource={detail} />{lightweight(detail) && <LightweightTag />}</div>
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
                      copied={copiedSource === `detail-snippet-${detail.id}`} onClick={() => copyText(detail.snippet, 'Snippet copied', `detail-snippet-${detail.id}`, { context: false })} /></div>
                  )}
                </div>
              </details>
            )}
            {related.length > 0 && (
              <details className="detail-drawer drawer">
                <summary><LayoutGrid size={15} aria-hidden="true" /><span>Similar resources</span><ChevronDown className="drawer-chevron" size={15} aria-hidden="true" /></summary>
                <div className="related-list detail-drawer-body">{related.map(item => (
                  <motion.button type="button" key={item.id} onClick={() => openResource(item)} whileTap={tap} title={item.name}>
                    <BrandMark resource={item} /><span>{item.name}</span>
                  </motion.button>
                ))}</div>
              </details>
            )}
          </div>
        </Dialog>
      )}

      {spotlightOpen && <Spotlight initialQuery={query} onClose={() => setSpotlightOpen(false)} onOpen={openResource}
        onCopy={item => copyText(buildPrompt([item], target), undefined, `spotlight-${item.id}`)}
        onShowResults={value => { showDirectory(value); setSpotlightOpen(false); }} Mark={BrandMark}
        CopyControl={CopyButton} copiedSource={copiedSource} />}
      {suggestOpen && <SuggestResource onClose={() => setSuggestOpen(false)} />}

      {promptOpen && (
        <Dialog label="Prompt context" onClose={() => setPromptOpen(false)} className="prompt-dialog">
          <div className="detail-heading">
            <span className="brand-mark brand-mark-large prompt-mark"><Zap size={30} /></span>
            <h2>Prompt context</h2>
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
                <CopyButton className="button button-accent dialog-copy" copied={copiedSource === 'markdown'} label="Copy Markdown" icon={Copy}
                  onClick={() => copyText(prompt, undefined, 'markdown')} />
              </div>
            </>
          ) : (
            <>
              <p className="detail-description">No resources selected.</p>
              <div className="dialog-actions"><motion.button whileTap={tap} className="button button-accent" onClick={() => { setSelectionMode(true); setPromptOpen(false); }}>Select resources</motion.button></div>
            </>
          )}
        </Dialog>
      )}
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} modifier={modifier}
        copyFormat={copyFormat} onFormat={setCopyFormat} hints={hints} onHints={setHints} welcome={welcome}
        onWelcome={setWelcome} favoritesCount={favorites.size} recentCount={recent.length} onReset={resetLocalData} />}
      <AppToaster id="app" />
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')).render(<App />);
