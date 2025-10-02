import * as Y from 'yjs';
import * as awarenessProtocol from 'y-protocols/awareness';
import { message, createDataItemSigner, result } from '@permaweb/aoconnect';
import { Awareness } from 'y-protocols/awareness';
import { isLoggedIn } from './util';

export interface YjsAOProviderConfig {
  processId?: string;
  pollingInterval?: number;
}

declare global {
  interface Window {
    arweaveWallet: any;
  }
}

type EventCallback = (event: any) => void;

export class YjsAOProvider {
  private doc: Y.Doc;
  private documentId: string;
  private awareness: Awareness;
  private processId: string;
  private connected: boolean = false;
  private synced: boolean = false;
  private pollingInterval: number;
  private pollTimer?: NodeJS.Timeout;
  private lastUpdateTime: number = 0;
  private eventHandlers: Map<string, EventCallback[]> = new Map();

  constructor(documentId: string, doc: Y.Doc, config: YjsAOProviderConfig = {}) {
    this.documentId = documentId;
    this.doc = doc;
    this.awareness = new Awareness(doc);
    
    // Use configured process ID or fallback to localStorage
    this.processId = config.processId || 
                     localStorage.getItem('ao-crdt-process') || 
                     'YOUR_AO_PROCESS_ID'; // Replace with actual process ID
    
    this.pollingInterval = config.pollingInterval || 2000; // Poll every 2 seconds

    // Listen to document updates
    this.doc.on('update', this.handleDocUpdate);
    this.awareness.on('change', this.handleAwarenessUpdate);
  }

  private emit(eventName: string, data: any) {
    const handlers = this.eventHandlers.get(eventName);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }

  public on(eventName: string, callback: EventCallback) {
    if (!this.eventHandlers.has(eventName)) {
      this.eventHandlers.set(eventName, []);
    }
    this.eventHandlers.get(eventName)!.push(callback);
  }

  public off(eventName: string, callback: EventCallback) {
    const handlers = this.eventHandlers.get(eventName);
    if (handlers) {
      const index = handlers.indexOf(callback);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  private handleDocUpdate = async (update: Uint8Array, origin: any) => {
    // Don't sync updates that came from the network
    if (origin === this) return;

    try {
      await this.sendUpdate(update);
    } catch (error) {
      console.error('Error sending update to AO:', error);
    }
  };

  private handleAwarenessUpdate = async () => {
    const awarenessUpdate = awarenessProtocol.encodeAwarenessUpdate(
      this.awareness,
      Array.from(this.awareness.getStates().keys())
    );
    
    try {
      await this.sendAwarenessUpdate(awarenessUpdate);
    } catch (error) {
      console.error('Error sending awareness update to AO:', error);
    }
  };

  private async sendUpdate(update: Uint8Array) {
    try {
      // Encode the update as base64 for transmission
      const updateBase64 = Buffer.from(update).toString('base64');
      
      const wallet = await this.getWallet();
      if (!wallet) {
        console.warn('⚠️ No wallet available for sending updates. Please connect your wallet.');
        this.emit('error', { message: 'Wallet not connected' });
        return;
      }

      console.log(`📤 Sending update to AO process ${this.processId}...`);

      const messageId = await message({
        process: this.processId,
        tags: [
          { name: 'Action', value: 'CRDT-Update' },
          { name: 'Document-Id', value: this.documentId },
        ],
        data: updateBase64,
        signer: createDataItemSigner(wallet),
      });

      console.log(`✅ Update sent to AO process. Message ID: ${messageId}`);
    } catch (error) {
      console.error('❌ Failed to send update:', error);
      this.emit('error', { message: 'Failed to send update', error });
    }
  }

  private async sendAwarenessUpdate(update: Uint8Array) {
    try {
      const updateBase64 = Buffer.from(update).toString('base64');
      
      const wallet = await this.getWallet();
      if (!wallet) return;

      await message({
        process: this.processId,
        tags: [
          { name: 'Action', value: 'CRDT-Awareness' },
          { name: 'Document-Id', value: this.documentId },
        ],
        data: updateBase64,
        signer: createDataItemSigner(wallet),
      });
    } catch (error) {
      console.error('Failed to send awareness update:', error);
    }
  }

  private async fetchUpdates() {
    try {
      const wallet = await this.getWallet();
      if (!wallet) {
        console.log('⏸️ Wallet not connected. Pausing sync...');
        this.synced = false;
        this.emit('sync', { synced: false });
        return;
      }

      console.log(`📥 Fetching updates from AO process ${this.processId}...`);

      const messageId = await message({
        process: this.processId,
        tags: [
          { name: 'Action', value: 'CRDT-Fetch' },
          { name: 'Document-Id', value: this.documentId },
          { name: 'Since', value: this.lastUpdateTime.toString() },
        ],
        signer: createDataItemSigner(wallet),
      });

      console.log(`⏳ Waiting for result... Message ID: ${messageId}`);

      const { Messages, Error: resultError } = await result({
        message: messageId,
        process: this.processId,
      });

      if (resultError) {
        console.error('❌ AO process returned error:', resultError);
        this.emit('error', { message: 'AO process error', error: resultError });
        return;
      }

      if (Messages && Messages.length > 0) {
        console.log(`📦 Received ${Messages.length} messages from AO`);
        for (const msg of Messages) {
          this.processMessage(msg);
        }
      } else {
        console.log('📭 No new updates');
      }

      if (!this.synced) {
        this.synced = true;
        this.emit('sync', { synced: true });
        console.log('✅ Initial sync complete');
      }
    } catch (error) {
      console.error('❌ Error fetching updates from AO:', error);
      this.synced = false;
      this.emit('sync', { synced: false });
      this.emit('error', { message: 'Failed to fetch updates', error });
    }
  }

  private async syncReadOnly() {
    // Implement read-only sync without wallet
    console.log('Read-only sync mode');
  }

  private processMessage(msg: any) {
    try {
      const action = msg.Tags?.find((t: any) => t.name === 'Action')?.value;
      
      if (action === 'CRDT-Update-Response' && msg.Data) {
        const updateBase64 = msg.Data;
        const update = Buffer.from(updateBase64, 'base64');
        
        // Apply update to document (use this provider as origin to prevent loop)
        Y.applyUpdate(this.doc, new Uint8Array(update), this);
        
        // Update timestamp
        const timestamp = msg.Tags?.find((t: any) => t.name === 'Timestamp')?.value;
        if (timestamp) {
          this.lastUpdateTime = Math.max(this.lastUpdateTime, parseInt(timestamp));
        }
      } else if (action === 'CRDT-Awareness-Response' && msg.Data) {
        const awarenessBase64 = msg.Data;
        const awarenessUpdate = Buffer.from(awarenessBase64, 'base64');
        
        awarenessProtocol.applyAwarenessUpdate(
          this.awareness,
          new Uint8Array(awarenessUpdate),
          this
        );
        
        // Update peer count
        const peers = Array.from(this.awareness.getStates().keys()).map(id => id.toString());
        this.emit('peers', { peers });
      }
    } catch (error) {
      console.error('Error processing message:', error);
    }
  }

  private async getWallet() {
    try {
      // Check if user is logged in using existing auth system
      const address = await isLoggedIn();
      if (!address) {
        console.log('No wallet connected. Please connect your wallet first.');
        return null;
      }
      
      // Return the wallet instance
      if (typeof window !== 'undefined' && window.arweaveWallet) {
        return window.arweaveWallet;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting wallet:', error);
      return null;
    }
  }

  public async connect() {
    try {
      console.log(`🔌 Connecting to AO CRDT provider...`);
      console.log(`   Process ID: ${this.processId}`);
      console.log(`   Document ID: ${this.documentId}`);
      console.log(`   Polling Interval: ${this.pollingInterval}ms`);

      this.connected = true;
      this.emit('status', { status: 'connected' });

      // Initial fetch
      await this.fetchUpdates();

      // Start polling for updates
      this.pollTimer = setInterval(() => {
        this.fetchUpdates();
      }, this.pollingInterval);

      console.log('✅ Connected to AO CRDT provider');
    } catch (error) {
      console.error('❌ Failed to connect:', error);
      this.connected = false;
      this.emit('status', { status: 'disconnected' });
      this.emit('error', { message: 'Connection failed', error });
    }
  }

  public disconnect() {
    this.connected = false;
    this.emit('status', { status: 'disconnected' });

    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }

    this.doc.off('update', this.handleDocUpdate);
    this.awareness.off('change', this.handleAwarenessUpdate);
  }

  public setProcessId(processId: string) {
    this.processId = processId;
    localStorage.setItem('ao-crdt-process', processId);
  }

  public getProcessId(): string {
    return this.processId;
  }
}

