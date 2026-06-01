import { createDefaultCategories } from "@/constants/categories";
import { DEFAULT_SETTINGS } from "@/constants/settings";
import type { AppSettings, Category, ScheduleTask } from "@/types";

const DATABASE_NAME = "meu-cronograma";
const DATABASE_VERSION = 2;

export const STORES = {
  tasks: "tasks",
  categories: "categories",
  settings: "settings",
  syncQueue: "syncQueue",
  syncMetadata: "syncMetadata",
  conflicts: "conflicts",
  backups: "backups",
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

let databasePromise: Promise<IDBDatabase> | undefined;

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Falha ao acessar o armazenamento local."));
  });
}

export function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;

  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Este navegador não oferece suporte a IndexedDB."));
  }

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    const timeout = window.setTimeout(() => {
      reject(new Error("O armazenamento local demorou demais para responder."));
    }, 5000);

    request.onerror = () => {
      window.clearTimeout(timeout);
      reject(request.error ?? new Error("Não foi possível abrir o armazenamento local."));
    };
    request.onsuccess = () => {
      window.clearTimeout(timeout);
      resolve(request.result);
    };
    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORES.tasks)) {
        const taskStore = database.createObjectStore(STORES.tasks, { keyPath: "id" });
        taskStore.createIndex("date", "date");
        taskStore.createIndex("recurrenceGroupId", "recurrenceGroupId");
      }

      if (!database.objectStoreNames.contains(STORES.categories)) {
        const categoryStore = database.createObjectStore(STORES.categories, { keyPath: "id" });
        createDefaultCategories().forEach((category) => categoryStore.put(category));
      }

      if (!database.objectStoreNames.contains(STORES.settings)) {
        const settingsStore = database.createObjectStore(STORES.settings);
        settingsStore.put(DEFAULT_SETTINGS satisfies AppSettings, "app");
      }

      if (!database.objectStoreNames.contains(STORES.syncQueue)) {
        database.createObjectStore(STORES.syncQueue, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(STORES.syncMetadata)) {
        database.createObjectStore(STORES.syncMetadata);
      }
      if (!database.objectStoreNames.contains(STORES.conflicts)) {
        database.createObjectStore(STORES.conflicts, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(STORES.backups)) {
        database.createObjectStore(STORES.backups);
      }
    };
  });

  return databasePromise;
}

export async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readonly");
  return requestToPromise(transaction.objectStore(storeName).getAll()) as Promise<T[]>;
}

export async function getValue<T>(storeName: StoreName, key: IDBValidKey): Promise<T | undefined> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readonly");
  return requestToPromise(transaction.objectStore(storeName).get(key)) as Promise<T | undefined>;
}

export async function putValue<T>(storeName: StoreName, value: T, key?: IDBValidKey): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const store = transaction.objectStore(storeName);
  await requestToPromise(key === undefined ? store.put(value) : store.put(value, key));
}

export async function putMany<T>(storeName: StoreName, values: T[]): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const store = transaction.objectStore(storeName);
  values.forEach((value) => store.put(value));
  await transactionDone(transaction);
}

export async function deleteValue(storeName: StoreName, key: IDBValidKey): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  await requestToPromise(transaction.objectStore(storeName).delete(key));
}

export async function deleteMany(storeName: StoreName, keys: IDBValidKey[]): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const store = transaction.objectStore(storeName);
  keys.forEach((key) => store.delete(key));
  await transactionDone(transaction);
}

export async function clearStore(storeName: StoreName): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  await requestToPromise(transaction.objectStore(storeName).clear());
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Falha ao salvar os dados locais."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Operação de armazenamento cancelada."));
  });
}

export type DatabaseEntity = ScheduleTask | Category;
