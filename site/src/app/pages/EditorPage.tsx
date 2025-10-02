import React, { useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import { QuillBinding } from 'y-quill';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import './EditorPage.css';
import { YjsAOProvider } from '../util/YjsAOProvider';
import { isLoggedIn, connectWallet } from '../util/util';

interface EditorPageProps {
  documentId?: string;
}

const EditorPage: React.FC<EditorPageProps> = ({ documentId = 'default-doc' }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<Quill | null>(null);
  const ydocRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<YjsAOProvider | null>(null);
  const bindingRef = useRef<QuillBinding | null>(null);
  const [connected, setConnected] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [users, setUsers] = useState<string[]>([]);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [showWalletPrompt, setShowWalletPrompt] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [processId, setProcessId] = useState<string>('');

  useEffect(() => {
    // Check wallet connection status
    checkWalletConnection();
    
    // Load process ID from localStorage
    const storedProcessId = localStorage.getItem('ao-crdt-process');
    if (storedProcessId) {
      setProcessId(storedProcessId);
    } else {
      console.warn('⚠️ No AO Process ID configured. Please configure it in Settings.');
    }
  }, []);

  const checkWalletConnection = async () => {
    const address = await isLoggedIn();
    if (address) {
      setWalletAddress(address);
      setShowWalletPrompt(false);
      console.log('✅ Wallet connected:', address);
    } else {
      setShowWalletPrompt(true);
      console.log('⚠️ No wallet connected');
    }
  };

  const handleConnectWallet = async () => {
    const success = await connectWallet();
    if (success) {
      await checkWalletConnection();
    }
  };

  useEffect(() => {
    if (!editorRef.current || !walletAddress) return;

    // Initialize Yjs document
    const ydoc = new Y.Doc();
    ydocRef.current = ydoc;
    const ytext = ydoc.getText('quill');

    // Initialize Quill
    const quill = new Quill(editorRef.current, {
      modules: {
        toolbar: [
          [{ header: [1, 2, 3, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['blockquote', 'code-block'],
          [{ color: [] }, { background: [] }],
          ['link', 'image'],
          ['clean']
        ],
        history: {
          userOnly: true
        }
      },
      placeholder: 'Start collaborative editing...',
      theme: 'snow'
    });
    quillRef.current = quill;

    // Bind Yjs to Quill
    const binding = new QuillBinding(ytext, quill);
    bindingRef.current = binding;

    // Initialize AO Provider
    const provider = new YjsAOProvider(documentId, ydoc);
    providerRef.current = provider;

    // Setup provider event listeners
    provider.on('status', (event: { status: string }) => {
      setConnected(event.status === 'connected');
    });

    provider.on('sync', (event: { synced: boolean }) => {
      setSyncing(!event.synced);
    });

    provider.on('peers', (event: { peers: string[] }) => {
      setUsers(event.peers);
    });

    provider.on('error', (event: { message: string; error?: any }) => {
      console.error('Provider error:', event);
      setErrorMessage(event.message);
      setTimeout(() => setErrorMessage(''), 5000); // Clear after 5 seconds
    });

    // Connect to AO
    provider.connect();

    // Cleanup
    return () => {
      binding.destroy();
      provider.disconnect();
      quill.disable();
      ydoc.destroy();
    };
  }, [documentId, walletAddress]);

  return (
    <div className="editor-page">
      <div className="editor-header">
        <h1>Collaborative Editor - {documentId}</h1>
        <div className="editor-status">
          {walletAddress && (
            <>
              <span className="wallet-address" title={walletAddress}>
                🔑 {walletAddress.substring(0, 6)}...{walletAddress.substring(walletAddress.length - 4)}
              </span>
              <span className={`status-indicator ${connected ? 'connected' : 'disconnected'}`}>
                {connected ? '● Connected to AO' : '○ Disconnected'}
              </span>
              {syncing && <span className="sync-indicator">⟳ Syncing...</span>}
              <span className="users-count">
                👥 {users.length} user{users.length !== 1 ? 's' : ''} online
              </span>
            </>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="error-banner">
          ⚠️ {errorMessage}
        </div>
      )}

      {!processId && walletAddress && (
        <div className="warning-banner">
          ⚠️ No AO Process ID configured. Please go to Settings to configure your process.
        </div>
      )}
      
      {showWalletPrompt && (
        <div className="wallet-prompt">
          <div className="wallet-prompt-content">
            <h2>🔐 Connect Your Wallet</h2>
            <p>You need to connect your Arweave wallet to use the collaborative editor.</p>
            <button className="connect-wallet-btn" onClick={handleConnectWallet}>
              Connect ArConnect Wallet
            </button>
            <p className="wallet-hint">
              Don't have ArConnect? <a href="https://www.arconnect.io/" target="_blank" rel="noopener noreferrer">Install it here</a>
            </p>
          </div>
        </div>
      )}

      <div className="editor-container">
        <div ref={editorRef} className="editor" />
      </div>
    </div>
  );
};

export default EditorPage;

