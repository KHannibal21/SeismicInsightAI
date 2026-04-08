// services/storage.ts
import { AnalysisResult, HistoryItem } from '@/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'seismic_history';

export async function saveAnalysisResult(result: AnalysisResult): Promise<void> {
  const history = await getHistory();
  const newItem: HistoryItem = {
    ...result,
    id: uuidv4(),
  };
  history.unshift(newItem);
  // Храним последние 50 записей
  const trimmed = history.slice(0, 50);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}

export async function getHistory(): Promise<HistoryItem[]> {
  const data = await AsyncStorage.getItem(STORAGE_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data) as HistoryItem[];
  } catch {
    return [];
  }
}

export async function clearHistory(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}