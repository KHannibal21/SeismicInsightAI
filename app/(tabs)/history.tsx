// app/(tabs)/history.tsx
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { clearHistory, getHistory, saveAnalysisResult } from '@/services/storage';
import { HistoryItem } from '@/types';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    FlatList,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

type FilterType = 'all' | 'high' | 'medium' | 'low';
type SortType = 'date_desc' | 'date_asc' | 'risk_desc' | 'risk_asc';

// ==================== КАСТОМНОЕ МОДАЛЬНОЕ ОКНО ====================

interface CustomModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'danger' | 'info';
}

const CustomModal: React.FC<CustomModalProps> = ({
  visible,
  title,
  message,
  confirmText = 'Иә',
  cancelText = 'Жоқ',
  onConfirm,
  onCancel,
  type = 'info',
}) => {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  const confirmColor = type === 'danger' ? theme.riskHigh : theme.primary;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onCancel}>
      <View style={styles.modalOverlay}>
        <Animated.View
          style={[
            styles.modalContainer,
            {
              backgroundColor: theme.cardBackground,
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}>
          <Text style={[styles.modalTitle, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.modalMessage, { color: theme.icon }]}>{message}</Text>
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.border }]}
              onPress={onCancel}>
              <Text style={[styles.modalButtonText, { color: theme.text }]}>{cancelText}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: confirmColor }]}
              onPress={onConfirm}>
              <Text style={[styles.modalButtonText, { color: '#fff' }]}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

// ==================== КОМПОНЕНТ ЭЛЕМЕНТА ИСТОРИИ ====================

const HistoryItemComponent = ({
  item,
  index,
  theme,
  colorScheme,
  selectionMode,
  selectedItems,
  onToggleSelection,
  onItemPress,
  onLongPress,
  onDelete,
}: {
  item: HistoryItem;
  index: number;
  theme: any;
  colorScheme: string | null | undefined;
  selectionMode: boolean;
  selectedItems: Set<string>;
  onToggleSelection: (id: string) => void;
  onItemPress: (item: HistoryItem) => void;
  onLongPress: (id: string) => void;
  onDelete: (item: HistoryItem) => void;
}) => {
  const isSelected = selectedItems.has(item.id);
  const riskColor = (() => {
    switch (item.riskLevel) {
      case 'high': return theme.riskHigh;
      case 'medium': return theme.riskMedium;
      default: return theme.riskLow;
    }
  })();
  const getRiskLabel = (level: string) => {
    switch (level) {
      case 'high': return 'Жоғары';
      case 'medium': return 'Орташа';
      default: return 'Төмен';
    }
  };
  const soilName = item.input.soilType === 'rock' ? 'Скала' : item.input.soilType === 'sand' ? 'Құм' : 'Саз';
  const buildingName =
    item.input.buildingType === 'highrise' ? 'Көпқабатты үй' :
    item.input.buildingType === 'lowrise' ? 'Аз қабатты үй' :
    item.input.buildingType === 'house' ? 'Жеке үй' : 'Өнеркәсіп ғимараты';

  const itemAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(itemAnim, {
      toValue: 1,
      duration: 300,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, []);

  const renderRightActions = () => (
    <TouchableOpacity
      style={[styles.deleteAction, { backgroundColor: theme.riskHigh }]}
      onPress={() => onDelete(item)}>
      <MaterialCommunityIcons name="delete" size={24} color="#fff" />
    </TouchableOpacity>
  );

  return (
    <Animated.View style={{ opacity: itemAnim, transform: [{ translateY: itemAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
      <Swipeable
        renderRightActions={renderRightActions}
        overshootRight={false}
        enabled={!selectionMode}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onItemPress(item)}
          onLongPress={() => onLongPress(item.id)}
          style={[
            styles.itemContainer,
            { backgroundColor: theme.cardBackground, borderLeftColor: riskColor },
            isSelected && { backgroundColor: theme.primary + '20' },
          ]}>
          <View style={styles.itemHeader}>
            <View style={styles.itemHeaderLeft}>
              <View style={[styles.riskIndicator, { backgroundColor: riskColor + '20' }]}>
                <Text style={[styles.riskLabel, { color: riskColor }]}>{getRiskLabel(item.riskLevel)}</Text>
              </View>
              {selectionMode && (
                <View style={[styles.checkbox, { borderColor: theme.border }, isSelected && { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                  {isSelected && <MaterialCommunityIcons name="check" size={16} color="#fff" />}
                </View>
              )}
            </View>
            <Text style={[styles.itemDate, { color: theme.icon }]}>
              {new Date(item.timestamp).toLocaleDateString('kk-KZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
          <View style={styles.itemBody}>
            <Text style={[styles.itemScore, { color: theme.text }]}>
              Қауіп индексі: <Text style={{ fontWeight: 'bold', color: riskColor }}>{item.riskScore}</Text>/100
            </Text>
            <View style={styles.itemParams}>
              <View style={[styles.paramBadge, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f5f5f5' }]}>
                <MaterialCommunityIcons name="earth" size={12} color={theme.icon} />
                <Text style={[styles.paramText, { color: theme.text }]}>{item.input.magnitude.toFixed(1)}</Text>
              </View>
              <View style={[styles.paramBadge, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f5f5f5' }]}>
                <MaterialCommunityIcons name="arrow-down-bold" size={12} color={theme.icon} />
                <Text style={[styles.paramText, { color: theme.text }]}>{item.input.depth} км</Text>
              </View>
              <View style={[styles.paramBadge, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f5f5f5' }]}>
                <MaterialCommunityIcons name="map-marker-distance" size={12} color={theme.icon} />
                <Text style={[styles.paramText, { color: theme.text }]}>{item.input.distance} км</Text>
              </View>
              <View style={[styles.paramBadge, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f5f5f5' }]}>
                <MaterialCommunityIcons name="terrain" size={12} color={theme.icon} />
                <Text style={[styles.paramText, { color: theme.text }]}>{soilName}</Text>
              </View>
              <View style={[styles.paramBadge, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f5f5f5' }]}>
                <MaterialCommunityIcons name="office-building" size={12} color={theme.icon} />
                <Text style={[styles.paramText, { color: theme.text }]}>{buildingName}</Text>
              </View>
            </View>
            <Text style={[styles.itemRecommendation, { color: theme.icon }]} numberOfLines={2}>
              {item.analysisSummaryKz}
            </Text>
          </View>
        </TouchableOpacity>
      </Swipeable>
    </Animated.View>
  );
};

// ==================== ОСНОВНОЙ ЭКРАН ====================

export default function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<HistoryItem[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('date_desc');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);

  // Состояния для кастомных модалок
  const [modalVisible, setModalVisible] = useState(false);
  const [modalConfig, setModalConfig] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'info';
  }>({ title: '', message: '', onConfirm: () => {}, type: 'info' });

  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<HistoryItem | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const headerSlideAnim = useRef(new Animated.Value(-20)).current;

  const loadHistory = async () => {
    const data = await getHistory();
    setHistory(data);
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(headerSlideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();

      return () => {
        setSelectionMode(false);
        setSelectedItems(new Set());
      };
    }, [])
  );

  useEffect(() => {
    applyFilterAndSort();
  }, [history, filter, sort]);

  const applyFilterAndSort = () => {
    let result = [...history];
    if (filter !== 'all') {
      result = result.filter(item => item.riskLevel === filter);
    }
    result.sort((a, b) => {
      switch (sort) {
        case 'date_desc': return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        case 'date_asc': return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
        case 'risk_desc': return b.riskScore - a.riskScore;
        case 'risk_asc': return a.riskScore - b.riskScore;
        default: return 0;
      }
    });
    setFilteredHistory(result);
  };

  const showModal = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'info' = 'info') => {
    setModalConfig({ title, message, onConfirm, type });
    setModalVisible(true);
  };

  const hideModal = () => {
    setModalVisible(false);
  };

  const handleClearAll = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Warning);
    showModal(
      'Тарихты тазалау',
      'Барлық талдау нәтижелерін жоюды растайсыз ба?',
      async () => {
        await clearHistory();
        setHistory([]);
        setSelectedItems(new Set());
        setSelectionMode(false);
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        hideModal();
      },
      'danger'
    );
  };

  const handleDeleteSelected = () => {
    if (selectedItems.size === 0) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Warning);
    showModal(
      'Таңдалғандарды жою',
      `${selectedItems.size} жазбаны жоюды растайсыз ба?`,
      async () => {
        const newHistory = history.filter(item => !selectedItems.has(item.id));
        await clearHistory();
        for (const item of newHistory) await saveAnalysisResult(item);
        setHistory(newHistory);
        setSelectedItems(new Set());
        setSelectionMode(false);
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        hideModal();
      },
      'danger'
    );
  };

  const handleItemPress = (item: HistoryItem) => {
    if (selectionMode) {
      toggleSelection(item.id);
    } else {
      setSelectedDetailItem(item);
      setDetailModalVisible(true);
      if (Platform.OS !== 'web') Haptics.selectionAsync();
    }
  };

  const handleLongPress = (id: string) => {
    if (!selectionMode) {
      setSelectionMode(true);
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    toggleSelection(id);
  };

  const toggleSelection = (id: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
      if (newSet.size === 0) setSelectionMode(false);
      return newSet;
    });
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedItems(new Set());
  };

  const getRiskLabel = (level: string) => {
    switch (level) {
      case 'high': return 'Жоғары';
      case 'medium': return 'Орташа';
      default: return 'Төмен';
    }
  };

  const handleDeleteItem = (item: HistoryItem) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Warning);
    showModal(
      'Жазбаны жою',
      'Осы талдау нәтижесін жоюды растайсыз ба?',
      async () => {
        const newHistory = history.filter(h => h.id !== item.id);
        await clearHistory();
        for (const h of newHistory) await saveAnalysisResult(h);
        setHistory(newHistory);
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        hideModal();
      },
      'danger'
    );
  };

  const renderFilterChip = (value: FilterType, label: string, color?: string) => (
    <TouchableOpacity
      style={[styles.filterChip, { backgroundColor: theme.cardBackground }, filter === value && { backgroundColor: color || theme.primary }]}
      onPress={() => { setFilter(value); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}>
      <Text style={[styles.filterChipText, { color: theme.text }, filter === value && styles.filterChipTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderSortOption = (value: SortType, label: string) => (
    <TouchableOpacity
      style={[styles.sortOption, { backgroundColor: theme.cardBackground }, sort === value && { backgroundColor: theme.primary }]}
      onPress={() => { setSort(value); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}>
      <Text style={[styles.sortOptionText, { color: theme.text }, sort === value && styles.sortOptionTextActive]}>
        {label}
      </Text>
      {sort === value && <MaterialCommunityIcons name="check" size={16} color="#fff" />}
    </TouchableOpacity>
  );

  const ListHeaderComponent = () => (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: headerSlideAnim }] }}>
      <LinearGradient
        colors={[theme.primary, theme.secondary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>Талдау тарихы</Text>
        <Text style={styles.headerSubtitle}>
          {history.length > 0 
            ? `Барлығы ${history.length} жазба • Соңғысы ${new Date(history[0]?.timestamp).toLocaleDateString('kk-KZ')}`
            : 'Әзірге жазбалар жоқ'}
        </Text>
      </LinearGradient>

      <View style={[styles.controlPanel, { backgroundColor: theme.cardBackground }]}>
        <View style={styles.controlRow}>
          <TouchableOpacity
            style={[styles.filterToggle, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f5f5f5' }]}
            onPress={() => { setShowFilters(!showFilters); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}>
            <MaterialCommunityIcons name="filter-variant" size={20} color={theme.primary} />
            <Text style={[styles.filterToggleText, { color: theme.text }]}>
              {filter === 'all' ? 'Барлығы' : getRiskLabel(filter)}
            </Text>
            <MaterialCommunityIcons name={showFilters ? 'chevron-up' : 'chevron-down'} size={20} color={theme.icon} />
          </TouchableOpacity>

          {selectionMode ? (
            <View style={styles.selectionActions}>
              <TouchableOpacity style={styles.selectionButton} onPress={exitSelectionMode}>
                <Text style={[styles.selectionButtonText, { color: theme.primary }]}>Болдырмау</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.selectionButton, styles.selectionButtonDelete, { backgroundColor: theme.riskHigh }]}
                onPress={handleDeleteSelected} disabled={selectedItems.size === 0}>
                <MaterialCommunityIcons name="delete" size={18} color="#fff" />
                <Text style={[styles.selectionButtonText, { color: '#fff' }]}>Жою ({selectedItems.size})</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.clearButton} onPress={handleClearAll}>
              <MaterialCommunityIcons name="delete-outline" size={20} color={theme.icon} />
              <Text style={[styles.clearButtonText, { color: theme.icon }]}>Тазалау</Text>
            </TouchableOpacity>
          )}
        </View>

        {showFilters && !selectionMode && (
          <View style={[styles.filtersContainer, { borderTopColor: theme.border }]}>
            <Text style={[styles.filterSectionTitle, { color: theme.text }]}>Қауіп деңгейі бойынша сүзу</Text>
            <View style={styles.filterChips}>
              {renderFilterChip('all', 'Барлығы', theme.icon)}
              {renderFilterChip('high', 'Жоғары', theme.riskHigh)}
              {renderFilterChip('medium', 'Орташа', theme.riskMedium)}
              {renderFilterChip('low', 'Төмен', theme.riskLow)}
            </View>

            <Text style={[styles.filterSectionTitle, { color: theme.text, marginTop: 16 }]}>Сұрыптау</Text>
            <View style={styles.sortOptions}>
              {renderSortOption('date_desc', 'Жаңадан ескіге')}
              {renderSortOption('date_asc', 'Ескіден жаңаға')}
              {renderSortOption('risk_desc', 'Қауіп жоғарыдан')}
              {renderSortOption('risk_asc', 'Қауіп төменнен')}
            </View>
          </View>
        )}
      </View>
    </Animated.View>
  );

  const ListEmptyComponent = () => (
    <Animated.View style={[styles.emptyContainer, { opacity: fadeAnim }]}>
      <FontAwesome5 name="history" size={48} color={theme.icon} />
      <Text style={[styles.emptyTitle, { color: theme.text }]}>Тарих бос</Text>
      <Text style={[styles.emptySubtitle, { color: theme.icon }]}>
        Деректерді енгізіп, алғашқы талдауды{'\n'}жасаңыз
      </Text>
      <TouchableOpacity
        style={[styles.emptyButton, { backgroundColor: theme.primary }]}
        onPress={() => router.push('/(tabs)')}>
        <Text style={styles.emptyButtonText}>Талдауға өту</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <FlatList
        data={filteredHistory}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <HistoryItemComponent
            item={item}
            index={index}
            theme={theme}
            colorScheme={colorScheme}
            selectionMode={selectionMode}
            selectedItems={selectedItems}
            onToggleSelection={toggleSelection}
            onItemPress={handleItemPress}
            onLongPress={handleLongPress}
            onDelete={handleDeleteItem}
          />
        )}
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={ListEmptyComponent}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 20 }, filteredHistory.length === 0 && { flex: 1, justifyContent: 'center' }]}
        showsVerticalScrollIndicator={false}
      />

      {/* Кастомное модальное окно подтверждения */}
      <CustomModal
        visible={modalVisible}
        title={modalConfig.title}
        message={modalConfig.message}
        onConfirm={modalConfig.onConfirm}
        onCancel={hideModal}
        type={modalConfig.type}
      />

      {/* Кастомное модальное окно деталей записи */}
      <Modal
        transparent
        visible={detailModalVisible}
        animationType="fade"
        onRequestClose={() => setDetailModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <Animated.View style={[styles.detailModalContainer, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.detailModalHeader}>
              <Text style={[styles.detailModalTitle, { color: theme.text }]}>Талдау нәтижесі</Text>
              <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={theme.icon} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.detailModalContent} showsVerticalScrollIndicator={false}>
              {selectedDetailItem && (
                <>
                  <Text style={[styles.detailModalLabel, { color: theme.text }]}>Магнитудасы</Text>
                  <Text style={[styles.detailModalValue, { color: theme.icon }]}>{selectedDetailItem.input.magnitude} Mw</Text>

                  <Text style={[styles.detailModalLabel, { color: theme.text }]}>Тереңдігі</Text>
                  <Text style={[styles.detailModalValue, { color: theme.icon }]}>{selectedDetailItem.input.depth} км</Text>

                  <Text style={[styles.detailModalLabel, { color: theme.text }]}>Қашықтық</Text>
                  <Text style={[styles.detailModalValue, { color: theme.icon }]}>{selectedDetailItem.input.distance} км</Text>

                  <Text style={[styles.detailModalLabel, { color: theme.text }]}>Топырақ түрі</Text>
                  <Text style={[styles.detailModalValue, { color: theme.icon }]}>
                    {selectedDetailItem.input.soilType === 'rock' ? 'Скала' : selectedDetailItem.input.soilType === 'sand' ? 'Құм' : 'Саз'}
                  </Text>

                  <Text style={[styles.detailModalLabel, { color: theme.text }]}>Ғимарат түрі</Text>
                  <Text style={[styles.detailModalValue, { color: theme.icon }]}>
                    {selectedDetailItem.input.buildingType === 'highrise' ? 'Көпқабатты үй' :
                     selectedDetailItem.input.buildingType === 'lowrise' ? 'Аз қабатты үй' :
                     selectedDetailItem.input.buildingType === 'house' ? 'Жеке үй' : 'Өнеркәсіп ғимараты'}
                  </Text>

                  <Text style={[styles.detailModalLabel, { color: theme.text }]}>Қауіп деңгейі</Text>
                  <Text style={[styles.detailModalValue, { color: theme.icon }]}>
                    {selectedDetailItem.riskLevel === 'high' ? 'Жоғары' : selectedDetailItem.riskLevel === 'medium' ? 'Орташа' : 'Төмен'} ({selectedDetailItem.riskScore}/100)
                  </Text>

                  <Text style={[styles.detailModalLabel, { color: theme.text }]}>Аналитикалық қорытынды</Text>
                  <Text style={[styles.detailModalValue, { color: theme.icon }]}>{selectedDetailItem.analysisSummaryKz}</Text>

                  <Text style={[styles.detailModalLabel, { color: theme.text }]}>Ұсыныстар</Text>
                  <Text style={[styles.detailModalValue, { color: theme.icon }]}>{selectedDetailItem.recommendationKz}</Text>
                </>
              )}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ==================== СТИЛИ ====================

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  listContent: {},
  headerGradient: {
    paddingBottom: 30,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff' },
  headerSubtitle: { fontSize: 14, color: '#fff', opacity: 0.8, marginTop: 6 },
  controlPanel: {
    marginHorizontal: 16,
    marginTop: -15,
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 16,
  },
  controlRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  filterToggle: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 30 },
  filterToggleText: { fontSize: 15, fontWeight: '500', marginHorizontal: 8 },
  clearButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  clearButtonText: { fontSize: 14, marginLeft: 4 },
  selectionActions: { flexDirection: 'row', alignItems: 'center' },
  selectionButton: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 30, marginLeft: 8 },
  selectionButtonText: { fontSize: 14, fontWeight: '500' },
  selectionButtonDelete: { flexDirection: 'row', alignItems: 'center' },
  filtersContainer: { marginTop: 16, borderTopWidth: 1, paddingTop: 16 },
  filterSectionTitle: { fontSize: 14, fontWeight: '600', marginBottom: 10 },
  filterChips: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 30, margin: 4 },
  filterChipText: { fontSize: 14 },
  filterChipTextActive: { color: '#fff', fontWeight: '500' },
  sortOptions: { flexDirection: 'row', flexWrap: 'wrap' },
  sortOption: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 30, marginRight: 8, marginBottom: 8 },
  sortOptionText: { fontSize: 13 },
  sortOptionTextActive: { color: '#fff', marginRight: 4 },
  itemContainer: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  itemHeaderLeft: { flexDirection: 'row', alignItems: 'center' },
  riskIndicator: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  riskLabel: { fontSize: 12, fontWeight: '600' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, marginLeft: 10, alignItems: 'center', justifyContent: 'center' },
  itemDate: { fontSize: 12 },
  itemBody: {},
  itemScore: { fontSize: 15, marginBottom: 8 },
  itemParams: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  paramBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, marginRight: 8, marginBottom: 4 },
  paramText: { fontSize: 13, marginLeft: 4 },
  itemRecommendation: { fontSize: 14, lineHeight: 20 },
  deleteAction: { justifyContent: 'center', alignItems: 'center', width: 70, marginBottom: 12, borderRadius: 16, marginLeft: 8 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', marginTop: 20 },
  emptySubtitle: { fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  emptyButton: { marginTop: 30, paddingHorizontal: 30, paddingVertical: 14, borderRadius: 30 },
  emptyButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  // Модальные стили
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 30,
    alignItems: 'center',
    marginHorizontal: 6,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  detailModalContainer: {
    width: width * 0.9,
    maxHeight: height * 0.8,
    borderRadius: 24,
    padding: 20,
  },
  detailModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  detailModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  detailModalContent: {
    flexGrow: 1,
  },
  detailModalLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 4,
  },
  detailModalValue: {
    fontSize: 16,
    lineHeight: 22,
  },
});