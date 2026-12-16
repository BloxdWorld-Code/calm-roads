import { BiomeType } from './biomes';
import { TimeOfDay, VehicleType, WeatherType } from './procedural';
import { TrafficDensity } from '../components/Traffic';

export interface AudioMix {
  master: number;
  engine: number;
  rain: number;
}

export interface CarCustomization {
  paintColor: string;
  accentColor: string;
  finish: 'gloss' | 'matte' | 'chrome';
  rimColor: string;
  tireScale: number;
  plateText: string;
  rideHeight: number;
  headlightColor: string;
  underglowColor: string;
}

export const DEFAULT_CAR_CUSTOMIZATION: CarCustomization = {
  paintColor: '#f8fafc',
  accentColor: '#0f172a',
  finish: 'gloss',
  rimColor: '#cbd5e1',
  tireScale: 1.0,
  plateText: 'CALM 01',
  rideHeight: 0,
  headlightColor: '#fef08a',
  underglowColor: 'none',
};

export interface WorldSave {
  slug: string;
  name: string;
  updatedAt: number;
  biome: BiomeType;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  traffic: TrafficDensity;
  vehicle: VehicleType;
  paintColor: string;
  customization?: CarCustomization;
  posX: number;
  posZ: number;
  heading: number;
  distance: number;
  audio: AudioMix;
}

export interface GaragePreset {
  id: string;
  name: string;
  vehicle: VehicleType;
  paintColor: string;
  customization?: CarCustomization;
  createdAt: number;
}

export interface SavedPhoto {
  id: string;
  worldSlug: string;
  biome: string;
  createdAt: number;
  dataUrl: string;
}

const DB_NAME = 'calm-roads-db';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('worlds')) {
        db.createObjectStore('worlds', { keyPath: 'slug' });
      }
      if (!db.objectStoreNames.contains('garage')) {
        db.createObjectStore('garage', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('photos')) {
        db.createObjectStore('photos', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function normalizeSlug(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `@${clean || 'zen-drive'}`;
}

export function getUrlWorldSlug(): string | null {
  const params = new URLSearchParams(window.location.search);
  const gameParam = params.get('game');
  return gameParam ? normalizeSlug(gameParam) : null;
}

export function setUrlWorldSlug(slug: string, isPlayRoute: boolean) {
  const path = isPlayRoute ? '/play' : '/';
  const url = `${path}?game=${encodeURIComponent(normalizeSlug(slug))}`;
  window.history.replaceState({}, '', url);
}

export async function saveWorld(world: WorldSave): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('worlds', 'readwrite');
    tx.objectStore('worlds').put({ ...world, slug: normalizeSlug(world.slug), updatedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getWorld(slug: string): Promise<WorldSave | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('worlds', 'readonly');
    const req = tx.objectStore('worlds').get(normalizeSlug(slug));
    req.onsuccess = () => resolve((req.result as WorldSave) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllWorlds(): Promise<Array<WorldSave>> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('worlds', 'readonly');
    const req = tx.objectStore('worlds').getAll();
    req.onsuccess = () => {
      const list = (req.result as Array<WorldSave>) || [];
      resolve(list.sort((a, b) => b.updatedAt - a.updatedAt));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteWorld(slug: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('worlds', 'readwrite');
    tx.objectStore('worlds').delete(normalizeSlug(slug));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveGaragePreset(preset: GaragePreset): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('garage', 'readwrite');
    tx.objectStore('garage').put(preset);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllGaragePresets(): Promise<Array<GaragePreset>> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('garage', 'readonly');
    const req = tx.objectStore('garage').getAll();
    req.onsuccess = () => {
      const list = (req.result as Array<GaragePreset>) || [];
      resolve(list.sort((a, b) => b.createdAt - a.createdAt));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteGaragePreset(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('garage', 'readwrite');
    tx.objectStore('garage').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function savePhoto(photo: SavedPhoto): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('photos', 'readwrite');
    tx.objectStore('photos').put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllPhotos(): Promise<Array<SavedPhoto>> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('photos', 'readonly');
    const req = tx.objectStore('photos').getAll();
    req.onsuccess = () => {
      const list = (req.result as Array<SavedPhoto>) || [];
      resolve(list.sort((a, b) => b.createdAt - a.createdAt));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deletePhoto(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('photos', 'readwrite');
    tx.objectStore('photos').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
