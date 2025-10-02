import React from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import './App.css';
import DocumentsPage from './pages/DocumentsPage';
import EditorPage from './pages/EditorPage';
import SettingsPage from './pages/SettingsPage';
import NotFoundPage from './pages/NotFoundPage';

class App extends React.Component<{}, {}> {
  constructor(props = {}) {
    super(props);
  }

  componentDidMount() {
    console.log('CRDT Collaborative Editor initialized');
  }

  render() {
    return (
      <HashRouter>
        <Routes>
          <Route index element={<DocumentsPage />} />
          <Route path='/editor/:documentId' element={<EditorPageWrapper />} />
          <Route path='/settings' element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </HashRouter>
    );
  }
}

// Wrapper component to handle route params
const EditorPageWrapper: React.FC = () => {
  const pathMatch = window.location.hash.match(/\/editor\/([^/?]+)/);
  const documentId = pathMatch ? pathMatch[1] : 'default-doc';
  
  return <EditorPage documentId={documentId} />;
};

export default App;
