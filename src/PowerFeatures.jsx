import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { Check, Search, X, Zap } from 'lucide-react';
import { categories, categoryById } from './catalogue';
import { findResources, readPreference, storePreference } from './resourceSearch';

export const glassSpring = { type: 'spring', stiffness: 450, damping: 35 };
export const tap = { scale: 0.97 };

export function Segmented({ id, label, options, value, onChange, className = '' }) {
  return (
    <LayoutGroup id={id}>
      <div className={`glass-segments ${className}`} role="group" aria-label={label}>
        {options.map(([key, name, Icon]) => (
          <motion.button key={key} type="button" onClick={() => onChange(key)} aria-pressed={value === key}
            aria-label={name} title={Icon ? name : undefined} whileTap={tap}>
            {value === key && <motion.span className="segment-pill" layoutId="activeSidebarPill" transition={glassSpring} aria-hidden="true" />}
            {Icon ? <Icon size={16} aria-hidden="true" /> : <span>{name}</span>}
          </motion.button>
        ))}
      </div>
    </LayoutGroup>
  );
}

export function Dialog({ children, onClose, label, className = '', focusInput = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    if (focusInput) dialog.querySelector('input')?.focus();
    return () => {
      dialog.close();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [focusInput]);
  return (
    <motion.dialog ref={ref} className={`dialog ${className}`} aria-label={label}
      initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={glassSpring}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === ref.current) onClose(); }}>
      <div className="dialog-inner">
        <motion.button type="button" className="icon-button dialog-close" aria-label="Close dialog" onClick={onClose}
          autoFocus={!focusInput} whileTap={tap}><X size={19} /></motion.button>
        {children}
      </div>
    </motion.dialog>
  );
}

export function Spotlight({ initialQuery, onClose, onOpen, onCopy, onShowResults, Mark, CopyControl, copiedSource, notice }) {
  const [query, setQuery] = useState(initialQuery);
  const [active, setActive] = useState(0);
  const listRef = useRef(null);
  const results = useMemo(() => findResources(query).slice(0, 20), [query]);
  const result = results[active];

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  function handleKeys(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length) {
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        setActive(index => (index + direction + results.length) % results.length);
      }
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!result) return;
      if (event.metaKey || event.ctrlKey) onCopy(result);
      else onOpen(result);
    }
  }

  return (
    <Dialog label="Spotlight search" onClose={onClose} className="spotlight-dialog" focusInput>
      <div className="spotlight-input">
        <Search size={22} aria-hidden="true" />
        <input type="text" role="combobox" aria-label="Search resources" aria-autocomplete="list" aria-controls="spotlight-results"
          aria-expanded="true" aria-activedescendant={result ? `spotlight-${result.id}` : undefined}
          placeholder="Search resources…" maxLength={120} value={query}
          onChange={event => { setQuery(event.target.value); setActive(0); listRef.current?.scrollTo({ top: 0 }); }} onKeyDown={handleKeys} />
      </div>
      <div className="spotlight-results" id="spotlight-results" ref={listRef} role="listbox" aria-label="Matching resources">
        {results.map((item, index) => (
          <motion.div key={item.id} id={`spotlight-${item.id}`} role="option" aria-selected={index === active}
            className="spotlight-result spotlight-open" onClick={() => onOpen(item)} whileTap={tap}
            onPointerMove={event => { if (event.pointerType === 'mouse' && active !== index) setActive(index); }}>
            <Mark resource={item} />
            <span><strong>{item.name}</strong><small>{categoryById[item.category].label}</small></span>
          </motion.div>
        ))}
        {!results.length && <p className="spotlight-empty" role="status">No matching resources</p>}
      </div>
      <div className="spotlight-footer">
        <span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Open</span><span><kbd>⌘ / Ctrl + ↵</kbd> Copy</span>
        {query.trim() && <motion.button className="button" whileTap={tap} onClick={() => onShowResults(query.trim())}>Show in grid</motion.button>}
        {result && <CopyControl className="button spotlight-copy" label="Copy for AI" icon={Zap} size={14}
          copied={copiedSource === `spotlight-${result.id}`} onClick={() => onCopy(result)}
          accessibleLabel={`Copy for AI · ${result.name}`} />}
      </div>
      <span className="sr-only" role="status">{notice?.message}</span>
    </Dialog>
  );
}

const suggestionKey = 'appdex-suggestions-v1';

export function SuggestResource({ onClose }) {
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [submissions, setSubmissions] = useState(() => {
    const entries = readPreference(suggestionKey, []);
    return Array.isArray(entries) ? entries : [];
  });

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get('name').trim();
    let url;
    try { url = new URL(form.get('url')); } catch { /* The form also validates URL syntax. */ }
    if (!name || !['https:', 'http:'].includes(url?.protocol)) {
      setError('Enter a site name and an HTTP or HTTPS URL.');
      return;
    }
    if (submissions.some(item => item.url === url.href)) {
      setError('This URL is already saved in your suggestions.');
      return;
    }
    const next = [{ name, url: url.href, category: form.get('category'), license: form.get('license') }, ...submissions];
    if (!storePreference(suggestionKey, next)) {
      setError('Your browser could not save this suggestion.');
      return;
    }
    setSubmissions(next);
    setError('');
    setSaved(true);
  }

  return (
    <Dialog label="Suggest a Site" onClose={onClose} className="suggest-dialog" focusInput>
      <h2 className="power-dialog-title">Suggest a Site</h2>
      {saved ? (
        <motion.div className="suggest-success" role="status" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Check size={27} /><strong>Suggestion saved on this device</strong>
          <motion.button type="button" className="button" whileTap={tap} onClick={() => setSaved(false)}>Suggest another site</motion.button>
        </motion.div>
      ) : (
        <form className="suggest-form" onSubmit={submit}>
          <label>Site Name<input name="name" required maxLength={120} placeholder="Resource name" /></label>
          <label>URL<input name="url" required type="url" maxLength={2048} placeholder="https://example.com" /></label>
          <div className="suggest-fields">
            <label>Category<select name="category" required defaultValue="">
              <option value="" disabled>Choose a category</option>
              {categories.filter(category => category.id !== 'all').map(category => <option key={category.id}>{category.label}</option>)}
            </select></label>
            <label>License<select name="license" defaultValue="Unknown">
              {['Unknown', 'Free', 'Open-Source', 'MIT', 'Commercial'].map(license => <option key={license}>{license}</option>)}
            </select></label>
          </div>
          {error && <p className="suggest-error" role="alert">{error}</p>}
          <motion.button className="button button-accent" type="submit" whileTap={tap}>Save suggestion</motion.button>
        </form>
      )}
      {submissions.length > 0 && <details className="suggest-history">
        <summary>Saved suggestions ({submissions.length})</summary>
        <ul>{submissions.map(item => <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.name}</a><small>{item.category} · {item.license}</small></li>)}</ul>
      </details>}
    </Dialog>
  );
}
