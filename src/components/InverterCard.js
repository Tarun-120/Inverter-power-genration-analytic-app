import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { width, normalize, isSmallDevice } from "../utils/responsive";
import { Ionicons } from "@expo/vector-icons";
import { getData } from "../api/apis";

export default function InverterCard({ inverter, onPress }) {
    const {
        id,
        name,
        model,
        inverter_capacity,
        manufacturer,
        city,
        state,
        efficiency_factor,
        serial_number,
    } = inverter;

    const [gridConnected, setGridConnected] = useState(null);

    useEffect(() => {
        const fetchGridStatus = async () => {
            try {
                const response = await getData(`/inverter/inverters/${id}/grid_status/`);
                setGridConnected(response.grid_connected);
            } catch (error) {
                console.error(`Error fetching grid status for inverter ${id}:`, error);
            }
        };

        if (id) {
            fetchGridStatus();
            // Optional: Set up interval for live updates
            const interval = setInterval(fetchGridStatus, 30000); // Update every 30 seconds
            return () => clearInterval(interval);
        }
    }, [id]);

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            className="bg-white rounded-2xl p-4 mb-3 shadow-sm border border-gray-100 mx-4"
        >
            <View className="flex-row justify-between items-start mb-3">
                <View className="flex-1 mr-2">
                    <Text className="text-base font-bold text-gray-800" numberOfLines={1}>
                        {name || "Unnamed Inverter"}
                    </Text>
                    <Text className="text-[10px] text-gray-500 font-medium">
                        {model || "Unknown Model"} • {serial_number}
                    </Text>
                </View>
                <View className="flex-row items-center">
                    <View className={`${gridConnected === null ? "bg-gray-100" : gridConnected ? "bg-green-100" : "bg-red-100"} px-2 py-1 rounded-full`}>
                        <Text className={`${gridConnected === null ? "text-gray-600" : gridConnected ? "text-green-700" : "text-red-700"} text-[10px] font-bold uppercase`}>
                            {gridConnected === null ? "..." : gridConnected ? "ON" : "OFF"}
                        </Text>
                    </View>
                </View>
            </View>

            <View className="flex-row items-center mb-3">
                <View className="bg-blue-50 w-8 h-8 rounded-full items-center justify-center mr-3">
                    <Ionicons name="business" size={16} color="#3B82F6" />
                </View>
                <View>
                    <Text className="text-xs text-gray-500">Manufacturer</Text>
                    <Text className="text-sm font-semibold text-gray-700">
                        {manufacturer?.company_name || "N/A"}
                    </Text>
                </View>
            </View>

            <View className="h-[1px] bg-gray-100 mb-3" />

            <View className="flex-row justify-between items-center">
                <View className="flex-row items-center">
                    <Ionicons name="location-outline" size={14} color="#6B7280" />
                    <Text className="text-xs text-gray-500 ml-1">
                        {city && state ? `${city}, ${state}` : "Location N/A"}
                    </Text>
                </View>

                {efficiency_factor && (
                    <View className="flex-row items-center">
                        <Ionicons name="flash-outline" size={14} color="#F59E0B" />
                        <Text className="text-xs text-gray-500 ml-1">
                            Eff: {(parseFloat(efficiency_factor) * 100).toFixed(0)}%
                        </Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );
}
