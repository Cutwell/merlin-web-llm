/**
 * Browser compatibility checks for WebLLM
 */

/**
 * Check if WebGPU is supported
 * @returns {Object} - Support status and message
 */
export function checkWebGPUSupport() {
  if (!('gpu' in navigator)) {
    return {
      supported: false,
      reason: 'WebGPU not available',
      message: 'Your browser does not support WebGPU. Please use Chrome 113+, Edge 113+, or Safari 18+',
      recommendation: 'Update your browser or switch to a supported browser.'
    };
  }

  return {
    supported: true,
    message: 'WebGPU is supported'
  };
}

/**
 * Check if Storage API is supported
 * @returns {boolean} - True if supported
 */
export function checkStorageQuota() {
  return ('storage' in navigator && 'estimate' in navigator.storage);
}

/**
 * Check if sufficient storage space is available
 * @param {number} requiredMB - Required space in MB
 * @returns {Promise<Object>} - Availability status
 */
export async function checkAvailableSpace(requiredMB) {
  try {
    const estimate = await navigator.storage.estimate();
    const availableMB = (estimate.quota - estimate.usage) / (1024 * 1024);

    if (availableMB < requiredMB) {
      return {
        available: false,
        availableMB: availableMB.toFixed(2),
        requiredMB: requiredMB,
        message: `Insufficient storage space. Need ${requiredMB}MB but only ${availableMB.toFixed(2)}MB available.`,
        recommendation: 'Clear some browser data or downloaded models to free up space.'
      };
    }

    return {
      available: true,
      availableMB: availableMB.toFixed(2)
    };
  } catch (error) {
    return {
      available: true, // Assume available if can't check
      error: error.message
    };
  }
}

/**
 * Detect if device is mobile
 * @returns {boolean} - True if mobile
 */
export function isMobileDevice() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/**
 * Get device memory in GB (if available)
 * @returns {number} - Device memory in GB (defaults to 4 if unknown)
 */
export function getDeviceMemory() {
  return navigator.deviceMemory || 4;
}

/**
 * Get browser info
 * @returns {Object} - Browser name and version
 */
export function getBrowserInfo() {
  const userAgent = navigator.userAgent;
  let browserName = 'Unknown';
  let version = 'Unknown';

  if (userAgent.includes('Chrome') && !userAgent.includes('Edge')) {
    browserName = 'Chrome';
    const match = userAgent.match(/Chrome\/(\d+)/);
    if (match) version = match[1];
  } else if (userAgent.includes('Edge')) {
    browserName = 'Edge';
    const match = userAgent.match(/Edge\/(\d+)/);
    if (match) version = match[1];
  } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
    browserName = 'Safari';
    const match = userAgent.match(/Version\/(\d+)/);
    if (match) version = match[1];
  } else if (userAgent.includes('Firefox')) {
    browserName = 'Firefox';
    const match = userAgent.match(/Firefox\/(\d+)/);
    if (match) version = match[1];
  }

  return { browserName, version };
}

/**
 * Check if browser meets minimum requirements
 * @returns {Object} - Compatibility status
 */
export function checkBrowserCompatibility() {
  const { browserName, version } = getBrowserInfo();
  const versionNum = parseInt(version);

  const minVersions = {
    Chrome: 113,
    Edge: 113,
    Safari: 18,
    Firefox: 134 // Behind flag
  };

  const supported = minVersions[browserName] && versionNum >= minVersions[browserName];

  return {
    browserName,
    version,
    supported,
    message: supported
      ? `${browserName} ${version} is supported`
      : `${browserName} ${version} may not be fully supported. Minimum: ${browserName} ${minVersions[browserName] || 'Unknown'}`
  };
}

/**
 * Run all compatibility checks
 * @returns {Promise<Object>} - Comprehensive compatibility report
 */
export async function runCompatibilityChecks() {
  const webGPU = checkWebGPUSupport();
  const storage = checkStorageQuota();
  const browser = checkBrowserCompatibility();
  const mobile = isMobileDevice();
  const memory = getDeviceMemory();

  return {
    webGPU,
    storage,
    browser,
    mobile,
    memory,
    allChecksPass: webGPU.supported && storage && browser.supported,
    warnings: [
      !webGPU.supported && webGPU.message,
      !storage && 'Storage API not available',
      !browser.supported && browser.message,
      mobile && memory < 4 && 'Limited memory detected on mobile device - recommend smaller models'
    ].filter(Boolean)
  };
}
