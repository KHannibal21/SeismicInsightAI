// app/(tabs)/result.tsx
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getHistory } from '@/services/storage';
import { HistoryItem } from '@/types';
import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AnimatedCircularProgress } from 'react-native-circular-progress';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];

  const [latestResult, setLatestResult] = useState<HistoryItem | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const loadLatest = async () => {
    const history = await getHistory();
    const latest = history.length > 0 ? history[0] : null;
    setLatestResult(latest);

    if (latest) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();

      if (latest.riskLevel === 'high') {
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
          ])
        ).start();
      }
    } else {
      fadeAnim.setValue(1);
      slideAnim.setValue(0);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadLatest();
    }, [])
  );

  const getRiskColor = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high': return theme.riskHigh;
      case 'medium': return theme.riskMedium;
      default: return theme.riskLow;
    }
  };

  const getRiskLevelText = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high': return 'Жоғары қауіп';
      case 'medium': return 'Орташа қауіп';
      default: return 'Төмен қауіп';
    }
  };

  const handleShare = async () => {
    if (!latestResult) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    try {
      await Share.share({
        message: `Жер сілкінісі қаупін бағалау нәтижесі:\n` +
          `Қауіп деңгейі: ${getRiskLevelText(latestResult.riskLevel)} (${latestResult.riskScore}/100)\n` +
          `Магнитуда: ${latestResult.input.magnitude}\n` +
          `Тереңдік: ${latestResult.input.depth} км\n` +
          `Қашықтық: ${latestResult.input.distance} км\n` +
          `Топырақ: ${latestResult.input.soilType === 'rock' ? 'Скала' : latestResult.input.soilType === 'sand' ? 'Құм' : 'Саз'}\n` +
          `Ғимарат: ${
            latestResult.input.buildingType === 'highrise' ? 'Көпқабатты үй' :
            latestResult.input.buildingType === 'lowrise' ? 'Аз қабатты үй' :
            latestResult.input.buildingType === 'house' ? 'Жеке үй' :
            latestResult.input.buildingType === 'industrial' ? 'Өнеркәсіп ғимараты' :
            'Белгісіз'
          }\n\n` +
          `Аналитикалық қорытынды: ${latestResult.analysisSummaryKz}\n\n` +
          `Ұсыныстар: ${latestResult.recommendationKz}`,
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleNewAnalysis = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync();
    }
    router.push('/(tabs)');
  };

  if (!latestResult) {
    return (
      <SafeAreaView style={[styles.emptyContainer, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.emptyContent}>
          <FontAwesome5 name="exclamation-triangle" size={48} color={theme.icon} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Деректер жоқ</Text>
          <Text style={[styles.emptySubtitle, { color: theme.icon }]}>
            Алдымен «Деректер» бөлімінде{'\n'}талдау жүргізіңіз
          </Text>
          <TouchableOpacity style={[styles.emptyButton, { backgroundColor: theme.primary }]} onPress={handleNewAnalysis}>
            <Text style={styles.emptyButtonText}>Талдауға өту</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { riskLevel, riskScore, analysisSummaryKz, recommendationKz, input, timestamp } = latestResult;
  const riskColor = getRiskColor(riskLevel);
  const soilName = input.soilType === 'rock' ? 'Скала' : input.soilType === 'sand' ? 'Құм' : 'Саз';
  const buildingName =
    input.buildingType === 'highrise' ? 'Көпқабатты үй' :
    input.buildingType === 'lowrise' ? 'Аз қабатты үй' :
    input.buildingType === 'house' ? 'Жеке үй' :
    input.buildingType === 'industrial' ? 'Өнеркәсіп ғимараты' :
    'Белгісіз';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}>
        {/* Дата */}
        <Animated.View style={[styles.dateHeader, { opacity: fadeAnim }]}>
          <MaterialCommunityIcons name="calendar-clock" size={16} color={theme.icon} />
          <Text style={[styles.dateText, { color: theme.icon }]}>
            {new Date(timestamp).toLocaleString('kk-KZ', {
              day: 'numeric',
              month: 'long',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </Animated.View>

        {/* Основная карточка с риском */}
        <Animated.View
          style={[
            styles.mainCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }, { scale: pulseAnim }],
              borderColor: riskColor + '40',
            },
          ]}>
          <LinearGradient
            colors={[riskColor + '10', riskColor + '05']}
            style={styles.mainCardGradient}>
            <View style={styles.riskHeader}>
              <Ionicons name="analytics" size={24} color={riskColor} />
              <Text style={[styles.riskHeaderText, { color: riskColor }]}>ҚАУІП ДЕҢГЕЙІ</Text>
            </View>

            <View style={styles.progressContainer}>
              <AnimatedCircularProgress
                size={160}
                width={12}
                fill={riskScore}
                tintColor={riskColor}
                backgroundColor={theme.border}
                rotation={0}
                lineCap="round"
                duration={1200}>
                {() => (
                  <View style={styles.progressInner}>
                    <Text style={[styles.progressScore, { color: riskColor }]}>{riskScore}</Text>
                    <Text style={[styles.progressMax, { color: theme.icon }]}>/100</Text>
                  </View>
                )}
              </AnimatedCircularProgress>
            </View>

            <Text style={[styles.riskLevelLarge, { color: riskColor }]}>
              {getRiskLevelText(riskLevel)}
            </Text>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            {/* Аналитическая сводка (с лампочкой) */}
            <View style={styles.analysisPreview}>
              <MaterialCommunityIcons name="lightbulb-outline" size={20} color={riskColor} />
              <Text style={[styles.analysisPreviewText, { color: theme.text }]}>
                {analysisSummaryKz}
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Детали ввода */}
        <Animated.View style={[styles.detailsCard, { backgroundColor: theme.cardBackground, opacity: fadeAnim }]}>
          <TouchableOpacity
            style={styles.detailsHeader}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.selectionAsync();
              setShowDetails(!showDetails);
            }}
            activeOpacity={0.7}>
            <View style={styles.detailsHeaderLeft}>
              <MaterialCommunityIcons name="information-outline" size={20} color={theme.primary} />
              <Text style={[styles.detailsTitle, { color: theme.text }]}>Енгізілген деректер</Text>
            </View>
            <MaterialCommunityIcons
              name={showDetails ? 'chevron-up' : 'chevron-down'}
              size={24}
              color={theme.icon}
            />
          </TouchableOpacity>

          {showDetails && (
            <View style={[styles.detailsContent, { borderTopColor: theme.border }]}>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="earth" size={18} color={theme.icon} />
                <Text style={[styles.detailLabel, { color: theme.icon }]}>Магнитудасы</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{input.magnitude.toFixed(1)} Mw</Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="arrow-down-bold" size={18} color={theme.icon} />
                <Text style={[styles.detailLabel, { color: theme.icon }]}>Тереңдігі</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{input.depth} км</Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="map-marker-distance" size={18} color={theme.icon} />
                <Text style={[styles.detailLabel, { color: theme.icon }]}>Қашықтық</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{input.distance} км</Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="terrain" size={18} color={theme.icon} />
                <Text style={[styles.detailLabel, { color: theme.icon }]}>Топырақ түрі</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{soilName}</Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="office-building" size={18} color={theme.icon} />
                <Text style={[styles.detailLabel, { color: theme.icon }]}>Ғимарат түрі</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{buildingName}</Text>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Полные рекомендации */}
        <Animated.View style={[styles.recommendationCard, { opacity: fadeAnim }]}>
          <BlurView intensity={50} tint={colorScheme === 'dark' ? 'dark' : 'light'} style={styles.blurContainer}>
            <View style={styles.recommendationHeader}>
              <FontAwesome5 name="shield-alt" size={18} color={riskColor} />
              <Text style={[styles.recommendationTitle, { color: riskColor }]}>Ұсыныстар</Text>
            </View>
            <Text style={[styles.recommendationFull, { color: theme.text }]}>{recommendationKz}</Text>

            {/* Дополнительные советы в зависимости от уровня риска */}
            <View style={[styles.extraTips, { backgroundColor: colorScheme === 'dark' ? '#1e1e1e' : '#f9f9f9' }]}>
              <Text style={[styles.extraTipsTitle, { color: theme.icon }]}>Қосымша кеңестер:</Text>
              {riskLevel === 'high' && (
                <>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Газ бен электр құралдарын өшіріңіз</Text>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Аяқ киім киіңіз, шыны сынықтарынан сақтаныңыз</Text>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Ғимараттан шыққанда ашық алаңға барыңыз</Text>
                </>
              )}
              {riskLevel === 'medium' && (
                <>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Ауыр заттардан алыс тұрыңыз</Text>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Есік жақтауына немесе берік жиһаз астына тығылыңыз</Text>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Тыныштық сақтап, жағдайды бақылаңыз</Text>
                </>
              )}
              {riskLevel === 'low' && (
                <>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Ғимараттың беріктігін тексеріңіз</Text>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Төтенше жағдайға арналған қобдиша дайындаңыз</Text>
                  <Text style={[styles.tipItem, { color: theme.icon }]}>• Отбасы мүшелерімен іс-қимыл жоспарын талқылаңыз</Text>
                </>
              )}
            </View>
          </BlurView>
        </Animated.View>

        {/* Действия */}
        <Animated.View style={[styles.actionsContainer, { opacity: fadeAnim }]}>
          <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
            <LinearGradient
              colors={[colorScheme === 'dark' ? '#2a2a2a' : '#fff', colorScheme === 'dark' ? '#1e1e1e' : '#f5f5f5']}
              style={styles.actionButtonGradient}>
              <MaterialCommunityIcons name="share-variant" size={22} color={theme.primary} />
              <Text style={[styles.actionButtonText, { color: theme.primary }]}>Бөлісу</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/(tabs)/history')}>
            <LinearGradient
              colors={[colorScheme === 'dark' ? '#2a2a2a' : '#fff', colorScheme === 'dark' ? '#1e1e1e' : '#f5f5f5']}
              style={styles.actionButtonGradient}>
              <MaterialCommunityIcons name="history" size={22} color={theme.primary} />
              <Text style={[styles.actionButtonText, { color: theme.primary }]}>Тарих</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleNewAnalysis}>
            <LinearGradient
              colors={[colorScheme === 'dark' ? '#2a2a2a' : '#fff', colorScheme === 'dark' ? '#1e1e1e' : '#f5f5f5']}
              style={styles.actionButtonGradient}>
              <MaterialCommunityIcons name="refresh" size={22} color={theme.primary} />
              <Text style={[styles.actionButtonText, { color: theme.primary }]}>Жаңа талдау</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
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
    paddingHorizontal: 16,
  },
  emptyContainer: {
    flex: 1,
  },
  emptyContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
  emptyButton: {
    marginTop: 30,
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: 30,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 15,
  },
  dateText: {
    fontSize: 14,
    marginLeft: 6,
  },
  mainCard: {
    borderRadius: 32,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
    marginBottom: 20,
  },
  mainCardGradient: {
    padding: 24,
  },
  riskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  riskHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 1,
    marginLeft: 8,
  },
  progressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  progressInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressScore: {
    fontSize: 42,
    fontWeight: 'bold',
  },
  progressMax: {
    fontSize: 14,
  },
  riskLevelLarge: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  analysisPreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  analysisPreviewText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    marginLeft: 12,
  },
  detailsCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  detailsContent: {
    marginTop: 16,
    borderTopWidth: 1,
    paddingTop: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabel: {
    flex: 1,
    fontSize: 15,
    marginLeft: 10,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  recommendationCard: {
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  blurContainer: {
    padding: 20,
  },
  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  recommendationTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
  },
  recommendationFull: {
    fontSize: 16,
    lineHeight: 26,
    marginBottom: 20,
  },
  extraTips: {
    borderRadius: 16,
    padding: 16,
  },
  extraTipsTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 10,
  },
  tipItem: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 6,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginBottom: 10,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 6,
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
});