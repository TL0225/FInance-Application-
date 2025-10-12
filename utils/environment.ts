// Environment detection utilities with safe fallbacks

export const environment = {
  get isDevelopment(): boolean {
    try {
      return import.meta?.env?.DEV || 
             import.meta?.env?.MODE === 'development' || 
             (typeof window !== 'undefined' && window.location.hostname === 'localhost');
    } catch {
      return typeof window !== 'undefined' && window.location.hostname === 'localhost';
    }
  },

  get isProduction(): boolean {
    try {
      return import.meta?.env?.PROD || 
             import.meta?.env?.MODE === 'production' || 
             (typeof window !== 'undefined' && window.location.hostname !== 'localhost');
    } catch {
      return typeof window !== 'undefined' && window.location.hostname !== 'localhost';
    }
  },

  get mode(): string {
    try {
      return import.meta?.env?.MODE || (this.isDevelopment ? 'development' : 'production');
    } catch {
      return this.isDevelopment ? 'development' : 'production';
    }
  }
};