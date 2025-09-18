import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import axios from 'axios';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const FISH_SPECIES = [
  'Pomfret', 'Tuna', 'Sardine', 'Mackerel', 'Kingfish', 
  'Snapper', 'Rohu', 'Catla', 'Hilsa', 'Prawns', 'Lobster', 'Crab'
];

interface CatchFormData {
  fish_species: string;
  quantity: string;
  weight: string;
  photo_base64: string | null;
  location: { lat: number; lon: number } | null;
}

export default function CatchLogScreen() {
  const [formData, setFormData] = useState<CatchFormData>({
    fish_species: '',
    quantity: '',
    weight: '',
    photo_base64: null,
    location: null,
  });
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [showSpeciesDropdown, setShowSpeciesDropdown] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const router = useRouter();

  const getCurrentLocation = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required for catch logging');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const coords = {
        lat: location.coords.latitude,
        lon: location.coords.longitude,
      };
      setFormData(prev => ({ ...prev, location: coords }));
      Alert.alert('Success', 'Location captured successfully');
    } catch (error) {
      console.error('Location error:', error);
      Alert.alert('Location Error', 'Could not get your current location');
    } finally {
      setLocationLoading(false);
    }
  };

  const takePicture = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Camera permission is required to take photos');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setFormData(prev => ({ 
          ...prev, 
          photo_base64: `data:image/jpeg;base64,${result.assets[0].base64}` 
        }));
        Alert.alert('Success', 'Photo captured successfully');
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Camera Error', 'Could not access camera');
    }
  };

  const selectFromGallery = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Gallery permission is required to select photos');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setFormData(prev => ({ 
          ...prev, 
          photo_base64: `data:image/jpeg;base64,${result.assets[0].base64}` 
        }));
        Alert.alert('Success', 'Photo selected successfully');
      }
    } catch (error) {
      console.error('Gallery error:', error);
      Alert.alert('Gallery Error', 'Could not access gallery');
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      'Add Photo',
      'Choose an option',
      [
        { text: 'Camera', onPress: takePicture },
        { text: 'Gallery', onPress: selectFromGallery },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const validateForm = () => {
    if (!formData.fish_species || !formData.quantity || !formData.weight) {
      Alert.alert('Missing Information', 'Please fill in all required fields');
      return false;
    }

    if (isNaN(parseFloat(formData.quantity)) || parseFloat(formData.quantity) <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a valid quantity');
      return false;
    }

    if (isNaN(parseFloat(formData.weight)) || parseFloat(formData.weight) <= 0) {
      Alert.alert('Invalid Weight', 'Please enter a valid weight');
      return false;
    }

    if (!formData.location) {
      Alert.alert('Location Required', 'Please capture your current location');
      return false;
    }

    return true;
  };

  const logCatch = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('access_token');
      if (!token) {
        router.replace('/auth/login');
        return;
      }

      const catchData = {
        fish_species: formData.fish_species,
        quantity: parseFloat(formData.quantity),
        weight: parseFloat(formData.weight),
        location: formData.location,
        photo_base64: formData.photo_base64,
      };

      const response = await axios.post(
        `${API_BASE_URL}/api/catch-log`,
        catchData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setAnalysisResult(response.data);
      
      Alert.alert(
        'Catch Logged Successfully!',
        `Compliance Status: ${response.data.compliance_status}\n${response.data.message}`,
        [
          {
            text: 'View Market Recommendation',
            onPress: () => router.push('/features/market-prices'),
          },
          {
            text: 'Log Another Catch',
            onPress: () => {
              setFormData({
                fish_species: '',
                quantity: '',
                weight: '',
                photo_base64: null,
                location: null,
              });
              setAnalysisResult(null);
            },
          },
          {
            text: 'Back to Dashboard',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      console.error('Catch logging error:', error);
      Alert.alert('Error', 'Failed to log catch. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectFishSpecies = (species: string) => {
    setFormData(prev => ({ ...prev, fish_species: species }));
    setShowSpeciesDropdown(false);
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
          <Text style={styles.headerTitle}>Log Catch</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Form Container */}
          <View style={styles.formContainer}>
            <Text style={styles.formTitle}>Record Your Catch</Text>
            <Text style={styles.formSubtitle}>
              AI will analyze compliance and suggest best markets
            </Text>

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

            {/* Quantity Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Quantity (pieces) *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter number of fish/pieces"
                placeholderTextColor="#90E0EF"
                value={formData.quantity}
                onChangeText={(text) => setFormData(prev => ({ ...prev, quantity: text }))}
                keyboardType="numeric"
              />
            </View>

            {/* Weight Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Total Weight (kg) *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter total weight in kg"
                placeholderTextColor="#90E0EF"
                value={formData.weight}
                onChangeText={(text) => setFormData(prev => ({ ...prev, weight: text }))}
                keyboardType="numeric"
              />
            </View>

            {/* Photo Section */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Catch Photo (Optional)</Text>
              <TouchableOpacity 
                style={styles.photoButton}
                onPress={showImageOptions}
              >
                {formData.photo_base64 ? (
                  <View style={styles.photoPreview}>
                    <Image source={{ uri: formData.photo_base64 }} style={styles.previewImage} />
                    <View style={styles.photoOverlay}>
                      <Ionicons name="camera" size={24} color="#FFFFFF" />
                      <Text style={styles.photoOverlayText}>Change Photo</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="camera" size={40} color="#90E0EF" />
                    <Text style={styles.photoPlaceholderText}>Add Photo</Text>
                    <Text style={styles.photoSubtext}>For AI species detection</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Location Section */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Location *</Text>
              <TouchableOpacity 
                style={styles.locationButton}
                onPress={getCurrentLocation}
                disabled={locationLoading}
              >
                {locationLoading ? (
                  <ActivityIndicator size="small" color="#00B4D8" />
                ) : (
                  <Ionicons name="location" size={20} color="#00B4D8" />
                )}
                <Text style={styles.locationButtonText}>
                  {formData.location 
                    ? `${formData.location.lat.toFixed(4)}, ${formData.location.lon.toFixed(4)}`
                    : 'Capture Current Location'
                  }
                </Text>
                {formData.location && (
                  <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                )}
              </TouchableOpacity>
            </View>

            {/* Submit Button */}
            <TouchableOpacity 
              style={styles.submitButton}
              onPress={logCatch}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.submitButtonText}>Log Catch</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Analysis Result */}
          {analysisResult && (
            <View style={styles.resultContainer}>
              <Text style={styles.resultTitle}>Analysis Complete</Text>
              
              <View style={[
                styles.complianceCard,
                analysisResult.compliance_status === 'compliant' 
                  ? styles.compliantCard 
                  : styles.violationCard
              ]}>
                <View style={styles.complianceHeader}>
                  <Ionicons 
                    name={analysisResult.compliance_status === 'compliant' ? "checkmark-circle" : "warning"} 
                    size={24} 
                    color="#FFFFFF" 
                  />
                  <Text style={styles.complianceStatus}>
                    {analysisResult.compliance_status === 'compliant' ? 'COMPLIANT' : 'VIOLATION'}
                  </Text>
                </View>
                <Text style={styles.complianceMessage}>
                  {analysisResult.message}
                </Text>
              </View>

              {/* Market Recommendation */}
              {analysisResult.market_recommendation && (
                <View style={styles.marketCard}>
                  <View style={styles.marketHeader}>
                    <Ionicons name="trending-up" size={20} color="#34C759" />
                    <Text style={styles.marketTitle}>Best Market Recommendation</Text>
                  </View>
                  <Text style={styles.marketName}>
                    {analysisResult.market_recommendation.mandi_name}
                  </Text>
                  <View style={styles.marketDetails}>
                    <Text style={styles.marketDetail}>
                      Price: ₹{analysisResult.market_recommendation.predicted_net_price_inr_per_kg}/kg
                    </Text>
                    <Text style={styles.marketDetail}>
                      Distance: {analysisResult.market_recommendation.distance_km} km
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Tips Section */}
          <View style={styles.tipsContainer}>
            <Text style={styles.tipsTitle}>💡 Pro Tips</Text>
            <View style={styles.tipsList}>
              <View style={styles.tipItem}>
                <Ionicons name="camera" size={16} color="#00B4D8" />
                <Text style={styles.tipText}>Take clear photos for better AI species detection</Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="location" size={16} color="#00B4D8" />
                <Text style={styles.tipText}>Accurate location helps with compliance tracking</Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="scale" size={16} color="#00B4D8" />
                <Text style={styles.tipText}>Weigh catch immediately for best accuracy</Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="time" size={16} color="#00B4D8" />
                <Text style={styles.tipText}>Log catches as soon as possible</Text>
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
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  formSubtitle: {
    color: '#90E0EF',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
    position: 'relative',
  },
  inputLabel: {
    color: '#FFFFFF',
    fontSize: 16,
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
  photoButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(144,224,239,0.3)',
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  photoPreview: {
    position: 'relative',
    height: 200,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  photoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOverlayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  photoPlaceholder: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  photoPlaceholderText: {
    color: '#90E0EF',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  photoSubtext: {
    color: '#90E0EF',
    fontSize: 12,
    marginTop: 4,
    opacity: 0.8,
  },
  locationButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(144,224,239,0.3)',
  },
  locationButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    marginLeft: 12,
    flex: 1,
  },
  submitButton: {
    backgroundColor: '#00B4D8',
    paddingVertical: 18,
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
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  resultContainer: {
    marginBottom: 24,
  },
  resultTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  complianceCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  compliantCard: {
    backgroundColor: 'rgba(52,199,89,0.2)',
    borderWidth: 1,
    borderColor: '#34C759',
  },
  violationCard: {
    backgroundColor: 'rgba(255,59,48,0.2)',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  complianceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  complianceStatus: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  complianceMessage: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
  },
  marketCard: {
    backgroundColor: 'rgba(52,199,89,0.1)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(52,199,89,0.3)',
  },
  marketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  marketTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  marketName: {
    color: '#34C759',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  marketDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  marketDetail: {
    color: '#90E0EF',
    fontSize: 14,
  },
  tipsContainer: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  tipsTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  tipsList: {
    gap: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tipText: {
    color: '#90E0EF',
    fontSize: 14,
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
});