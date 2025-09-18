import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface MandiRecommendation {
  mandi_name: string;
  distance_km: number;
  mandi_price_inr_per_kg: number;
  transport_cost_inr_per_kg: number;
  predicted_net_price_inr_per_kg: number;
  state: string;
}

interface MarketPriceData {
  fish_species: string;
  port: string;
  quantity: number;
  recommendations: MandiRecommendation[];
  best_mandi: MandiRecommendation;
  timestamp: string;
}

const FISH_SPECIES = [
  'Pomfret', 'Tuna', 'Sardine', 'Mackerel', 'Kingfish', 
  'Snapper', 'Rohu', 'Catla', 'Hilsa', 'Prawns'
];

const MAJOR_PORTS = [
  'Mumbai', 'Chennai', 'Kochi', 'Visakhapatnam', 'Kolkata',
  'Mangalore', 'Tuticorin', 'Paradip', 'Kandla', 'Goa'
];

export default function MarketPricesScreen() {
  const [marketData, setMarketData] = useState<MarketPriceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fish_species: '',
    port: '',
    quantity: '',
  });
  const [showSpeciesDropdown, setShowSpeciesDropdown] = useState(false);
  const [showPortDropdown, setShowPortDropdown] = useState(false);
  const router = useRouter();

  const fetchMarketPrices = async () => {
    if (!formData.fish_species || !formData.port || !formData.quantity) {
      Alert.alert('Missing Information', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('access_token');
      if (!token) {
        router.replace('/auth/login');
        return;
      }

      const response = await axios.post(
        `${API_BASE_URL}/api/market-price`,
        {
          fish_species: formData.fish_species,
          port: formData.port,
          quantity: parseFloat(formData.quantity),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMarketData(response.data);
    } catch (error: any) {
      console.error('Market price error:', error);
      Alert.alert('Error', 'Failed to fetch market prices');
    } finally {
      setLoading(false);
    }
  };

  const selectFishSpecies = (species: string) => {
    setFormData(prev => ({ ...prev, fish_species: species }));
    setShowSpeciesDropdown(false);
  };

  const selectPort = (port: string) => {
    setFormData(prev => ({ ...prev, port: port }));
    setShowPortDropdown(false);
  };

  const getPriceColor = (price: number) => {
    if (price >= 400) return '#34C759';
    if (price >= 300) return '#FFCC00';
    if (price >= 200) return '#FF9500';
    return '#FF3B30';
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
          <Text style={styles.headerTitle}>Market Prices</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Input Form */}
          <View style={styles.formContainer}>
            <Text style={styles.formTitle}>Get Best Mandi Prices</Text>
            
            {/* Fish Species Selector */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Fish Species *</Text>
              <TouchableOpacity 
                style={styles.selectorButton}
                onPress={() => setShowSpeciesDropdown(!showSpeciesDropdown)}
              >
                <Text style={[
                  styles.selectorText,
                  !formData.fish_species && styles.placeholderText
                ]}>
                  {formData.fish_species || 'Select Fish Species'}
                </Text>
                <Ionicons 
                  name={showSpeciesDropdown ? "chevron-up" : "chevron-down"} 
                  size={20} 
                  color="#90E0EF" 
                />
              </TouchableOpacity>
              
              {showSpeciesDropdown && (
                <View style={styles.dropdown}>
                  {FISH_SPECIES.map((species) => (
                    <TouchableOpacity
                      key={species}
                      style={styles.dropdownItem}
                      onPress={() => selectFishSpecies(species)}
                    >
                      <Text style={styles.dropdownItemText}>{species}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Port Selector */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Port/Location *</Text>
              <TouchableOpacity 
                style={styles.selectorButton}
                onPress={() => setShowPortDropdown(!showPortDropdown)}
              >
                <Text style={[
                  styles.selectorText,
                  !formData.port && styles.placeholderText
                ]}>
                  {formData.port || 'Select Port'}
                </Text>
                <Ionicons 
                  name={showPortDropdown ? "chevron-up" : "chevron-down"} 
                  size={20} 
                  color="#90E0EF" 
                />
              </TouchableOpacity>
              
              {showPortDropdown && (
                <View style={styles.dropdown}>
                  {MAJOR_PORTS.map((port) => (
                    <TouchableOpacity
                      key={port}
                      style={styles.dropdownItem}
                      onPress={() => selectPort(port)}
                    >
                      <Text style={styles.dropdownItemText}>{port}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Quantity Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Quantity (kg) *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter quantity in kg"
                placeholderTextColor="#90E0EF"
                value={formData.quantity}
                onChangeText={(text) => setFormData(prev => ({ ...prev, quantity: text }))}
                keyboardType="numeric"
              />
            </View>

            {/* Search Button */}
            <TouchableOpacity 
              style={styles.searchButton}
              onPress={fetchMarketPrices}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="search" size={20} color="#FFFFFF" />
                  <Text style={styles.searchButtonText}>Find Best Prices</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Best Recommendation */}
          {marketData?.best_mandi && (
            <View style={styles.bestRecommendationContainer}>
              <Text style={styles.sectionTitle}>🏆 Best Recommendation</Text>
              <View style={styles.bestMandiCard}>
                <View style={styles.bestMandiHeader}>
                  <Ionicons name="trophy" size={24} color="#FFD700" />
                  <Text style={styles.bestMandiName}>{marketData.best_mandi.mandi_name}</Text>
                </View>
                <View style={styles.bestMandiDetails}>
                  <View style={styles.priceRow}>
                    <Text style={styles.priceLabel}>Net Price:</Text>
                    <Text style={[
                      styles.priceValue,
                      { color: getPriceColor(marketData.best_mandi.predicted_net_price_inr_per_kg) }
                    ]}>
                      ₹{marketData.best_mandi.predicted_net_price_inr_per_kg}/kg
                    </Text>
                  </View>
                  <View style={styles.detailsGrid}>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Market Price</Text>
                      <Text style={styles.detailValue}>₹{marketData.best_mandi.mandi_price_inr_per_kg}/kg</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Transport Cost</Text>
                      <Text style={styles.detailValue}>₹{marketData.best_mandi.transport_cost_inr_per_kg}/kg</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Distance</Text>
                      <Text style={styles.detailValue}>{marketData.best_mandi.distance_km} km</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>State</Text>
                      <Text style={styles.detailValue}>{marketData.best_mandi.state}</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* All Recommendations */}
          {marketData?.recommendations && marketData.recommendations.length > 1 && (
            <View style={styles.allRecommendationsContainer}>
              <Text style={styles.sectionTitle}>All Market Options</Text>
              {marketData.recommendations.map((mandi, index) => (
                <View key={index} style={styles.mandiCard}>
                  <View style={styles.mandiHeader}>
                    <Text style={styles.mandiName}>{mandi.mandi_name}</Text>
                    <View style={styles.rankContainer}>
                      <Text style={styles.rankText}>#{index + 1}</Text>
                    </View>
                  </View>
                  <View style={styles.mandiDetails}>
                    <View style={styles.priceRow}>
                      <Text style={styles.priceLabel}>Net Price:</Text>
                      <Text style={[
                        styles.priceValue,
                        { color: getPriceColor(mandi.predicted_net_price_inr_per_kg) }
                      ]}>
                        ₹{mandi.predicted_net_price_inr_per_kg}/kg
                      </Text>
                    </View>
                    <View style={styles.mandiSubDetails}>
                      <Text style={styles.subDetail}>
                        Market: ₹{mandi.mandi_price_inr_per_kg}/kg | 
                        Transport: ₹{mandi.transport_cost_inr_per_kg}/kg | 
                        {mandi.distance_km} km
                      </Text>
                      <Text style={styles.subDetail}>{mandi.state}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Earnings Calculator */}
          {marketData?.best_mandi && formData.quantity && (
            <View style={styles.calculatorContainer}>
              <Text style={styles.sectionTitle}>💰 Estimated Earnings</Text>
              <View style={styles.calculatorCard}>
                <View style={styles.calculatorRow}>
                  <Text style={styles.calculatorLabel}>Quantity:</Text>
                  <Text style={styles.calculatorValue}>{formData.quantity} kg</Text>
                </View>
                <View style={styles.calculatorRow}>
                  <Text style={styles.calculatorLabel}>Best Net Price:</Text>
                  <Text style={styles.calculatorValue}>
                    ₹{marketData.best_mandi.predicted_net_price_inr_per_kg}/kg
                  </Text>
                </View>
                <View style={[styles.calculatorRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total Earnings:</Text>
                  <Text style={styles.totalValue}>
                    ₹{(parseFloat(formData.quantity) * marketData.best_mandi.predicted_net_price_inr_per_kg).toLocaleString()}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Action Buttons */}
          {marketData && (
            <View style={styles.actionsContainer}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => router.push('/features/catch-log')}
              >
                <Ionicons name="camera" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Log This Catch</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionButton, styles.secondaryButton]}
                onPress={() => router.push('/features/journey-tracking')}
              >
                <Ionicons name="navigate" size={20} color="#00B4D8" />
                <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>Navigate to Mandi</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Market Trends Info */}
          <View style={styles.trendsContainer}>
            <Text style={styles.sectionTitle}>📈 Market Insights</Text>
            <View style={styles.trendsCard}>
              <View style={styles.trendItem}>
                <Ionicons name="trending-up" size={20} color="#34C759" />
                <Text style={styles.trendText}>Fish prices are 15% higher this week</Text>
              </View>
              <View style={styles.trendItem}>
                <Ionicons name="time" size={20} color="#FFCC00" />
                <Text style={styles.trendText}>Best selling time: 6 AM - 10 AM</Text>
              </View>
              <View style={styles.trendItem}>
                <Ionicons name="calendar" size={20} color="#007AFF" />
                <Text style={styles.trendText}>Weekend demand typically 20% higher</Text>
              </View>
            </View>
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
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  formContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 20,
    marginVertical: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.3)',
  },
  formTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
    position: 'relative',
  },
  inputLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  selectorButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(144,224,239,0.3)',
  },
  selectorText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  placeholderText: {
    color: '#90E0EF',
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,29,61,0.95)',
    borderRadius: 12,
    marginTop: 4,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: 'rgba(144,224,239,0.3)',
    zIndex: 1000,
  },
  dropdownItem: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  dropdownItemText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  textInput: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(144,224,239,0.3)',
  },
  searchButton: {
    backgroundColor: '#00B4D8',
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#00B4D8',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  bestRecommendationContainer: {
    marginBottom: 24,
  },
  bestMandiCard: {
    backgroundColor: 'rgba(255,215,0,0.1)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: '#FFD700',
    shadowColor: '#FFD700',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  bestMandiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  bestMandiName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
    flex: 1,
  },
  bestMandiDetails: {
    marginTop: 8,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  priceLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailItem: {
    width: '48%',
    marginBottom: 8,
  },
  detailLabel: {
    color: '#90E0EF',
    fontSize: 12,
    marginBottom: 4,
  },
  detailValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  allRecommendationsContainer: {
    marginBottom: 24,
  },
  mandiCard: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  mandiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mandiName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  rankContainer: {
    backgroundColor: 'rgba(0,180,216,0.3)',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  rankText: {
    color: '#00B4D8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  mandiDetails: {
    marginTop: 8,
  },
  mandiSubDetails: {
    marginTop: 8,
  },
  subDetail: {
    color: '#90E0EF',
    fontSize: 12,
    marginBottom: 4,
  },
  calculatorContainer: {
    marginBottom: 24,
  },
  calculatorCard: {
    backgroundColor: 'rgba(52,199,89,0.1)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(52,199,89,0.3)',
  },
  calculatorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  calculatorLabel: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  calculatorValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  totalValue: {
    color: '#34C759',
    fontSize: 20,
    fontWeight: 'bold',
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
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  secondaryButtonText: {
    color: '#00B4D8',
  },
  trendsContainer: {
    marginBottom: 24,
  },
  trendsCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 16,
  },
  trendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  trendText: {
    color: '#90E0EF',
    fontSize: 14,
    marginLeft: 12,
    flex: 1,
  },
});