import React, { useState, useEffect, useCallback } from "react";
import {
    View,
    Text,
    FlatList,
    ActivityIndicator,
    RefreshControl,
    TouchableOpacity,
    StatusBar,
    ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { width, normalize, isSmallDevice } from "../utils/responsive";
import { getData } from "../api/apis";
import SummaryStatCard from "../components/SummaryStatCard";
import InverterSummaryItem from "../components/InverterSummaryItem";

export default function PowerSummary({ navigation }) {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [summaryData, setSummaryData] = useState(null);
    const [error, setError] = useState(null);

    const fetchSummaryData = useCallback(async () => {
        try {
            if (!refreshing) setLoading(true);
            setError(null);
            const data = await getData("/inverter/power-generation/user-summary/");
            setSummaryData(data);
        } catch (err) {
            console.error("Error fetching summary data:", err);
            setError("Failed to load summary data. Please try again.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [refreshing]);

    useEffect(() => {
        fetchSummaryData();
    }, [fetchSummaryData]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchSummaryData();
    };

    const renderHeader = () => {
        const inverters = summaryData?.inverters || [];
        const activeInverters = inverters.length;

        const onlineInverters = inverters.filter(inv => inv.grid_connected === true).map(inv => inv.name);
        const offlineInverters = inverters.filter(inv => inv.grid_connected === false).map(inv => inv.name);

        return (
            <View className="px-5 pt-4 pb-4">
                <View className="flex-row items-center mb-6">
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        className="bg-white p-2 rounded-full shadow-sm mr-4"
                    >
                        <Ionicons name="arrow-back" size={24} color="#1F2937" />
                    </TouchableOpacity>
                    <Text className="text-2xl font-bold text-gray-900">Power Summary</Text>
                </View>

                <LinearGradient
                    colors={["#E97451", "#D84315"]}
                    className="p-6 rounded-[32px] shadow-lg mb-6"
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <View className="flex-row justify-between items-center mb-4">
                        <View>
                            <Text className="text-white/80 text-sm font-medium">Hello,</Text>
                            <Text className="text-white text-2xl font-bold">Solar Admin</Text>
                        </View>
                        <View className="bg-white/20 p-3 rounded-2xl">
                            <Ionicons name="sunny" size={32} color="white" />
                        </View>
                    </View>

                    <View className="h-[1px] bg-white/20 my-4" />

                    <View className="flex-row justify-between">
                        <View>
                            <Text className="text-white/70 text-[10px] font-bold uppercase tracking-wider">Total Generation</Text>
                            <View className="flex-row items-baseline mt-1">
                                <Text className="text-white text-2xl font-black">
                                    {summaryData?.total_energy_kwh?.toFixed(1) || "0.0"}
                                </Text>
                                <Text className="text-white/80 text-xs ml-1 font-bold">kWh</Text>
                            </View>
                        </View>
                        <View className="items-end">
                            <Text className="text-white/70 text-[10px] font-bold uppercase tracking-wider">Total Systems</Text>
                            <Text className="text-white text-2xl font-black mt-1">
                                {activeInverters}
                            </Text>
                        </View>
                    </View>
                </LinearGradient>

                <View className="flex-row mb-6">
                    <SummaryStatCard
                        title="Online"
                        value={onlineInverters.length}
                        icon="checkmark-circle"
                        colors={['#10b981', '#059669']}
                        isLive={onlineInverters.length > 0}
                    />
                    <SummaryStatCard
                        title="Offline"
                        value={offlineInverters.length}
                        icon="alert-circle"
                        colors={offlineInverters.length > 0 ? ['#ef4444', '#dc2626'] : ['#94a3b8', '#64748b']}
                    />
                </View>

                <View className="flex-row justify-between items-center mb-4">
                    <Text className="text-lg font-bold text-gray-800">Individual Performance</Text>
                    <View className="bg-orange-50 px-3 py-1 rounded-full">
                        {/* <Text className="text-orange-600 text-xs font-bold"></Text> */}
                    </View>
                </View>
            </View>
        );
    };

    if (loading && !refreshing) {
        return (
            <SafeAreaView className="flex-1 bg-gray-50 flex-row items-center justify-center">
                <ActivityIndicator size="large" color="#E97451" />
            </SafeAreaView>
        );
    }

    if (error && !summaryData) {
        return (
            <SafeAreaView className="flex-1 bg-gray-50 flex-row items-center justify-center p-5">
                <View className="items-center">
                    <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
                    <Text className="text-gray-800 text-lg font-bold mt-4 text-center">{error}</Text>
                    <TouchableOpacity
                        onPress={onRefresh}
                        className="mt-6 bg-orange-500 px-8 py-3 rounded-xl shadow-md"
                    >
                        <Text className="text-white font-bold text-base">Retry</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50" edges={['top']}>
            <StatusBar barStyle="dark-content" />
            <FlatList
                data={summaryData?.inverters || []}
                keyExtractor={(item) => item.serial_number}
                renderItem={({ item }) => (
                    <View className="px-5">
                        <InverterSummaryItem
                            id={item.id}
                            name={item.name}
                            serialNumber={item.serial_number}
                            energy={item.energy_kwh}
                            gridConnected={item.grid_connected}
                        />
                    </View>
                )}
                ListHeaderComponent={renderHeader}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={["#E97451"]}
                        tintColor="#E97451"
                    />
                }
                contentContainerStyle={{ paddingBottom: 40 }}
                ListEmptyComponent={() => (
                    <View className="flex-1 justify-center items-center mt-20 px-10">
                        <Ionicons name="flash-off-outline" size={64} color="#D1D5DB" />
                        <Text className="text-gray-500 text-center mt-4 text-lg font-medium">
                            No inverter data found for this summary.
                        </Text>
                    </View>
                )}
            />
        </SafeAreaView>
    );
}
