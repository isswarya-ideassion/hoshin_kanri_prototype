import { useRef, useState } from 'react';
import { ConfirmDialog } from '../panel/ConfirmDialog';

interface Props {
  warningCount: number;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
  onToggleHealth: () => void;
}

export function Toolbar({ warningCount, onExport, onImport, onReset, onToggleHealth }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <header className="toolbar">
      <h1>Hoshin Kanri X-Matrix</h1>
      <span className="muted hide-narrow">Prototype · data is saved in this browser</span>
      <div className="spacer" />
      <button className="show-narrow" onClick={onToggleHealth}>
        Health{warningCount > 0 ? ` (${warningCount})` : ''}
      </button>
      <button onClick={onExport}>Export JSON</button>
      <button onClick={() => fileRef.current?.click()}>Import JSON</button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImport(file);
          e.target.value = ''; // allow re-importing the same file
        }}
      />
      <button onClick={() => setConfirmReset(true)}>Reset to sample data</button>
      {confirmReset && (
        <ConfirmDialog
          title="Reset to sample data?"
          confirmLabel="Reset"
          danger
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            setConfirmReset(false);
            onReset();
          }}
        >
          <p>All your changes will be replaced with the original sample data. Export first if you want to keep them.</p>
        </ConfirmDialog>
      )}
    </header>
  );
}
