// Available WebLLM models configuration
// Using smaller models with custom tool calling implementation

export const AVAILABLE_MODELS = [
  {
    id: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
    name: "Llama 3.2 1B",
    tier: "tiny",
    size: "1GB",
    sizeMB: 1024,
    context: "128K",
    description: "Ultra-fast, runs smoothly on any device. Great for quick responses.",
    recommended: false
  },
  {
    id: "Llama-3.2-3B-Instruct-q4f16_1-MLC",
    name: "Llama 3.2 3B",
    tier: "small",
    size: "2GB",
    sizeMB: 2048,
    context: "128K",
    description: "Best balance of speed and quality. Recommended for most users.",
    recommended: true
  },
  {
    id: "Phi-3.5-mini-instruct-q4f16_1-MLC",
    name: "Phi 3.5 Mini",
    tier: "small",
    size: "2.5GB",
    sizeMB: 2560,
    context: "128K",
    description: "Microsoft's efficient model. Fast with good instruction following.",
    recommended: false
  },
  {
    id: "Qwen2.5-3B-Instruct-q4f16_1-MLC",
    name: "Qwen 2.5 3B",
    tier: "small",
    size: "2.5GB",
    sizeMB: 2560,
    context: "32K",
    description: "Strong reasoning and coding capabilities for its size.",
    recommended: false
  },
  {
    id: "Qwen2.5-7B-Instruct-q4f16_1-MLC",
    name: "Qwen 2.5 7B",
    tier: "medium",
    size: "4.5GB",
    sizeMB: 4608,
    context: "32K",
    description: "Larger model for higher quality responses. Slower but more capable.",
    recommended: false
  }
];

// Default model (recommended)
export const DEFAULT_MODEL = AVAILABLE_MODELS.find(m => m.recommended)?.id || "Llama-3.2-3B-Instruct-q4f16_1-MLC";

// Model tier display configuration
export const MODEL_TIERS = {
  tiny: {
    label: "Tiny",
    color: "green",
    emoji: "🐜",
    description: "~1GB, ultra-fast, basic quality"
  },
  small: {
    label: "Small",
    color: "blue",
    emoji: "🐇",
    description: "2-3GB, fast, good quality"
  },
  medium: {
    label: "Medium",
    color: "yellow",
    emoji: "🐎",
    description: "4-5GB, slower, high quality"
  }
};

/**
 * Get model by ID
 * @param {string} modelId - Model ID
 * @returns {Object|undefined} - Model configuration
 */
export function getModelById(modelId) {
  return AVAILABLE_MODELS.find(m => m.id === modelId);
}

/**
 * Get models by tier
 * @param {string} tier - Tier name (tiny, small, medium)
 * @returns {Array} - Array of models in that tier
 */
export function getModelsByTier(tier) {
  return AVAILABLE_MODELS.filter(m => m.tier === tier);
}

/**
 * Get recommended model for device based on memory
 * @param {number} deviceMemoryGB - Device RAM in GB (from navigator.deviceMemory)
 * @returns {string} - Recommended model ID
 */
export function getRecommendedModelForDevice(deviceMemoryGB = 8) {
  if (deviceMemoryGB < 4) {
    return "Llama-3.2-1B-Instruct-q4f16_1-MLC"; // 1GB - ultra-fast
  } else if (deviceMemoryGB < 8) {
    return "Llama-3.2-3B-Instruct-q4f16_1-MLC"; // 2GB - balanced
  } else {
    return "Qwen2.5-7B-Instruct-q4f16_1-MLC"; // 4.5GB - high quality
  }
}
