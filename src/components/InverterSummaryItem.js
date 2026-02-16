import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { normalize, isSmallDevice } from '../utils/responsive';
import { getData as apiGetData } from '../api/apis';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '../api/QueryKeys';

const InverterSummaryItem = ({ name, serialNumber, energy: initialEnergy, id, gridConnected: propGridConnected }) => {
    // TanStack Query for individual grid status
    const { data: statusData } = useQuery({
        queryKey: QUERY_KEYS.GRID_STATUS(id),
        queryFn: () => apiGetData(`/inverter/inverters/${id}/grid_status/`),
        enabled: !!id && propGridConnected === undefined,
        staleTime: 1000 * 60 * 5, // 5 mins
    });

    const gridConnected = propGridConnected ?? statusData?.grid_connected ?? null;
    const energy = initialEnergy || 0; // The parent (PowerSummary) now provides live energy via cache sync

    return (
        <View className="flex-row items-center bg-white p-4 rounded-[26px] mb-3 shadow-sm border border-slate-50">
            <View className={`w-12 h-12 ${gridConnected === null ? 'bg-slate-50' : gridConnected ? 'bg-green-50' : 'bg-red-50'} rounded-full items-center justify-center mr-4`}>
                <Ionicons
                    name={gridConnected === false ? "flash-off" : "flash"}
                    size={24}
                    color={gridConnected === null ? "#94a3b8" : gridConnected ? "#10b981" : "#ef4444"}
                />
            </View>
            <View className="flex-1">
                <View className="flex-row items-center mb-0.5">
                    <Text className="text-sm font-bold text-slate-800 mr-2" numberOfLines={1}>
                        {name}
                    </Text>
                    <View className={`${gridConnected === null ? 'bg-slate-100' : gridConnected ? 'bg-green-100' : 'bg-red-100'} px-2 py-0.5 rounded-full`}>
                        <Text className={`${gridConnected === null ? 'text-slate-500' : gridConnected ? 'text-green-700' : 'text-red-700'} text-[9px] font-black uppercase`}>
                            {gridConnected === null ? "..." : gridConnected ? "ON" : "OFF"}
                        </Text>
                    </View>
                </View>
                <Text className="text-[10px] text-slate-500 font-medium">
                    SN: {serialNumber}
                </Text>
            </View>
            <View className="items-end">
                <Text className={`text-base font-bold ${gridConnected === false ? 'text-slate-400' : 'text-orange-600'}`}>
                    {energy.toFixed(2)}
                </Text>
                <Text className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    kWh
                </Text>
            </View>
        </View>
    );
};

export default InverterSummaryItem;
