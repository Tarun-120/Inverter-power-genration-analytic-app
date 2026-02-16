import "./global.css";
import "react-native-gesture-handler";
import React, { useEffect } from "react";
import { View, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as Updates from "expo-updates";
import { QueryClientProvider } from '@tanstack/react-query';
import queryClient from './src/api/queryClient';
import AppNavigator from "./src/navigation/AppNavigator";

export default function App() {
  console.log("App.js: Initializing navigation flow...");

  useEffect(() => {
    async function checkAndApplyUpdate() {
      if (__DEV__) return; // Skip update check in development mode

      try {
        const update = await Updates.checkForUpdateAsync();
        if (update.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch (error) {
        console.log("Error checking for updates:", error);
      }
    }

    checkAndApplyUpdate();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <NavigationContainer>
          <ErrorBoundary>
            <AppNavigator />
          </ErrorBoundary>
        </NavigationContainer>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

// Simple Diagnostic Error Boundary
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.log("CRITICAL ERROR CAUGHT IN APP.JS:", error);
    console.log("ERROR INFO:", errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, backgroundColor: '#FEF2F2', padding: 20, justifyContent: 'center' }}>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#991B1B' }}>Navigation Initialization Error</Text>
          <Text style={{ marginTop: 10, color: '#DC2626' }}>{this.state.error?.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}