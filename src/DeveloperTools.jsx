import { useState } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { Dialog, Segmented, tap } from './PowerFeatures';

export const categoryKeys = {
  '1': 'all',
  '2': 'Icônes & symboles',
  '3': 'Logos & marques',
  '4': 'Typographie & polices',
  '5': 'Composants UI',
  '6': 'Assistants de code IA',
};

export const preferenceKeys = {
  copyFormat: 'appdex-copy-format-v1',
  hints: 'appdex-keycaps-v1',
  welcome: 'appdex-welcome-v1',
  zen: 'appdex-zen-v1',
  recent: 'appdex-recent-v1',
  copied: 'appdex-copy-count-v1',
};

export const copyFormats = [['markdown', 'Markdown'], ['snippet', 'Install command'], ['url', 'Direct URL']];
export const lightweight = resource => Number.isInteger(resource.assetBytes) && resource.assetBytes < 5000;

function PreferenceSwitch({ label, checked, onChange }) {
  return (
    <motion.button type="button" className="preference-switch" role="switch" aria-label={label}
      aria-checked={checked} onClick={() => onChange(!checked)} whileTap={tap}>
      <span aria-hidden="true" />
    </motion.button>
  );
}

export function SettingsDialog({
  onClose, modifier, copyFormat, onFormat, hints, onHints, welcome, onWelcome, favoritesCount, recentCount, onReset,
}) {
  const [section, setSection] = useState('shortcuts');
  const [confirmReset, setConfirmReset] = useState(false);
  const [didReset, setDidReset] = useState(false);
  const shortcuts = [
    [[modifier, 'K'], 'Open Spotlight'],
    [['C'], 'Copy the hovered resource'],
    [['Space'], 'Open Quick Look'],
    [['1–6'], 'All, Icons, Logos, Fonts, UI, AI Tools'],
    [['F'], 'Toggle Zen mode'],
    [[modifier, ',', 'or', '?'], 'Toggle Settings'],
    [['Esc'], 'Close a dialog or clear the selection'],
  ];
  return (
    <Dialog label="Settings & Shortcuts" className="settings-dialog" onClose={onClose}>
      <h2 className="power-dialog-title">Settings</h2>
      <Segmented id="settings-section" label="Settings section" options={[[ 'shortcuts', 'Shortcuts'], ['preferences', 'Preferences']]}
        value={section} onChange={setSection} />
      {section === 'shortcuts' ? (
        <dl className="shortcut-list">
          {shortcuts.map(([keys, description]) => (
            <div key={description} className="shortcut-row">
              <dt>{description}</dt>
              <dd>{keys.map(key => key === 'or' ? <span key={key}>or</span> : <kbd key={key} className="keycap">{key}</kbd>)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="settings-preferences">
          <div className="settings-row settings-format">
            <div><strong>Quick-copy format</strong><small>Used by the C shortcut</small></div>
            <Segmented id="copy-format" label="Quick-copy format" options={copyFormats} value={copyFormat} onChange={onFormat} />
          </div>
          <div className="settings-row"><strong>Keyboard hints</strong>
            <PreferenceSwitch label="Show keyboard hints" checked={hints} onChange={onHints} />
          </div>
          <div className="settings-row"><strong>Welcome banner</strong>
            <PreferenceSwitch label="Show welcome banner" checked={welcome} onChange={onWelcome} />
          </div>
          <div className="settings-row settings-reset">
            <div><strong>Local data</strong><small>{favoritesCount} favorites · {recentCount} recent</small></div>
            {!confirmReset && <motion.button type="button" className="button" whileTap={tap}
              onClick={() => { setConfirmReset(true); setDidReset(false); }}><Trash2 size={14} />Reset local data</motion.button>}
            {confirmReset && (
              <div className="reset-confirm">
                <p>Clear favorites, history, selections, suggestions and preferences on this device?</p>
                <motion.button type="button" className="button" whileTap={tap} onClick={() => setConfirmReset(false)}>Cancel</motion.button>
                <motion.button type="button" className="button reset-apply" whileTap={tap}
                  onClick={() => { onReset(); setConfirmReset(false); setDidReset(true); }}>Reset</motion.button>
              </div>
            )}
            {didReset && <p className="reset-confirm" role="status">Local data reset.</p>}
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function RecentResources({ items, onOpen, Mark }) {
  if (!items.length) return null;
  return (
    <section className="recent-strip" aria-label="Recently viewed">
      <h2>Recent</h2>
      <div>
        {items.map(item => (
          <motion.button key={item.id} type="button" aria-label={`Open recent resource: ${item.name}`}
            title={item.name} onClick={() => onOpen(item)} whileTap={tap}><Mark resource={item} /></motion.button>
        ))}
      </div>
    </section>
  );
}
