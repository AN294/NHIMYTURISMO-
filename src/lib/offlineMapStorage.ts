import { ANGOLA_PROVINCES } from '../data/angolaData';
import { CategorySlug } from '../types';

const DB_NAME = 'nhimy_offline_maps';
const DB_VERSION = 1;
const STORE_NAME = 'province_packs';

export interface OfflineEntityPin {
  id: string;
  name: string;
  category: CategorySlug;
  municipality: string;
  referencePoint: string;
  latitude: number;
  longitude: number;
  verifiedBadge: boolean;
  basePriceAoa: number;
  entrancePhotoUrl: string;
}

export interface OfflineProvincePack {
  provinceId: string;
  provinceName: string;
  capital: string;
  region: string;
  centerCoordinates: {
    latitude: number;
    longitude: number;
  };
  bounds: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  };
  highlights: string[];
  entities: OfflineEntityPin[];
  downloadedAt: string;
  approxBytes: number;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('OFFLINE_INDEXEDDB_UNAVAILABLE'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'provinceId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('OFFLINE_OPEN_ERROR'));
  });
}

export async function listOfflineProvincePacks(): Promise<OfflineProvincePack[]> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      db.close();
      resolve(Array.isArray(req.result) ? req.result : []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('OFFLINE_READ_ERROR'));
    };
  });
}

export async function saveOfflineProvincePack(
  provinceId: string,
  entities: OfflineEntityPin[]
): Promise<OfflineProvincePack> {
  const prov = ANGOLA_PROVINCES.find((p) => p.id === provinceId);
  if (!prov) {
    throw new Error('OFFLINE_INVALID_PROVINCE');
  }

  const allLats = [
    prov.centerCoordinates.latitude,
    ...entities.map((e) => e.latitude),
  ];
  const allLngs = [
    prov.centerCoordinates.longitude,
    ...entities.map((e) => e.longitude),
  ];

  const pad = 0.55;
  const pack: OfflineProvincePack = {
    provinceId: prov.id,
    provinceName: prov.name,
    capital: prov.capital,
    region: prov.region,
    centerCoordinates: { ...prov.centerCoordinates },
    bounds: {
      minLat: Math.min(...allLats) - pad,
      maxLat: Math.max(...allLats) + pad,
      minLng: Math.min(...allLngs) - pad,
      maxLng: Math.max(...allLngs) + pad,
    },
    highlights: [...prov.highlights],
    entities,
    downloadedAt: new Date().toISOString(),
    approxBytes: 0,
  };

  pack.approxBytes = new Blob([JSON.stringify(pack)]).size;

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(pack);
    req.onsuccess = () => {
      db.close();
      resolve(pack);
    };
    req.onerror = () => {
      db.close();
      const err = req.error;
      if (err && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
        reject(new Error('OFFLINE_STORAGE_QUOTA'));
        return;
      }
      reject(err || new Error('OFFLINE_SAVE_ERROR'));
    };
  });
}

export async function deleteOfflineProvincePack(provinceId: string): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(provinceId);
    req.onsuccess = () => {
      db.close();
      resolve();
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('OFFLINE_DELETE_ERROR'));
    };
  });
}
