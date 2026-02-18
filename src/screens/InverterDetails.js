import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
    View,
    Text,
    ActivityIndicator,
    StatusBar,
    TouchableOpacity,
    ScrollView,
    RefreshControl,
    Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LineChart } from "react-native-chart-kit";
import Svg, { Path, G, Circle } from "react-native-svg";
import Animated, { useAnimatedProps, useSharedValue, withSpring, interpolateColor, useAnimatedStyle, withRepeat, withTiming, interpolate } from "react-native-reanimated";
import { useInverterSocket } from "../hooks/useInverterSocket";
import { getData } from "../api/apis";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../api/QueryKeys';
import { format } from "date-fns";
import { width as SCREEN_WIDTH, normalize, isSmallDevice } from "../utils/responsive";

const { width } = Dimensions.get("window");

// Premium Animated Power Gauge (Compact & Refined) - Moved outside to prevent re-mounting resets
const AnimatedPath = Animated.createAnimatedComponent(Path);

const PowerGauge = React.memo(({ value, max = 5000 }) => {
    const size = SCREEN_WIDTH * (isSmallDevice ? 0.45 : 0.48);
    const center = size / 2;
    const radius = size * 0.4;
    const strokeWidth = 24; // Increased from 18 for better visibility

    const animatedValue = useSharedValue(0);

    useEffect(() => {
        const targetValue = Math.min(value / max, 1);
        if (animatedValue.value !== targetValue) {
            animatedValue.value = withSpring(targetValue, {
                damping: 25,
                stiffness: 70,
                mass: 0.8,
            });
        }
    }, [value, max]);

    const animatedProps = useAnimatedProps(() => {
        const percentage = animatedValue.value;
        const angle = percentage * 180;

        const rad = ((angle - 180) * Math.PI) / 180.0;
        const startX = center - radius;
        const startY = center;
        const endX = center + radius * Math.cos(rad);
        const endY = center + radius * Math.sin(rad);

        const largeArcFlag = angle <= 180 ? "0" : "1";

        return {
            d: `M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY}`,
            stroke: interpolateColor(
                percentage,
                [0, 0.5, 1],
                ["#EF4444", "#FACC15", "#22C55E"]
            )
        };
    });

    const backgroundPath = `M ${center - radius} ${center} A ${radius} ${radius} 0 0 1 ${center + radius} ${center}`;

    return (
        <View className="items-center justify-center py-4">
            <View style={{ width: size, height: center + 20 }}>
                <Svg width={size} height={center + 20} viewBox={`0 0 ${size} ${center + 20}`}>
                    <G>
                        <Path
                            d={backgroundPath}
                            fill="none"
                            stroke="#F1F5F9"
                            strokeWidth={strokeWidth}
                            strokeLinecap="round"
                        />
                        <AnimatedPath
                            fill="none"
                            strokeWidth={strokeWidth}
                            strokeLinecap="round"
                            animatedProps={animatedProps}
                        />
                    </G>
                </Svg>

                <View className="absolute bottom-1 left-0 right-0 items-center justify-center">
                    <Text
                        className="text-2xl font-black text-gray-900 tracking-tight text-center"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={{ width: size * 0.8 }}
                    >
                        {parseFloat(value).toFixed(0)}
                    </Text>
                    <Text className="text-[6px] font-black text-gray-400 uppercase tracking-[0.1em] -mt-1 text-center px-2">
                        Power Generation (W)
                    </Text>
                </View>

                {/* Scale Labels */}
                <View className="absolute flex-row justify-between w-full px-0" style={{ top: center + 5 }}>
                    <Text className="text-[9px] mt-2 ml-3 font-black text-gray-500">0 W</Text>
                    <Text className="text-[9px] mt-2 font-black text-gray-500">3000 W</Text>
                </View>
            </View>
        </View>
    );
});

export default function InverterDetails({ navigation, route }) {
    const { inverterId, inverterName, serialNumber } = route.params || {};

    const queryClient = useQueryClient();

    // TanStack Query for Inverter History
    const {
        data: inverterHistory,
        isLoading: loading,
        refetch: onRefresh,
        isRefetching: refreshing
    } = useQuery({
        queryKey: QUERY_KEYS.INVERTER_DETAILS(inverterId),
        queryFn: async () => {
            const today = new Date().toISOString().split("T")[0];
            const response = await getData(`/inverter/inverter-data/?date=${today}&inverter=${inverterId}`);
            const data = response.results || (Array.isArray(response) ? response : []);
            data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            return data;
        },
        enabled: !!inverterId,
    });

    const generationData = inverterHistory || [];

    // TanStack Query for Grid Status (Optional if we want to isolate it, but we can also use Inverters cache)
    // For now, let's keep it in the history cache or use the Inverters cache.
    // Actually, Home already has this. But let's fetch it if needed.
    const { data: gridStatusData } = useQuery({
        queryKey: QUERY_KEYS.GRID_STATUS(inverterId),
        queryFn: () => getData(`/inverter/inverters/${inverterId}/grid_status/`),
        enabled: !!inverterId,
    });

    const [gridConnectedState, setGridConnectedState] = useState(null);
    const gridConnected = gridConnectedState ?? gridStatusData?.grid_connected;

    const socketData = useInverterSocket(inverterId);

    const [lastUpdated, setLastUpdated] = useState(null);

    // Sync Socket updates with local state (optional if purely cache-based, but we'll use local state for immediate re-render if needed)
    useEffect(() => {
        if (socketData) {
            if (socketData.grid_connected !== undefined) {
                setGridConnectedState(socketData.grid_connected);
            }
            setLastUpdated(new Date());
        }
    }, [socketData]);

    const handleRefresh = () => {
        onRefresh();
    };

    const latestReading = useMemo(() => {
        return generationData.length > 0 ? generationData[0] : null;
    }, [generationData]);

    const chartData = useMemo(() => {
        if (generationData.length === 0) return null;

        const recentReadings = generationData.slice(0, 12).reverse(); // Show last 12 readings (2 minutes of data)

        return {
            labels: recentReadings.map((d, i) => (i % 3 === 0 ? format(new Date(d.timestamp), "HH:mm:ss") : "")),
            datasets: [
                {
                    data: recentReadings.map((d) => parseFloat(d.power || 0)),
                    color: (opacity = 1) => `rgba(233, 116, 81, ${opacity})`,
                    strokeWidth: 3,
                },
            ],
            legend: ["Output History (W)"],
        };
    }, [generationData]);

    // Calculate Today's and Last Weekly Energy
    const [energyStats, setEnergyStats] = useState({ today: "0.00", weekly: "0.00" });

    const fetchEnergyStats = useCallback(async () => {
        try {
            const today = new Date();
            const todayStr = today.toISOString().split("T")[0];
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - 6);
            const startDateStr = startDate.toISOString().split("T")[0];

            // Fetch weekly energy from the same endpoint used in WeeklyAnalytics
            const weeklyResponse = await getData(`/inverter/inverters/${inverterId}/weekly_energy/?start_date=${startDateStr}`);

            // Calculate today's energy from current generation data
            const todayKwh = (generationData.reduce((acc, curr) => acc + (parseFloat(curr.power) || 0), 0) * 10) / 3600000;

            setEnergyStats({
                today: todayKwh.toFixed(2),
                weekly: (weeklyResponse?.total_energy || 0).toFixed(2)
            });
        } catch (error) {
            console.error("Error fetching energy stats:", error);
        }
    }, [inverterId, generationData]);

    useEffect(() => {
        fetchEnergyStats();
    }, [generationData]);

    // Pulsing Component for Live Indicators
    const PulsingIndicator = ({ colorClass }) => {
        const pulse = useSharedValue(0.6);
        useEffect(() => {
            pulse.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true);
        }, []);

        const animatedStyle = useAnimatedStyle(() => ({
            opacity: pulse.value,
            transform: [{ scale: interpolate(pulse.value, [0.6, 1], [0.8, 1.1]) }]
        }));

        return <Animated.View style={animatedStyle} className={`w-2 h-2 rounded-full mr-2 ${colorClass}`} />;
    };

    const StatusCard = ({ title, value, unit, icon, color, bgColor }) => (
        <View className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 mb-3" style={{ width: (SCREEN_WIDTH - 48) / 2 }}>
            <View className={`w-10 h-10 rounded-xl justify-center items-center mb-2 ${bgColor} border border-white`}>
                <Ionicons name={icon} size={20} color={color} />
            </View>
            <Text className="text-gray-400 text-[9px] font-black uppercase tracking-widest mb-1">{title}</Text>
            <View className="flex-row items-baseline">
                <Text className="text-xl font-black text-gray-900 leading-none">{value}</Text>
                <Text className="text-[10px] font-bold text-gray-400 ml-1">{unit}</Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            {/* Header */}
            <View className="px-5 py-4 bg-white border-b border-gray-100 flex-row items-center justify-between shadow-sm z-10">
                <View className="flex-row items-center flex-1 mr-2">
                    <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3 p-2 -ml-2 rounded-full active:bg-gray-100">
                        <Ionicons name="arrow-back" size={22} color="#1F2937" />
                    </TouchableOpacity>
                    <View className="flex-1">
                        <Text className="text-lg font-bold text-gray-900" numberOfLines={1}>{inverterName || "Inverter Monitor"}</Text>
                        <View className="flex-row items-center mt-0.5">
                            <View className={`w-1.5 h-1.5 rounded-full mr-1.5 ${gridConnected === null ? "bg-gray-400" : gridConnected ? "bg-green-500" : "bg-red-500"}`} />
                            <Text className="text-[10px] text-gray-500 font-medium" numberOfLines={1}>
                                ID: {inverterId} • {gridConnected === null ? "..." : gridConnected ? "Connected" : "Offline"}
                            </Text>
                        </View>
                    </View>
                </View>

                <View className="flex-row items-center shrink-0">
                    <TouchableOpacity
                        onPress={() => navigation.navigate("Analytics", { inverterId, inverterName, serialNumber })}
                        className="bg-orange-50 p-1.5 rounded-full border border-orange-100 mr-2"
                    >
                        <Ionicons name="stats-chart" size={18} color="#E97451" />
                    </TouchableOpacity>
                    <View className={`${gridConnected === false ? "bg-red-50" : "bg-green-50"} px-2 py-1 rounded-full border ${gridConnected === false ? "border-red-100" : "border-green-100"} flex-row items-center`}>
                        <PulsingIndicator colorClass={gridConnected === false ? "bg-red-500" : "bg-green-500"} />
                        <Text className={`${gridConnected === false ? "text-red-700" : "text-green-700"} text-[10px] font-bold uppercase tracking-wider`}>
                            {gridConnected === false ? "OFFLINE" : "LIVE"}
                        </Text>
                    </View>
                </View>
            </View>

            <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 30 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={["#E97451"]} />}
            >
                {loading && !refreshing ? (
                    <View className="h-60 justify-center items-center">
                        <ActivityIndicator size="large" color="#E97451" />
                        <Text className="text-gray-400 mt-4 text-sm">Connecting to inverter...</Text>
                    </View>
                ) : latestReading ? (
                    <View className="px-4 pt-6">
                        {/* Last Update */}
                        <View className="flex-row justify-between items-center mb-6 px-1">
                            <Text className="text-gray-400 text-xs">
                                Last updated: {lastUpdated ? format(lastUpdated, "hh:mm:ss a") : "Just now"}
                            </Text>
                            <View className="flex-row items-center">
                                <Ionicons name="sync-outline" size={12} color="#9CA3AF" />
                                <Text className="text-gray-400 text-xs ml-1">Live Feed</Text>
                            </View>
                        </View>

                        {/* Energy Statistics Box - Orange Section */}
                        <TouchableOpacity
                            onPress={() => navigation.navigate("Analytics", { inverterId, inverterName, serialNumber, initialTimeframe: "weekly" })}
                            activeOpacity={0.9}
                            className="bg-orange-500 rounded-[32px] p-6 shadow-xl mb-6 relative overflow-hidden"
                        >
                            {/* Decorative glow */}
                            <View className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />

                            <View className="flex-row justify-between items-start mb-6">
                                <View>
                                    <Text className="text-orange-100 text-[11px] font-black uppercase tracking-widest">Today's Total</Text>
                                    <Text className="text-orange-200 text-[8px] font-bold uppercase tracking-widest mt-0.5">24h Cumulative</Text>
                                </View>
                                <View className="items-end">
                                    <View className="flex-row items-baseline">
                                        <Text className="text-white text-3xl font-black">{energyStats.today}</Text>
                                        <Text className="text-orange-100 text-xs font-bold ml-1">kWh</Text>
                                    </View>
                                    <View className={`flex-row items-center mt-1 ${gridConnected === false ? "bg-white/10" : "bg-white/20"} px-2 py-0.5 rounded-full`}>
                                        <PulsingIndicator colorClass={gridConnected === false ? "bg-red-400" : "bg-green-400"} />
                                        <Text className="text-white text-[8px] font-black uppercase">
                                            {gridConnected === false ? "Offline" : "Live Update"}
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            <View className="h-[1px] bg-white/20 my-4" />

                            <View className="flex-row justify-between items-end">
                                <View>
                                    <View className="flex-row items-center mb-1">
                                        <Text className="text-orange-100 text-[9px] font-black uppercase tracking-widest">1 Week Generation</Text>
                                        <Ionicons name="chevron-forward" size={10} color="rgba(255,255,255,0.5)" className="ml-1" />
                                    </View>
                                    <View className="flex-row items-baseline">
                                        <Text className="text-white text-xl font-black">{energyStats.weekly}</Text>
                                        <Text className="text-orange-100 text-[10px] font-bold ml-1">kWh</Text>
                                    </View>
                                </View>
                                <View className="bg-white/10 p-1.5 rounded-xl">
                                    <MaterialCommunityIcons name="lightning-bolt-outline" size={20} color="white" />
                                </View>
                            </View>
                        </TouchableOpacity>

                        {/* Primary Metric - Power Gauge */}
                        <View className="bg-white rounded-[32px] p-6 shadow-xl shadow-black/5 border border-gray-100 mb-6 relative overflow-hidden">
                            {/* Decorative background glow */}
                            <View className="absolute -right-16 -top-16 w-40 h-40 bg-orange-100/30 rounded-full blur-3xl" />
                            <View className="absolute -left-16 -bottom-16 w-40 h-40 bg-blue-100/30 rounded-full blur-3xl" />

                            <View className="flex-row justify-between items-center mb-0 px-1 relative z-10">
                                <View>
                                    <Text className="text-gray-900 text-lg font-black tracking-tight">Real-time </Text>
                                    <Text className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Active Output</Text>
                                </View>
                                <View className={`${gridConnected === false ? "bg-red-50 border-red-100" : "bg-green-50 border-green-100"} px-3 py-1 rounded-full border flex-row items-center`}>
                                    <PulsingIndicator colorClass={gridConnected === false ? "bg-red-500" : "bg-green-500"} />
                                    <Text className={`${gridConnected === false ? "text-red-700" : "text-green-700"} text-[9px] font-black uppercase tracking-widest`}>
                                        {gridConnected === false ? "Offline" : "Online"}
                                    </Text>
                                </View>
                            </View>

                            <PowerGauge value={gridConnected === false ? 0 : parseFloat(latestReading.power || 0)} max={3000} />
                        </View>

                        {/* Secondary Metrics */}
                        <View className="flex-row flex-wrap justify-between mt-6">
                            <StatusCard
                                title="Voltage"
                                value={gridConnected === false ? "0.0" : parseFloat(latestReading.voltage).toFixed(1)}
                                unit="V"
                                icon="flash-outline"
                                color="#F59E0B"
                                bgColor="bg-amber-100"
                            />
                            <StatusCard
                                title="Current"
                                value={gridConnected === false ? "0.00" : parseFloat(latestReading.current).toFixed(2)}
                                unit="A"
                                icon="pulse-outline"
                                color="#3B82F6"
                                bgColor="bg-blue-100"
                            />
                            <StatusCard
                                title="Temperature"
                                value={gridConnected === false ? "N/A" : latestReading.temperature}
                                unit={gridConnected === false ? "" : "°C"}
                                icon="thermometer-outline"
                                color="#EF4444"
                                bgColor="bg-red-100"
                            />
                            <StatusCard
                                title="Grid Status"
                                value={gridConnected === null ? "..." : gridConnected ? "ON" : "OFF"}
                                unit=""
                                icon={gridConnected ? "save-outline" : "alert-circle-outline"}
                                color={gridConnected ? "#10B981" : "#EF4444"}
                                bgColor={gridConnected ? "bg-green-100" : "bg-red-100"}
                            />
                        </View>

                        {/* Chart */}
                        <View className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mt-6 mb-6">
                            <View className="flex-row justify-between items-center mb-4 px-2">
                                <Text className="text-base font-bold text-gray-800">Generation Trend (10s)</Text>
                                <View className="bg-gray-100 px-2 py-1 rounded-md">
                                    <Text className="text-xs text-gray-500">Live Samples</Text>
                                </View>
                            </View>

                            {chartData && (
                                <LineChart
                                    data={chartData}
                                    width={width - 64}
                                    height={220}
                                    yAxisSuffix=" W"
                                    chartConfig={{
                                        backgroundColor: "#ffffff",
                                        backgroundGradientFrom: "#ffffff",
                                        backgroundGradientTo: "#ffffff",
                                        decimalPlaces: 0,
                                        color: (opacity = 1) => `rgba(233, 116, 81, ${opacity})`,
                                        labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
                                        style: { borderRadius: 16 },
                                        propsForDots: { r: "4", strokeWidth: "2", stroke: "#E97451" },
                                    }}
                                    bezier
                                    style={{ marginVertical: 8, borderRadius: 16 }}
                                />
                            )}
                        </View>

                        {/* Data Table */}
                        <View className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6">
                            <Text className="text-base font-bold text-gray-800 mb-4 px-2">Detailed Readings</Text>

                            <View className="flex-row border-b border-gray-200 pb-2 mb-2">
                                <Text className="flex-1 text-xs font-bold text-gray-500 text-center">Time</Text>
                                <Text className="flex-1 text-xs font-bold text-gray-500 text-center">Voltage (V)</Text>
                                <Text className="flex-1 text-xs font-bold text-gray-500 text-center">Current (A)</Text>
                                <Text className="flex-1 text-xs font-bold text-gray-500 text-center">Power (W)</Text>
                            </View>

                            <ScrollView style={{ maxHeight: 350 }} nestedScrollEnabled showsVerticalScrollIndicator>
                                {generationData.map((item, index) => (
                                    <View
                                        key={index}
                                        className={`flex-row py-3 border-b border-gray-50 ${index % 2 === 0 ? "bg-gray-50/50" : "bg-white"}`}
                                    >
                                        <Text className="flex-1 text-xs text-gray-700 text-center">
                                            {format(new Date(item.timestamp), "HH:mm:ss")}
                                        </Text>
                                        <Text className="flex-1 text-xs text-gray-700 text-center font-medium">
                                            {parseFloat(item.voltage).toFixed(1)}
                                        </Text>
                                        <Text className="flex-1 text-xs text-gray-700 text-center font-medium">
                                            {parseFloat(item.current).toFixed(2)}
                                        </Text>
                                        <Text className="flex-1 text-xs text-orange-500 text-center font-bold">
                                            {parseFloat(item.power).toFixed(0)}
                                        </Text>
                                    </View>
                                ))}

                                {generationData.length === 0 && (
                                    <View className="py-10 items-center">
                                        <Text className="text-gray-400 text-xs">No entries found</Text>
                                    </View>
                                )}
                            </ScrollView>
                        </View>
                    </View>
                ) : (
                    <View className="items-center justify-center py-20 px-10 opacity-70">
                        <View className="bg-gray-100 p-6 rounded-full mb-4">
                            <Ionicons name="bar-chart-outline" size={48} color="#9CA3AF" />
                        </View>
                        <Text className="text-gray-800 font-bold text-lg mb-2 text-center">No Data Available</Text>
                        <Text className="text-gray-500 text-center leading-5">
                            We couldn't find any recent data for this inverter. Please check if the device is online.
                        </Text>
                        <TouchableOpacity
                            onPress={fetchGenerationData}
                            className="mt-6 bg-gray-800 px-6 py-3 rounded-xl active:bg-gray-700"
                        >
                            <Text className="text-white font-semibold">Retry Connection</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}