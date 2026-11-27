import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'hogaria_last_client_v1';

export interface SavedClientProfile {
  full_name: string;
  whatsapp: string;
}

export async function saveLocalClientProfile(profile: SavedClientProfile): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export async function getLocalClientProfile(): Promise<SavedClientProfile | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedClientProfile;
  } catch {
    return null;
  }
}
