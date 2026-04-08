// app/(tabs)/theory.tsx
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

// Вспомогательные компоненты
const ScaleItem = ({ color, label, desc, theme }: { color: string; label: string; desc: string; theme: any }) => (
  <View style={styles.scaleItem}>
    <View style={[styles.scaleColor, { backgroundColor: color }]} />
    <View style={styles.scaleTextContainer}>
      <Text style={[styles.scaleLabel, { color: theme.text }]}>{label}</Text>
      <Text style={[styles.scaleDesc, { color: theme.icon }]}>{desc}</Text>
    </View>
  </View>
);

const SafetyTip = ({ icon, text, theme }: { icon: string; text: string; theme: any }) => (
  <View style={styles.safetyTip}>
    <MaterialCommunityIcons name={icon as any} size={20} color={theme.primary} />
    <Text style={[styles.safetyTipText, { color: theme.text }]}>{text}</Text>
  </View>
);

const TermItem = ({ term, desc, theme }: { term: string; desc: string; theme: any }) => (
  <View style={styles.termItem}>
    <Text style={[styles.termTitle, { color: theme.text }]}>• {term}</Text>
    <Text style={[styles.termDesc, { color: theme.icon }]}>{desc}</Text>
  </View>
);

const TableRow = ({ left, right, theme }: { left: string; right: string; theme: any }) => (
  <View style={[styles.tableRow, { borderBottomColor: theme.border }]}>
    <Text style={[styles.tableCell, { color: theme.text, fontWeight: '500' }]}>{left}</Text>
    <Text style={[styles.tableCell, { color: theme.icon }]}>{right}</Text>
  </View>
);

export default function TheoryScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];

  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['richter']));
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const toggleSection = (id: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const renderIcon = (icon: string, iconType: 'material' | 'fontawesome' | 'ionicons', color: string, size: number = 22) => {
    if (iconType === 'material') return <MaterialCommunityIcons name={icon as any} size={size} color={color} />;
    if (iconType === 'fontawesome') return <FontAwesome5 name={icon} size={size} color={color} />;
    return <Ionicons name={icon as any} size={size} color={color} />;
  };

  interface Section {
    id: string;
    title: string;
    icon: string;
    iconType: 'material' | 'fontawesome' | 'ionicons';
    content: React.ReactNode;
  }

  const SECTIONS: Section[] = [
    {
      id: 'richter',
      title: 'Рихтер шкаласы (Магнитуда)',
      icon: 'earth',
      iconType: 'material',
      content: (
        <>
          <Text style={[styles.sectionText, { color: theme.text }]}>
            Рихтер шкаласы – жер сілкінісі кезінде бөлінетін энергия мөлшерін сипаттайтын логарифмдік шкала.
            Әрбір бірлікке өсу энергияның ~32 есе артуын білдіреді.
          </Text>
          <View style={styles.scaleContainer}>
            <ScaleItem color="#4caf50" label="< 2.5" desc="Сезілмейді, тек аспаптар тіркейді" theme={theme} />
            <ScaleItem color="#8bc34a" label="2.5 - 5.4" desc="Сезіледі, зақым аз, жылына 30 000-ға жуық" theme={theme} />
            <ScaleItem color="#ffeb3b" label="5.5 - 6.0" desc="Жеңіл зақым, жылына ~500" theme={theme} />
            <ScaleItem color="#ff9800" label="6.1 - 6.9" desc="Қиратуы мүмкін, жылына ~100" theme={theme} />
            <ScaleItem color="#f44336" label="7.0 - 7.9" desc="Ауыр зақым, жылына ~20" theme={theme} />
            <ScaleItem color="#b71c1c" label="8.0+" desc="Толық қирату, жылына ~1" theme={theme} />
          </View>
          <Text style={[styles.sectionText, { color: theme.text, marginTop: 12 }]}>
            <Text style={{ fontWeight: 'bold' }}>Тарихи мысалдар:</Text>{'\n'}
            • 1960 ж. Чили – 9.5 Mw (ең күшті){'\n'}
            • 2011 ж. Жапония – 9.1 Mw{'\n'}
            • 1911 ж. Кемин (Қазақстан) – 8.2 Mw
          </Text>
        </>
      ),
    },
    {
      id: 'msk',
      title: 'MSK-64 қарқындылық шкаласы',
      icon: 'chart-bar',
      iconType: 'material',
      content: (
        <>
          <Text style={[styles.sectionText, { color: theme.text }]}>
            Жер сілкінісінің жер бетіндегі әсерін бағалайды (I ден XII баллға дейін).
          </Text>
          <View style={styles.scaleContainer}>
            <ScaleItem color="#e0e0e0" label="I-IV" desc="Әлсіз, сезілмейді немесе аздап сезіледі" theme={theme} />
            <ScaleItem color="#a5d6a5" label="V-VI" desc="Ұйқыдағы адамдар оянады, заттар тербеледі" theme={theme} />
            <ScaleItem color="#fff176" label="VII" desc="Тұру қиын, сылақ түседі" theme={theme} />
            <ScaleItem color="#ffb74d" label="VIII" desc="Ғимараттарға зақым, мұржалар құлайды" theme={theme} />
            <ScaleItem color="#e57373" label="IX-X" desc="Ғимараттар қирайды, жер жарылады" theme={theme} />
            <ScaleItem color="#b71c1c" label="XI-XII" desc="Толық қирау, рельеф өзгереді" theme={theme} />
          </View>
        </>
      ),
    },
    {
      id: 'waves',
      title: 'Сейсмикалық толқындар',
      icon: 'pulse',
      iconType: 'material',
      content: (
        <>
          <Text style={[styles.sectionText, { color: theme.text }]}>
            Жер сілкінісі кезінде үш түрлі толқын тарайды:
          </Text>
          <View style={styles.tableContainer}>
            <TableRow left="P-толқындар" right="Бірінші келеді, жылдамдығы 5-8 км/с, қысу-созылу" theme={theme} />
            <TableRow left="S-толқындар" right="Екінші келеді, жылдамдығы 3-5 км/с, көлденең тербеліс" theme={theme} />
            <TableRow left="Беттік толқындар" right="Ең баяу, ең күшті қиратушы әсер" theme={theme} />
          </View>
        </>
      ),
    },
    {
      id: 'kazakhstan',
      title: 'Қазақстанның сейсмикалық қаупі',
      icon: 'map',
      iconType: 'material',
      content: (
        <>
          <Text style={[styles.sectionText, { color: theme.text }]}>
            Қазақстан аумағының 30%-ы сейсмикалық қауіпті аймақтарда орналасқан.
          </Text>
          <Text style={[styles.sectionText, { color: theme.text }]}>
            <Text style={{ fontWeight: 'bold' }}>Негізгі сейсмикалық белдеулер:</Text>{'\n'}
            • Солтүстік Тянь-Шань (Алматы облысы){'\n'}
            • Жоңғар-Солтүстік Тянь-Шань{'\n'}
            • Шығыс Қазақстан (Зайсан, Алтай){'\n'}
            • Маңғыстау-Орталық Каспий
          </Text>
          <Text style={[styles.sectionText, { color: theme.text, marginTop: 8 }]}>
            <Text style={{ fontWeight: 'bold' }}>Ірі тарихи жер сілкіністері:</Text>{'\n'}
            • 1887 ж. Верный – 7.3 Mw, 322 адам қаза тапты{'\n'}
            • 1911 ж. Кемин – 8.2 Mw, 450 адам{'\n'}
            • 2024 ж. Алматы – 6.1 Mw, зақым аз
          </Text>
        </>
      ),
    },
    {
      id: 'eews',
      title: 'Ерте ескерту жүйелері',
      icon: 'alert-decagram',
      iconType: 'material',
      content: (
        <>
          <Text style={[styles.sectionText, { color: theme.text }]}>
            Ерте ескерту жүйелері (EEWS) P-толқындарын анықтап, күшті S-толқындары келгенше бірнеше секундтан бір минутқа дейін уақыт береді.
          </Text>
          <Text style={[styles.sectionText, { color: theme.text }]}>
            <Text style={{ fontWeight: 'bold' }}>Әлемдегі жүйелер:</Text>{'\n'}
            • ShakeAlert (АҚШ){'\n'}
            • J-Alert (Жапония){'\n'}
            • SASMEX (Мексика){'\n'}
            • Қазақстанда Mass Alert жүйесі дамуда
          </Text>
        </>
      ),
    },
    {
      id: 'safety',
      title: 'Қауіпсіздік шаралары',
      icon: 'shield-alt',
      iconType: 'fontawesome',
      content: (
        <>
          <Text style={[styles.sectionText, { color: theme.text }]}>Жер сілкінісі кезінде:</Text>
          <SafetyTip icon="table-furniture" text="Берік үстел астына жасырыныңыз, басыңызды қорғаңыз." theme={theme} />
          <SafetyTip icon="window-closed" text="Терезелерден, ауыр жиһаздардан алыс тұрыңыз." theme={theme} />
          <SafetyTip icon="elevator" text="Лифтіні пайдаланбаңыз." theme={theme} />
          <SafetyTip icon="tree" text="Көшеде болсаңыз, ғимараттардан алыс ашық алаңға шығыңыз." theme={theme} />
          <SafetyTip icon="exit-run" text="Сілкініс басылған соң, апаттық шығу жолдарын пайдаланыңыз." theme={theme} />
          <View style={[styles.noteBox, { backgroundColor: colorScheme === 'dark' ? '#3a2a00' : '#fff3e0' }]}>
            <MaterialCommunityIcons name="lightbulb-outline" size={20} color="#f57c00" />
            <Text style={[styles.noteText, { color: colorScheme === 'dark' ? '#ffb74d' : '#e65100' }]}>
              Төтенше жағдай қобдишасы: су, азық-түлік, дәрі-дәрмек, фонарь, ысқырық, құжаттар көшірмесі.
            </Text>
          </View>
        </>
      ),
    },
    {
      id: 'terms',
      title: 'Негізгі терминдер',
      icon: 'book-open-page-variant',
      iconType: 'material',
      content: (
        <>
          <TermItem term="Эпицентр" desc="Жер сілкінісі ошағының жер бетіндегі проекциясы." theme={theme} />
          <TermItem term="Гипоцентр (ошақ)" desc="Жер астында жер сілкінісі басталған нүкте." theme={theme} />
          <TermItem term="Магнитуда" desc="Жер сілкінісінің энергиясын сипаттайтын шама." theme={theme} />
          <TermItem term="Қарқындылық" desc="Жер сілкінісінің жер бетіндегі әсері (MSK-64)." theme={theme} />
          <TermItem term="Афтершок" desc="Негізгі сілкіністен кейінгі қайталама сілкіністер." theme={theme} />
          <TermItem term="Форшок" desc="Негізгі сілкіністен бұрын болатын әлсіз сілкіністер." theme={theme} />
          <TermItem term="Сейсмограф" desc="Жер тербелістерін жазатын құрал." theme={theme} />
          <TermItem term="Акселерограф" desc="Күшті тербелістерді өлшейтін аспап." theme={theme} />
        </>
      ),
    },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fadeAnim }}>
          <LinearGradient
            colors={[theme.primary, theme.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}>
            <Text style={styles.headerTitle}>Сейсмология негіздері</Text>
            <Text style={styles.headerSubtitle}>
              Жер сілкінісі туралы толық ақпарат және қауіпсіздік шаралары
            </Text>
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[styles.factCard, { backgroundColor: colorScheme === 'dark' ? '#3a2a00' : '#fff8e1', opacity: fadeAnim }]}>
          <View style={styles.factHeader}>
            <MaterialCommunityIcons name="flash" size={20} color="#f57c00" />
            <Text style={[styles.factTitle, { color: '#f57c00' }]}>Білесіз бе?</Text>
          </View>
          <Text style={[styles.factText, { color: theme.text }]}>
            Жер сілкінісі кезінде ең қауіптісі – құлаған заттар мен ғимарат құрылымдары, сілкіністің өзі емес.
            Сондықтан берік жиһаз астына тығылу өміріңізді сақтап қалуы мүмкін.
          </Text>
        </Animated.View>

        {SECTIONS.map((section) => {
          const isExpanded = expandedSections.has(section.id);
          return (
            <Animated.View
              key={section.id}
              style={[
                styles.sectionCard,
                { backgroundColor: theme.cardBackground },
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
                },
              ]}>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.sectionHeader}
                onPress={() => toggleSection(section.id)}>
                <View style={styles.sectionHeaderLeft}>
                  {renderIcon(section.icon, section.iconType, theme.primary)}
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>{section.title}</Text>
                </View>
                <MaterialCommunityIcons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={24}
                  color={theme.icon}
                />
              </TouchableOpacity>
              {isExpanded && (
                <View style={[styles.sectionContent, { borderTopColor: theme.border }]}>
                  {section.content}
                </View>
              )}
            </Animated.View>
          );
        })}

        <Animated.View style={[styles.footer, { opacity: fadeAnim }]}>
          <MaterialCommunityIcons name="information-outline" size={14} color={theme.icon} />
          <Text style={[styles.footerText, { color: theme.icon }]}>
            Дереккөз: ҚР ТЖМ, USGS, EMSC, KNDC
          </Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: {},
  headerGradient: {
    paddingBottom: 30,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff' },
  headerSubtitle: { fontSize: 14, color: '#fff', opacity: 0.9, marginTop: 8, lineHeight: 20 },
  factCard: {
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 20,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f57c00',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  factHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  factTitle: { fontSize: 16, fontWeight: '600', marginLeft: 6 },
  factText: { fontSize: 14, lineHeight: 22 },
  sectionCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginLeft: 12 },
  sectionContent: { paddingBottom: 20, borderTopWidth: 1, paddingTop: 16 },
  sectionText: { fontSize: 14, lineHeight: 22, marginBottom: 12 },
  scaleContainer: { marginTop: 8 },
  scaleItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  scaleColor: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  scaleTextContainer: { flex: 1 },
  scaleLabel: { fontSize: 14, fontWeight: '500' },
  scaleDesc: { fontSize: 13 },
  safetyTip: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  safetyTipText: { flex: 1, fontSize: 14, lineHeight: 20, marginLeft: 12 },
  noteBox: { borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'flex-start', marginTop: 8 },
  noteText: { flex: 1, fontSize: 13, lineHeight: 20, marginLeft: 10 },
  termItem: { marginBottom: 12 },
  termTitle: { fontSize: 15, fontWeight: '600' },
  termDesc: { fontSize: 14, lineHeight: 20, marginTop: 2, paddingLeft: 16 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, paddingHorizontal: 16 },
  footerText: { fontSize: 12, marginLeft: 4 },
  tableContainer: { marginTop: 8, marginBottom: 8 },
  tableRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1 },
  tableCell: { flex: 1, fontSize: 14, lineHeight: 20 },
});