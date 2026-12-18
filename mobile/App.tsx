import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { LoginScreen } from './src/screens/LoginScreen';
import { PlacesScreen } from './src/screens/PlacesScreen';
import { PlannerScreen } from './src/screens/PlannerScreen';
import { ProPassScreen } from './src/screens/ProPassScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { TourDetailScreen } from './src/screens/TourDetailScreen';
import { TrackingAlertsScreen } from './src/screens/TrackingAlertsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#64748b',
        headerStyle: { backgroundColor: '#fff' },
        headerTitleStyle: { fontWeight: '700' },
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'compass-outline';
          if (route.name === 'Trips') iconName = 'compass-outline';
          else if (route.name === 'Alerts') iconName = 'navigate-outline';
          else if (route.name === 'Places') iconName = 'star-outline';
          else if (route.name === 'ProPass') iconName = 'card-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Trips" component={PlannerScreen} options={{ title: 'RoutePulse Trips' }} />
      <Tab.Screen name="Alerts" component={TrackingAlertsScreen} options={{ title: 'GPS & Alerts' }} />
      <Tab.Screen name="Places" component={PlacesScreen} options={{ title: 'Places & Reviews' }} />
      <Tab.Screen name="ProPass" component={ProPassScreen} options={{ title: 'Pro Pass' }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {user ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="TourDetail"
            component={TourDetailScreen}
            options={{ title: 'Itinerary & Companion' }}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create Account' }} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
