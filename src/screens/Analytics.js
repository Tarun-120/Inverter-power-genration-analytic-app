import React, { useState } from "react";
import { View, Text, TouchableOpacity, StatusBar } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import HourlyAnalytics from "./analytics/HourlyAnalytics";
import WeeklyAnalytics from "./analytics/WeeklyAnalytics";
import MonthlyAnalytics from "./analytics/MonthlyAnalytics";
import DailyAnalytics from "./analytics/DailyAnalytics";
import YearlyAnalytics from "./analytics/YearlyAnalytics";

const TABS = [
  { id: "hourly", label: "Hourly", icon: "time-outline" },
  { id: "daily", label: "Daily", icon: "calendar-sharp" },
  { id: "weekly", label: "Weekly", icon: "calendar-outline" },
  { id: "monthly", label: "Monthly", icon: "calendar" },
  { id: "yearly", label: "Yearly", icon: "earth" },
];

export default function Analytics({ navigation, route }) {
  const params = route.params || {};
  const inverterId = params.inverterId || 115;
  const inverterName = params.inverterName || `Inverter ${inverterId}`;
  const serialNumber = params.serialNumber || null;

  const [activeTab, setActiveTab] = useState(params.initialTimeframe || "hourly");

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View className="px-5 py-4 bg-white border-b border-gray-100 flex-row items-center justify-between shadow-sm">
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 -ml-2 rounded-full active:bg-gray-100"
          >
            <Ionicons name="arrow-back" size={24} color="#1F2937" />
          </TouchableOpacity>
          <View>
            <Text className="text-xl font-bold text-gray-900"> Analytics</Text>
            <Text className="text-xs text-gray-500">{inverterName}</Text>
          </View>
        </View>
      </View>

      {/* Tab Selector */}
      <View className="bg-white py-4 px-5 shadow-sm border-b border-gray-100">
        <View className="flex-row bg-gray-100 rounded-2xl p-1">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[
                  {
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    paddingVertical: 12,
                    borderRadius: 12,
                  },
                  isActive
                    ? {
                      backgroundColor: "#f97316", // orange-500
                      shadowColor: "#fed7aa", // orange-200
                      shadowOffset: { width: 0, height: 10 },
                      shadowOpacity: 0.25,
                      shadowRadius: 20,
                      elevation: 10, // Android shadow equivalent for lg
                    }
                    : { backgroundColor: "transparent" },
                ]}
              >
                <Ionicons
                  name={tab.icon}
                  size={18}
                  color={isActive ? "white" : "#64748B"}
                />
                <Text
                  className={`ml-2 font-black text-sm ${isActive ? "text-white" : "text-gray-500"
                    }`}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Tab Content */}
      {activeTab === "hourly" ? (
        <HourlyAnalytics inverterId={inverterId} serialNumber={serialNumber} />
      ) : activeTab === "daily" ? (
        <DailyAnalytics inverterId={inverterId} serialNumber={serialNumber} />
      ) : activeTab === "weekly" ? (
        <WeeklyAnalytics inverterId={inverterId} inverterName={inverterName} serialNumber={serialNumber} />
      ) : activeTab === "monthly" ? (
        <MonthlyAnalytics inverterId={inverterId} serialNumber={serialNumber} />
      ) : (
        <YearlyAnalytics inverterId={inverterId} serialNumber={serialNumber} />
      )}
    </SafeAreaView>
  );
}