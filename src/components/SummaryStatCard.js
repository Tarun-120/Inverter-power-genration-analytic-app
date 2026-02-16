import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, interpolate } from 'react-native-reanimated';
import { width, normalize, isSmallDevice } from '../utils/responsive';

const SummaryStatCard = ({ title, value, unit, icon, colors, isLive }) => {
    const pulse = useSharedValue(0.6);

    useEffect(() => {
        if (isLive) {
            pulse.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true);
        }
    }, [isLive]);

    const pulseStyle = useAnimatedStyle(() => ({
        opacity: pulse.value,
        transform: [{ scale: interpolate(pulse.value, [0.6, 1], [0.8, 1.2]) }]
    }));

    return (
        <LinearGradient
            colors={colors || ['#ffffff', '#f8fafc']}
            className="flex-1 py-2 px-4 m-1 shadow-sm border border-slate-100"
            style={{ borderRadius: 28, overflow: 'hidden' }}
        >
            <View className="flex-row items-center justify-between mb-0.5">
                <View className="p-1.5 bg-white/30 rounded-lg">
                    <Ionicons name={icon} size={16} color={colors ? '#fff' : '#475569'} />
                </View>
                {isLive && (
                    <Animated.View style={pulseStyle} className="w-2 h-2 rounded-full bg-white/80" />
                )}
            </View>
            <Text className={`text-[9px] font-bold uppercase tracking-wider ${colors ? 'text-white/80' : 'text-slate-500'}`}>{title}</Text>
            <View className="flex-row items-baseline mt-0.5">
                <Text className={`text-xl font-black ${colors ? 'text-white' : 'text-slate-900'}`}>{value}</Text>
                {unit && (
                    <Text className={`text-[9px] ml-1 font-bold ${colors ? 'text-white/80' : 'text-slate-500'}`}>{unit}</Text>
                )}
            </View>
        </LinearGradient>
    );
};

export default SummaryStatCard;
