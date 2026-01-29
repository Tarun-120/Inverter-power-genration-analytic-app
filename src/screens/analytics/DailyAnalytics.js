import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Dimensions,
    Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Calendar } from "react-native-calendars";
import { BarChart } from "react-native-chart-kit";
import { format, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { getData } from "../../api/apis";

const { width } = Dimensions.get("window");

export default function DailyAnalytics({ inverterId, serialNumber }) {
    const [loading, setLoading] = useState(false);
    const [dailyData, setDailyData] = useState({ data: [], summary: {} });
    const [error, setError] = useState(null);
    const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
    const [showCalendar, setShowCalendar] = useState(false);

    const fetchDailyData = useCallback(async () => {
        if (!inverterId) return;

        setLoading(true);
        setError(null);
        try {
            // Calculate start and end of the month for the selected date
            const dateObj = parseISO(selectedDate);
            const startDate = format(startOfMonth(dateObj), "yyyy-MM-dd");
            const endDate = format(endOfMonth(dateObj), "yyyy-MM-dd");

            let endpoint = `/inverter/power-generation/analytics/?aggregation=daily&inverter=${inverterId}&start_date=${startDate}&end_date=${endDate}`;

            const response = await getData(endpoint);
            console.log("Daily Analytics Response:", response);

            let filteredData = response.data || [];
            if (serialNumber && filteredData.length > 0) {
                // If the API returns mixed inverters, filter by serial number if needed.
                // Based on API sample, it looks like it might return multiple for same day if multiple inverters?
                // The sample showed "inverter__serial_number": "esp32c3_client", etc.
                // We should filter if we are looking at a specific inverter screen and the API returns all.
                filteredData = filteredData.filter(item =>
                    item.inverter__serial_number === serialNumber
                );
            }

            // If filtering results in empty but we have summary, we might want to rely on the API's filtering if 'inverter' param was respected.
            // However, the sample output provided in prompt showed data for different serial numbers.
            // So client-side filtering is safer if we want specific inverter data.

            // Re-aggregate if multiple entries per day exist for the same inverter (unlikely but possible if data structure varies)
            // Assuming 1 entry per day per inverter.

            setDailyData({
                data: filteredData,
                summary: response.summary || {},
            });

        } catch (err) {
            console.error("Daily Data Fetch Error:", err);
            setError(err.message || "Failed to fetch daily data");
        } finally {
            setLoading(false);
        }
    }, [inverterId, selectedDate, serialNumber]);

    useEffect(() => {
        fetchDailyData();
    }, [fetchDailyData]);

    const chartData = useMemo(() => {
        if (!dailyData.data || dailyData.data.length === 0) return null;

        // Group by day to handle potential duplicates or just map
        const dataMap = {};
        dailyData.data.forEach(item => {
            const dayKey = format(parseISO(item.day), "d"); // Just the day number
            if (!dataMap[dayKey]) dataMap[dayKey] = 0;
            dataMap[dayKey] += item.total;
        });

        // Fill in missing days or just show available? 
        // Showing just available for cleaner chart if sparse, or all days if dense.
        // Let's sort by day.
        const sortedDays = Object.keys(dataMap).sort((a, b) => parseInt(a) - parseInt(b));

        // If too many days, we might need to skip labels, but BarChart handles some of it.
        // Let's just pass them.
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

    if (loading && !dailyData.data.length) {
        return (
            <View className="h-80 justify-center items-center">
                <ActivityIndicator size="large" color="#E97451" />
                <Text className="text-gray-400 mt-4 text-sm font-bold tracking-widest uppercase">Fetching Data...</Text>
            </View>
        );
    }

    const { total_energy, average_energy, max_energy } = dailyData.summary || {};

    return (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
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
                        <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest">Selected Period</Text>
                        <Text className="text-gray-900 text-base font-black">
                            {format(parseISO(selectedDate), "MMMM yyyy")}
                        </Text>
                    </View>
                </View>
                <Ionicons name="chevron-down" size={20} color="#9CA3AF" />
            </TouchableOpacity>

            {/* Calendar Modal */}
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

            {/* Stats Overview */}
            <View className="flex-row justify-between mb-6">
                <View className="flex-1 bg-orange-500 rounded-3xl p-5 mr-3 shadow-lg shadow-orange-200">
                    <View className="flex-row justify-between items-start mb-2">
                        <Ionicons name="flash" size={24} color="white" />
                        <Text className="text-orange-100 text-[10px] font-black uppercase tracking-widest">Total</Text>
                    </View>
                    <Text className="text-white text-2xl font-black">{total_energy?.toFixed(2) || "0.00"}</Text>
                    <Text className="text-orange-100 text-xs font-bold">kWh</Text>
                </View>
                <View className="flex-1 bg-white rounded-3xl p-5 ml-3 border border-gray-100 shadow-sm">
                    <View className="flex-row justify-between items-start mb-2">
                        <Ionicons name="analytics" size={24} color="#3B82F6" />
                        <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest">Highest</Text>
                    </View>
                    <Text className="text-gray-900 text-2xl font-black">{max_energy?.toFixed(2) || "0.00"}</Text>
                    <Text className="text-gray-400 text-xs font-bold">kWh</Text>
                </View>
            </View>

            {/* Chart */}
            {chartData ? (
                <View className="bg-white rounded-[32px] p-4 shadow-xl shadow-black/5 border border-gray-100 mb-6 overflow-hidden">
                    <View className="flex-row justify-between items-center mb-4 px-2">
                        <Text className="text-gray-900 text-lg font-black tracking-tight">Daily Trend</Text>
                        <View className="bg-green-50 px-2 py-1 rounded-lg">
                            <Text className="text-green-600 text-[10px] font-black">THIS MONTH</Text>
                        </View>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <BarChart
                            data={chartData}
                            width={Math.max(width - 64, chartData.labels.length * 40)} // Dynamic width for scroll
                            height={220}
                            chartConfig={{
                                backgroundColor: "#ffffff",
                                backgroundGradientFrom: "#ffffff",
                                backgroundGradientTo: "#ffffff",
                                decimalPlaces: 1,
                                color: (opacity = 1) => `rgba(249, 115, 22, ${opacity})`,
                                labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
                                barPercentage: 0.5,
                                propsForLabels: { fontSize: 9, fontWeight: "bold" },
                            }}
                            style={{ borderRadius: 16 }}
                            fromZero
                            showValuesOnTopOfBars
                        />
                    </ScrollView>
                </View>
            ) : (
                <View className="bg-white p-8 rounded-[32px] border border-gray-100 items-center justify-center mb-6">
                    <Text className="text-gray-400 font-bold">No Data Available for {format(parseISO(selectedDate), "MMMM")}</Text>
                </View>
            )}

            {/* List View */}
            <View className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-6">
                <Text className="text-gray-900 text-lg font-black tracking-tight mb-4">Daily Records</Text>
                {dailyData.data.map((item, index) => (
                    <View key={index} className="flex-row items-center justify-between py-4 border-b border-gray-50 last:border-0">
                        <View className="flex-row items-center">
                            <View className="w-10 h-10 bg-gray-50 rounded-xl items-center justify-center mr-3">
                                <Text className="text-gray-900 font-black">{format(parseISO(item.day), "dd")}</Text>
                            </View>
                            <View>
                                <Text className="text-gray-900 font-bold text-sm">
                                    {format(parseISO(item.day), "EEEE")}
                                </Text>
                                <Text className="text-gray-400 text-xs font-medium">
                                    {format(parseISO(item.day), "MMM yyyy")}
                                </Text>
                            </View>
                        </View>
                        <View className="items-end">
                            <Text className="text-gray-900 font-black text-base">{item.total?.toFixed(3)}</Text>
                            <Text className="text-gray-400 text-[10px] font-bold uppercase">kWh</Text>
                        </View>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
}
