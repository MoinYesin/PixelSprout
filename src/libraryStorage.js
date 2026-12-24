import { id } from './studio';

const ACTIVE_KEY = 'pixelsprout.active-library-project.v1';
const BACKUP_INTERVAL = 5 * 60 * 1000;
const BACKUP_LIMIT = 10;
let connection;

export function identifyProject(project, keepId = false) {
  const libraryId = keepId && typeof project.libraryId === 'string' && project.libraryId || id();
  return project.libraryId === libraryId ? project : { ...project, libraryId };
}

export function activeLibraryProject(value) {
  try {
    if (value) localStorage.setItem(ACTIVE_KEY, value);
    else return localStorage.getItem(ACTIVE_KEY);
  } catch {}
  return null;
}

function openLibrary() {
  connection ||= new Promise((resolve, reject) => {
    const request = indexedDB.open('pixelsprout-library', 1);
    request.onupgradeneeded = () => {
      for (const store of ['projects', 'catalog', 'backups']) request.result.createObjectStore(store);
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); connection = undefined; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Project storage is busy in another tab.'));
  }).catch(error => { connection = undefined; throw error; });
  return connection;
}

async function read(store, key) {
  const db = await openLibrary();
  return new Promise((resolve, reject) => {
    const source = db.transaction(store).objectStore(store);
    const request = key === undefined ? source.getAll() : source.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function readLibraryProject(libraryId) {
  return read('projects', libraryId);
}

export async function listLibraryProjects() {
  const projects = await read('catalog');
  return projects.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function listProjectBackups(libraryId) {
  return await read('backups', libraryId) || [];
}

export async function saveLibraryProject(project, backup = false) {
  const db = await openLibrary();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['projects', 'catalog', 'backups'], 'readwrite');
    const backups = transaction.objectStore('backups');
    const key = project.libraryId;
    const request = backups.get(key);
    request.onsuccess = () => {
      const now = Date.now();
      const history = request.result || [];
      const latest = history[0];
      if ((!latest || backup || now - latest.createdAt >= BACKUP_INTERVAL) &&
          (!latest || JSON.stringify(latest.project) !== JSON.stringify(project))) {
        backups.put([{ id: id(), createdAt: now, project }, ...history].slice(0, BACKUP_LIMIT), key);
      }
      transaction.objectStore('projects').put(project, key);
      transaction.objectStore('catalog').put({
        id: key, name: project.name, w: project.w, h: project.h,
        animations: project.animations.length, updatedAt: now,
      }, key);
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error || new Error('Project could not be saved.'));
  });
}
