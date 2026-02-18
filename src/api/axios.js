import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define your base URL here
const WS_URL = process.env.EXPO_PUBLIC_WS_URL || "wss://lab.ornatesolar.com/ws/";
let BASE_URL = WS_URL.replace(/^ws/, 'http').replace(/\/ws\/?$/, '/api/');

// Ensure trailing slash for proper URL joining
if (BASE_URL && !BASE_URL.endsWith("/")) {
  BASE_URL += "/";
}

console.log("Axios: Using Base URL (derived from WS):", BASE_URL);

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // Increased to 30 seconds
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