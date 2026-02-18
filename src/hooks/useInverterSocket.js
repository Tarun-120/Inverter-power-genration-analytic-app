import { useState, useEffect } from 'react';
import socketService from '../api/SocketService';

/**
 * Hook to listen for real-time updates for a specific inverter.
 * @param {number|string} inverterId - The ID of the inverter to watch.
 * @returns {object|null} The latest reading from the socket.
 */
export const useInverterSocket = (inverterId) => {
    const [latestData, setLatestData] = useState(null);

    useEffect(() => {
        if (!inverterId) return;

        const unsubscribe = socketService.subscribe(`inverter_${inverterId}`, (data) => {
            // Assume the payload is the actual reading record
            setLatestData(data.payload || data);
        });

        return unsubscribe;
    }, [inverterId]);

    return latestData;
};

/**
 * Hook to monitor WebSocket connection status.
 */
export const useSocketStatus = () => {
    const [isConnected, setIsConnected] = useState(socketService.isConnected);

    useEffect(() => {
        return socketService.onStatusChange(setIsConnected);
    }, []);

    return isConnected;
};
