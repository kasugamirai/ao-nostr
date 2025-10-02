# 🚀 AO CRDT Collaborative Editor

A real-time collaborative editing platform powered by **Yjs CRDT** (Conflict-free Replicated Data Type) and **AO** (Arweave's decentralized compute layer).

## ✨ Features

- **Real-time Collaboration**: Multiple users can edit documents simultaneously
- **CRDT Technology**: Conflict-free synchronization using Yjs
- **Decentralized Storage**: Document state stored on AO processes
- **Rich Text Editing**: Full-featured editor with formatting options
- **User Awareness**: See other users' cursors and selections in real-time
- **Persistent Storage**: Documents are permanently stored on Arweave

## 🎯 What is CRDT?

CRDT (Conflict-free Replicated Data Type) ensures that when multiple users edit a document simultaneously, all changes can be merged automatically without conflicts. This technology powers collaborative tools like Google Docs, Notion, and Figma.

## 🏗️ Architecture

- **Frontend**: React + TypeScript + Yjs + Quill Editor
- **Backend**: AO Process (Lua) for CRDT synchronization
- **Storage**: Arweave for permanent document storage
- **Protocol**: Custom CRDT sync protocol over AO messaging

## 📦 Installation

### Frontend Setup

```bash
cd site
npm install --legacy-peer-deps
npm start
```

The application will start at `http://localhost:3000`

### AO Process Deployment

1. Install AOS (AO Scheduler):
```bash
npm install -g https://get_ao.arweave.dev
```

2. Start a new AO process:
```bash
aos crdt-editor
```

3. Load the CRDT sync handler:
```bash
.load ../lua/crdt-sync.lua
```

4. Copy your process ID and update it in the frontend:
   - Open the app and go to Settings
   - Paste your AO Process ID
   - Or set it in localStorage: `ao-crdt-process`

## 🎮 Usage

### Creating a Document

1. Open the application
2. Click "New Document"
3. Enter a document name
4. Start editing!

### Collaborative Editing

1. Share the document URL with collaborators
2. Multiple users can edit simultaneously
3. Changes sync in real-time through AO
4. See other users' cursors and selections

### AO Actions

The AO process supports the following actions:

#### CRDT-Update
Store a CRDT update for a document
```lua
Send({
  Target = PROCESS_ID,
  Action = "CRDT-Update",
  ["Document-Id"] = "doc-123",
  Data = BASE64_ENCODED_YIDS_UPDATE
})
```

#### CRDT-Fetch
Fetch all updates for a document since a timestamp
```lua
Send({
  Target = PROCESS_ID,
  Action = "CRDT-Fetch",
  ["Document-Id"] = "doc-123",
  Since = "1234567890"
})
```

#### CRDT-Awareness
Update user awareness (cursor position, selection)
```lua
Send({
  Target = PROCESS_ID,
  Action = "CRDT-Awareness",
  ["Document-Id"] = "doc-123",
  Data = BASE64_ENCODED_AWARENESS_UPDATE
})
```

#### CRDT-Get-Info
Get information about stored documents
```lua
Send({
  Target = PROCESS_ID,
  Action = "CRDT-Get-Info",
  ["Document-Id"] = "doc-123"  -- optional
})
```

## 🛠️ Technology Stack

- **Frontend**: React, TypeScript, Yjs, Quill
- **Backend**: AO (Lua), Arweave
- **CRDT**: Yjs (Y.Doc, Y.Text)
- **Communication**: AO messaging protocol
- **Storage**: Arweave permanent storage

## 🔗 Resources

- [Quick Start Guide](QUICKSTART.md) - 5分钟快速开始
- [Troubleshooting Guide](TROUBLESHOOTING.md) - 故障排查指南
- [Yjs Documentation](https://docs.yjs.dev/)
- [AO Documentation](https://ao.arweave.dev/)
- [Arweave](https://www.arweave.org/)
- [ArConnect Wallet](https://www.arconnect.io/)

## ⚠️ 常见问题

### 钱包问题
如果看到"No wallet connected"错误:
1. 安装 [ArConnect](https://www.arconnect.io/) 扩展
2. 刷新页面
3. 点击"Connect ArConnect Wallet"
4. 授予权限

### 同步问题
如果文档无法同步:
1. 确认钱包已连接 (顶部显示 🔑 地址)
2. 确认 AO Process ID 已配置 (Settings 页面)
3. 确认 AO 进程正在运行
4. 查看浏览器控制台日志

详细故障排查请查看 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)

## 📝 License

See LICENSE file for details.

