# 🔧 故障排查指南 (Troubleshooting Guide)

## 常见问题和解决方案

### 1. 钱包连接问题

#### 问题: "No wallet connected" 或无法连接钱包

**解决方案:**

1. **安装 ArConnect**
   - 访问 [ArConnect.io](https://www.arconnect.io/)
   - 安装浏览器扩展
   - 创建或导入钱包

2. **检查权限**
   ```javascript
   // 在浏览器控制台检查
   window.arweaveWallet
   ```
   如果返回 `undefined`，说明扩展未安装或未启用

3. **刷新页面**
   - 安装扩展后刷新页面
   - 点击"Connect ArConnect Wallet"按钮

4. **授予权限**
   - ArConnect 会弹出权限请求
   - 必须授予以下权限:
     - `ACCESS_ADDRESS` - 读取钱包地址
     - `SIGN_TRANSACTION` - 签名交易

---

### 2. 无法同步问题

#### 问题: 文档更改没有同步到AO

**检查清单:**

✅ **1. 钱包已连接**
```
顶部应该显示: 🔑 xxxxx...xxxx
```

✅ **2. AO Process ID 已配置**
- 进入 Settings (⚙️)
- 确认 Process ID 已填写
- Process ID 格式: 43个字符的字母数字字符串

✅ **3. AO 进程正在运行**
```bash
# 启动AO进程
aos crdt-editor --module=GYrbbe0VbHim_7Hi6zrOpHQXrSQz07XNtwCnfbFo2I0

# 加载处理器
.load ../lua/crdt-sync.lua
```

✅ **4. 查看浏览器控制台**
- 按 F12 打开开发者工具
- 查看 Console 标签
- 寻找以下日志:
  - `✅ Wallet connected:` - 钱包已连接
  - `🔌 Connecting to AO CRDT provider...` - 正在连接
  - `📤 Sending update to AO process...` - 发送更新
  - `📥 Fetching updates from AO process...` - 获取更新

**常见错误日志:**

```
❌ No wallet available for sending updates
→ 解决: 连接钱包

⚠️ No AO Process ID configured
→ 解决: 在 Settings 中配置 Process ID

❌ Failed to send update
→ 解决: 检查 AO 进程是否运行
```

---

### 3. AO 进程配置

#### 问题: Process ID 不正确或进程未响应

**步骤 1: 启动正确的 AO 进程**
```bash
# 使用带有 sqlite3 支持的模块
aos crdt-editor --module=GYrbbe0VbHim_7Hi6zrOpHQXrSQz07XNtwCnfbFo2I0
```

**步骤 2: 加载 CRDT 处理器**
```bash
.load ../lua/crdt-sync.lua
```

你应该看到:
```
CRDT Synchronization Process Loaded Successfully!
Available actions:
- CRDT-Update: Store a CRDT update
- CRDT-Fetch: Fetch updates since timestamp
...
```

**步骤 3: 复制 Process ID**
- AOS 启动时会显示 Process ID
- 或在 AOS 中运行: `ao.id`
- 复制并粘贴到 Settings 页面

**步骤 4: 测试进程**
```lua
-- 在 AOS 中测试
Send({
  Target = ao.id,
  Action = "CRDT-Get-Info"
})
```

---

### 4. 同步延迟

#### 问题: 更改需要很长时间才能同步

**原因:**
- 使用轮询机制，默认每 2 秒同步一次
- AO 消息处理需要时间

**优化方案:**

1. **查看实时日志**
   - 打开浏览器控制台
   - 观察同步状态

2. **多用户测试**
   - 在两个浏览器窗口打开同一文档
   - 观察同步延迟

3. **正常延迟: 2-5 秒**
   - 这是正常的，因为使用轮询
   - 未来版本将使用 WebSocket

---

### 5. 编辑器问题

#### 问题: 编辑器无法输入或格式化失效

**解决方案:**

1. **刷新页面**
   - 最简单的解决方案

2. **清除浏览器缓存**
   ```
   Chrome: Ctrl+Shift+Delete
   Firefox: Ctrl+Shift+Delete
   Safari: Cmd+Option+E
   ```

3. **检查 Quill 是否加载**
   ```javascript
   // 控制台检查
   document.querySelector('.ql-editor')
   ```

---

### 6. 文档管理问题

#### 问题: 文档丢失或无法打开

**说明:**
- 文档列表存储在浏览器的 localStorage 中
- 实际文档内容存储在 AO 上

**恢复方案:**

1. **查看 localStorage**
   ```javascript
   // 控制台
   JSON.parse(localStorage.getItem('crdt-documents'))
   ```

2. **手动恢复文档**
   - 如果知道 document ID，可以直接访问:
   - `#/editor/doc-xxxxx`

3. **从 AO 查询**
   ```lua
   -- 在 AOS 中
   Send({
     Target = ao.id,
     Action = "CRDT-Get-Info"
   })
   ```

---

### 7. 开发者调试工具

#### 启用详细日志

所有同步操作都会在控制台输出带有表情符号的日志:

- 🔌 连接相关
- 📤 发送更新
- 📥 接收更新
- ✅ 成功操作
- ❌ 错误操作
- ⚠️ 警告信息

#### 检查 Yjs 文档状态

```javascript
// 在控制台
const ydoc = window.ydocRef?.current;
if (ydoc) {
  console.log('Document content:', ydoc.getText('quill').toString());
}
```

#### 检查连接状态

```javascript
// 检查 Provider 状态
const provider = window.providerRef?.current;
if (provider) {
  console.log('Process ID:', provider.getProcessId());
}
```

---

### 8. 性能问题

#### 问题: 应用运行缓慢

**优化建议:**

1. **限制文档大小**
   - 建议: 每个文档 < 100KB
   - 大文档考虑拆分

2. **关闭不用的标签页**
   - 每个标签页都在同步

3. **检查轮询间隔**
   ```javascript
   // 默认 2000ms (2秒)
   // 可在 YjsAOProvider 配置中调整
   ```

---

### 9. 网络问题

#### 问题: "Failed to fetch" 或网络错误

**检查:**

1. **网络连接**
   - 确保有稳定的网络

2. **防火墙设置**
   - 允许访问 Arweave 网关
   - 允许访问 AO 节点

3. **CORS 问题**
   - 本地开发时可能遇到
   - 使用 `npm start` 正常启动

---

### 10. 联系支持

如果以上方法都无法解决问题:

1. **收集信息:**
   - 浏览器控制台截图
   - 错误日志
   - Process ID
   - 操作步骤

2. **检查日志:**
   ```bash
   # 在项目根目录
   npm start 2>&1 | tee app.log
   ```

3. **提供以下信息:**
   - 浏览器版本
   - ArConnect 版本
   - AO 进程 ID
   - 错误截图

---

## 快速检查命令

### 浏览器控制台
```javascript
// 1. 检查钱包
console.log('Wallet:', window.arweaveWallet ? '已连接' : '未连接');

// 2. 检查 Process ID
console.log('Process ID:', localStorage.getItem('ao-crdt-process'));

// 3. 检查文档列表
console.log('Documents:', localStorage.getItem('crdt-documents'));
```

### AOS 终端
```lua
-- 1. 检查进程 ID
ao.id

-- 2. 查看所有文档
Send({Target = ao.id, Action = "CRDT-Get-Info"})

-- 3. 查看特定文档
Send({
  Target = ao.id,
  Action = "CRDT-Get-Info",
  ["Document-Id"] = "your-doc-id"
})
```

---

## 最佳实践

1. ✅ **始终保持 AO 进程运行**
2. ✅ **定期备份重要文档**
3. ✅ **使用最新版本的 ArConnect**
4. ✅ **检查浏览器控制台的错误**
5. ✅ **不要在多个标签页编辑同一文档 (同一用户)**

---

## 已知限制

- ⏱️ 轮询延迟: 2-5秒
- 📦 建议文档大小: < 100KB
- 👥 推荐同时用户: < 10人
- 🔄 不支持离线编辑 (即将支持)

---

**需要更多帮助?** 查看:
- [README.md](README.md) - 完整文档
- [QUICKSTART.md](QUICKSTART.md) - 快速开始
- [AO 文档](https://ao.arweave.dev/)

