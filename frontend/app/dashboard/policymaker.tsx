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

interface PolicymakerDashboardData {
  user: any;
  compliance_stats: {
    total_catches: number;
    compliant_catches: number;
    violations: number;
    compliance_rate: number;
  };
  recent_violations: any[];
  active_fishermen: number;
  active_journeys: number;
}

export default function PolicymakerDashboard() {
  const [dashboardData, setDashboardData] = useState<PolicymakerDashboardData | null>(null);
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

      const response = await axios.get(`${API_BASE_URL}/api/dashboard/policymaker`, {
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
            <Ionicons name="analytics" size={48} color="#00B4D8" />
            <Text style={styles.loadingText}>Loading Analytics...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  const complianceRate = dashboardData?.compliance_stats?.compliance_rate || 0;
  const getComplianceColor = (rate: number) => {
    if (rate >= 80) return '#34C759';
    if (rate >= 60) return '#FFCC00';
    return '#FF3B30';
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#001D3D', '#003566', '#0077B6']} style={styles.gradient}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.welcomeText}>Policy Dashboard</Text>
              <Text style={styles.userName}>{dashboardData?.user?.full_name || 'Policymaker'}</Text>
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
          {/* Compliance Overview */}
          <View style={styles.overviewContainer}>
            <Text style={styles.sectionTitle}>Compliance Overview</Text>
            <View style={styles.statsGrid}>
              <View style={[styles.statCard, styles.primaryStat]}>
                <Ionicons name="fish" size={32} color="#FFFFFF" />
                <Text style={styles.statValue}>{dashboardData?.compliance_stats?.total_catches || 0}</Text>
                <Text style={styles.statLabel}>Total Catches</Text>
              </View>

              <View style={[styles.statCard, styles.successStat]}>
                <Ionicons name="checkmark-circle" size={32} color="#FFFFFF" />
                <Text style={styles.statValue}>{dashboardData?.compliance_stats?.compliant_catches || 0}</Text>
                <Text style={styles.statLabel}>Compliant</Text>
              </View>

              <View style={[styles.statCard, styles.warningStat]}>
                <Ionicons name="warning" size={32} color="#FFFFFF" />
                <Text style={styles.statValue}>{dashboardData?.compliance_stats?.violations || 0}</Text>
                <Text style={styles.statLabel}>Violations</Text>
              </View>

              <View style={[styles.statCard, { backgroundColor: getComplianceColor(complianceRate) }]}>
                <Ionicons name="analytics" size={32} color="#FFFFFF" />
                <Text style={styles.statValue}>{complianceRate.toFixed(1)}%</Text>
                <Text style={styles.statLabel}>Compliance Rate</Text>
              </View>
            </View>
          </View>

          {/* Real-time Monitoring */}
          <View style={styles.monitoringContainer}>
            <Text style={styles.sectionTitle}>Real-time Monitoring</Text>
            <View style={styles.monitoringGrid}>
              <View style={styles.monitoringCard}>
                <View style={styles.monitoringCardHeader}>
                  <Ionicons name="people" size={24} color="#00B4D8" />
                  <Text style={styles.monitoringCardTitle}>Active Fishermen</Text>
                </View>
                <Text style={styles.monitoringCardValue}>{dashboardData?.active_fishermen || 0}</Text>
                <Text style={styles.monitoringCardSubtext}>Currently registered and active</Text>
              </View>

              <View style={styles.monitoringCard}>
                <View style={styles.monitoringCardHeader}>
                  <Ionicons name="boat" size={24} color="#00B4D8" />
                  <Text style={styles.monitoringCardTitle}>Active Journeys</Text>
                </View>
                <Text style={styles.monitoringCardValue}>{dashboardData?.active_journeys || 0}</Text>
                <Text style={styles.monitoringCardSubtext}>Vessels currently at sea</Text>
              </View>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActionsContainer}>
            <Text style={styles.sectionTitle}>Management Tools</Text>
            <View style={styles.quickActionsGrid}>
              <TouchableOpacity 
                style={[styles.quickActionCard, styles.primaryAction]}
                onPress={() => router.push('/features/compliance-monitor')}
              >
                <Ionicons name="shield-checkmark" size={28} color="#FFFFFF" />
                <Text style={styles.quickActionText}>Compliance Monitor</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.quickActionCard, styles.secondaryAction]}
                onPress={() => router.push('/features/geofencing-admin')}
              >
                <Ionicons name="location" size={28} color="#FFFFFF" />
                <Text style={styles.quickActionText}>Geofencing Admin</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.quickActionCard, styles.accentAction]}
                onPress={() => router.push('/features/alerts-manager')}
              >
                <Ionicons name="notifications" size={28} color="#FFFFFF" />
                <Text style={styles.quickActionText}>Alert Manager</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.quickActionCard, styles.warningAction]}
                onPress={() => router.push('/features/model-upload')}
              >
                <Ionicons name="cloud-upload" size={28} color="#FFFFFF" />
                <Text style={styles.quickActionText}>Upload Models</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Recent Violations */}
          <View style={styles.violationsContainer}>
            <Text style={styles.sectionTitle}>Recent Violations</Text>
            {dashboardData?.recent_violations && dashboardData.recent_violations.length > 0 ? (
              dashboardData.recent_violations.slice(0, 5).map((violation: any, index: number) => (
                <View key={violation.id || index} style={styles.violationCard}>
                  <View style={styles.violationHeader}>
                    <View style={styles.violationTypeContainer}>
                      <Ionicons name="warning" size={20} color="#FF3B30" />
                      <Text style={styles.violationSpecies}>{violation.fish_species}</Text>
                    </View>
                    <Text style={styles.violationDate}>
                      {new Date(violation.timestamp).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.violationDetails}>
                    <Text style={styles.violationDetail}>Weight: {violation.weight} kg</Text>
                    <Text style={styles.violationDetail}>Quantity: {violation.quantity}</Text>
                    <Text style={styles.violationDetail}>Status: {violation.compliance_status}</Text>
                  </View>
                  {violation.location && (
                    <Text style={styles.violationLocation}>
                      Location: {violation.location.lat?.toFixed(4)}, {violation.location.lon?.toFixed(4)}
                    </Text>
                  )}
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-circle" size={48} color="#34C759" />
                <Text style={styles.emptyStateText}>No recent violations</Text>
                <Text style={styles.emptyStateSubtext}>All fishermen are complying with regulations</Text>
              </View>
            )}
          </View>

          {/* Sustainability Metrics */}
          <View style={styles.sustainabilityContainer}>
            <Text style={styles.sectionTitle}>Sustainability Index</Text>
            <View style={styles.sustainabilityCard}>
              <View style={styles.sustainabilityHeader}>
                <Ionicons name="leaf" size={24} color="#34C759" />
                <Text style={styles.sustainabilityTitle}>Marine Health Status</Text>
              </View>
              <View style={styles.sustainabilityIndicators}>
                <View style={styles.sustainabilityIndicator}>
                  <Text style={styles.indicatorLabel}>Fish Stock Level</Text>
                  <View style={styles.indicatorBar}>
                    <View style={[styles.indicatorFill, { width: '75%', backgroundColor: '#34C759' }]} />
                  </View>
                  <Text style={styles.indicatorValue}>Good (75%)</Text>
                </View>
                
                <View style={styles.sustainabilityIndicator}>
                  <Text style={styles.indicatorLabel}>Biodiversity Index</Text>
                  <View style={styles.indicatorBar}>
                    <View style={[styles.indicatorFill, { width: '68%', backgroundColor: '#FFCC00' }]} />
                  </View>
                  <Text style={styles.indicatorValue}>Moderate (68%)</Text>
                </View>

                <View style={styles.sustainabilityIndicator}>
                  <Text style={styles.indicatorLabel}>Compliance Score</Text>
                  <View style={styles.indicatorBar}>
                    <View style={[styles.indicatorFill, { width: `${complianceRate}%`, backgroundColor: getComplianceColor(complianceRate) }]} />
                  </View>
                  <Text style={styles.indicatorValue}>{complianceRate.toFixed(1)}%</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Bottom Actions */}
          <View style={styles.bottomActions}>
            <TouchableOpacity 
              style={styles.bottomActionButton}
              onPress={() => router.push('/features/analytics')}
            >
              <Ionicons name="bar-chart" size={20} color="#00B4D8" />
              <Text style={styles.bottomActionText}>View Analytics</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.bottomActionButton}
              onPress={() => router.push('/features/reports')}
            >
              <Ionicons name="document-text" size={20} color="#00B4D8" />
              <Text style={styles.bottomActionText}>Generate Reports</Text>
            </TouchableOpacity>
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
  overviewContainer: {
    marginBottom: 32,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: (width - 60) / 2,
    aspectRatio: 1.2,
    borderRadius: 16,
    padding: 16,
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
  primaryStat: {
    backgroundColor: '#00B4D8',
  },
  successStat: {
    backgroundColor: '#34C759',
  },
  warningStat: {
    backgroundColor: '#FF3B30',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  statLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.9,
  },
  monitoringContainer: {
    marginBottom: 32,
  },
  monitoringGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  monitoringCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.3)',
  },
  monitoringCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  monitoringCardTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
    flex: 1,
  },
  monitoringCardValue: {
    color: '#00B4D8',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  monitoringCardSubtext: {
    color: '#90E0EF',
    fontSize: 12,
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
  violationsContainer: {
    marginBottom: 32,
  },
  violationCard: {
    backgroundColor: 'rgba(255,59,48,0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  violationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  violationTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  violationSpecies: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  violationDate: {
    color: '#90E0EF',
    fontSize: 14,
  },
  violationDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  violationDetail: {
    color: '#90E0EF',
    fontSize: 14,
  },
  violationLocation: {
    color: '#90E0EF',
    fontSize: 12,
    fontStyle: 'italic',
  },
  sustainabilityContainer: {
    marginBottom: 32,
  },
  sustainabilityCard: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(52,199,89,0.3)',
  },
  sustainabilityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sustainabilityTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  sustainabilityIndicators: {
    gap: 16,
  },
  sustainabilityIndicator: {
    marginBottom: 16,
  },
  indicatorLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  indicatorBar: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
    marginBottom: 4,
  },
  indicatorFill: {
    height: '100%',
    borderRadius: 4,
  },
  indicatorValue: {
    color: '#90E0EF',
    fontSize: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    color: '#34C759',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    color: '#90E0EF',
    fontSize: 14,
    textAlign: 'center',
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