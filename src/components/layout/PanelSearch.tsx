/**
 * Buscador del panel (la lupa del header, o Ctrl+K): todas las pantallas que ve esta persona, separadas por pestaña.
 * Las pantallas salen de config/panelSections.ts, así una nueva aparece sola.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IoClose, IoSearch } from 'react-icons/io5';
import type { IconType } from 'react-icons';
import { usePanelNavigation } from '../../hooks/usePanelNavigation';
import type { PanelSectionConfig, SectionKey } from '../../config/panelSections';
import { matchesSearch } from '../../utils/search';
import { Segmented } from '../panel/Basics';
import { useBodyScrollLock } from '../ui/useBodyScrollLock';
import './PanelSearch.css';

interface Result { title: string; where: string; path: string; icon: IconType; rank: number }

/** Lo que coincide de cada pestaña. Primero lo que coincide por el nombre; después, por de qué se trata. */
function search(sections: PanelSectionConfig[], text: string) {
  const empty = !text.trim();
  return sections.map((section) => {
    const results: Result[] = [];
    for (const group of section.groups) {
      for (const card of group.cards) {
        const rank = empty || matchesSearch(card.title, text) ? 0 : matchesSearch(`${card.title} ${group.name} ${section.label} ${card.description} ${card.words ?? ''}`, text) ? 2 : -1;
        if (rank >= 0) results.push({ title: card.title, where: group.name, path: card.path, icon: card.icon, rank });
        if (empty) continue;
        for (const part of card.parts ?? []) {
          if (matchesSearch(part.title, text)) results.push({ title: part.title, where: card.title, path: part.path, icon: card.icon, rank: 1 });
        }
      }
    }
    results.sort((a, b) => a.rank - b.rank);
    return { key: section.key, label: section.label, results };
  }).filter((section) => section.results.length > 0)
    .sort((a, b) => a.results[0].rank - b.results[0].rank);
}

function SearchDialog({ sections, onClose }: { sections: PanelSectionConfig[]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [only, setOnly] = useState<SectionKey | 'all'>('all');
  const [at, setAt] = useState(0);
  const found = useMemo(() => search(only === 'all' ? sections : sections.filter((s) => s.key === only), text), [sections, only, text]);
  const flat = found.flatMap((section) => section.results);
  useBodyScrollLock(true);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close(); // devuelve el foco a la lupa
  }, []);

  const restart = () => { setAt(0); list.current?.scrollTo(0, 0); };
  const move = (next: number) => {
    setAt(next);
    list.current?.querySelector(`[data-at="${next}"]`)?.scrollIntoView({ block: 'nearest' });
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!flat.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); move((at + 1) % flat.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); move((at - 1 + flat.length) % flat.length); }
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); onClose(); navigate(flat[at].path); }
  };

  return (
    <dialog ref={dialog} className="panel-search" aria-label="Buscar en el panel"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onPointerDown={(e) => { if (e.target === dialog.current) onClose(); }}>
      <div className="panel-search-body">
        <div className="panel-search-field">
          <IoSearch aria-hidden="true" />
          <input ref={input} type="text" autoFocus autoComplete="off" spellCheck={false} enterKeyHint="go" placeholder="Buscar una pantalla"
            role="combobox" aria-label="Buscar una pantalla" aria-expanded={flat.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list"
            aria-activedescendant={flat.length ? `${id}-${at}` : undefined}
            value={text} onKeyDown={onKeyDown}
            onChange={(e) => { setText(e.target.value); restart(); }} />
          <button type="button" aria-label="Cerrar" onClick={onClose}><IoClose aria-hidden="true" /></button>
        </div>
        {sections.length > 1 && (
          <div className="panel-search-tabs">
            <Segmented label="Dónde buscar" value={only} onChange={(v) => { setOnly(v); restart(); input.current?.focus(); }}
              options={[{ value: 'all', label: 'Todo' }, ...sections.map((s) => ({ value: s.key, label: s.label.replace('Vokkado ', '') }))]} />
          </div>
        )}
        <div ref={list} id={`${id}-list`} className="panel-search-list" role="listbox" aria-label="Pantallas">
          {found.map((section) => (
            <div key={section.key} role="group" aria-labelledby={`${id}-${section.key}`}>
              <p id={`${id}-${section.key}`}>{section.label}</p>
              {section.results.map((result) => {
                const i = flat.indexOf(result);
                return (
                  <Link key={result.path} id={`${id}-${i}`} data-at={i} role="option" aria-selected={i === at} tabIndex={-1} to={result.path}
                    onClick={onClose} onPointerMove={() => { if (i !== at) setAt(i); }}>
                    <span className="vk-icon" aria-hidden="true"><result.icon /></span>
                    <span>{result.title}</span>
                    <small>{result.where}</small>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
        <p className={flat.length ? 'vk-hidden' : 'panel-search-empty'} role="status">
          {flat.length ? '' : <><b>No hay ninguna pantalla con ese nombre</b>{only === 'all' ? 'Probá con otra palabra.' : 'Probá con otra palabra o buscá en Todo.'}</>}
        </p>
      </div>
    </dialog>
  );
}

export function PanelSearch() {
  const { sections } = usePanelNavigation();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      // Con otra ventana abierta no se abre encima: se perdería lo que se está cargando.
      if (!document.querySelector('dialog[open], [aria-modal="true"]')) setOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  if (!sections.length) return null;
  return (
    <>
      <button type="button" className="theme-toggle" aria-label="Buscar en el panel" title="Buscar en el panel (Ctrl + K)" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <IoSearch aria-hidden="true" />
      </button>
      {open && <SearchDialog sections={sections} onClose={() => setOpen(false)} />}
    </>
  );
}
