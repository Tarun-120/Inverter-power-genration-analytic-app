import React, { useState, useCallback, useMemo } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Modal,
    RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Calendar } from "react-native-calendars";
import { BarChart } from "react-native-chart-kit";
import { format, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { getData } from "../../api/apis";
import { width as SCREEN_WIDTH, normalize, isSmallDevice } from "../../utils/responsive";
import { useQuery } from '@tanstack/react-query';

export default function DailyAnalytics({ inverterId, serialNumber }) {
    const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
    const [showCalendar, setShowCalendar] = useState(false);

    const dateObj = parseISO(selectedDate);
    const startDate = format(startOfMonth(dateObj), "yyyy-MM-dd");
    const endDate = format(endOfMonth(dateObj), "yyyy-MM-dd");

    const {
        data: dailyData = { data: [], summary: {} },
        isLoading,
        isError,
        error,
        refetch,
        isRefetching
    } = useQuery({
        queryKey: ['daily_analytics', inverterId, startDate, endDate, serialNumber],
        queryFn: async () => {
            if (!inverterId) throw new Error("No inverter ID provided");
            const endpoint = `/inverter/power-generation/analytics/?aggregation=daily&inverter=${inverterId}&start_date=${startDate}&end_date=${endDate}`;
            const response = await getData(endpoint);

            let filteredData = response.data || [];
            if (serialNumber && filteredData.length > 0) {
                filteredData = filteredData.filter(item =>
                    item.inverter__serial_number === serialNumber
                );
            }

            return {
                data: filteredData,
                summary: response.summary || {},
            };
        },
        enabled: !!inverterId,
    });

    const chartData = useMemo(() => {
        if (!dailyData.data || dailyData.data.length === 0) return null;

        const dataMap = {};
        dailyData.data.forEach(item => {
            const dayKey = format(parseISO(item.day), "d");
            if (!dataMap[dayKey]) dataMap[dayKey] = 0;
            dataMap[dayKey] += item.total;
        });

        const sortedDays = Object.keys(dataMap).sort((a, b) => parseInt(a) - parseInt(b));
        const labels = sortedDays;
        const values = sortedDays.map(d => dataMap[d]);

        return {
            labels: labels,
            datasets: [{ data: values }]
        };
    }, [dailyData]);

    const handleDayPress = (day) => {
        setSelectedDate(day.dateString);
        setShowCalendar(false);
    };

    const selectedDayEnergy = useMemo(() => {
        const entry = dailyData.data.find(item => {
            try {
                return format(parseISO(item.day), "yyyy-MM-dd") === selectedDate;
            } catch (e) {
                return item.day === selectedDate;
            }
        });
        return entry ? entry.total : 0;
    }, [dailyData.data, selectedDate]);

    if (isLoading && !isRefetching) {
        return (
            <View className="h-80 justify-center items-center">
                <ActivityIndicator size="large" color="#f97316" />
                <Text className="text-gray-400 mt-4 text-sm font-bold tracking-widest uppercase">Fetching Data...</Text>
            </View>
        );
    }

    if (isError) {
        return (
            <View className="bg-white p-8 rounded-[40px] border border-red-50 items-center shadow-xl shadow-red-100/20">
                <View className="w-20 h-20 bg-red-50 rounded-full items-center justify-center mb-6">
                    <Ionicons name="cloud-offline-outline" size={40} color="#EF4444" />
                </View>
                <Text className="text-gray-900 font-black text-xl mb-2 text-center">Service Unavailable</Text>
                <Text className="text-gray-500 text-center mb-8 px-4 leading-5">{error?.message || "Failed to fetch daily data"}</Text>
                <TouchableOpacity onPress={() => refetch()} className="bg-orange-500 px-10 py-4 rounded-2xl shadow-lg shadow-orange-200">
                    <Text className="text-white font-black uppercase tracking-widest">Retry Connection</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const { total_energy: monthTotal } = dailyData.summary || {};

    const StatCard = ({ title, value, unit, icon, colorClass, bgColorClass }) => (
        <View className={`p-4 rounded-3xl shadow-sm border ${bgColorClass.includes('orange') ? 'bg-orange-500 border-orange-400 shadow-orange-200' : 'bg-white border-gray-100 shadow-sm'}`} style={{ width: (SCREEN_WIDTH - 56) / 2 }}>
            <View className={`flex-row justify-between items-start mb-2`}>
                <Ionicons name={icon} size={20} color={bgColorClass.includes('orange') ? 'white' : '#3B82F6'} />
                <Text className={`${bgColorClass.includes('orange') ? 'text-orange-100' : 'text-gray-400'} text-[9px] font-black uppercase tracking-widest`}>{title}</Text>
            </View>
            <Text className={`${bgColorClass.includes('orange') ? 'text-white' : 'text-gray-900'} text-xl font-black`}>{value.toFixed(1)}</Text>
            <Text className={`${bgColorClass.includes('orange') ? 'text-orange-100' : 'text-gray-400'} text-[10px] font-bold`}>{unit}</Text>
        </View>
    );

    return (
        <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20 }}
            refreshControl={
                <RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={["#f97316"]} />
            }
        >
            {/* Date Selector */}
            <TouchableOpacity
                onPress={() => setShowCalendar(true)}
                className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6 flex-row items-center justify-between"
            >
                <View className="flex-row items-center">
                    <View className="w-10 h-10 bg-orange-50 rounded-xl items-center justify-center mr-3">
                        <Ionicons name="calendar" size={20} color="#f97316" />
                    </View>
                    <View>
                        <Text className="text-gray-400 text-[9px] font-black uppercase tracking-widest">Selected Period</Text>
                        <Text className="text-gray-900 text-sm font-black">
                            {format(parseISO(selectedDate), "MMMM dd, yyyy")}
                        </Text>
                    </View>
                </View>
                <Ionicons name="chevron-down" size={18} color="#9CA3AF" />
            </TouchableOpacity>

            {/* Modal Calendar */}
            <Modal
                visible={showCalendar}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowCalendar(false)}
            >
                <View className="flex-1 justify-end bg-black/50">
                    <View className="bg-white rounded-t-[32px] p-6 h-[60%]">
                        <View className="flex-row justify-between items-center mb-6">
                            <Text className="text-xl font-black text-gray-900">Select Date</Text>
                            <TouchableOpacity onPress={() => setShowCalendar(false)} className="p-2 bg-gray-100 rounded-full">
                                <Ionicons name="close" size={24} color="#374151" />
                            </TouchableOpacity>
                        </View>
                        <Calendar
                            current={selectedDate}
                            onDayPress={handleDayPress}
                            markedDates={{
                                [selectedDate]: { selected: true, selectedColor: '#f97316' }
                            }}
                            theme={{
                                todayTextColor: '#f97316',
                                arrowColor: '#f97316',
                                textMonthFontWeight: 'bold',
                                textDayHeaderFontWeight: 'bold',
                            }}
                        />
                    </View>
                </View>
            </Modal>

            {/* Stats Cards */}
            <View className="flex-row justify-between mb-6">
                <StatCard
                    title="Day Total"
                    value={selectedDayEnergy || 0}
                    unit="kWh"
                    icon="flash"
                    bgColorClass="bg-orange-500"
                />
                <StatCard
                    title="Month Total"
                    value={monthTotal || 0}
                    unit="kWh"
                    icon="analytics"
                    bgColorClass="bg-white"
                />
            </View>

            {chartData ? (
                <View className="bg-white rounded-[32px] p-4 shadow-xl shadow-black/5 border border-gray-100 mb-6 overflow-hidden">
                    <View className="flex-row justify-between items-center mb-4 px-2">
                        <Text className="text-gray-900 text-base font-black tracking-tight">Daily Trend</Text>
                        <View className="bg-green-50 px-2 py-1 rounded-lg">
                        </View>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled>
                        <BarChart
                            data={chartData}
                            width={Math.max(SCREEN_WIDTH - 64, chartData.labels.length * 35)}
                            height={220}
                            chartConfig={{
                                backgroundColor: "#ffffff",
                                backgroundGradientFrom: "#ffffff",
                                backgroundGradientTo: "#ffffff",
                                decimalPlaces: 1,
                                color: (opacity = 1) => `rgba(249, 115, 22, ${opacity})`,
                                labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
                                barPercentage: 0.5,
                                propsForLabels: { fontSize: 8, fontWeight: "bold" },
                            }}
                            style={{ borderRadius: 16 }}
                            fromZero
                            showValuesOnTopOfBars
                        />
                    </ScrollView>
                </View>
            ) : (
                <View className="bg-white p-8 rounded-[32px] border border-gray-100 items-center justify-center mb-6">
                    <Text className="text-gray-400 font-bold text-xs text-center">No Data Available for {format(parseISO(selectedDate), "MMMM")}</Text>
                </View>
            )}

            <View className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-10">
                <Text className="text-gray-900 text-base font-black tracking-tight mb-4">Daily Records</Text>
                {dailyData.data.map((item, index) => (
                    <View key={index} className="flex-row items-center justify-between py-4 border-b border-gray-50 last:border-0">
                        <View className="flex-row items-center">
                            <View className="w-9 h-9 bg-gray-50 rounded-xl items-center justify-center mr-3">
                                <Text className="text-gray-900 font-black text-xs">{format(parseISO(item.day), "dd")}</Text>
                            </View>
                            <View>
                                <Text className="text-gray-900 font-bold text-xs">
                                    {format(parseISO(item.day), "EEEE")}
                                </Text>
                                <Text className="text-gray-400 text-[10px] font-medium">
                                    {format(parseISO(item.day), "MMM yyyy")}
                                </Text>
                            </View>
                        </View>
                        <View className="items-end">
                            <Text className="text-gray-900 font-black text-sm">{item.total?.toFixed(2)}</Text>
                            <Text className="text-gray-400 text-[9px] font-bold uppercase">kWh</Text>
                        </View>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
}
