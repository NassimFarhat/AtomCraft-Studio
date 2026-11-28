import type { Storage } from "redux-persist";

/**
 * localStorage behind redux-persist's async storage interface. Written out instead of
 * importing `redux-persist/lib/storage`, whose CommonJS default export breaks under Vite.
 */
export const localStorageEngine: Storage = {
  getItem: (key) => Promise.resolve(window.localStorage.getItem(key)),
  setItem: (key, value) => {
    window.localStorage.setItem(key, value);
    return Promise.resolve();
  },
  removeItem: (key) => {
    window.localStorage.removeItem(key);
    return Promise.resolve();
  },
};
