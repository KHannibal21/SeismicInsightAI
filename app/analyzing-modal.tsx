// app/analyzing-modal.tsx
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { analyzeSeismicData } from '@/services/aiAnalyzer';
import { saveAnalysisResult } from '@/services/storage';
import { AnalysisInput, BuildingType, SoilType } from '@/types';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { height } = Dimensions.get('window');

const ANALYSIS_STEPS = [
  { text: 'Деректер жиналуда...', icon: 'database' },
  { text: 'Магнитуда өңделуде...', icon: 'earth' },
  { text: 'Эпицентр арақашықтығы есептелуде...', icon: 'map-marker-distance' },
  { text: 'Тереңдік талдануда...', icon: 'arrow-down-bold' },
  { text: 'Топырақ әсері бағалануда...', icon: 'terrain' },
  { text: 'Нейрондық желі белсендірілуде...', icon: 'brain' },
  { text: 'Қауіп деңгейі есептелуде...', icon: 'alert-circle' },
  { text: 'Нәтиже дайындалуда...', icon: 'check-circle' },
];

export default function AnalyzingModal() {
  const params = useLocalSearchParams<{
    magnitude: string;
    depth: string;
    distance: string;
    soilType: SoilType;
    buildingType: BuildingType;
  }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];

  const [currentStep, setCurrentStep] = useState(0);
  const [displayPercent, setDisplayPercent] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const brainRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Входная анимация
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Пульсация фона
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.02, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    ).start();

    // Вращение мозга
    Animated.loop(
      Animated.timing(brainRotate, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    ).start();

    // Смена шагов
    const stepInterval = setInterval(() => {
      setCurrentStep(prev => (prev + 1) % ANALYSIS_STEPS.length);
      if (Platform.OS !== 'web') Haptics.selectionAsync();
    }, 250);

    // Анимация прогресса до 92%
    Animated.timing(progress, {
      toValue: 92,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    // Слушатель для округлённого процента (чтобы избежать дробей вроде 82.1288128218123)
    const progressListener = progress.addListener(({ value }) => {
      setDisplayPercent(Math.round(value));
    });

    const performAnalysis = async () => {
      const safeBuildingType: BuildingType = params.buildingType ?? 'highrise';
      const input: AnalysisInput = {
        magnitude: parseFloat(params.magnitude),
        depth: parseFloat(params.depth),
        distance: parseFloat(params.distance),
        soilType: params.soilType,
        buildingType: safeBuildingType,
      };

      try {
        const result = await analyzeSeismicData(input);
        await saveAnalysisResult(result);

        clearInterval(stepInterval);
        setCurrentStep(ANALYSIS_STEPS.length - 1);
        // Завершаем до 100%
        Animated.timing(progress, {
          toValue: 100,
          duration: 300,
          useNativeDriver: false,
        }).start(() => {
          setDisplayPercent(100);
        });
        setAnalysisComplete(true);

        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        setTimeout(() => {
          router.replace('/(tabs)/result');
        }, 1200);
      } catch (err) {
        clearInterval(stepInterval);
        setError('Талдау кезінде қате орын алды. Қайталап көріңіз.');
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
        setTimeout(() => {
          router.back();
        }, 2000);
      }
    };

    performAnalysis();

    return () => {
      clearInterval(stepInterval);
      progress.removeListener(progressListener);
      progress.stopAnimation();
    };
  }, []);

  const spin = brainRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progressWidth = progress.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const currentStepData = ANALYSIS_STEPS[currentStep];

  if (error) {
    return (
      <SafeAreaView style={[styles.errorContainer, { backgroundColor: theme.background }]}>
        <MaterialCommunityIcons name="alert-circle" size={48} color={theme.riskHigh} />
        <Text style={[styles.errorText, { color: theme.riskHigh }]}>{error}</Text>
      </SafeAreaView>
    );
  }

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: pulseAnim }] }]}>
      <LinearGradient
        colors={['#0a7ea4', '#1a2a6c', '#11998e']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFillObject} />

      <Animated.View style={[styles.content, { transform: [{ scale: scaleAnim }] }]}>
        <Text style={styles.title}>Сейсмикалық талдау</Text>
        <Text style={styles.subtitle}>Жасанды интеллект жұмыс істеуде</Text>

        <View style={styles.iconContainer}>
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <MaterialCommunityIcons name="brain" size={80} color="#fff" />
          </Animated.View>
          <View style={styles.iconGlow} />
        </View>

        <View style={styles.stepContainer}>
          <MaterialCommunityIcons name={currentStepData.icon as any} size={24} color="#fff" style={styles.stepIcon} />
          <Text style={styles.stepText}>{currentStepData.text}</Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBackground}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
          <Text style={styles.progressText}>{displayPercent}%</Text>
        </View>

        {analysisComplete && (
          <Animated.View style={[styles.completeContainer, { opacity: fadeAnim }]}>
            <MaterialCommunityIcons name="check-circle" size={32} color="#4caf50" />
            <Text style={styles.completeText}>Талдау аяқталды!</Text>
          </Animated.View>
        )}

        <View style={styles.infoContainer}>
          <FontAwesome5 name="microchip" size={14} color="rgba(255,255,255,0.6)" />
          <Text style={styles.infoText}>
            {params.magnitude} Mw • {params.depth} км • {params.distance} км
          </Text>
        </View>
      </Animated.View>

      <Particle delay={0} size={6} />
      <Particle delay={800} size={4} />
      <Particle delay={1600} size={8} />
      <Particle delay={2400} size={5} />
    </Animated.View>
  );
}

// Компонент декоративной частицы
const Particle = ({ delay, size }: { delay: number; size: number }) => {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopTranslate = Animated.loop(
      Animated.sequence([
        Animated.timing(translateY, {
          toValue: -height * 0.4,
          duration: 4000,
          delay,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    const loopOpacity = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.6,
          duration: 2000,
          delay,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );

    loopTranslate.start();
    loopOpacity.start();

    return () => {
      loopTranslate.stop();
      loopOpacity.stop();
    };
  }, []);

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left: Math.random() * Dimensions.get('window').width,
          transform: [{ translateY }],
          opacity,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 30,
    width: '100%',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 40,
    letterSpacing: 1,
  },
  iconContainer: {
    marginBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlow: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.15)',
    transform: [{ scale: 1.2 }],
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 40,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  stepIcon: {
    marginRight: 12,
  },
  stepText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '500',
  },
  progressContainer: {
    width: '100%',
    marginBottom: 30,
  },
  progressBackground: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'right',
    fontWeight: '600',
  },
  completeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },
  completeText: {
    fontSize: 18,
    color: '#fff',
    marginLeft: 8,
    fontWeight: '600',
  },
  infoContainer: {
    position: 'absolute',
    bottom: -60,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginLeft: 6,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    textAlign: 'center',
    marginTop: 20,
  },
  particle: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
});