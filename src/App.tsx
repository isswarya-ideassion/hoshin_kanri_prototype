import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { Toolbar } from './components/Toolbar';
import { XMatrix } from './matrix/XMatrix';
import { healthWarnings } from './model/health';
import { matrixReducer } from './model/reducer';
import { createSampleMatrix } from './model/sampleData';
import { itemById } from './model/selectors';
import { computeStatuses } from './model/status';
import { exportMatrixJson, loadMatrix, parseMatrix, saveMatrix } from './model/storage';
import { threadIds } from './model/thread';
import type { SectionKey } from './model/types';
import { SECTIONS } from './model/types';
import { SidePanel } from './panel/SidePanel';

export default function App() {
  // The whole domain state lives in this one object; everything below is derived from it.
  const [matrix, dispatch] = useReducer(matrixReducer, undefined, () => loadMatrix() ?? createSampleMatrix());
  useEffect(() => saveMatrix(matrix), [matrix]);

  // UI-only state (not part of the saved data).
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [draftSection, setDraftSection] = useState<SectionKey | null>(null);
  const [showHealth, setShowHealth] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  const statuses = useMemo(() => computeStatuses(matrix), [matrix]);
  const warnings = useMemo(() => healthWarnings(matrix), [matrix]);
  const selected = (selectedId && itemById(matrix, selectedId)) || null; // null if it was deleted

  const activeId = (hoverId && itemById(matrix, hoverId) ? hoverId : null) ?? selected?.id ?? null;
  const thread = useMemo(() => (activeId ? threadIds(matrix, activeId) : null), [matrix, activeId]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const onSelect = useCallback((id: string | null) => {
    setSelectedId(id);
    if (id) setDraftSection(null); // clicking empty space keeps a half-typed draft
  }, []);

  const onHover = useCallback((id: string | null, pointerType: string) => {
    if (pointerType === 'mouse') setHoverId(id); // hover preview is desktop-only
  }, []);

  const onAdd = (section: SectionKey) => {
    const count = matrix.items.filter((i) => i.section === section).length;
    if (count >= SECTIONS[section].max) return;
    setDraftSection(section);
    setSelectedId(null);
  };

  const closePanel = () => {
    setSelectedId(null);
    setDraftSection(null);
    setShowHealth(false);
  };

  const onExport = () => {
    const blob = new Blob([exportMatrixJson(matrix)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xmatrix-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (file: File) => {
    try {
      const next = parseMatrix(JSON.parse(await file.text()));
      dispatch({ type: 'replaceMatrix', matrix: next });
      closePanel();
      setNotice({ text: `Imported ${next.items.length} items and ${next.links.length} links.`, error: false });
    } catch (e) {
      setNotice({ text: `Import failed: ${e instanceof Error ? e.message : 'could not read file'}`, error: true });
    }
  };

  const onReset = () => {
    dispatch({ type: 'replaceMatrix', matrix: createSampleMatrix() });
    closePanel();
    setNotice({ text: 'Sample data restored.', error: false });
  };

  return (
    <div className="app">
      <Toolbar
        warningCount={warnings.length}
        onExport={onExport}
        onImport={onImport}
        onReset={onReset}
        onToggleHealth={() => setShowHealth((v) => !v)}
      />
      {notice && <div className={notice.error ? 'notice error' : 'notice'}>{notice.text}</div>}
      <main className="main">
        <XMatrix
          matrix={matrix}
          statuses={statuses}
          selectedId={selected?.id ?? null}
          thread={thread}
          onSelect={onSelect}
          onHover={onHover}
          onCycle={(x, y) => dispatch({ type: 'cycleLink', x, y })}
          onAdd={onAdd}
        />
        <SidePanel
          matrix={matrix}
          statuses={statuses}
          selected={selected}
          draftSection={draftSection}
          warnings={warnings}
          open={!!selected || !!draftSection || showHealth}
          dispatch={dispatch}
          onSelect={onSelect}
          onCloseDraft={() => setDraftSection(null)}
          onClose={closePanel}
        />
      </main>
    </div>
  );
}
