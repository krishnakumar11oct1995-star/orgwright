import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Copy, Lightbulb, Plus, Search, X } from 'lucide-react';

export interface SlotDef {
  source: string;
  sample: string;
  dependsOn?: string;
  options?: string[];
}
export interface StepTemplate {
  template: string;
  note: string;
}
export interface StepTemplateSection {
  title: string;
  intro?: string;
  templates: StepTemplate[];
}
export interface NoteTip {
  title: string;
  body: string;
}
export interface NotesFieldMeta {
  label: string;
  type: string;
  picklistValues: string[];
  readOnly: boolean;
}

/** What the connected org offers for each kind of blank */
export interface NotesOrgData {
  objectLabel: string;
  fields: NotesFieldMeta[];
  recordTypes: string[];
  apps: string[];
  tabs: string[];
  listViews: string[];
  objects: string[];
  users: string[];
  blocks: string[];
  tokens: string[];
}

interface Props {
  sections: StepTemplateSection[];
  slots: Record<string, SlotDef>;
  tips: NoteTip[];
  org: NotesOrgData;
  /** Adds the step as the next numbered line in the editor */
  onAdd: (step: string) => void;
}

const BLANK_RE = /<([^<>]+)>/g;
const blanksOf = (t: string) => [...new Set([...t.matchAll(BLANK_RE)].map((m) => m[1]))];
const fill = (t: string, values: Record<string, string>) => t.replace(BLANK_RE, (_m, name: string) => values[name] || `<${name}>`);

const TYPED_FIELD = /^(string|textarea|double|currency|percent|int|long|date|datetime|time|email|phone|url|encryptedstring)$/i;

/** Suggestions for one blank, from the org data (fixed options are the fallback). */
function optionsFor(name: string, slot: SlotDef | undefined, values: Record<string, string>, org: NotesOrgData): string[] {
  const fields = org.fields;
  const byLabel = (label: string) => fields.find((f) => f.label.toLowerCase() === label.trim().toLowerCase());
  let out: string[] = [];
  switch (slot?.source) {
    case 'field':
      out = fields.map((f) => f.label);
      break;
    case 'textField':
      out = fields.filter((f) => TYPED_FIELD.test(f.type) && !f.readOnly).map((f) => f.label);
      break;
    case 'picklistField':
      out = fields.filter((f) => /^picklist$/i.test(f.type)).map((f) => f.label);
      break;
    case 'multiPicklistField':
      out = fields.filter((f) => /^multipicklist$/i.test(f.type)).map((f) => f.label);
      break;
    case 'checkboxField':
      out = fields.filter((f) => /^boolean$/i.test(f.type) && !f.readOnly).map((f) => f.label);
      break;
    case 'lookupField':
      out = fields.filter((f) => /^reference$/i.test(f.type) && !f.readOnly).map((f) => f.label);
      break;
    case 'picklistValue':
    case 'multiPicklistValue':
      out = (slot.dependsOn && byLabel(values[slot.dependsOn] || '')?.picklistValues) || [];
      break;
    case 'stage': {
      const f = fields.find((x) => /^(stage|status)$/i.test(x.label) && x.picklistValues.length);
      out = f?.picklistValues || [];
      break;
    }
    case 'recordType':
      out = org.recordTypes;
      break;
    case 'app':
      out = org.apps;
      break;
    case 'tab':
      out = org.tabs;
      break;
    case 'listView':
      out = org.listViews;
      break;
    case 'object':
      out = org.objects;
      break;
    case 'user':
      out = org.users;
      break;
    case 'block':
      out = org.blocks;
      break;
    case 'relatedList':
      out = org.tabs;
      break;
    case 'text':
      out = org.tokens;
      break;
  }
  const merged = [...out, ...(slot?.options || [])];
  return [...new Set(merged.filter(Boolean))];
}

function TemplateRow({ t, slots, org, onAdd }: { t: StepTemplate; slots: Record<string, SlotDef>; org: NotesOrgData; onAdd: (s: string) => void }) {
  // Ask for a field before the value that depends on it (picklist field, then picklist value)
  const blanks = useMemo(() => {
    const list = blanksOf(t.template);
    return [...list].sort((a, b) => (slots[a]?.dependsOn === b ? 1 : slots[b]?.dependsOn === a ? -1 : 0));
  }, [t.template, slots]);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const filled = fill(t.template, values);
  const complete = blanks.every((b) => (values[b] || '').trim());
  const idBase = useMemo(() => `nt-${Math.random().toString(36).slice(2, 8)}`, []);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API is blocked on plain http from another laptop: fall back to a hidden textarea
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {}
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const add = () => {
    onAdd(filled);
    setValues({});
    setOpen(false);
  };

  return (
    <li className="px-2.5 py-1.5 hover:bg-slate-50">
      <div className="flex items-start gap-2">
        <code className="flex-1 min-w-0 font-mono text-slate-900 break-words">
          {t.template.split(/(<[^<>]+>)/g).map((part, i) =>
            /^<[^<>]+>$/.test(part) ? (
              <span key={i} className="px-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">{part}</span>
            ) : (
              <span key={i}>{part}</span>
            )
          )}
        </code>
        <div className="flex items-center gap-1 flex-shrink-0">
          {blanks.length > 0 ? (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded border border-blue-200 bg-primary-soft text-primary-hover hover:bg-blue-100 cursor-pointer"
              title="Fill in the blanks from your org"
            >
              {open ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
              <span>{open ? 'Close' : 'Fill in'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => copy(t.template)}
                aria-label={`Copy step: ${t.template}`}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded border border-border bg-white hover:bg-slate-100 cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3 text-slate-500" />}
                <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => onAdd(t.template)}
                aria-label={`Add step: ${t.template}`}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded border border-blue-200 bg-primary-soft text-primary-hover hover:bg-blue-100 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                <span className="hidden sm:inline">Add</span>
              </button>
            </>
          )}
        </div>
      </div>
      <p className="mt-0.5 text-slate-600">{t.note}</p>

      {open && (
        <div className="mt-1.5 rounded border border-blue-200 bg-primary-soft/40 p-2 space-y-1.5">
          {blanks.map((name) => {
            const slot = slots[name];
            const opts = optionsFor(name, slot, values, org);
            const listId = `${idBase}-${name.replace(/\W/g, '')}`;
            const waiting = slot?.dependsOn && !values[slot.dependsOn];
            return (
              <label key={name} className="flex items-center gap-2">
                <span className="w-28 flex-shrink-0 text-slate-600 truncate" title={name}>
                  {name}
                </span>
                <input
                  list={listId}
                  value={values[name] || ''}
                  onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
                  placeholder={waiting ? `choose the ${slot!.dependsOn} first` : opts.length ? `${opts.length} from your org, or type` : slot?.sample || ''}
                  className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-border bg-white font-mono text-xs focus:border-blue-400 outline-none"
                />
                <datalist id={listId}>
                  {opts.slice(0, 300).map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
              </label>
            );
          })}
          <div className="flex items-center gap-2 pt-0.5">
            <code className={`flex-1 min-w-0 font-mono break-words ${complete ? 'text-emerald-800' : 'text-slate-500'}`}>{filled}</code>
            <button
              type="button"
              disabled={!complete}
              onClick={() => copy(filled)}
              className="px-1.5 py-0.5 rounded border border-border bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              disabled={!complete}
              onClick={add}
              className="px-2 py-0.5 rounded bg-primary text-white font-semibold hover:bg-primary-hover disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Add step
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

/**
 * Notes tab: one template per action. "Fill in" turns the <blanks> into inputs with suggestions
 * from the connected org (fields of the selected object, picklist values, record types, apps…).
 */
export default function StepNotesPanel({ sections, slots, tips, org, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [showTips, setShowTips] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      sections
        .map((s) => ({
          ...s,
          templates: q ? s.templates.filter((t) => `${s.title} ${t.template} ${t.note}`.toLowerCase().includes(q)) : s.templates
        }))
        .filter((s) => s.templates.length > 0),
    [sections, q]
  );
  const filteredTips = useMemo(() => (q ? tips.filter((t) => `${t.title} ${t.body}`.toLowerCase().includes(q)) : tips), [tips, q]);

  if (!sections.length) return <div className="px-2.5 py-3 text-xs text-muted">Notes are loading…</div>;

  return (
    <div className="max-h-96 overflow-y-auto text-xs">
      <div className="sticky top-0 z-10 bg-white px-2.5 py-1.5 border-b border-slate-100 space-y-1">
        <label className="flex items-center gap-1.5 rounded border border-border px-2 py-1 focus-within:border-blue-300">
          <Search className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: record type, picklist, error, owner…"
            aria-label="Search notes"
            className="w-full bg-transparent outline-none text-xs"
          />
        </label>
        <p className="text-muted">
          Pick a step, press <b>Fill in</b>, choose the <span className="px-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">&lt;blanks&gt;</span> from{' '}
          {org.objectLabel ? <b>{org.objectLabel}</b> : 'your org'}
          {org.fields.length ? ` (${org.fields.length} fields)` : ''}, then Add step. Change the object above to get its fields.
        </p>
      </div>

      {filteredTips.length > 0 && (
        <div className="border-b border-slate-100">
          <button
            type="button"
            onClick={() => setShowTips((s) => !s)}
            aria-expanded={showTips}
            className="w-full flex items-center justify-between px-2.5 py-1.5 font-semibold text-slate-700 cursor-pointer hover:bg-slate-50"
          >
            <span className="flex items-center gap-1.5">
              <Lightbulb className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
              Rules of thumb ({filteredTips.length})
            </span>
            <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${showTips ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {showTips && (
            <ul className="px-2.5 pb-2 space-y-1">
              {filteredTips.map((t) => (
                <li key={t.title} className="text-slate-700">
                  <span className="font-semibold">{t.title}: </span>
                  {t.body}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {filtered.map((section) => (
        <section key={section.title} className="border-b border-slate-100 last:border-b-0">
          <div className="px-2.5 pt-2 pb-1">
            <h4 className="text-xs font-bold uppercase tracking-wide text-muted">{section.title}</h4>
            {section.intro && <p className="text-slate-600">{section.intro}</p>}
          </div>
          <ul>
            {section.templates.map((t) => (
              <TemplateRow key={t.template} t={t} slots={slots} org={org} onAdd={onAdd} />
            ))}
          </ul>
        </section>
      ))}

      {filtered.length === 0 && filteredTips.length === 0 && <div className="px-2.5 py-3 text-muted">No notes match "{query}".</div>}
    </div>
  );
}
