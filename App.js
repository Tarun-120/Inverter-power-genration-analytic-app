import "./global.css";
import "react-native-gesture-handler";
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AppNavigator from "./src/navigation/AppNavigator";

export default function App() {
  console.log("App.js: Initializing navigation flow...");
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <ErrorBoundary>
          <AppNavigator />
        </ErrorBoundary>
      </NavigationContainer>
    </SafeAreaProvider>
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

import { View, Text } from "react-native";