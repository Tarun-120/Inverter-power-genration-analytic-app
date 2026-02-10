
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { width, normalize, isSmallDevice } from "../utils/responsive";
import { getData, postData } from "../api/apis";
import InverterCard from "../components/InverterCard"; // Make sure this path is correct

export default function Home({ navigation }) {

  const [inverters, setInverters] = useState([]);
  const [filteredInverters, setFilteredInverters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [totalGeneration, setTotalGeneration] = useState(0);

  // Modal State - Add Inverter
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    serial_number: "",
    city: "",
    state: "",
    country: "",
    manufacturer: null,
    inverter_capacity: "",
    efficiency_factor: "",
  });

  // Manufacturer Selection Modal
  const [manufacturers, setManufacturers] = useState([]);
  const [showManufModal, setShowManufModal] = useState(false);
  const [manufSearch, setManufSearch] = useState("");
  const [loadingManuf, setLoadingManuf] = useState(false);

  // Toast State
  const [toast, setToast] = useState({ visible: false, message: "", type: "success" });

  const showToast = (message, type = "success") => {
    setToast({ visible: true, message, type });
    setTimeout(() => {
      setToast({ ...toast, visible: false });
    }, 3000);
  };

  const fetchInverters = useCallback(async () => {
    try {
      if (!refreshing) setLoading(true);
      const response = await getData("/inverter/inverters/");
      const data = response.results || (Array.isArray(response) ? response : []);
      setInverters(data);
      setFilteredInverters(data);
    } catch (error) {
      console.error("Error fetching inverters:", error);
      showToast("Failed to load inverters", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshing]);

  const fetchSummary = useCallback(async () => {
    try {
      const response = await getData("/inverter/power-generation/user-summary/");
      setTotalGeneration(response.total_energy_kwh || 0);
    } catch (error) {
      console.error("Error fetching summary:", error);
    }
  }, []);

  useEffect(() => {
    fetchInverters();
    fetchSummary();
  }, [fetchInverters, fetchSummary]);

  const fetchManufacturers = useCallback(async (search = "") => {
    try {
      setLoadingManuf(true);
      const response = await getData(`/inverter/manufacturers/?search=${search}`);
      const data = response.results || (Array.isArray(response) ? response : []);
      setManufacturers(data);
    } catch (error) {
      console.error("Error fetching manufacturers:", error);
      showToast("Failed to load manufacturers", "error");
    } finally {
      setLoadingManuf(false);
    }
  }, []);

  useEffect(() => {
    if (showManufModal) {
      const timeoutId = setTimeout(() => {
        fetchManufacturers(manufSearch);
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [showManufModal, manufSearch, fetchManufacturers]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchInverters();
    fetchSummary();
  };

  const handleSearch = (text) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setFilteredInverters(inverters);
      return;
    }
    const lowerText = text.toLowerCase();
    const filtered = inverters.filter((inv) => {
      return (
        inv.name?.toLowerCase().includes(lowerText) ||
        inv.serial_number?.toLowerCase().includes(lowerText) ||
        inv.manufacturer?.company_name?.toLowerCase().includes(lowerText) ||
        inv.city?.toLowerCase().includes(lowerText)
      );
    });
    setFilteredInverters(filtered);
  };

  const handleAddInverter = async () => {
    if (!formData.name || !formData.serial_number || !formData.city || !formData.manufacturer) {
      Alert.alert("Validation Error", "Please fill in all required fields, including manufacturer.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        inverter_capacity: parseFloat(formData.inverter_capacity) || 0,
        efficiency_factor: parseFloat(formData.efficiency_factor) || 0,
      };

      await postData("/inverter/inverters/", payload);

      showToast("Inverter added successfully!", "success");
      setModalVisible(false);
      setFormData({
        name: "",
        serial_number: "",
        city: "",
        state: "",
        country: "",
        manufacturer: null,
        inverter_capacity: "",
        efficiency_factor: "",
      });
      fetchInverters();
    } catch (error) {
      console.error("Add Inverter Error:", error);
      showToast(error.message || "Failed to add inverter", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem("userToken");
              navigation.reset({
                index: 0,
                routes: [{ name: "Login" }],
              });
            } catch (error) {
              console.error("Logout error:", error);
            }
          },
        },
      ]
    );
  };

  // ... useEffects ...

  const renderFixedHeader = () => (
    <View className="bg-white pb-6 rounded-b-[36px] shadow-sm z-10">
      {/* Welcome & Logout */}
      <View className="px-5 pt-4 flex-row justify-between items-center mb-5">
        <View className="flex-row items-center flex-1 mr-2">
          <View className="w-10 h-10 bg-orange-100 rounded-full items-center justify-center mr-3 border border-orange-200 shrink-0">
            <Ionicons name="person" size={20} color="#E97451" />
          </View>
          <View className="shrink">
            <Text className="text-[10px] text-gray-500 font-medium" numberOfLines={1}>Welcome back,</Text>
            <Text className="text-sm font-bold text-gray-800" numberOfLines={1}>Solar Admin</Text>
          </View>
        </View>
        <View className="flex-row items-center space-x-2">
          <TouchableOpacity
            onPress={() => navigation.navigate("PowerSummary")}
            className="bg-orange-50 px-3 py-2 rounded-full border border-orange-100 flex-row items-center"
          >
            <Ionicons name="flash" size={16} color="#E97451" />
            <Text className="text-orange-600 font-bold ml-1 text-[10px]">
              {totalGeneration.toFixed(1)} kWh
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleLogout}
            className="bg-gray-50 p-2 rounded-full border border-gray-100"
          >
            <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Title + Add Button */}
      <View className="px-5 flex-row justify-between items-center mb-4">
        <View>
          <Text className="text-xl font-bold text-gray-900">My Plants</Text>
          <Text className="text-[10px] text-gray-500 mt-0.5">
            Active Systems: {inverters.length}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          className="bg-orange-500 px-3 py-2 rounded-xl flex-row items-center shadow-lg active:opacity-90"
        >
          <Ionicons name="add-circle" size={18} color="white" />
          <Text className="text-white font-semibold ml-1.5 text-xs">Add New</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View className="px-5">
        <View className="flex-row items-center bg-gray-50 rounded-2xl px-4 py-1.5 border border-gray-100">
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput
            placeholder="Search inverters..."
            className="flex-1 ml-3 text-base text-gray-800"
            value={searchQuery}
            onChangeText={handleSearch}
            placeholderTextColor="#9CA3AF"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch("")}>
              <Ionicons name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Fixed Header */}
      {renderFixedHeader()}

      {/* Scrollable Inverter List */}
      <View className="flex-1">
        {loading && !refreshing ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#E97451" />
            <Text className="text-gray-500 mt-4">Loading plants...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredInverters}
            keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
            renderItem={({ item }) => (
              <InverterCard
                inverter={item}
                onPress={() => {
                  navigation.navigate("InverterDetails", {
                    inverterId: item.id,
                    inverterName: item.name,
                    serialNumber: item.serial_number,
                  });
                }}
              />
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={["#E97451"]}
                tintColor="#E97451"
              />
            }
            ListEmptyComponent={() => (
              <View className="flex-1 justify-center items-center mt-20 px-4">
                <Ionicons name="cube-outline" size={48} color="#D1D5DB" />
                <Text className="text-gray-500 text-center mt-4 text-base">
                  {searchQuery
                    ? "No matching inverters found."
                    : "No inverters available. Add your first plant!"}
                </Text>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 20 }}
            initialNumToRender={10}
            windowSize={11}
          />
        )}
      </View>

      {/* Add Inverter Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 bg-black/50 justify-end"
        >
          <View className="bg-white rounded-t-3xl h-[85%] w-full">
            <View className="flex-row justify-between items-center p-5 border-b border-gray-100">
              <Text className="text-xl font-bold text-gray-800">Add New Inverter</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView className="p-5" showsVerticalScrollIndicator={false}>
              <Text className="text-sm font-semibold text-gray-700 mb-1">Inverter Name</Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 text-gray-800"
                placeholder="e.g. Plant Inverter 1"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
              />

              <Text className="text-sm font-semibold text-gray-700 mb-1">Manufacturer</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowManufModal(true);
                  if (manufacturers.length === 0) fetchManufacturers();
                }}
                className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 flex-row justify-between items-center"
              >
                <Text className={formData.manufacturer ? "text-gray-800" : "text-gray-400"}>
                  {formData.manufacturer
                    ? manufacturers.find((m) => m.id === formData.manufacturer)?.company_name ||
                    "Selected"
                    : "Select Manufacturer"}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#6B7280" />
              </TouchableOpacity>

              <Text className="text-sm font-semibold text-gray-700 mb-1">Serial Number</Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 text-gray-800"
                placeholder="e.g. INV123"
                value={formData.serial_number}
                onChangeText={(text) => setFormData({ ...formData, serial_number: text })}
              />

              <View className="flex-row space-x-4 mb-4">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-gray-700 mb-1">City</Text>
                  <TextInput
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-800"
                    placeholder="Mumbai"
                    value={formData.city}
                    onChangeText={(text) => setFormData({ ...formData, city: text })}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-gray-700 mb-1">State</Text>
                  <TextInput
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-800"
                    placeholder="MH"
                    value={formData.state}
                    onChangeText={(text) => setFormData({ ...formData, state: text })}
                  />
                </View>
              </View>

              <Text className="text-sm font-semibold text-gray-700 mb-1">Country</Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 text-gray-800"
                placeholder="India"
                value={formData.country}
                onChangeText={(text) => setFormData({ ...formData, country: text })}
              />

              <View className="flex-row space-x-4 mb-4">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-gray-700 mb-1">Capacity (W)</Text>
                  <TextInput
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-800"
                    placeholder="10"
                    keyboardType="numeric"
                    value={formData.inverter_capacity}
                    onChangeText={(text) => setFormData({ ...formData, inverter_capacity: text })}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-gray-700 mb-1">Efficiency (0-1)</Text>
                  <TextInput
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-800"
                    placeholder="0.95"
                    keyboardType="numeric"
                    value={formData.efficiency_factor}
                    onChangeText={(text) => setFormData({ ...formData, efficiency_factor: text })}
                  />
                </View>
              </View>

              <TouchableOpacity
                onPress={handleAddInverter}
                disabled={submitting}
                className={`w-full py-4 rounded-xl items-center mt-4 mb-10 ${submitting ? "bg-orange-300" : "bg-orange-500"
                  }`}
              >
                {submitting ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold text-lg">Submit Inverter</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Manufacturer Selection Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showManufModal}
        onRequestClose={() => setShowManufModal(false)}
      >
        <SafeAreaView className="flex-1 bg-black/50 justify-center items-center px-4">
          <View className="bg-white w-full max-w-md rounded-2xl h-[70%] overflow-hidden shadow-2xl">
            <View className="p-4 border-b border-gray-100 flex-row justify-between items-center bg-gray-50">
              <Text className="text-lg font-bold text-gray-800">Select Manufacturer</Text>
              <TouchableOpacity onPress={() => setShowManufModal(false)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <View className="p-4 border-b border-gray-100">
              <View className="flex-row items-center bg-gray-100 rounded-lg px-3 py-2">
                <Ionicons name="search" size={18} color="#9CA3AF" />
                <TextInput
                  className="flex-1 ml-2 text-base text-gray-800"
                  placeholder="Search manufacturers..."
                  value={manufSearch}
                  onChangeText={setManufSearch}
                  autoFocus
                />
                {manufSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setManufSearch("")}>
                    <Ionicons name="close-circle" size={16} color="#9CA3AF" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {loadingManuf ? (
              <View className="flex-1 justify-center items-center">
                <ActivityIndicator color="#E97451" size="large" />
              </View>
            ) : (
              <FlatList
                data={manufacturers}
                keyExtractor={(item) => item.id.toString()}
                className="flex-1"
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => {
                      setFormData({ ...formData, manufacturer: item.id });
                      setShowManufModal(false);
                    }}
                    className={`p-4 border-b border-gray-50 flex-row justify-between items-center ${formData.manufacturer === item.id ? "bg-orange-50" : ""
                      }`}
                  >
                    <View>
                      <Text className="font-semibold text-gray-800 text-base">
                        {item.company_name}
                      </Text>
                      {item.company_alias && (
                        <Text className="text-xs text-gray-500">{item.company_alias}</Text>
                      )}
                    </View>
                    {formData.manufacturer === item.id && (
                      <Ionicons name="checkmark" size={20} color="#E97451" />
                    )}
                  </TouchableOpacity>
                )}
                ListEmptyComponent={() => (
                  <View className="p-8 items-center">
                    <Text className="text-gray-500">No manufacturers found</Text>
                  </View>
                )}
              />
            )}
          </View>
        </SafeAreaView>
      </Modal>

      {/* Toast Notification */}
      {toast.visible && (
        <View
          className={`absolute bottom-10 left-4 right-4 p-4 rounded-xl shadow-lg flex-row items-center z-50 ${toast.type === "success" ? "bg-green-500" : "bg-red-500"
            }`}
        >
          <Ionicons
            name={toast.type === "success" ? "checkmark-circle" : "alert-circle"}
            size={24}
            color="white"
          />
          <Text className="text-white font-medium ml-3 flex-1">{toast.message}</Text>
        </View>
      )}

      {/* Floating Chatbot Button */}
      <TouchableOpacity
        onPress={() => navigation.navigate("Chatbot")}
        className="absolute bottom-6 right-6 w-14 h-14 bg-orange-500 rounded-full items-center justify-center shadow-xl z-50 active:scale-95"
      >
        <Ionicons name="chatbubble-ellipses" size={28} color="white" />
        <View className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}