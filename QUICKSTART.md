# 🚀 Quick Start Guide

## Getting Started in 5 Minutes

### Step 1: Start the Frontend

```bash
cd site
npm install --legacy-peer-deps
npm start
```

The app will open at `http://localhost:3000`

### Step 2: Deploy AO Process

Open a new terminal:

```bash
# Install AOS globally
npm install -g https://get_ao.arweave.dev

# Start a new AO process
aos crdt-editor --module=GYrbbe0VbHim_7Hi6zrOpHQXrSQz07XNtwCnfbFo2I0

# In the AOS terminal, load the CRDT handler
.load ../lua/crdt-sync.lua
```

### Step 3: Configure Process ID

1. Copy the Process ID from your AOS terminal
2. In the web app, click "⚙️ Settings"
3. Paste your Process ID
4. Click "Save Settings"

### Step 4: Create Your First Document

1. Click "← Back" to return to documents page
2. Click "+ New Document"
3. Enter a document name
4. Start editing!

## 🎉 You're Ready!

You now have a fully functional collaborative editor powered by CRDT and AO!

### Next Steps

- Share the document URL with collaborators
- Try editing simultaneously from multiple browsers
- Explore the AO process actions in the README

## 📚 Key Concepts

### What is CRDT?

CRDT (Conflict-free Replicated Data Type) ensures that when multiple users edit simultaneously, all changes merge automatically without conflicts.

### How Does It Work?

1. **Local Editing**: Changes are applied instantly in your browser
2. **Yjs CRDT**: Changes are encoded as CRDT updates
3. **AO Sync**: Updates are sent to the AO process
4. **Broadcast**: AO distributes updates to all connected users
5. **Automatic Merge**: Yjs merges all updates conflict-free

### Architecture

```
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│   User A     │      │   User B     │      │   User C     │
│  (Browser)   │      │  (Browser)   │      │  (Browser)   │
└──────┬───────┘      └──────┬───────┘      └──────�┬───────┘
       │                     │                     │
       │   Yjs Updates       │   Yjs Updates       │
       │                     │                     │
       └─────────────────────┼─────────────────────┘
                             │
                      ┌──────▼───────┐
                      │  AO Process  │
                      │ (crdt-sync)  │
                      └──────────────┘
                             │
                      ┌──────▼───────┐
                      │   Arweave    │
                      │  (Storage)   │
                      └──────────────┘
```

## 🐛 Troubleshooting

### "Cannot connect to AO"

- Make sure your AO process is running
- Check that the Process ID is correct in Settings
- Ensure you have loaded the `crdt-sync.lua` handler

### "Updates not syncing"

- Verify your wallet is connected (ArConnect or similar)
- Check the browser console for errors
- Try refreshing the page

### "Process not found"

- Start your AO process: `aos crdt-editor`
- Load the handler: `.load ../lua/crdt-sync.lua`
- Copy the new Process ID to Settings

## 💡 Tips

- **Offline Editing**: Changes are stored locally and sync when reconnected
- **Multiple Documents**: Each document has a unique ID for isolation
- **Rich Formatting**: Use the toolbar for bold, italic, lists, and more
- **Keyboard Shortcuts**: Standard editor shortcuts work (Ctrl+B, Ctrl+I, etc.)

## 🔗 Learn More

- [Full Documentation](README.md)
- [Yjs Documentation](https://docs.yjs.dev/)
- [AO Documentation](https://ao.arweave.dev/)

