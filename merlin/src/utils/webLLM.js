import * as webllm from "@mlc-ai/web-llm";
import { parseToolCalls, removeToolCalls, hasToolCalls, formatToolResult } from './toolParser.js';

/**
 * WebLLM Manager - Handles model initialization, chat streaming, and CUSTOM tool calling
 *
 * Using custom XML-based tool calling instead of ChatCompletion.tools to support
 * smaller, faster models (1B-3B) that don't have built-in function calling.
 */
class WebLLMManager {
  constructor() {
    this.engine = null;
    this.currentModel = null;
    this.downloadProgress = {};
    this.onProgressCallbacks = [];
    this.isInitialized = false;
    this.isCancelled = false;
    this.initializationPromise = null;
  }

  /**
   * Initialize engine with a model
   * @param {string} modelId - Model ID to initialize
   * @param {Function} onProgress - Progress callback (optional)
   * @returns {Promise<Engine>} - WebLLM engine instance
   */
  async initialize(modelId, onProgress) {
    // Reset cancellation flag
    this.isCancelled = false;

    if (onProgress) {
      this.onProgressCallbacks.push(onProgress);
    }

    const initProgressCallback = (progress) => {
      // Check if cancelled during progress updates
      if (this.isCancelled) {
        return;
      }
      this.downloadProgress = progress;
      this.onProgressCallbacks.forEach(cb => cb(progress));
    };

    try {
      // Store the initialization promise so we can track it
      this.initializationPromise = webllm.CreateMLCEngine(
        modelId,
        {
          initProgressCallback,
          logLevel: "WARN", // Reduce console noise
        }
      );

      this.engine = await this.initializationPromise;

      // Check if cancelled after completion
      if (this.isCancelled) {
        this.cleanup();
        throw new Error('Download cancelled by user');
      }

      this.currentModel = modelId;
      this.isInitialized = true;
      this.onProgressCallbacks = []; // Clear callbacks after init
      this.initializationPromise = null;

      // Mark model as downloaded in localStorage
      const { getSettings, saveSettings } = await import('./settings.js');
      const settings = getSettings();
      if (!settings.downloadedModels.includes(modelId)) {
        settings.downloadedModels.push(modelId);
        settings.selectedModel = modelId; // Auto-select on first download
        saveSettings(settings);
      }

      return this.engine;
    } catch (error) {
      console.error('[ERROR] Model initialization failed:', error.message);
      this.onProgressCallbacks = [];
      this.initializationPromise = null;

      if (this.isCancelled) {
        throw new Error('Download cancelled by user');
      }
      throw error;
    }
  }

  /**
   * Cancel ongoing model download/initialization
   * Note: WebLLM doesn't support true abort, so this sets a flag
   * and cleans up state. The browser may continue fetching in background.
   */
  cancelDownload() {
    this.isCancelled = true;
    this.cleanup();
  }

  /**
   * Cleanup engine state
   */
  cleanup() {
    this.onProgressCallbacks = [];
    this.downloadProgress = {};
    this.initializationPromise = null;
    // Note: We don't destroy the engine here as it might be partially loaded
  }

  /**
   * Chat with streaming and CUSTOM tool support
   * @param {Array} messages - Chat messages array
   * @param {Array} tools - Available tools (not used with custom parsing)
   * @param {string} systemPrompt - System prompt
   * @param {Object} callbacks - Event callbacks
   * @param {boolean} allowContinue - Allow one more turn (for continue thinking)
   * @returns {Promise<void>}
   */
  async streamChat(messages, tools, systemPrompt, callbacks, allowContinue = false) {
    if (!this.engine || !this.isInitialized) {
      throw new Error("WebLLM engine not initialized. Please initialize a model first.");
    }

    const { onText, onToolUse, onMessageComplete, onComplete, onNeedsContinue } = callbacks;

    // Add system prompt back (we're not using built-in function calling)
    const formattedMessages = [
      { role: "system", content: systemPrompt },
      ...messages
    ];

    let conversationMessages = [...formattedMessages];
    let turnCount = 0;
    const MAX_AUTO_TURNS = allowContinue ? 3 : 2; // 2 turns normally, 3 if user clicked continue

    while (turnCount < MAX_AUTO_TURNS) {
      try {
        // Get completion WITHOUT streaming (so we can parse before showing)
        const completion = await this.engine.chat.completions.create({
          messages: conversationMessages,
          stream: false,
          temperature: 0.5,  // Lower temperature for more focused responses
          max_tokens: 512,   // Limit response length (was 2048)
        });

        const fullText = completion.choices[0]?.message?.content || "";

        console.log('[MERLIN]', fullText);

        // Parse for tool calls using our custom parser
        const toolCalls = parseToolCalls(fullText);

        // Get clean text without tool calls
        const cleanText = removeToolCalls(fullText).trim();

        // Stream clean text to UI (simulate streaming by chunking)
        if (cleanText && onText) {
          // Split into words and stream them for smooth appearance
          const words = cleanText.split(' ');
          for (let i = 0; i < words.length; i++) {
            await onText(words[i] + (i < words.length - 1 ? ' ' : ''));
            // Small delay to simulate streaming
            await new Promise(resolve => setTimeout(resolve, 20));
          }
        }

        // Finalize text message
        if (onMessageComplete) {
          await onMessageComplete();
        }

        // Increment turn counter
        turnCount++;

        // If no tool calls, we're done
        if (toolCalls.length === 0) {
          if (onComplete) {
            await onComplete();
          }
          break;
        }

        // Check if we've hit the turn limit with pending tool calls
        if (turnCount >= MAX_AUTO_TURNS) {
          if (onNeedsContinue) {
            await onNeedsContinue(toolCalls);
          }
          break;
        }

        // Add assistant message to conversation (with full text including tool calls)
        conversationMessages.push({
          role: "assistant",
          content: fullText
        });

        // Execute tool calls
        for (const toolCall of toolCalls) {
          const { name, arguments: args } = toolCall;

          console.log(`[TOOL] ${name}:`, JSON.stringify(args));

          // Notify frontend about tool use and get result
          if (onToolUse) {
            try {
              const result = await onToolUse({
                name: name,
                input: args
              });

              // Add tool result to conversation
              const toolResultMessage = formatToolResult(name, result);
              conversationMessages.push({
                role: "user",
                content: toolResultMessage
              });

              console.log(`[TOOL_RESPONSE]`, JSON.stringify(result).substring(0, 200));
            } catch (error) {
              console.error(`[TOOL_ERROR] ${name}:`, error.message);

              // Add error as tool result
              conversationMessages.push({
                role: "user",
                content: formatToolResult(name, { error: error.message })
              });
            }
          }
        }

      } catch (error) {
        console.error('[ERROR]', error.message);
        throw error;
      }
    }
  }

  /**
   * Get list of downloaded models from cache
   * @returns {Promise<Array<string>>} - Model IDs
   */
  async getDownloadedModels() {
    const { getSettings } = await import('./settings.js');
    const settings = getSettings();
    return settings.downloadedModels || [];
  }

  /**
   * Clear a specific model from cache
   * @param {string} modelId - Model to clear
   */
  async clearModel(modelId) {
    try {
      const cacheNames = await caches.keys();
      for (const cacheName of cacheNames) {
        if (cacheName.includes(modelId) || cacheName.includes('webllm')) {
          await caches.delete(cacheName);
          console.log(`🗑️ Cleared cache: ${cacheName}`);
        }
      }
    } catch (error) {
      console.error('Failed to clear model cache:', error);
    }
  }

  /**
   * Clear all models from cache
   */
  async clearAllModels() {
    try {
      const cacheNames = await caches.keys();
      for (const cacheName of cacheNames) {
        await caches.delete(cacheName);
        console.log(`🗑️ Cleared cache: ${cacheName}`);
      }
    } catch (error) {
      console.error('Failed to clear all caches:', error);
    }
  }

  /**
   * Estimate storage usage
   * @returns {Promise<Object|null>} - Storage estimate or null
   */
  async getStorageEstimate() {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        return {
          usage: estimate.usage,
          quota: estimate.quota,
          usageInGB: (estimate.usage / (1024 * 1024 * 1024)).toFixed(2),
          quotaInGB: (estimate.quota / (1024 * 1024 * 1024)).toFixed(2),
          percentUsed: ((estimate.usage / estimate.quota) * 100).toFixed(1)
        };
      } catch (error) {
        console.error('Error getting storage estimate:', error);
        return null;
      }
    }
    return null;
  }

  /**
   * Reset engine (for model switching)
   */
  async reset() {
    if (this.engine) {
      try {
        // WebLLM doesn't have a clean destroy method, so we just null it out
        this.engine = null;
        this.isInitialized = false;
        this.currentModel = null;
        console.log('🔄 Engine reset');
      } catch (error) {
        console.error('Error resetting engine:', error);
      }
    }
  }
}

// Export singleton instance
export const webLLMManager = new WebLLMManager();
