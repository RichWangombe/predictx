/**
 * Initializes the Telegram WebApp and provides utility functions
 * @returns Object with Telegram WebApp utilities
 */

declare global {
  interface Window {
    Telegram?: {
      WebApp: any;
    };
  }
}

type ThemeParams = {
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  secondary_bg_color?: string;
};

let isInitialized = false;
let webApp: any = null;

export function initTelegram() {
  if (isInitialized || typeof window === 'undefined') return;
  
  try {
    // Check if running in Telegram WebApp
    if (window.Telegram?.WebApp) {
      webApp = window.Telegram.WebApp;
      
      // Expand the app to full height
      webApp.expand();
      
      // Apply theme colors
      applyTheme(webApp.themeParams);
      
      // Listen for theme changes
      webApp.onEvent('themeChanged', () => {
        applyTheme(webApp.themeParams);
      });
      
      isInitialized = true;
      console.log('Telegram WebApp initialized');
    }
  } catch (error) {
    console.error('Error initializing Telegram WebApp:', error);
  }
}

/**
 * Applies Telegram theme colors to the document
 */
function applyTheme(themeParams: ThemeParams) {
  if (!themeParams) return;
  
  const root = document.documentElement;
  
  // Set CSS variables based on theme
  if (themeParams.bg_color) {
    root.style.setProperty('--bg-0', `#${themeParams.bg_color}`);
  }
  
  if (themeParams.text_color) {
    root.style.setProperty('--text-1', `#${themeParams.text_color}`);
  }
  
  if (themeParams.hint_color) {
    root.style.setProperty('--text-2', `#${themeParams.hint_color}99`); // Add transparency
  }
  
  if (themeParams.button_color) {
    root.style.setProperty('--accent', `#${themeParams.button_color}`);
  }
  
  if (themeParams.button_text_color) {
    // This could be used for text on accent backgrounds
    root.style.setProperty('--text-on-accent', `#${themeParams.button_text_color}`);
  }
  
  if (themeParams.secondary_bg_color) {
    root.style.setProperty('--bg-1', `#${themeParams.secondary_bg_color}`);
  }
}

/**
 * Gets the initialization data from Telegram WebApp
 * @returns The init data string or null if not available
 */
export function getInitData(): string | null {
  if (!webApp) return null;
  try {
    return webApp.initData || webApp.initDataUnsafe?.query_id || null;
  } catch (error) {
    console.error('Error getting init data:', error);
    return null;
  }
}

/**
 * Gets the current user data from Telegram WebApp
 * @returns User data object or null if not available
 */
export function getUserData() {
  if (!webApp) return null;
  try {
    return webApp.initDataUnsafe?.user || webApp.initDataUnsafe?.user || null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
}

/**
 * Closes the WebApp
 */
export function closeWebApp() {
  if (webApp?.close) {
    webApp.close();
  }
}

/**
 * Shows a confirmation dialog
 * @param message - The message to display
 * @param callback - Callback with the result (true if confirmed)
 */
export function showConfirm(message: string, callback: (confirmed: boolean) => void) {
  if (webApp?.showConfirm) {
    webApp.showConfirm(message, callback);
  } else if (typeof window !== 'undefined' && window.confirm) {
    const result = window.confirm(message);
    callback(result);
  } else {
    callback(false);
  }
}

/**
 * Shows a popup with the specified parameters
 * @param params - Popup parameters
 */
export function showPopup(params: {
  title?: string;
  message: string;
  buttons?: Array<{
    id?: string;
    type?: 'default' | 'ok' | 'close' | 'cancel' | 'destructive';
    text: string;
  }>;
}) {
  if (webApp?.showPopup) {
    webApp.showPopup(params);
  } else if (typeof window !== 'undefined' && window.alert) {
    window.alert(params.message);
  }
}

/**
 * Sets the app header color
 * @param color - CSS color value
 */
export function setHeaderColor(color: string) {
  if (webApp?.setHeaderColor) {
    webApp.setHeaderColor(color);
  }
}

/**
 * Sets the app background color
 * @param color - CSS color value
 */
export function setBackgroundColor(color: string) {
  if (webApp?.setBackgroundColor) {
    webApp.setBackgroundColor(color);
  }
}

export default {
  initTelegram,
  getInitData,
  getUserData,
  closeWebApp,
  showConfirm,
  showPopup,
  setHeaderColor,
  setBackgroundColor,
};
