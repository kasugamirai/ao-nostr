import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './DocumentsPage.css';

interface Document {
  id: string;
  name: string;
  lastModified: number;
  created: number;
}

const DocumentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [newDocName, setNewDocName] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = () => {
    const stored = localStorage.getItem('crdt-documents');
    if (stored) {
      setDocuments(JSON.parse(stored));
    }
  };

  const saveDocuments = (docs: Document[]) => {
    localStorage.setItem('crdt-documents', JSON.stringify(docs));
    setDocuments(docs);
  };

  const createDocument = () => {
    if (!newDocName.trim()) return;

    const newDoc: Document = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: newDocName.trim(),
      created: Date.now(),
      lastModified: Date.now()
    };

    const updated = [...documents, newDoc];
    saveDocuments(updated);
    setNewDocName('');
    setShowCreateModal(false);
    
    // Navigate to the new document
    navigate(`/editor/${newDoc.id}`);
  };

  const deleteDocument = (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    const updated = documents.filter(doc => doc.id !== id);
    saveDocuments(updated);
  };

  const openDocument = (id: string) => {
    navigate(`/editor/${id}`);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="documents-page">
      <div className="documents-header">
        <h1>📝 My Documents</h1>
        <div className="header-actions">
          <button 
            className="settings-btn"
            onClick={() => navigate('/settings')}
          >
            ⚙️ Settings
          </button>
          <button 
            className="create-btn"
            onClick={() => setShowCreateModal(true)}
          >
            + New Document
          </button>
        </div>
      </div>

      <div className="documents-grid">
        {documents.length === 0 ? (
          <div className="empty-state">
            <p>No documents yet. Create your first collaborative document!</p>
          </div>
        ) : (
          documents.map(doc => (
            <div key={doc.id} className="document-card">
              <div 
                className="document-content"
                onClick={() => openDocument(doc.id)}
              >
                <h3>{doc.name}</h3>
                <p className="document-meta">
                  <span>Created: {formatDate(doc.created)}</span>
                  <span>Modified: {formatDate(doc.lastModified)}</span>
                </p>
              </div>
              <div className="document-actions">
                <button 
                  className="delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteDocument(doc.id);
                  }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>Create New Document</h2>
            <input
              type="text"
              placeholder="Document name"
              value={newDocName}
              onChange={(e) => setNewDocName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && createDocument()}
              autoFocus
            />
            <div className="modal-actions">
              <button onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button 
                className="primary"
                onClick={createDocument}
                disabled={!newDocName.trim()}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentsPage;

