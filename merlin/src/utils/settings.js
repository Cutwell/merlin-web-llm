// LocalStorage settings management for Merlin
const SETTINGS_KEY = 'merlin_llm_settings';
const SETTINGS_VERSION = 1;

/**
 * Get settings from LocalStorage
 * @returns {Object} Settings object
 */
export function getSettings() {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) {
      const settings = JSON.parse(stored);
      // Version check for future migrations
      if (settings.version === SETTINGS_VERSION) {
        return settings;
      }
    }
  } catch (error) {
    console.error('Error reading settings from LocalStorage:', error);
  }

  // Return default settings
  return {
    version: SETTINGS_VERSION,
    selectedModel: null,
    downloadedModels: [],
    lastUsed: null,
    firstVisit: true,
  };
}

/**
 * Save settings to LocalStorage
 * @param {Object} settings - Settings object to save
 */
export function saveSettings(settings) {
  try {
    settings.version = SETTINGS_VERSION;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    console.log('💾 Settings saved');
  } catch (error) {
    console.error('Error saving settings to LocalStorage:', error);
  }
}

/**
 * Update selected model
 * @param {string} modelId - Model ID
 */
export function updateSelectedModel(modelId) {
  const settings = getSettings();
  settings.selectedModel = modelId;
  settings.lastUsed = new Date().toISOString();
  settings.firstVisit = false;
  saveSettings(settings);
  console.log(`✅ Selected model updated to: ${modelId}`);
}

/**
 * Add downloaded model to the list
 * @param {string} modelId - Model ID
 */
export function addDownloadedModel(modelId) {
  const settings = getSettings();
  if (!settings.downloadedModels.includes(modelId)) {
    settings.downloadedModels.push(modelId);
    saveSettings(settings);
    console.log(`✅ Added ${modelId} to downloaded models`);
  }
}

/**
 * Remove downloaded model from the list
 * @param {string} modelId - Model ID
 */
export function removeDownloadedModel(modelId) {
  const settings = getSettings();
  settings.downloadedModels = settings.downloadedModels.filter(m => m !== modelId);

  // If this was the selected model, clear the selection
  if (settings.selectedModel === modelId) {
    settings.selectedModel = null;
  }

  saveSettings(settings);
  console.log(`✅ Removed ${modelId} from downloaded models`);
}

/**
 * Check if this is the user's first visit
 * @returns {boolean} - True if first visit
 */
export function isFirstVisit() {
  const settings = getSettings();
  return settings.firstVisit;
}

/**
 * Mark first visit as complete
 */
export function completeFirstVisit() {
  const settings = getSettings();
  settings.firstVisit = false;
  saveSettings(settings);
}

/**
 * Clear all settings (reset)
 */
export function clearAllSettings() {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    console.log('🗑️ All settings cleared');
  } catch (error) {
    console.error('Error clearing settings:', error);
  }
}

/**
 * Export settings as JSON (for backup/debug)
 * @returns {string} - JSON string of settings
 */
export function exportSettings() {
  const settings = getSettings();
  return JSON.stringify(settings, null, 2);
}

/**
 * Import settings from JSON string
 * @param {string} jsonString - JSON string to import
 * @returns {boolean} - Success status
 */
export function importSettings(jsonString) {
  try {
    const settings = JSON.parse(jsonString);
    if (settings.version === SETTINGS_VERSION) {
      saveSettings(settings);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error importing settings:', error);
    return false;
  }
}
