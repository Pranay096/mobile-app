import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import axios from 'axios';

const { width } = Dimensions.get('window');
const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface FishingZone {
  lat: number;
  lon: number;
  score: number;
  species: string[];
}

interface ForecastData {
  location: { lat: number; lon: number };
  date: string;
  fishing_zones: FishingZone[];
  recommendation: string;
  optimal_times: string[];
  weather_status: string;
  ai_response: string;
}

export default function FishForecastScreen() {
  const [forecastData, setForecastData] = useState<ForecastData | null>(null);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const router = useRouter();

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required for accurate forecasting');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const coords = {
        lat: location.coords.latitude,
        lon: location.coords.longitude,
      };
      setUserLocation(coords);
      
      // Auto-fetch forecast for current location
      await fetchFishForecast(coords);
    } catch (error) {
      console.error('Location error:', error);
      Alert.alert('Location Error', 'Could not get your current location');
    } finally {
      setLocationLoading(false);
    }
  };

  const fetchFishForecast = async (location: { lat: number; lon: number }) => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('access_token');
      if (!token) {
        router.replace('/auth/login');
        return;
      }

      const response = await axios.post(
        `${API_BASE_URL}/api/fish-forecast`,
        {
          location: location,
          date: new Date().toISOString().split('T')[0],
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setForecastData(response.data);
    } catch (error: any) {
      console.error('Forecast error:', error);
      Alert.alert('Error', 'Failed to fetch fish forecast');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return '#34C759';
    if (score >= 6) return '#FFCC00';
    if (score >= 4) return '#FF9500';
    return '#FF3B30';
  };

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation.toLowerCase()) {
      case 'go': return '#34C759';
      case 'caution': return '#FFCC00';
      case 'no-go': return '#FF3B30';
      default: return '#007AFF';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#001D3D', '#003566', '#0077B6']} style={styles.gradient}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>AI Fish Forecast</Text>
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={getCurrentLocation}
            disabled={locationLoading}
          >
            <Ionicons 
              name="refresh" 
              size={24} 
              color={locationLoading ? "#90E0EF" : "#FFFFFF"} 
            />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Location Info */}
          <View style={styles.locationContainer}>
            <View style={styles.locationHeader}>
              <Ionicons name="location" size={20} color="#00B4D8" />
              <Text style={styles.locationTitle}>Current Location</Text>
            </View>
            {userLocation ? (
              <Text style={styles.locationText}>
                {userLocation.lat.toFixed(4)}°N, {userLocation.lon.toFixed(4)}°E
              </Text>
            ) : (
              <Text style={styles.locationText}>Getting location...</Text>
            )}
          </View>

          {/* Forecast Status */}
          {forecastData && (
            <View style={styles.recommendationContainer}>
              <View style={[
                styles.recommendationCard,
                { backgroundColor: getRecommendationColor(forecastData.recommendation) }
              ]}>
                <Text style={styles.recommendationText}>
                  {forecastData.recommendation}
                </Text>
                <Text style={styles.recommendationSubtext}>
                  {forecastData.weather_status}
                </Text>
              </View>
            </View>
          )}

          {/* Loading State */}
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#00B4D8" />
              <Text style={styles.loadingText}>Analyzing fishing conditions...</Text>
            </View>
          )}

          {/* Fishing Zones */}
          {forecastData?.fishing_zones && (
            <View style={styles.zonesContainer}>
              <Text style={styles.sectionTitle}>Best Fishing Zones</Text>
              {forecastData.fishing_zones.map((zone, index) => (
                <View key={index} style={styles.zoneCard}>
                  <View style={styles.zoneHeader}>
                    <View style={styles.zoneLocation}>
                      <Ionicons name="location-outline" size={16} color="#90E0EF" />
                      <Text style={styles.zoneCoords}>
                        {zone.lat.toFixed(4)}°N, {zone.lon.toFixed(4)}°E
                      </Text>
                    </View>
                    <View style={[
                      styles.scoreContainer,
                      { backgroundColor: getScoreColor(zone.score) }
                    ]}>
                      <Text style={styles.scoreText}>{zone.score}/10</Text>
                    </View>
                  </View>
                  <View style={styles.speciesContainer}>
                    <Text style={styles.speciesLabel}>Expected Species:</Text>
                    <View style={styles.speciesRow}>
                      {zone.species.map((species, idx) => (
                        <View key={idx} style={styles.speciesTag}>
                          <Text style={styles.speciesText}>{species}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Optimal Times */}
          {forecastData?.optimal_times && (
            <View style={styles.timesContainer}>
              <Text style={styles.sectionTitle}>Optimal Fishing Times</Text>
              <View style={styles.timesGrid}>
                {forecastData.optimal_times.map((time, index) => (
                  <View key={index} style={styles.timeCard}>
                    <Ionicons name="time" size={20} color="#00B4D8" />
                    <Text style={styles.timeText}>{time}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* AI Insights */}
          {forecastData?.ai_response && (
            <View style={styles.insightsContainer}>
              <Text style={styles.sectionTitle}>AI Insights</Text>
              <View style={styles.insightsCard}>
                <Ionicons name="bulb" size={24} color="#FFCC00" />
                <Text style={styles.insightsText}>{forecastData.ai_response}</Text>
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => router.push('/features/journey-tracking')}
            >
              <Ionicons name="navigate" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Start Journey</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={() => router.push('/features/market-prices')}
            >
              <Ionicons name="trending-up" size={20} color="#00B4D8" />
              <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>Check Market Prices</Text>
            </TouchableOpacity>
          </View>

          {/* Disclaimer */}
          <View style={styles.disclaimerContainer}>
            <Ionicons name="information-circle-outline" size={16} color="#90E0EF" />
            <Text style={styles.disclaimerText}>
              Forecasts are AI-generated predictions. Always check local conditions and regulations before fishing.
            </Text>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  refreshButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  locationContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 16,
    marginVertical: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.3)',
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  locationText: {
    color: '#90E0EF',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  recommendationContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  recommendationCard: {
    paddingVertical: 20,
    paddingHorizontal: 40,
    borderRadius: 25,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  recommendationText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  recommendationSubtext: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 4,
    opacity: 0.9,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#90E0EF',
    fontSize: 16,
    marginTop: 16,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  zonesContainer: {
    marginBottom: 24,
  },
  zoneCard: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  zoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  zoneLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  zoneCoords: {
    color: '#90E0EF',
    fontSize: 14,
    marginLeft: 4,
    fontFamily: 'monospace',
  },
  scoreContainer: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  scoreText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  speciesContainer: {
    marginTop: 8,
  },
  speciesLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  speciesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  speciesTag: {
    backgroundColor: 'rgba(0,180,216,0.2)',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.4)',
  },
  speciesText: {
    color: '#00B4D8',
    fontSize: 12,
    fontWeight: '600',
  },
  timesContainer: {
    marginBottom: 24,
  },
  timesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 12,
  },
  timeCard: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.3)',
  },
  timeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 8,
  },
  insightsContainer: {
    marginBottom: 24,
  },
  insightsCard: {
    backgroundColor: 'rgba(255,204,0,0.1)',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'rgba(255,204,0,0.3)',
  },
  insightsText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 12,
    flex: 1,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    backgroundColor: '#00B4D8',
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00B4D8',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  secondaryButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: '#00B4D8',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  secondaryButtonText: {
    color: '#00B4D8',
  },
  disclaimerContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  disclaimerText: {
    color: '#90E0EF',
    fontSize: 12,
    lineHeight: 16,
    marginLeft: 8,
    flex: 1,
  },
});