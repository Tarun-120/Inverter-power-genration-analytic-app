import React, { useState, useEffect, useCallback } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { format, getDaysInYear } from "date-fns";
import { LinearGradient } from 'expo-linear-gradient';
import { width, normalize, isSmallDevice } from "../../utils/responsive";
import { getData } from "../../api/apis";

export default function YearlyAnalytics({ inverterId, serialNumber }) {
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [yearlyEnergy, setYearlyEnergy] = useState(null);
    const [error, setError] = useState(null);
    const [selectedYear, setSelectedYear] = useState(new Date());

    const handleGoToThisYear = () => {
        setSelectedYear(new Date());
    };

    const handlePrevious = () => {
        const prevYear = new Date(selectedYear);
        prevYear.setFullYear(prevYear.getFullYear() - 1);
        setSelectedYear(prevYear);
    };

    const handleNext = () => {
        const nextYear = new Date(selectedYear);
        nextYear.setFullYear(nextYear.getFullYear() + 1);
        setSelectedYear(nextYear);
    };

    const fetchYearlyEnergy = useCallback(async (isRefreshing = false) => {
        if (!inverterId) {
            setError("No inverter ID provided");
            return;
        }

        if (!isRefreshing) setLoading(true);
        setError(null);
        try {
            const yearStr = format(selectedYear, "yyyy");

            const endpoint = `/inverter/inverters/${inverterId}/yearly_energy/?year=${yearStr}`;
            const response = await getData(endpoint);

            if (response && response.total_energy !== undefined) {
                setYearlyEnergy(response.total_energy);
            } else {
                setYearlyEnergy(0);
            }
        } catch (err) {
            console.error("Yearly Energy Fetch Error:", err);
            setError(err.message || "Failed to fetch yearly energy data");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [inverterId, selectedYear]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchYearlyEnergy(true);
    }, [fetchYearlyEnergy]);

    useEffect(() => {
        fetchYearlyEnergy();
    }, [fetchYearlyEnergy]);

    if (loading && yearlyEnergy === null) {
        return (
            <View className="h-80 justify-center items-center">
                <ActivityIndicator size="large" color="#f97316" />
                <Text className="text-gray-400 mt-4 text-sm font-bold tracking-widest uppercase">Fetching Data...</Text>
            </View>
        );
    }

    if (error && yearlyEnergy === null) {
        return (
            <View className="bg-white p-8 rounded-[40px] border border-red-50 items-center shadow-xl shadow-red-100/20">
                <View className="w-20 h-20 bg-red-50 rounded-full items-center justify-center mb-6">
                    <Ionicons name="cloud-offline-outline" size={40} color="#EF4444" />
                </View>
                <Text className="text-gray-900 font-black text-xl mb-2 text-center">Service Unavailable</Text>
                <Text className="text-gray-500 text-center mb-8 px-4 leading-5">{error}</Text>
                <TouchableOpacity onPress={() => fetchYearlyEnergy()} className="bg-orange-500 px-10 py-4 rounded-2xl shadow-lg shadow-orange-200">
                    <Text className="text-white font-black uppercase tracking-widest">Retry Connection</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const yearInt = parseInt(format(selectedYear, "yyyy"));
    const days = (yearInt % 4 === 0 && yearInt % 100 !== 0) || yearInt % 400 === 0 ? 366 : 365;
    const dailyAverage = yearlyEnergy !== null ? yearlyEnergy / days : 0;

    return (
        <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20 }}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#f97316"]} />
            }
        >
            {/* Year Navigation */}
            <View className="mb-6 flex-row items-center justify-between">
                <View className="flex-1">
                    <View className="flex-row items-center mb-1">
                        <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest">Year Period</Text>
                        <TouchableOpacity onPress={handleGoToThisYear} className="ml-2 bg-orange-100 px-2 py-0.5 rounded-md">
                            <Text className="text-orange-600 text-[8px] font-black uppercase">This Year</Text>
                        </TouchableOpacity>
                    </View>
                    <View className="flex-row items-center">
                        <TouchableOpacity onPress={handlePrevious} className="mr-3 p-1">
                            <Ionicons name="chevron-back" size={20} color="#64748B" />
                        </TouchableOpacity>
                        <Text className="text-sm font-black text-gray-900 flex-1 text-center">
                            {format(selectedYear, "yyyy")}
                        </Text>
                        <TouchableOpacity onPress={handleNext} className="ml-3 p-1">
                            <Ionicons name="chevron-forward" size={20} color="#64748B" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* Yearly Energy Display */}
            <LinearGradient
                colors={['#f97316', '#ea580c']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="rounded-[40px] p-8 items-center justify-center shadow-2xl shadow-orange-200 mb-6 relative overflow-hidden"
            >
                <View className="absolute -right-16 -top-16 w-48 h-48 bg-white/10 rounded-full" />
                <View className="absolute -left-20 -bottom-20 w-56 h-56 bg-white/5 rounded-full" />

                <View className="relative z-10 items-center">
                    <Ionicons name="earth" size={48} color="white" style={{ opacity: 0.9 }} />
                    <Text className="text-white/80 text-[10px] font-black uppercase tracking-[0.2em] mt-4 mb-1">
                        Annual Generation
                    </Text>
                    <Text className="text-white text-5xl font-black tracking-tight">
                        {yearlyEnergy !== null ? yearlyEnergy.toFixed(1) : "0.0"}
                    </Text>
                    <Text className="text-orange-100 text-lg font-bold">kWh</Text>

                    <View className="mt-6 bg-white/20 px-4 py-2 rounded-full">
                        <Text className="text-white text-xs font-bold">Total Energy for {format(selectedYear, "yyyy")}</Text>
                    </View>
                </View>
            </LinearGradient>

            {/* Stats */}
            <View className="bg-blue-50 p-6 rounded-[32px] border border-blue-100 mb-6">
                <View className="flex-row items-center mb-2">
                    <Ionicons name="stats-chart" size={20} color="#3B82F6" />
                    <Text className="ml-2 font-black text-blue-900 text-xs uppercase tracking-widest">Quick Stats</Text>
                </View>
                <Text className="text-blue-700/80 text-xs leading-5 font-medium">
                    Average daily generation: {dailyAverage.toFixed(2)} kWh/day
                </Text>
            </View>

            {/* Info Card */}
            <View className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-10">
                <View className="flex-row items-center mb-4">
                    <View className="w-12 h-12 bg-blue-50 rounded-2xl items-center justify-center mr-4">
                        <Ionicons name="information-circle" size={24} color="#3B82F6" />
                    </View>
                    <View className="flex-1">
                        <Text className="text-gray-900 text-base font-black">About This Data</Text>
                        <Text className="text-gray-500 text-xs font-medium">Annual summary</Text>
                    </View>
                </View>
                <View className="h-[1px] bg-gray-100 mb-4" />
                <View className="space-y-3">
                    <View className="flex-row items-center">
                        <Ionicons name="calendar-outline" size={16} color="#64748B" />
                        <Text className="text-gray-600 text-sm ml-2 flex-1">
                            Total energy generated in {format(selectedYear, "yyyy")}
                        </Text>
                    </View>
                    <View className="flex-row items-center">
                        <Ionicons name="sync-outline" size={16} color="#64748B" />
                        <Text className="text-gray-600 text-sm ml-2 flex-1">
                            Data synced on refresh
                        </Text>
                    </View>
                </View>
            </View>
        </ScrollView>
    );
}
