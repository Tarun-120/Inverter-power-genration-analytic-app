import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import Login from "../screens/login";
import SignUp from "../screens/sign-up";
import Home from "../screens/home";
import InverterDetails from "../screens/InverterDetails";
import Analytics from "../screens/Analytics";
import PowerSummary from "../screens/PowerSummary";
import Chatbot from "../screens/Chatbot";


const Stack = createNativeStackNavigator();

const AppNavigator = () => {
    console.log("AppNavigator: Rendering full stack for diagnostic review...");
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Login" component={Login} />
            <Stack.Screen name="SignUp" component={SignUp} />
            <Stack.Screen name="Home" component={Home} />
            <Stack.Screen name="InverterDetails" component={InverterDetails} />
            <Stack.Screen name="Analytics" component={Analytics} />
            <Stack.Screen name="PowerSummary" component={PowerSummary} />
            <Stack.Screen name="Chatbot" component={Chatbot} />

        </Stack.Navigator>
    );
};

export default AppNavigator;
