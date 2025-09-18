import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const { width } = Dimensions.get('window');
const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface DashboardData {
  user: any;
  recent_catches: any[];
  active_journey: any;
  active_alerts: any[];
}

export default function FishermanDashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchDashboardData = async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      if (!token) {
        router.replace('/auth/login');
        return;
      }

      const response = await axios.get(`${API_BASE_URL}/api/dashboard/fisherman`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setDashboardData(response.data);
    } catch (error: any) {
      console.error('Dashboard fetch error:', error);
      if (error.response?.status === 401) {
        await AsyncStorage.clear();
        router.replace('/auth/login');
      } else {
        Alert.alert('Error', 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            router.replace('/auth/login');
          },
        },
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#001D3D', '#003566', '#0077B6']} style={styles.gradient}>
          <View style={styles.loadingContainer}>
            <Ionicons name="fish" size={48} color="#00B4D8" />
            <Text style={styles.loadingText}>Loading Dashboard...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#001D3D', '#003566', '#0077B6']} style={styles.gradient}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.welcomeText}>Welcome back,</Text>
              <Text style={styles.userName}>{dashboardData?.user?.full_name || 'Fisherman'}</Text>
            </View>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          {/* Quick Actions */}
          <View style={styles.quickActionsContainer}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.quickActionsGrid}>
              <TouchableOpacity 
                style={[styles.quickActionCard, styles.primaryAction]}
                onPress={() => router.push('/features/fish-forecast')}
              >
                <Ionicons name="analytics" size={28} color="#FFFFFF" />
                <Text style={styles.quickActionText}>AI Fish Forecast</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.quickActionCard, styles.secondaryAction]}
                onPress={() => router.push('/features/market-prices')}
              >
                <Ionicons name="trending-up" size={28} color="#FFFFFF" />
                <Text style={styles.quickActionText}>Market Prices</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.quickActionCard, styles.accentAction]}
                onPress={() => router.push('/features/catch-log')}
              >
                <Ionicons name="camera" size={28} color="#FFFFFF" />
                <Text style={styles.quickActionText}>Log Catch</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.quickActionCard, styles.warningAction]}
                onPress={() => router.push('/features/ai-assistant')}
              >
                <Ionicons name="chatbubble-ellipses" size={28} color="#FFFFFF" />
                <Text style={styles.quickActionText}>AI Assistant</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Active Journey */}
          {dashboardData?.active_journey && (
            <View style={styles.journeyContainer}>
              <Text style={styles.sectionTitle}>Active Journey</Text>
              <View style={styles.journeyCard}>
                <View style={styles.journeyHeader}>
                  <Ionicons name="boat" size={24} color="#00B4D8" />
                  <Text style={styles.journeyTitle}>Journey in Progress</Text>
                </View>
                <View style={styles.journeyStats}>
                  <View style={styles.journeyStat}>
                    <Text style={styles.journeyStatValue}>
                      {dashboardData.active_journey.distance_traveled?.toFixed(1) || '0.0'} km
                    </Text>
                    <Text style={styles.journeyStatLabel}>Distance</Text>
                  </View>
                  <View style={styles.journeyStat}>
                    <Text style={styles.journeyStatValue}>
                      {dashboardData.active_journey.fuel_consumed?.toFixed(1) || '0.0'} L
                    </Text>
                    <Text style={styles.journeyStatLabel}>Fuel Used</Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.journeyButton}
                  onPress={() => router.push('/features/journey-tracking')}
                >
                  <Text style={styles.journeyButtonText}>View Journey</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Alerts */}
          {dashboardData?.active_alerts && dashboardData.active_alerts.length > 0 && (
            <View style={styles.alertsContainer}>
              <Text style={styles.sectionTitle}>Safety Alerts</Text>
              {dashboardData.active_alerts.slice(0, 3).map((alert: any, index: number) => (
                <View key={alert.id || index} style={[
                  styles.alertCard,
                  alert.severity === 'critical' && styles.criticalAlert,
                  alert.severity === 'high' && styles.highAlert,
                ]}>
                  <View style={styles.alertHeader}>
                    <Ionicons 
                      name={getAlertIcon(alert.type)} 
                      size={20} 
                      color={getAlertColor(alert.severity)} 
                    />
                    <Text style={styles.alertTitle}>{alert.title}</Text>
                  </View>
                  <Text style={styles.alertMessage}>{alert.message}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Recent Catches */}
          <View style={styles.recentCatchesContainer}>
            <Text style={styles.sectionTitle}>Recent Catches</Text>
            {dashboardData?.recent_catches && dashboardData.recent_catches.length > 0 ? (
              dashboardData.recent_catches.slice(0, 5).map((catch_item: any, index: number) => (
                <View key={catch_item.id || index} style={styles.catchCard}>
                  <View style={styles.catchHeader}>
                    <Text style={styles.catchSpecies}>{catch_item.fish_species}</Text>
                    <View style={[
                      styles.complianceStatus,
                      catch_item.compliance_status === 'compliant' ? styles.compliant : styles.violation
                    ]}>
                      <Text style={styles.complianceText}>
                        {catch_item.compliance_status === 'compliant' ? 'Compliant' : 'Violation'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.catchDetails}>
                    <Text style={styles.catchDetail}>Weight: {catch_item.weight} kg</Text>
                    <Text style={styles.catchDetail}>Quantity: {catch_item.quantity}</Text>
                    <Text style={styles.catchDetail}>
                      Date: {new Date(catch_item.timestamp).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="fish-outline" size={48} color="#90E0EF" />
                <Text style={styles.emptyStateText}>No catches logged yet</Text>
                <TouchableOpacity 
                  style={styles.emptyStateButton}
                  onPress={() => router.push('/features/catch-log')}
                >
                  <Text style={styles.emptyStateButtonText}>Log Your First Catch</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Bottom Actions */}
          <View style={styles.bottomActions}>
            <TouchableOpacity 
              style={styles.bottomActionButton}
              onPress={() => router.push('/features/journey-tracking')}
            >
              <Ionicons name="navigate" size={20} color="#00B4D8" />
              <Text style={styles.bottomActionText}>Start Journey</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.bottomActionButton}
              onPress={() => router.push('/features/geofencing')}
            >
              <Ionicons name="location" size={20} color="#00B4D8" />
              <Text style={styles.bottomActionText}>Check Boundaries</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const getAlertIcon = (type: string) => {
  switch (type) {
    case 'weather': return 'thunderstorm';
    case 'boundary': return 'warning';
    case 'safety': return 'shield-checkmark';
    case 'market': return 'trending-up';
    default: return 'information-circle';
  }
};

const getAlertColor = (severity: string) => {
  switch (severity) {
    case 'critical': return '#FF3B30';
    case 'high': return '#FF9500';
    case 'medium': return '#FFCC00';
    case 'low': return '#34C759';
    default: return '#007AFF';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 18,
    marginTop: 16,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    color: '#90E0EF',
    fontSize: 16,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  logoutButton: {
    padding: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  quickActionsContainer: {
    marginBottom: 32,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    width: (width - 60) / 2,
    aspectRatio: 1,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  primaryAction: {
    backgroundColor: '#00B4D8',
  },
  secondaryAction: {
    backgroundColor: '#0077B6',
  },
  accentAction: {
    backgroundColor: '#03DAC6',
  },
  warningAction: {
    backgroundColor: '#FF6B35',
  },
  quickActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 12,
  },
  journeyContainer: {
    marginBottom: 32,
  },
  journeyCard: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.3)',
  },
  journeyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  journeyTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  journeyStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  journeyStat: {
    alignItems: 'center',
  },
  journeyStatValue: {
    color: '#00B4D8',
    fontSize: 24,
    fontWeight: 'bold',
  },
  journeyStatLabel: {
    color: '#90E0EF',
    fontSize: 14,
    marginTop: 4,
  },
  journeyButton: {
    backgroundColor: '#00B4D8',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  journeyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  alertsContainer: {
    marginBottom: 32,
  },
  alertCard: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  criticalAlert: {
    borderLeftColor: '#FF3B30',
    backgroundColor: 'rgba(255,59,48,0.1)',
  },
  highAlert: {
    borderLeftColor: '#FF9500',
    backgroundColor: 'rgba(255,149,0,0.1)',
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  alertMessage: {
    color: '#90E0EF',
    fontSize: 14,
    lineHeight: 20,
  },
  recentCatchesContainer: {
    marginBottom: 32,
  },
  catchCard: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  catchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  catchSpecies: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  complianceStatus: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  compliant: {
    backgroundColor: 'rgba(52,199,89,0.2)',
  },
  violation: {
    backgroundColor: 'rgba(255,59,48,0.2)',
  },
  complianceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  catchDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  catchDetail: {
    color: '#90E0EF',
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    color: '#90E0EF',
    fontSize: 16,
    marginTop: 16,
    marginBottom: 20,
  },
  emptyStateButton: {
    backgroundColor: '#00B4D8',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  bottomActionButton: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  bottomActionText: {
    color: '#00B4D8',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
});