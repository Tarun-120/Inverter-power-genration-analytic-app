

import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialIcons } from "@expo/vector-icons";
import { postData } from "../api/apis";

export default function Login({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiMessage, setApiMessage] = useState(null);   // ← new: will hold API message
  const [isSuccess, setIsSuccess] = useState(false);    // ← to style success vs error

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(40)).current;

  // animation on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    // Basic client-side validation
    if (!email || !password) {
      setApiMessage("Please enter email and password");
      setIsSuccess(false);
      return;
    }

    setLoading(true);
    setApiMessage(null);        // clear previous message
    setIsSuccess(false);

    try {
      const res = await postData("/auth/signin/", { email, password });

      // Adjust these lines according to your real API response structure
      const token = res?.data?.tokens?.access;
      const message = res?.data?.message || "Login successful!";   // ← take message from API if available

      if (token) {
        setApiMessage(message);
        setIsSuccess(true);

        await AsyncStorage.setItem("userToken", token);

        // Small delay to let user see success message
        setTimeout(() => {
          navigation.replace("Home");
        }, 1200);
      } else {
        // unexpected case - no token but status 200
        throw new Error("No access token received");
      }
    } catch (err) {
      // Try to get the most meaningful message from API
      const errorMessage =
        err?.response?.data?.message ||           // most common in DRF / modern APIs
        err?.response?.data?.detail ||
        err?.response?.data?.non_field_errors?.[0] ||
        err?.message ||
        "Login failed. Please try again.";

      setApiMessage(errorMessage);
      setIsSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
          className="px-6 py-8"
        >
          <Animated.View
            style={{
              opacity: fade,
              transform: [{ translateY: slide }],
            }}
            className="bg-white rounded-3xl p-7 shadow-xl"
          >
            {/* Logo & Title */}
            <View className="items-center mb-6">
              <Image
                source={require("../../assets/favicon.png")}
                className="w-20 h-20 mb-4"
                resizeMode="contain"
              />
              <Text className="text-3xl font-bold text-slate-800">
                Welcome Back
              </Text>
              <Text className="text-slate-500 text-center mt-2">
                Sign in to continue
              </Text>
            </View>

            {/* API Message (success OR error) */}
            {apiMessage && (
              <View
                className={`p-4 rounded-xl mb-5 flex-row items-center border ${isSuccess
                  ? "bg-green-50 border-green-200"
                  : "bg-red-50 border-red-200"
                  }`}
              >
                <MaterialIcons
                  name={isSuccess ? "check-circle" : "error-outline"}
                  size={22}
                  color={isSuccess ? "#10B981" : "#EF4444"}
                />
                <Text
                  className={`ml-3 flex-1 text-sm font-medium ${isSuccess ? "text-green-700" : "text-red-600"
                    }`}
                >
                  {apiMessage}
                </Text>
              </View>
            )}

            {/* Email */}
            <Text className="text-sm font-semibold mb-2 text-slate-700">
              Email
            </Text>
            <View className="flex-row items-center border border-slate-300 rounded-xl px-4 mb-4 bg-slate-50">
              <MaterialIcons name="email" size={20} color="#888" />
              <TextInput
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setApiMessage(null); // clear message when user types
                }}
                placeholder="Enter email"
                className="flex-1 ml-3 py-3"
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            {/* Password */}
            <Text className="text-sm font-semibold mb-2 text-slate-700">
              Password
            </Text>
            <View className="flex-row items-center border border-slate-300 rounded-xl px-4 bg-slate-50">
              <MaterialIcons name="lock-outline" size={20} color="#888" />
              <TextInput
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setApiMessage(null);
                }}
                placeholder="Enter password"
                className="flex-1 ml-3 py-3"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialIcons
                  name={showPassword ? "visibility" : "visibility-off"}
                  size={20}
                  color="#666"
                />
              </TouchableOpacity>
            </View>

            {/* Forgot Password */}
            <TouchableOpacity className="items-end mt-3 mb-6">
              <Text className="text-orange-500 font-semibold">
                Forgot password?
              </Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity onPress={handleLogin} disabled={loading}>
              <LinearGradient
                colors={["#E97451", "#D84315"]}
                className="py-4 rounded-xl items-center"
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold text-lg">
                    Sign In Securely
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Sign Up link */}
            <View className="flex-row justify-center mt-6">
              <Text className="text-slate-500">Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate("SignUp")}>
                <Text className="text-orange-500 font-bold">Create Account</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}