import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ScrollView,
  Alert,
  ActivityIndicator,
  Dimensions,
  Animated,
  Easing
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { postData } from '../api/apis';

// Professional Enterprise Theme (same colors)
const THEME = {
  primary: '#1A365D',
  primaryLight: '#2D5A87',
  primaryDark: '#0F2A44',
  accent: '#E97451',
  accentLight: '#FF8A65',
  accentDark: '#D84315',
  white: '#FFFFFF',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  textPrimary: '#1A202C',
  textSecondary: '#4A5568',
  textTertiary: '#718096',
  textMuted: '#A0AEC0',
  border: '#E2E8F0',
  borderFocus: '#E97451',
  divider: '#EDF2F7',
  success: '#00C851',
  error: '#FF3547',
  warning: '#FFB300',
};

const Signup = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [department, setDepartment] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [role, setRole] = useState('RFQFiller');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));

  // Animations
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [scaleAnim] = useState(new Animated.Value(0.9));

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);

  // Responsive dimensions
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });
    return () => subscription.remove();
  }, []);

  const isSmallScreen = dimensions.width < 380;

  const handleSignup = async () => {
    // Basic validation
    if (!email || !password || !firstName || !lastName || !department || !contactNumber) {
      Alert.alert('Required Fields', 'Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const userData = {
        email: email.trim(),
        password,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        department: department.trim(),
        contact_number: contactNumber.replace(/\D/g, ''),
        role,
      };

      const response = await postData('/auth/signup/', userData);

      // postData returns response.data directly
      // If we are here, it meant success (2xx) or the API logic in postData didn't throw.
      // Usually postData in apis.js throws if error.

      Alert.alert('Success', 'Account created successfully. Please login.');
      navigation.navigate('Login');

    } catch (error) {
      console.error("Signup Error:", error);
      // apis.js throws new Error(message), so we just use error.message
      Alert.alert('Registration Failed', error.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderInput = (label, value, setValue, placeholder, icon, secure = false, showPass, setShowPass, keyboardType = 'default') => (
    <View className="flex-1 mb-3">
      <Text className="text-xs font-semibold text-gray-700 mb-1 ml-1">{label}</Text>
      <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-lg h-10 px-3">
        <MaterialIcons name={icon} size={16} color="#64748B" style={{ marginRight: 8 }} />
        <TextInput
          className="flex-1 text-sm text-gray-800"
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          value={value}
          onChangeText={setValue}
          secureTextEntry={secure && !showPass}
          keyboardType={keyboardType}
          autoCapitalize={secure || keyboardType === 'email-address' ? 'none' : 'words'}
        />
        {secure && (
          <TouchableOpacity onPress={() => setShowPass(!showPass)}>
            <MaterialIcons name={showPass ? 'visibility' : 'visibility-off'} size={18} color="#64748B" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC]">
      <StatusBar backgroundColor="#F8FAFC" barStyle="dark-content" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
          <View className="flex-1 justify-center p-6">

            <Animated.View
              style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
            >
              {/* Header */}
              <View className="items-center mb-6">
                {/* Replaced Image with simple text or icon to save space if needed, keeping Image for branding as per user wish (implied) but making it smaller */}
                <Image
                  source={require('../../assets/icon.png')}
                  className="w-24 h-12 mb-2"
                  resizeMode="contain"
                />
                <Text className="text-2xl font-bold text-gray-900">Create Account</Text>
                <Text className="text-xs text-gray-500 mt-1">Sign up to get started</Text>
              </View>

              {/* Form Grid */}
              <View>
                {/* Row 1: Names */}
                <View className="flex-row space-x-3">
                  {renderInput('First Name', firstName, setFirstName, 'First', 'person-outline')}
                  {renderInput('Last Name', lastName, setLastName, 'Last', 'person-outline')}
                </View>

                {/* Email */}
                {renderInput('Email', email, setEmail, 'name@example.com', 'email', false, null, null, 'email-address')}

                {/* Row 2: Dept & Contact */}
                <View className="flex-row space-x-3">
                  {renderInput('Department', department, setDepartment, 'Engineering', 'business')}
                  {renderInput('Mobile', contactNumber, setContactNumber, '9876543210', 'phone', false, null, null, 'phone-pad')}
                </View>

                {/* Password */}
                {renderInput('Password', password, setPassword, '********', 'lock-outline', true, showPassword, setShowPassword)}

                {/* Confirm Password */}
                {renderInput('Confirm Password', confirmPassword, setConfirmPassword, '********', 'lock-outline', true, showConfirmPassword, setShowConfirmPassword)}

                {/* Submit */}
                <TouchableOpacity
                  onPress={handleSignup}
                  disabled={isLoading}
                  className={`mt-4 rounded-xl overflow-hidden ${isLoading ? 'opacity-70' : ''}`}
                >
                  <LinearGradient
                    colors={['#E97451', '#D84315']}
                    className="py-3 items-center justify-center"
                  >
                    {isLoading ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <Text className="text-base font-bold text-white">Sign Up</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Login Link */}
                <View className="flex-row justify-center mt-4">
                  <Text className="text-sm text-gray-500">Already a member? </Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                    <Text className="text-sm font-bold text-[#E97451]">Log In</Text>
                  </TouchableOpacity>
                </View>

              </View>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Signup;