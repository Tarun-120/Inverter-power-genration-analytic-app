import AsyncStorage from '@react-native-async-storage/async-storage';
import queryClient from './queryClient';
import { QUERY_KEYS } from './QueryKeys';

class SocketService {
    constructor() {
        this.socket = null;
        this.listeners = new Map();
        this.statusListeners = new Set();
        this.isConnected = false;
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 10;
        this.reconnectDelay = 5000;
        this.url = process.env.EXPO_PUBLIC_WS_URL || "wss://lab.ornatesolar.com/ws/";
    }

    async connect() {
        if (this.socket || this.isConnected || this.isConnecting) return;

        this.isConnecting = true;
        console.log("WebSocket: Connecting to:", this.url);

        try {
            const token = await AsyncStorage.getItem('userToken');
            const wsUrl = token ? `${this.url}?token=${token}` : this.url;

            this.socket = new WebSocket(wsUrl);

            this.socket.onopen = () => {
                console.log("WebSocket Connected ✅");
                this.isConnected = true;
                this.isConnecting = false;
                this.reconnectAttempts = 0;
                this.notifyStatusChange(true);
            };

            this.socket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.broadcast(data);
                } catch (e) {
                    console.error("Error parsing WS message:", e);
                }
            };

            this.socket.onerror = (error) => {
                console.error("WebSocket Error ❌:", error.message || "Unknown error");
            };

            this.socket.onclose = (e) => {
                console.log(`WebSocket Disconnected ⚠️ (Code: ${e.code}, Reason: ${e.reason})`);
                this.isConnected = false;
                this.isConnecting = false;
                this.socket = null;
                this.notifyStatusChange(false);
                this.reconnect();
            };

        } catch (error) {
            console.error("Failed to start WebSocket:", error);
            this.isConnecting = false;
            this.reconnect();
        }
    }

    reconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`Socket Reconnecting in ${this.reconnectDelay}ms... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
            setTimeout(() => this.connect(), this.reconnectDelay);
        }
    }

    // Broadcast data to relevant subscribers
    broadcast(data) {
        // Assume data format: { type: 'inverter_update', inverter_id: 123, payload: { ... } }
        const { inverter_id, type } = data;

        // Notify global listeners for this type
        if (this.listeners.has(type)) {
            this.listeners.get(type).forEach(callback => callback(data));
        }

        // Notify specific inverter listeners
        const inverterKey = `inverter_${inverter_id}`;
        if (this.listeners.has(inverterKey)) {
            this.listeners.get(inverterKey).forEach(callback => callback(data));
        }

        // Update TanStack Query Cache
        if (inverter_id && type === 'inverter_update') {
            const currentData = queryClient.getQueryData(QUERY_KEYS.INVERTERS);
            if (currentData) {
                const results = currentData.results || currentData;
                const updatedResults = results.map(inv =>
                    inv.id === inverter_id ? { ...inv, ...data.payload } : inv
                );
                queryClient.setQueryData(QUERY_KEYS.INVERTERS, { ...currentData, results: updatedResults });
            }

            // Also update specific inverter details if open (prepended history)
            queryClient.setQueryData(QUERY_KEYS.INVERTER_DETAILS(inverter_id), (old) => {
                if (!old || !Array.isArray(old)) return old;
                // Prevent duplicates
                if (old.length > 0 && old[0].timestamp === data.payload.timestamp) return old;
                return [{ ...data.payload }, ...old].slice(0, 200);
            });

            // Update grid status cache
            if (data.payload.grid_connected !== undefined) {
                queryClient.setQueryData(QUERY_KEYS.GRID_STATUS(inverter_id), { grid_connected: data.payload.grid_connected });
            }

            // Also update USER_SUMMARY cache
            const summaryData = queryClient.getQueryData(QUERY_KEYS.USER_SUMMARY);
            if (summaryData && summaryData.inverters) {
                const updatedInverters = summaryData.inverters.map(inv =>
                    inv.id === inverter_id ? { ...inv, ...data.payload, energy_kwh: data.payload.energy_kwh ?? inv.energy_kwh } : inv
                );
                queryClient.setQueryData(QUERY_KEYS.USER_SUMMARY, { ...summaryData, inverters: updatedInverters });
            }
        }
    }

    subscribe(key, callback) {
        if (!this.listeners.has(key)) {
            this.listeners.set(key, new Set());
        }
        this.listeners.get(key).add(callback);

        // Auto-connect if not already
        if (!this.isConnected) this.connect();

        return () => {
            const set = this.listeners.get(key);
            if (set) {
                set.delete(callback);
                if (set.size === 0) this.listeners.delete(key);
            }
        };
    }

    onStatusChange(callback) {
        this.statusListeners.add(callback);
        callback(this.isConnected);
        return () => this.statusListeners.delete(callback);
    }

    notifyStatusChange(status) {
        this.statusListeners.forEach(cb => cb(status));
    }

    disconnect() {
        if (this.socket) {
            this.socket.close();
        }
    }
}

const socketInstance = new SocketService();
export default socketInstance;
