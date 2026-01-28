import React from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TestScreen = () => (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text>Navigation Test Screen (SafeAreaView No NativeWind)</Text>
        </View>
    </SafeAreaView>
);

export default TestScreen;
