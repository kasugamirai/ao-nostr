import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './SettingsPage.css';

const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const [processId, setProcessId] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('ao-crdt-process');
    if (stored) {
      setProcessId(stored);
    }
  }, []);

  const handleSave = () => {
    if (processId.trim()) {
      localStorage.setItem('ao-crdt-process', processId.trim());
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-container">
        <div className="settings-header">
          <button className="back-btn" onClick={() => navigate('/')}>
            ← Back
          </button>
          <h1>⚙️ Settings</h1>
        </div>

        <div className="settings-section">
          <h2>AO Configuration</h2>
          <p className="section-description">
            Configure your AO process ID for CRDT synchronization. You need to deploy
            the <code>crdt-sync.lua</code> process first.
          </p>

          <div className="form-group">
            <label htmlFor="processId">AO Process ID</label>
            <input
              id="processId"
              type="text"
              value={processId}
              onChange={(e) => setProcessId(e.target.value)}
              placeholder="Enter your AO process ID"
              className="process-input"
            />
          </div>

          <button 
            className={`save-btn ${saved ? 'saved' : ''}`}
            onClick={handleSave}
            disabled={!processId.trim()}
          >
            {saved ? '✓ Saved!' : 'Save Settings'}
          </button>
        </div>

        <div className="settings-section">
          <h2>How to Deploy AO Process</h2>
          <ol className="instructions">
            <li>
              <strong>Install AOS:</strong>
              <pre>npm install -g https://get_ao.arweave.dev</pre>
            </li>
            <li>
              <strong>Start AO Process:</strong>
              <pre>aos crdt-editor</pre>
            </li>
            <li>
              <strong>Load CRDT Handler:</strong>
              <pre>.load ../lua/crdt-sync.lua</pre>
            </li>
            <li>
              <strong>Copy Process ID:</strong>
              <p>The process ID will be displayed in the AOS terminal. Copy and paste it above.</p>
            </li>
          </ol>
        </div>

        <div className="settings-section">
          <h2>About</h2>
          <p>
            This is a collaborative editing platform powered by Yjs CRDT and AO.
            Multiple users can edit documents simultaneously with automatic conflict resolution.
          </p>
          <div className="tech-stack">
            <span className="tech-badge">Yjs</span>
            <span className="tech-badge">AO</span>
            <span className="tech-badge">Arweave</span>
            <span className="tech-badge">React</span>
            <span className="tech-badge">TypeScript</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;

