import React from 'react';
import { View, Text, StyleSheet, ImageBackground, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LandingPage() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ImageBackground
        source={{ uri: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=' }}
        style={styles.backgroundImage}
        imageStyle={styles.backgroundImageStyle}
      >
        <LinearGradient
          colors={['rgba(0,48,73,0.8)', 'rgba(0,119,190,0.9)', 'rgba(0,180,216,0.7)']}
          style={styles.gradient}
        >
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Ionicons name="fish" size={48} color="#00B4D8" />
                <Text style={styles.logoText}>BlueNet</Text>
              </View>
              <Text style={styles.tagline}>Fish Smarter. Stay Safer. Earn More.</Text>
            </View>

            {/* Hero Section */}
            <View style={styles.heroSection}>
              <Text style={styles.heroTitle}>
                AI-Powered Fisheries Management
              </Text>
              <Text style={styles.heroSubtitle}>
                Enhancing coastal fishing practices in India through advanced technology and real-time insights
              </Text>
            </View>

            {/* Features Grid */}
            <View style={styles.featuresGrid}>
              <TouchableOpacity 
                style={[styles.featureCard, styles.primaryCard]}
                onPress={() => router.push('/auth/login')}
              >
                <Ionicons name="analytics" size={32} color="#FFFFFF" />
                <Text style={styles.featureTitle}>AI Fish Forecasting</Text>
                <Text style={styles.featureDescription}>
                  Get AI predictions for best fishing spots and optimal times
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.featureCard, styles.secondaryCard]}
                onPress={() => router.push('/auth/login')}
              >
                <Ionicons name="trending-up" size={32} color="#0077B6" />
                <Text style={[styles.featureTitle, styles.darkText]}>Market Insights</Text>
                <Text style={[styles.featureDescription, styles.darkText]}>
                  Real-time market prices and best mandi recommendations
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.featureCard, styles.accentCard]}
                onPress={() => router.push('/auth/login')}
              >
                <Ionicons name="shield-checkmark" size={32} color="#FFFFFF" />
                <Text style={styles.featureTitle}>Safety Alerts</Text>
                <Text style={styles.featureDescription}>
                  Weather alerts, geofencing, and emergency communications
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.featureCard, styles.warningCard]}
                onPress={() => router.push('/auth/login')}
              >
                <Ionicons name="document-text" size={32} color="#FFFFFF" />
                <Text style={styles.featureTitle}>Compliance Logging</Text>
                <Text style={styles.featureDescription}>
                  Auto-detect fish species and track quota compliance
                </Text>
              </TouchableOpacity>
            </View>

            {/* CTA Buttons */}
            <View style={styles.ctaSection}>
              <TouchableOpacity 
                style={styles.primaryButton}
                onPress={() => router.push('/auth/login')}
              >
                <Text style={styles.primaryButtonText}>Try the Dashboard</Text>
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              </TouchableOpacity>

              <View style={styles.userTypeButtons}>
                <TouchableOpacity 
                  style={styles.secondaryButton}
                  onPress={() => router.push('/auth/register?role=fisherman')}
                >
                  <Ionicons name="boat" size={20} color="#0077B6" />
                  <Text style={styles.secondaryButtonText}>For Fishermen</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.secondaryButton}
                  onPress={() => router.push('/auth/register?role=policymaker')}
                >
                  <Ionicons name="people" size={20} color="#0077B6" />
                  <Text style={styles.secondaryButtonText}>For Policymakers</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Powered by AI • Real-time Data • Offline Support
              </Text>
              <View style={styles.languageToggle}>
                <TouchableOpacity style={styles.languageButton}>
                  <Text style={styles.languageText}>EN</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.languageButton}>
                  <Text style={styles.languageText}>हिं</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </LinearGradient>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001D3D',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  backgroundImageStyle: {
    opacity: 0.3,
  },
  gradient: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  logoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginLeft: 12,
  },
  tagline: {
    fontSize: 16,
    color: '#90E0EF',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 40,
    paddingHorizontal: 10,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 16,
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#CAF0F8',
    textAlign: 'center',
    lineHeight: 24,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  featureCard: {
    width: '48%',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: 'center',
    minHeight: 140,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  primaryCard: {
    backgroundColor: '#0077B6',
  },
  secondaryCard: {
    backgroundColor: '#90E0EF',
  },
  accentCard: {
    backgroundColor: '#03DAC6',
  },
  warningCard: {
    backgroundColor: '#FF6B35',
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  featureDescription: {
    fontSize: 12,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 16,
    opacity: 0.9,
  },
  darkText: {
    color: '#001D3D',
  },
  ctaSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  primaryButton: {
    backgroundColor: '#00B4D8',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#00B4D8',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  userTypeButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    gap: 16,
  },
  secondaryButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#90E0EF',
    flex: 1,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#90E0EF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  footerText: {
    color: '#90E0EF',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 16,
  },
  languageToggle: {
    flexDirection: 'row',
    gap: 12,
  },
  languageButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  languageText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});