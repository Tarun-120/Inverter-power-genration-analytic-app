import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BarChart } from "react-native-chart-kit";
import { format } from "date-fns";
import { getData } from "../../api/apis";
import { width as SCREEN_WIDTH, normalize, isSmallDevice } from "../../utils/responsive";

export default function HourlyAnalytics({ inverterId, serialNumber }) {
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [hourlyData, setHourlyData] = useState(null);
    const [error, setError] = useState(null);

    const fetchHourlyData = useCallback(async (isRefreshing = false) => {
        if (!isRefreshing) setLoading(true);
        setError(null);
        try {
            const endpoint = `/inverter/power-generation/analytics/?hours=24&inverter=${inverterId}`;
            const response = await getData(endpoint);

            let filteredData = response.data || [];
            if (serialNumber && filteredData.length > 0) {
                filteredData = filteredData.filter(item =>
                    item.inverter__serial_number === serialNumber
                );
            }

            setHourlyData({
                data: filteredData,
                summary: response.summary || {},
            });
        } catch (err) {
            console.error("Hourly Data Fetch Error:", err);
            setError(err.message || "Failed to fetch hourly data");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [inverterId, serialNumber]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchHourlyData(true);
    }, [fetchHourlyData]);

    useEffect(() => {
        fetchHourlyData();
    }, [fetchHourlyData]);

    const chartData = useMemo(() => {
        if (!hourlyData || !hourlyData.data || hourlyData.data.length === 0) {
            return null;
        }

        const hourMap = {};
        hourlyData.data.forEach(item => {
            const hourKey = item.hour;
            if (!hourMap[hourKey]) {
                hourMap[hourKey] = 0;
            }
            hourMap[hourKey] += item.total || 0;
        });

        const sortedHours = Object.keys(hourMap).sort();
        const labels = sortedHours.map(h => format(new Date(h), "HH:mm"));
        const values = sortedHours.map(h => hourMap[h]);

        const displayCount = Math.min(12, labels.length);
        const displayLabels = labels.slice(-displayCount);
        const displayValues = values.slice(-displayCount);

        return {
            labels: displayLabels,
            datasets: [{ data: displayValues.length > 0 ? displayValues : [0] }]
        };
    }, [hourlyData]);

    if (loading && !hourlyData) {
        return (
            <View className="h-80 justify-center items-center">
                <ActivityIndicator size="large" color="#f97316" />
                <Text className="text-gray-400 mt-4 text-sm font-bold tracking-widest uppercase">Fetching Data...</Text>
            </View>
        );
    }

    if (error && !hourlyData) {
        return (
            <View className="bg-white p-8 rounded-[40px] border border-red-50 items-center shadow-xl shadow-red-100/20">
                <View className="w-20 h-20 bg-red-50 rounded-full items-center justify-center mb-6">
                    <Ionicons name="cloud-offline-outline" size={40} color="#EF4444" />
                </View>
                <Text className="text-gray-900 font-black text-xl mb-2 text-center">Service Unavailable</Text>
                <Text className="text-gray-500 text-center mb-8 px-4 leading-5">{error}</Text>
                <TouchableOpacity onPress={() => fetchHourlyData()} className="bg-orange-500 px-10 py-4 rounded-2xl shadow-lg shadow-orange-200">
                    <Text className="text-white font-black uppercase tracking-widest">Retry Connection</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const { total_energy, average_energy, max_energy, min_energy } = hourlyData?.summary || {};

    const StatCard = ({ title, value, unit, icon, colorClass, bgColorClass }) => (
        <View className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 mb-3" style={{ width: (SCREEN_WIDTH - 56) / 2 }}>
            <View className={`w-10 h-10 rounded-xl justify-center items-center mb-2 ${bgColorClass} border border-white`}>
                <Ionicons name={icon} size={20} color={colorClass} />
            </View>
            <Text className="text-gray-400 text-[9px] font-black uppercase tracking-widest mb-1">{title}</Text>
            <View className="flex-row items-baseline">
                <Text className="text-xl font-black text-gray-900 leading-none">{value.toFixed(2)}</Text>
                <Text className="text-[10px] font-bold text-gray-400 ml-1">{unit}</Text>
            </View>
        </View>
    );

    return (
        <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20 }}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#f97316"]} />
            }
        >
            {/* Summary Cards Grid */}
            <View className="flex-row flex-wrap justify-between mb-4">
                <StatCard
                    title="Total"
                    value={total_energy || 0}
                    unit="kWh"
                    icon="flash"
                    colorClass="#f97316"
                    bgColorClass="bg-orange-100"
                />
                <StatCard
                    title="Average"
                    value={average_energy || 0}
                    unit="kWh"
                    icon="analytics"
                    colorClass="#3B82F6"
                    bgColorClass="bg-blue-100"
                />
                <StatCard
                    title="Peak"
                    value={max_energy || 0}
                    unit="kWh"
                    icon="trending-up"
                    colorClass="#10B981"
                    bgColorClass="bg-green-100"
                />
                <StatCard
                    title="Minimum"
                    value={min_energy || 0}
                    unit="kWh"
                    icon="trending-down"
                    colorClass="#6B7280"
                    bgColorClass="bg-gray-100"
                />
            </View>

            {/* Chart */}
            {chartData && (
                <View className="bg-white rounded-[32px] p-4 shadow-xl shadow-black/5 border border-gray-100 mb-6 overflow-hidden">
                    <View className="flex-row justify-between items-center mb-4 px-2">
                        <Text className="text-gray-900 text-lg font-black tracking-tight">Hourly Trend</Text>
                        <View className="bg-orange-50 px-2 py-1 rounded-lg">
                            <Text className="text-orange-600 text-[10px] font-black">kWh</Text>
                        </View>
                    </View>
                    <BarChart
                        data={chartData}
                        width={SCREEN_WIDTH - 64}
                        height={220}
                        chartConfig={{
                            backgroundColor: "#ffffff",
                            backgroundGradientFrom: "#ffffff",
                            backgroundGradientTo: "#ffffff",
                            decimalPlaces: 1,
                            color: (opacity = 1) => `rgba(249, 115, 22, ${opacity})`,
                            labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
                            barPercentage: 0.6,
                            propsForLabels: { fontSize: 8, fontWeight: "bold" },
                        }}
                        style={{ borderRadius: 16 }}
                        fromZero
                        showValuesOnTopOfBars
                    />
                </View>
            )}

            {/* Data Table */}
            {hourlyData?.data && hourlyData.data.length > 0 && (
                <View className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-6">
                    <Text className="text-gray-900 text-base font-black tracking-tight mb-4">Hourly Records</Text>
                    <View className="flex-row border-b border-gray-100 pb-2 mb-2">
                        <Text className="flex-1 text-[9px] font-black text-gray-400 uppercase tracking-widest">Time</Text>
                        <Text className="w-24 text-[9px] font-black text-gray-400 uppercase tracking-widest text-right">Energy (kWh)</Text>
                    </View>
                    <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false} nestedScrollEnabled>
                        {hourlyData.data.map((item, index) => (
                            <View key={index} className="flex-row py-3 border-b border-gray-50">
                                <View className="flex-1">
                                    <Text className="text-xs font-bold text-gray-700">
                                        {format(new Date(item.hour), "HH:mm")}
                                    </Text>
                                    <Text className="text-[9px] text-gray-400 font-medium">
                                        {format(new Date(item.hour), "MMM dd, yyyy")}
                                    </Text>
                                </View>
                                <View className="items-end justify-center w-24">
                                    <Text className="text-sm font-black text-orange-500">{item.total.toFixed(3)}</Text>
                                </View>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}

            {/* Info Card */}
            <View className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-10">
                <View className="flex-row items-center mb-4">
                    <View className="w-12 h-12 bg-blue-50 rounded-2xl items-center justify-center mr-4">
                        <Ionicons name="information-circle" size={24} color="#3B82F6" />
                    </View>
                    <View className="flex-1">
                        <Text className="text-gray-900 text-base font-black">About This Data</Text>
                        <Text className="text-gray-500 text-[10px] font-medium">Last 24 hours</Text>
                    </View>
                </View>
                <View className="h-[1px] bg-gray-100 mb-4" />
                <View className="space-y-3">
                    <View className="flex-row items-center">
                        <Ionicons name="calendar-outline" size={16} color="#64748B" />
                        <Text className="text-gray-600 text-xs ml-2 flex-1">
                            Hourly energy generation for the last 24 hours
                        </Text>
                    </View>
                    <View className="flex-row items-center">
                        <Ionicons name="sync-outline" size={16} color="#64748B" />
                        <Text className="text-gray-600 text-xs ml-2 flex-1">
                            Data synced from inverter meter
                        </Text>
                    </View>
                </View>
            </View>
        </ScrollView>
    );
}
