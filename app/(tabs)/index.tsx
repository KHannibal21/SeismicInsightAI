// app/(tabs)/index.tsx
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { BuildingType, SoilType } from '@/types';
import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Типы грунта с иконками и цветами
const SOIL_OPTIONS: { value: SoilType; label: string; icon: string; color: string }[] = [
  { value: 'rock', label: 'Скала', icon: 'terrain', color: '#795548' },
  { value: 'sand', label: 'Құм', icon: 'grain', color: '#f4a460' },
  { value: 'clay', label: 'Саз', icon: 'water', color: '#8b4513' },
];

// Типы зданий с иконками
const BUILDING_TYPES: { value: BuildingType; label: string; icon: string; color: string }[] = [
  { value: 'highrise', label: 'Көпқабатты үй', icon: 'office-building', color: '#1976d2' },
  { value: 'lowrise', label: 'Аз қабатты үй', icon: 'home-modern', color: '#388e3c' },
  { value: 'house', label: 'Жеке үй', icon: 'home', color: '#f57c00' },
  { value: 'industrial', label: 'Өнеркәсіп ғимараты', icon: 'factory', color: '#757575' },
];

// Локальная функция расчета риска для превью
const calculateRiskPreview = (
  magnitude: number,
  depth: number,
  distance: number,
  soilType: SoilType,
  buildingType: BuildingType,
  themeColors: typeof Colors.light
): { level: 'low' | 'medium' | 'high'; score: number; color: string } => {
  let score = 0;
  if (magnitude >= 7) score += 50;
  else if (magnitude >= 6) score += 35;
  else if (magnitude >= 5) score += 20;
  else if (magnitude >= 4) score += 10;

  if (depth <= 20) score += 30;
  else if (depth <= 70) score += 15;

  if (distance <= 30) score += 20;
  else if (distance <= 100) score += 10;

  if (soilType === 'clay' || soilType === 'sand') score = Math.floor(score * 1.2);

  if (buildingType === 'highrise') score = Math.floor(score * 1.3);
  else if (buildingType === 'industrial') score = Math.floor(score * 1.1);
  else if (buildingType === 'house') score = Math.floor(score * 0.9);

  score = Math.min(score, 100);

  let level: 'low' | 'medium' | 'high';
  let color: string;
  if (score >= 80) {
    level = 'high';
    color = themeColors.riskHigh;
  } else if (score >= 40) {
    level = 'medium';
    color = themeColors.riskMedium;
  } else {
    level = 'low';
    color = themeColors.riskLow;
  }
  return { level, score, color };
};

export default function InputScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];

  // Состояния полей ввода
  const [magnitude, setMagnitude] = useState(5.0);
  const [depth, setDepth] = useState(15);
  const [distance, setDistance] = useState(50);
  const [soilType, setSoilType] = useState<SoilType>('rock');
  const [buildingType, setBuildingType] = useState<BuildingType>('highrise');

  // Анимации
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const riskScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Предварительный расчет риска для визуализации
  const riskPreview = useMemo(
    () => calculateRiskPreview(magnitude, depth, distance, soilType, buildingType, theme),
    [magnitude, depth, distance, soilType, buildingType, theme]
  );

  // Анимация при изменении риска
  useEffect(() => {
    Animated.sequence([
      Animated.timing(riskScale, { toValue: 1.05, duration: 100, useNativeDriver: true }),
      Animated.timing(riskScale, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
  }, [riskPreview.score]);

  // Валидация и переход к анализу
  const handleAnalyze = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    // Убеждаемся, что buildingType никогда не undefined
    const safeBuildingType: BuildingType = buildingType ?? 'highrise';

    router.push({
      pathname: '/analyzing-modal',
      params: {
        magnitude: magnitude.toString(),
        depth: depth.toString(),
        distance: distance.toString(),
        soilType,
        buildingType: safeBuildingType,
      },
    });
  }, [magnitude, depth, distance, soilType, buildingType]);

  const formatValue = (val: number) => val.toFixed(1);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}>
          <Animated.View
            style={[
              styles.header,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}>
            <LinearGradient
              colors={[theme.primary, theme.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.gradientHeader, { paddingTop: insets.top > 0 ? 20 : 20 }]}>
              <View style={styles.headerContent}>
                <FontAwesome5 name="globe-asia" size={32} color="#fff" />
                <Text style={styles.headerTitle}>Сейсмикалық талдау</Text>
                <Text style={styles.headerSubtitle}>
                  Жер сілкінісі қаупін бағалау үшін{'\n'}деректерді енгізіңіз
                </Text>
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Карточка ввода параметров */}
          <Animated.View
            style={[
              styles.card,
              { backgroundColor: theme.cardBackground },
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="pencil" size={20} color={theme.primary} />
              <Text style={[styles.cardTitle, { color: theme.text }]}>Деректерді енгізу</Text>
            </View>

            {/* Магнитуда */}
            <View style={styles.paramContainer}>
              <View style={styles.paramLabelRow}>
                <MaterialCommunityIcons name="earth" size={20} color={theme.icon} />
                <Text style={[styles.paramLabel, { color: theme.text }]}>Магнитудасы (Mw)</Text>
                <Text style={[styles.paramValue, { color: theme.primary }]}>{formatValue(magnitude)}</Text>
              </View>
              <Slider
                style={styles.slider}
                minimumValue={0.5}
                maximumValue={9.5}
                step={0.1}
                value={magnitude}
                onValueChange={setMagnitude}
                minimumTrackTintColor={theme.primary}
                maximumTrackTintColor={theme.border}
                thumbTintColor={theme.primary}
              />
              <View style={styles.rangeLabels}>
                <Text style={[styles.rangeLabel, { color: theme.icon }]}>0.5</Text>
                <Text style={[styles.rangeLabel, { color: theme.icon }]}>9.5</Text>
              </View>
            </View>

            {/* Глубина */}
            <View style={styles.paramContainer}>
              <View style={styles.paramLabelRow}>
                <MaterialCommunityIcons name="arrow-down-bold" size={20} color={theme.icon} />
                <Text style={[styles.paramLabel, { color: theme.text }]}>Тереңдігі (км)</Text>
                <Text style={[styles.paramValue, { color: theme.primary }]}>{Math.round(depth)}</Text>
              </View>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={700}
                step={1}
                value={depth}
                onValueChange={setDepth}
                minimumTrackTintColor={theme.primary}
                maximumTrackTintColor={theme.border}
                thumbTintColor={theme.primary}
              />
              <View style={styles.rangeLabels}>
                <Text style={[styles.rangeLabel, { color: theme.icon }]}>1 км</Text>
                <Text style={[styles.rangeLabel, { color: theme.icon }]}>700 км</Text>
              </View>
            </View>

            {/* Расстояние */}
            <View style={styles.paramContainer}>
              <View style={styles.paramLabelRow}>
                <MaterialCommunityIcons name="map-marker-distance" size={20} color={theme.icon} />
                <Text style={[styles.paramLabel, { color: theme.text }]}>Қашықтық (км)</Text>
                <Text style={[styles.paramValue, { color: theme.primary }]}>{Math.round(distance)}</Text>
              </View>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={500}
                step={1}
                value={distance}
                onValueChange={setDistance}
                minimumTrackTintColor={theme.primary}
                maximumTrackTintColor={theme.border}
                thumbTintColor={theme.primary}
              />
              <View style={styles.rangeLabels}>
                <Text style={[styles.rangeLabel, { color: theme.icon }]}>1 км</Text>
                <Text style={[styles.rangeLabel, { color: theme.icon }]}>500 км</Text>
              </View>
            </View>

            {/* Тип грунта */}
            <View style={styles.paramContainer}>
              <View style={styles.paramLabelRow}>
                <MaterialCommunityIcons name="terrain" size={20} color={theme.icon} />
                <Text style={[styles.paramLabel, { color: theme.text }]}>Топырақ түрі</Text>
              </View>
              <View style={styles.optionsContainer}>
                {SOIL_OPTIONS.map((option) => {
                  const isSelected = soilType === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.optionButton,
                        { backgroundColor: theme.background, borderColor: theme.border },
                        isSelected && { backgroundColor: option.color + '20', borderColor: option.color },
                      ]}
                      onPress={() => {
                        if (Platform.OS !== 'web') Haptics.selectionAsync();
                        setSoilType(option.value);
                      }}>
                      <MaterialCommunityIcons
                        name={option.icon as any}
                        size={22}
                        color={isSelected ? option.color : theme.icon}
                      />
                      <Text
                        style={[
                          styles.optionLabel,
                          { color: theme.text },
                          isSelected && { color: option.color, fontWeight: '600' },
                        ]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Тип здания */}
            <View style={styles.paramContainer}>
              <View style={styles.paramLabelRow}>
                <MaterialCommunityIcons name="office-building" size={20} color={theme.icon} />
                <Text style={[styles.paramLabel, { color: theme.text }]}>Ғимарат түрі</Text>
              </View>
              <View style={styles.optionsContainer}>
                {BUILDING_TYPES.map((option) => {
                  const isSelected = buildingType === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.optionButton,
                        { backgroundColor: theme.background, borderColor: theme.border },
                        isSelected && { backgroundColor: option.color + '20', borderColor: option.color },
                      ]}
                      onPress={() => {
                        if (Platform.OS !== 'web') Haptics.selectionAsync();
                        setBuildingType(option.value);
                      }}>
                      <MaterialCommunityIcons
                        name={option.icon as any}
                        size={22}
                        color={isSelected ? option.color : theme.icon}
                      />
                      <Text
                        style={[
                          styles.optionLabel,
                          { color: theme.text },
                          isSelected && { color: option.color, fontWeight: '600' },
                        ]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </Animated.View>

          {/* Карточка превью риска */}
          <Animated.View
            style={[
              styles.riskCard,
              {
                opacity: fadeAnim,
                transform: [{ scale: riskScale }],
              },
            ]}>
            <BlurView intensity={60} tint={colorScheme === 'dark' ? 'dark' : 'light'} style={styles.blurContainer}>
              <View style={styles.riskHeader}>
                <Ionicons name="analytics" size={20} color={riskPreview.color} />
                <Text style={[styles.riskTitle, { color: riskPreview.color }]}>
                  Қауіп деңгейі (алдын ала)
                </Text>
              </View>
              <View style={styles.riskMeter}>
                <View style={[styles.riskBarBackground, { backgroundColor: theme.border }]}>
                  <LinearGradient
                    colors={[theme.riskLow, theme.riskMedium, theme.riskHigh]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.riskBarFill, { width: `${riskPreview.score}%` }]}
                  />
                </View>
                <Text style={[styles.riskScore, { color: riskPreview.color }]}>
                  {riskPreview.score}
                </Text>
              </View>
              <Text style={[styles.riskLevelText, { color: riskPreview.color }]}>
                {riskPreview.level === 'high'
                  ? 'Жоғары қауіп'
                  : riskPreview.level === 'medium'
                  ? 'Орташа қауіп'
                  : 'Төмен қауіп'}
              </Text>
              <Text style={[styles.riskHint, { color: theme.icon }]}>
                {riskPreview.level === 'high'
                  ? 'Қауіпсіздік шараларын дереу қабылдаңыз!'
                  : riskPreview.level === 'medium'
                  ? 'Сақтық танытыңыз, жағдайды бақылаңыз.'
                  : 'Қауіп төмен, бірақ сақ болыңыз.'}
              </Text>
            </BlurView>
          </Animated.View>

          {/* Информационные подсказки */}
          <Animated.View style={[styles.infoCard, { backgroundColor: theme.primary + '10', borderLeftColor: theme.primary, opacity: fadeAnim }]}>
            <Text style={[styles.infoTitle, { color: theme.primary }]}>
              <MaterialCommunityIcons name="information" size={16} color={theme.primary} /> Негізгі ақпарат
            </Text>
            <Text style={[styles.infoText, { color: theme.text }]}>
              • Магнитуда – жер астында бөлінген энергия мөлшері.{'\n'}
              • Тереңдік – ошақтың жер бетінен қаншалықты тереңде жатқаны.{'\n'}
              • Қашықтық – сіздің орналасқан жеріңізден эпицентрге дейінгі арақашықтық.{'\n'}
              • Топырақ түрі – жұмсақ топырақ тербелісті күшейтеді.{'\n'}
              • Ғимарат түрі – көпқабатты үйлер тербеліске сезімтал.
            </Text>
          </Animated.View>

          {/* Кнопка анализа */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleAnalyze}
            style={styles.analyzeButtonContainer}>
            <LinearGradient
              colors={[theme.primary, theme.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.analyzeButton}>
              <Text style={styles.analyzeButtonText}>ТАЛДАУ ЖҮРГІЗУ</Text>
              <MaterialCommunityIcons name="arrow-right" size={24} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    // paddingBottom динамический
  },
  header: {
    marginBottom: 20,
  },
  gradientHeader: {
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingBottom: 30,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  headerContent: {
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 12,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
    marginTop: 8,
    lineHeight: 22,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  paramContainer: {
    marginBottom: 24,
  },
  paramLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  paramLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
    flex: 1,
  },
  paramValue: {
    fontSize: 18,
    fontWeight: '600',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -5,
  },
  rangeLabel: {
    fontSize: 12,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  optionButton: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    minWidth: '23%',
    marginBottom: 8,
  },
  optionLabel: {
    marginTop: 6,
    fontSize: 13,
    textAlign: 'center',
  },
  riskCard: {
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  blurContainer: {
    padding: 20,
  },
  riskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  riskTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  riskMeter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  riskBarBackground: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
    overflow: 'hidden',
  },
  riskBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  riskScore: {
    fontSize: 22,
    fontWeight: 'bold',
    minWidth: 50,
    textAlign: 'right',
  },
  riskLevelText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  riskHint: {
    fontSize: 14,
  },
  infoCard: {
    marginHorizontal: 16,
    marginBottom: 30,
    padding: 16,
    borderRadius: 16,
    borderLeftWidth: 4,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 22,
  },
  analyzeButtonContainer: {
    marginHorizontal: 16,
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: '#0a7ea4',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 30,
  },
  analyzeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginRight: 12,
  },
});