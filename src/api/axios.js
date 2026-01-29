import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define your base URL here
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://13.201.114.43/api/"; // Fallback if env not set

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000, // 15 seconds timeout
  headers: {
    "Content-Type": "application/json",
  },
});

// Add a request interceptor
axiosInstance.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default axiosInstance;