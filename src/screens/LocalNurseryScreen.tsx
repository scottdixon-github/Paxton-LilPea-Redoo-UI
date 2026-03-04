import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  formatDistance,
  formatPrice,
  getNearbyNurseries,
  getStockStatus,
  Nursery,
  searchPlantAvailability,
} from '../services/nurseryService';
import { theme } from '../theme';

interface LocalNurseryScreenProps {
  onBack: () => void;
}

export function LocalNurseryScreen({ onBack }: LocalNurseryScreenProps) {
  const [nurseries, setNurseries] = useState<Nursery[]>([]);
  const [selectedNursery, setSelectedNursery] = useState<Nursery | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ nursery: Nursery; plant: any }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNurseries();
  }, []);

  const loadNurseries = async () => {
    setLoading(true);
    const nearby = await getNearbyNurseries();
    setNurseries(nearby);
    setLoading(false);
  };

  const handleNurseryPress = (nursery: Nursery) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedNursery(nursery);
  };

  const handleBackToList = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedNursery(null);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const results = await searchPlantAvailability(searchQuery);
    setSearchResults(results);
  };

  const handleCall = (phone: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Linking.openURL(`tel:${phone.replace(/[^0-9]/g, '')}`);
  };

  const handleWebsite = (website: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Linking.openURL(website);
  };

  if (selectedNursery) {
    const stockStatus = getStockStatus;
    
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBackToList}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
          <Text style={styles.largeTitle}>{selectedNursery.name}</Text>
          <View style={styles.nurseryMeta}>
            <Text style={styles.metaText}>📍 {formatDistance(selectedNursery.distance)} away</Text>
            <Text style={styles.metaText}>⭐ {selectedNursery.rating.toFixed(1)}/5.0</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Address</Text>
            <Text style={styles.infoText}>{selectedNursery.address}</Text>
            
            <Text style={styles.infoLabel}>Hours</Text>
            <Text style={styles.infoText}>{selectedNursery.hours}</Text>
            
            <Text style={styles.infoLabel}>Specialties</Text>
            <View style={styles.specialtiesContainer}>
              {selectedNursery.specialties.map((specialty, index) => (
                <View key={index} style={styles.specialtyTag}>
                  <Text style={styles.specialtyText}>{specialty}</Text>
                </View>
              ))}
            </View>

            <View style={styles.contactButtons}>
              <Pressable
                style={styles.contactButton}
                onPress={() => handleCall(selectedNursery.phone)}
              >
                <Text style={styles.contactButtonText}>📞 Call</Text>
              </Pressable>
              {selectedNursery.website && (
                <Pressable
                  style={styles.contactButton}
                  onPress={() => handleWebsite(selectedNursery.website!)}
                >
                  <Text style={styles.contactButtonText}>🌐 Website</Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.availabilitySection}>
            <Text style={styles.sectionTitle}>Current Availability</Text>
            {selectedNursery.availability.map((plant, index) => {
              const status = stockStatus(plant);
              return (
                <View key={index} style={styles.plantCard}>
                  <View style={styles.plantCardHeader}>
                    <Text style={styles.plantName}>{plant.plantName}</Text>
                    <View style={[styles.stockBadge, { backgroundColor: status.color }]}>
                      <Text style={styles.stockText}>{status.text}</Text>
                    </View>
                  </View>
                  <Text style={styles.plantCategory}>{plant.category}</Text>
                  <View style={styles.plantFooter}>
                    <Text style={styles.plantPrice}>{formatPrice(plant.price)}</Text>
                    {plant.quantity && plant.inStock && (
                      <Text style={styles.plantQuantity}>{plant.quantity} available</Text>
                    )}
                  </View>
                  <Text style={styles.lastUpdated}>
                    Updated {new Date(plant.lastUpdated).toLocaleDateString()}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.largeTitle}>Local Nurseries</Text>
        <Text style={styles.subtitle}>Find plants at nearby garden centers</Text>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search for a plant..."
            placeholderTextColor="rgba(0,0,0,0.3)"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <Pressable style={styles.searchButton} onPress={handleSearch}>
            <Text style={styles.searchButtonText}>🔍</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Finding nearby nurseries...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {searchResults.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Search Results for "{searchQuery}"</Text>
              {searchResults.map((result, index) => (
                <Pressable
                  key={index}
                  style={styles.searchResultCard}
                  onPress={() => handleNurseryPress(result.nursery)}
                >
                  <Text style={styles.searchResultPlant}>{result.plant.plantName}</Text>
                  <Text style={styles.searchResultNursery}>{result.nursery.name}</Text>
                  <View style={styles.searchResultFooter}>
                    <Text style={styles.searchResultPrice}>{formatPrice(result.plant.price)}</Text>
                    <Text style={styles.searchResultDistance}>
                      {formatDistance(result.nursery.distance)} away
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {searchResults.length > 0 ? 'All Nurseries' : 'Nearby Nurseries'}
            </Text>
            {nurseries.map((nursery) => (
              <Pressable
                key={nursery.id}
                style={styles.nurseryCard}
                onPress={() => handleNurseryPress(nursery)}
              >
                <View style={styles.nurseryCardHeader}>
                  <Text style={styles.nurseryName}>{nursery.name}</Text>
                  <Text style={styles.nurseryRating}>⭐ {nursery.rating.toFixed(1)}</Text>
                </View>
                <Text style={styles.nurseryAddress}>{nursery.address}</Text>
                <Text style={styles.nurseryDistance}>📍 {formatDistance(nursery.distance)} away</Text>
                <View style={styles.specialtiesContainer}>
                  {nursery.specialties.slice(0, 3).map((specialty, index) => (
                    <View key={index} style={styles.specialtyTag}>
                      <Text style={styles.specialtyText}>{specialty}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.nurseryStock}>
                  {nursery.availability.filter(p => p.inStock).length} plants in stock
                </Text>
              </Pressable>
            ))}
          </View>

          {nurseries.length === 0 && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🏪</Text>
              <Text style={styles.emptyText}>No nurseries found nearby</Text>
              <Text style={styles.emptySubtext}>Try expanding your search radius</Text>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backButton: {
    marginBottom: 12,
  },
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  searchButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonText: {
    fontSize: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  nurseryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  nurseryCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nurseryName: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    flex: 1,
  },
  nurseryRating: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  nurseryAddress: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 4,
  },
  nurseryDistance: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginBottom: 8,
  },
  specialtiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  specialtyTag: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  specialtyText: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  nurseryStock: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
  },
  nurseryMeta: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  metaText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  infoLabel: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
  },
  contactButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  contactButton: {
    flex: 1,
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  contactButtonText: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  availabilitySection: {
    marginBottom: 20,
  },
  plantCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  plantCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  plantName: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    flex: 1,
  },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stockText: {
    fontSize: 11,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  plantCategory: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginBottom: 8,
  },
  plantFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  plantPrice: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
  plantQuantity: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  lastUpdated: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.4,
    marginTop: 8,
  },
  searchResultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: theme.colors.Accent,
  },
  searchResultPlant: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 4,
  },
  searchResultNursery: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 8,
  },
  searchResultFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  searchResultPrice: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
  searchResultDistance: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
});
