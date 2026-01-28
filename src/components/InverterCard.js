import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function InverterCard({ inverter, onPress }) {
    const {
        name,
        model,
        inverter_capacity,
        manufacturer,
        city,
        state,
        efficiency_factor,
        serial_number,
    } = inverter;

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            className="bg-white rounded-2xl p-4 mb-4 shadow-sm border border-gray-100 mx-4"
        >
            <View className="flex-row justify-between items-start mb-3">
                <View className="flex-1 mr-2">
                    <Text className="text-lg font-bold text-gray-800" numberOfLines={1}>
                        {name || "Unnamed Inverter"}
                    </Text>
                    <Text className="text-xs text-gray-500 font-medium">
                        {model || "Unknown Model"} • {serial_number}
                    </Text>
                </View>
                <View className="bg-green-100 px-2 py-1 rounded-full">
                    <Text className="text-green-700 text-xs font-bold">
                        {inverter_capacity} kW
                    </Text>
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
