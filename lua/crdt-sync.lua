--[[
  AO CRDT Synchronization Process
  
  This process handles CRDT (Conflict-free Replicated Data Type) synchronization
  using Yjs updates. It stores document updates and serves them to collaborative
  editing clients.
  
  Actions:
  - CRDT-Update: Store a CRDT update for a document
  - CRDT-Fetch: Fetch all updates for a document since a timestamp
  - CRDT-Awareness: Update user awareness (cursor position, selection, etc.)
  - CRDT-Get-Info: Get information about stored documents
]]

-- Initialize storage
Documents = Documents or {}
Awareness = Awareness or {}

--[[
  Store CRDT update for a document
  
  Expected message tags:
  - Action: "CRDT-Update"
  - Document-Id: unique document identifier
  
  Data: Base64 encoded Yjs update
]]
Handlers.add(
  "CRDT-Update",
  Handlers.utils.hasMatchingTag("Action", "CRDT-Update"),
  function(msg)
    local documentId = msg.Tags["Document-Id"]
    if not documentId then
      Send({
        Target = msg.From,
        Action = "Error",
        Data = "Document-Id is required"
      })
      return
    end
    
    -- Initialize document storage if not exists
    if not Documents[documentId] then
      Documents[documentId] = {
        updates = {},
        created = msg.Timestamp,
        lastUpdate = msg.Timestamp
      }
    end
    
    -- Store the update
    table.insert(Documents[documentId].updates, {
      data = msg.Data,
      timestamp = msg.Timestamp,
      from = msg.From
    })
    
    Documents[documentId].lastUpdate = msg.Timestamp
    
    print("Stored CRDT update for document: " .. documentId)
    
    -- Send confirmation
    Send({
      Target = msg.From,
      Action = "CRDT-Update-Confirm",
      ["Document-Id"] = documentId,
      Timestamp = tostring(msg.Timestamp)
    })
    
    -- Broadcast to other participants (if any are subscribed)
    if Documents[documentId].subscribers then
      for _, subscriber in ipairs(Documents[documentId].subscribers) do
        if subscriber ~= msg.From then
          Send({
            Target = subscriber,
            Action = "CRDT-Update-Response",
            ["Document-Id"] = documentId,
            Data = msg.Data,
            Timestamp = tostring(msg.Timestamp)
          })
        end
      end
    end
  end
)

--[[
  Fetch CRDT updates for a document
  
  Expected message tags:
  - Action: "CRDT-Fetch"
  - Document-Id: unique document identifier
  - Since: timestamp (optional, fetch updates after this time)
]]
Handlers.add(
  "CRDT-Fetch",
  Handlers.utils.hasMatchingTag("Action", "CRDT-Fetch"),
  function(msg)
    local documentId = msg.Tags["Document-Id"]
    if not documentId then
      Send({
        Target = msg.From,
        Action = "Error",
        Data = "Document-Id is required"
      })
      return
    end
    
    local since = tonumber(msg.Tags["Since"]) or 0
    
    -- Subscribe user to document updates
    if not Documents[documentId] then
      Documents[documentId] = {
        updates = {},
        created = msg.Timestamp,
        lastUpdate = msg.Timestamp,
        subscribers = {}
      }
    end
    
    if not Documents[documentId].subscribers then
      Documents[documentId].subscribers = {}
    end
    
    -- Add subscriber if not already present
    local isSubscribed = false
    for _, subscriber in ipairs(Documents[documentId].subscribers) do
      if subscriber == msg.From then
        isSubscribed = true
        break
      end
    end
    
    if not isSubscribed then
      table.insert(Documents[documentId].subscribers, msg.From)
    end
    
    -- Send all updates since the requested timestamp
    local updates = Documents[documentId].updates or {}
    for _, update in ipairs(updates) do
      if update.timestamp > since then
        Send({
          Target = msg.From,
          Action = "CRDT-Update-Response",
          ["Document-Id"] = documentId,
          Data = update.data,
          Timestamp = tostring(update.timestamp)
        })
      end
    end
    
    -- Send sync complete message
    Send({
      Target = msg.From,
      Action = "CRDT-Sync-Complete",
      ["Document-Id"] = documentId,
      ["Update-Count"] = tostring(#updates)
    })
    
    print("Fetched " .. #updates .. " updates for document: " .. documentId)
  end
)

--[[
  Update user awareness (cursor, selection, etc.)
  
  Expected message tags:
  - Action: "CRDT-Awareness"
  - Document-Id: unique document identifier
  
  Data: Base64 encoded awareness update
]]
Handlers.add(
  "CRDT-Awareness",
  Handlers.utils.hasMatchingTag("Action", "CRDT-Awareness"),
  function(msg)
    local documentId = msg.Tags["Document-Id"]
    if not documentId then
      Send({
        Target = msg.From,
        Action = "Error",
        Data = "Document-Id is required"
      })
      return
    end
    
    -- Initialize awareness storage if not exists
    if not Awareness[documentId] then
      Awareness[documentId] = {}
    end
    
    -- Store awareness state
    Awareness[documentId][msg.From] = {
      data = msg.Data,
      timestamp = msg.Timestamp
    }
    
    -- Broadcast awareness to other subscribers
    if Documents[documentId] and Documents[documentId].subscribers then
      for _, subscriber in ipairs(Documents[documentId].subscribers) do
        if subscriber ~= msg.From then
          Send({
            Target = subscriber,
            Action = "CRDT-Awareness-Response",
            ["Document-Id"] = documentId,
            Data = msg.Data,
            From = msg.From
          })
        end
      end
    end
  end
)

--[[
  Get information about stored documents
  
  Expected message tags:
  - Action: "CRDT-Get-Info"
  - Document-Id: unique document identifier (optional)
]]
Handlers.add(
  "CRDT-Get-Info",
  Handlers.utils.hasMatchingTag("Action", "CRDT-Get-Info"),
  function(msg)
    local documentId = msg.Tags["Document-Id"]
    
    if documentId then
      -- Get info for specific document
      local doc = Documents[documentId]
      if doc then
        Send({
          Target = msg.From,
          Action = "CRDT-Info-Response",
          ["Document-Id"] = documentId,
          Data = json.encode({
            updateCount = #(doc.updates or {}),
            created = doc.created,
            lastUpdate = doc.lastUpdate,
            subscribers = #(doc.subscribers or {})
          })
        })
      else
        Send({
          Target = msg.From,
          Action = "Error",
          Data = "Document not found"
        })
      end
    else
      -- Get info for all documents
      local docList = {}
      for id, doc in pairs(Documents) do
        table.insert(docList, {
          id = id,
          updateCount = #(doc.updates or {}),
          created = doc.created,
          lastUpdate = doc.lastUpdate,
          subscribers = #(doc.subscribers or {})
        })
      end
      
      Send({
        Target = msg.From,
        Action = "CRDT-Info-Response",
        Data = json.encode({
          documents = docList,
          totalDocuments = #docList
        })
      })
    end
  end
)

--[[
  Unsubscribe from document updates
  
  Expected message tags:
  - Action: "CRDT-Unsubscribe"
  - Document-Id: unique document identifier
]]
Handlers.add(
  "CRDT-Unsubscribe",
  Handlers.utils.hasMatchingTag("Action", "CRDT-Unsubscribe"),
  function(msg)
    local documentId = msg.Tags["Document-Id"]
    if not documentId then
      return
    end
    
    if Documents[documentId] and Documents[documentId].subscribers then
      for i, subscriber in ipairs(Documents[documentId].subscribers) do
        if subscriber == msg.From then
          table.remove(Documents[documentId].subscribers, i)
          break
        end
      end
    end
    
    Send({
      Target = msg.From,
      Action = "CRDT-Unsubscribe-Confirm",
      ["Document-Id"] = documentId
    })
  end
)

print("CRDT Synchronization Process Loaded Successfully!")
print("Available actions:")
print("- CRDT-Update: Store a CRDT update")
print("- CRDT-Fetch: Fetch updates since timestamp")
print("- CRDT-Awareness: Update user awareness")
print("- CRDT-Get-Info: Get document information")
print("- CRDT-Unsubscribe: Unsubscribe from updates")

