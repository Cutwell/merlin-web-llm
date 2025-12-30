import { useState, useEffect } from 'preact/hooks';
import { AVAILABLE_MODELS, MODEL_TIERS } from '../config/models';
import { webLLMManager } from '../utils/webLLM';
import { getSettings, updateSelectedModel, addDownloadedModel, removeDownloadedModel } from '../utils/settings';

export const SettingsModal = ({ isOpen, onClose, onModelChange }) => {
  const [selectedModel, setSelectedModel] = useState(null);
  const [downloadedModels, setDownloadedModels] = useState([]);
  const [downloadProgress, setDownloadProgress] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [storageInfo, setStorageInfo] = useState(null);
  const [currentlyUsing, setCurrentlyUsing] = useState(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadSettings();
      loadStorageInfo();
    }
  }, [isOpen]);

  const loadSettings = async () => {
    const settings = getSettings();
    setSelectedModel(settings.selectedModel);
    setCurrentlyUsing(webLLMManager.currentModel);

    // Get actually downloaded models from cache
    const downloaded = await webLLMManager.getDownloadedModels();
    setDownloadedModels(downloaded);
  };

  const loadStorageInfo = async () => {
    const info = await webLLMManager.getStorageEstimate();
    setStorageInfo(info);
  };

  const handleDownload = async () => {
    if (!selectedModel || isDownloading) return;

    setIsDownloading(true);
    setDownloadProgress({ text: 'Initializing...', progress: 0 });

    try {
      await webLLMManager.initialize(selectedModel, (progress) => {
        setDownloadProgress(progress);
      });

      addDownloadedModel(selectedModel);
      setDownloadedModels([...downloadedModels, selectedModel]);
      setCurrentlyUsing(selectedModel);

      if (onModelChange) {
        onModelChange(selectedModel);
      }

      setDownloadProgress(null);
    } catch (error) {
      console.error('Download error:', error);

      // Don't show alert if user cancelled
      if (error.message !== 'Download cancelled by user') {
        alert(`Failed to download model: ${error.message}`);
      }

      setDownloadProgress(null);
    } finally {
      setIsDownloading(false);
      loadStorageInfo();
    }
  };

  const handleCancelDownload = () => {
    if (!isDownloading) return;
    setShowCancelConfirm(true);
  };

  const confirmCancelDownload = () => {
    webLLMManager.cancelDownload();
    setDownloadProgress(null);
    setIsDownloading(false);
    setShowCancelConfirm(false);
  };

  const handleClearModel = async (modelId) => {
    if (!confirm(`Delete ${modelId}? This will free up storage space.`)) {
      return;
    }

    await webLLMManager.clearModel(modelId);
    removeDownloadedModel(modelId);
    setDownloadedModels(downloadedModels.filter(m => m !== modelId));

    if (currentlyUsing === modelId) {
      setCurrentlyUsing(null);
      await webLLMManager.reset();
    }

    loadStorageInfo();
  };

  const handleClearAll = async () => {
    if (!confirm('Delete all downloaded models? This cannot be undone.')) {
      return;
    }

    await webLLMManager.clearAllModels();

    // Clear settings
    downloadedModels.forEach(modelId => {
      removeDownloadedModel(modelId);
    });

    setDownloadedModels([]);
    setCurrentlyUsing(null);
    await webLLMManager.reset();
    loadStorageInfo();
  };

  const handleSwitchModel = async (modelId) => {
    if (modelId === currentlyUsing) return;

    setIsDownloading(true);
    setDownloadProgress({ text: 'Loading model...', progress: 0 });

    try {
      await webLLMManager.reset();
      await webLLMManager.initialize(modelId, (progress) => {
        setDownloadProgress(progress);
      });

      updateSelectedModel(modelId);
      setCurrentlyUsing(modelId);

      if (onModelChange) {
        onModelChange(modelId);
      }

      setDownloadProgress(null);
    } catch (error) {
      console.error('Model switch error:', error);
      alert(`Failed to load model: ${error.message}`);
      setDownloadProgress(null);
    } finally {
      setIsDownloading(false);
    }
  };

  if (!isOpen) return null;

  const selectedModelInfo = AVAILABLE_MODELS.find(m => m.id === selectedModel);
  const isModelDownloaded = downloadedModels.includes(selectedModel);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-[200]"
      style={{
        fontFamily: "Minecraft, monospace",
        backgroundImage: "url(/dirt.png)",
        backgroundRepeat: "repeat",
        imageRendering: "pixelated"
      }}
    >
      <div
        className="bg-stone-800 border-4 border-stone-950 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="p-4 border-b-4 border-stone-950 flex justify-between items-center bg-stone-700">
          <h2 className="text-white text-xl font-bold">LANGUAGE MODEL SETTINGS</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-red-400 text-2xl px-2 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Model Selector */}
          <div>
            <label className="text-white font-bold block mb-2">Select Model:</label>
            <select
              value={selectedModel || ''}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full px-3 py-2 bg-stone-900 text-white border-4 border-stone-950 focus:outline-none focus:border-green-700"
              disabled={isDownloading}
            >
              <option value="">-- Choose a model --</option>
              {AVAILABLE_MODELS.map(model => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.tier.toUpperCase()}) - {model.size}
                  {model.recommended && ' (RECOMMENDED)'}
                </option>
              ))}
            </select>
          </div>

          {/* Model Info */}
          {selectedModelInfo && (
            <div className="bg-stone-900 border-4 border-stone-950 p-3">
              <div className="text-white space-y-1 text-sm">
                <p><strong>Status:</strong> {isModelDownloaded ? '✓ Downloaded' : '✗ Not Downloaded'}</p>
                <p><strong>Size:</strong> {selectedModelInfo.size}</p>
                <p><strong>Context:</strong> {selectedModelInfo.context}</p>
                <p><strong>Tier:</strong> {MODEL_TIERS[selectedModelInfo.tier]?.label || selectedModelInfo.tier}</p>
                <p className="text-stone-400 mt-2">{selectedModelInfo.description}</p>
              </div>
            </div>
          )}

          {/* Download Progress */}
          {downloadProgress && (
            <div className="bg-stone-900 border-4 border-stone-950 p-3">
              <p className="text-white mb-2 font-bold">{downloadProgress.text || 'Downloading...'}</p>
              <div className="w-full bg-stone-700 h-6 border-2 border-stone-950">
                <div
                  className="bg-green-700 h-full transition-all duration-300"
                  style={{ width: `${(downloadProgress.progress || 0) * 100}%` }}
                />
              </div>
              <p className="text-stone-400 text-sm mt-1">
                {Math.round((downloadProgress.progress || 0) * 100)}%
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            {!isModelDownloaded && selectedModel && (
              <>
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className={`flex-1 px-4 py-2 border-4 font-bold transition-colors ${
                    isDownloading
                      ? 'bg-gray-600 border-gray-800 text-gray-400 cursor-not-allowed'
                      : 'bg-green-700 border-green-900 text-white hover:bg-green-600'
                  }`}
                >
                  {isDownloading ? 'DOWNLOADING...' : 'DOWNLOAD MODEL'}
                </button>
                {isDownloading && (
                  <button
                    onClick={handleCancelDownload}
                    className="px-4 py-2 bg-red-700 border-4 border-red-900 text-white font-bold hover:bg-red-600 transition-colors"
                  >
                    CANCEL
                  </button>
                )}
              </>
            )}

            {isModelDownloaded && selectedModel !== currentlyUsing && (
              <button
                onClick={() => handleSwitchModel(selectedModel)}
                disabled={isDownloading}
                className="px-4 py-2 bg-blue-700 border-4 border-blue-900 text-white font-bold hover:bg-blue-600 transition-colors"
              >
                SWITCH TO THIS MODEL
              </button>
            )}

            {isModelDownloaded && selectedModel === currentlyUsing && (
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2 bg-green-700 border-4 border-green-900 text-white font-bold hover:bg-green-600 transition-colors"
              >
                USE THIS MODEL
              </button>
            )}
          </div>

          {/* Currently Using */}
          {currentlyUsing && (
            <div className="bg-green-900 border-4 border-green-700 p-3">
              <p className="text-white font-bold">
                ✓ Currently Using: {AVAILABLE_MODELS.find(m => m.id === currentlyUsing)?.name || currentlyUsing}
              </p>
            </div>
          )}

          {/* Downloaded Models */}
          {downloadedModels.length > 0 && (
            <div>
              <h3 className="text-white font-bold mb-2">Downloaded Models:</h3>
              <div className="space-y-2">
                {downloadedModels.map(modelId => {
                  const modelInfo = AVAILABLE_MODELS.find(m => m.id === modelId);
                  return (
                    <div key={modelId} className="bg-stone-900 border-2 border-stone-950 p-3 flex justify-between items-center">
                      <div className="text-white">
                        <p className="font-bold">{modelInfo?.name || modelId}</p>
                        <p className="text-sm text-stone-400">{modelInfo?.size || 'Unknown size'}</p>
                      </div>
                      <button
                        onClick={() => handleClearModel(modelId)}
                        className="px-3 py-1 bg-red-700 border-2 border-red-900 text-white text-sm hover:bg-red-600 transition-colors"
                      >
                        CLEAR
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Storage Info */}
          {storageInfo && (
            <div className="bg-stone-900 border-4 border-stone-950 p-3">
              <p className="text-white font-bold mb-2">Storage Information:</p>
              <div className="text-stone-400 text-sm space-y-1">
                <p><strong className="text-white">App Storage:</strong> {storageInfo.usageInGB} GB</p>
                <p><strong className="text-white">System Available:</strong> {storageInfo.quotaInGB} GB</p>
              </div>
            </div>
          )}

          {/* Clear All Button */}
          {downloadedModels.length > 0 && (
            <button
              onClick={handleClearAll}
              className="w-full px-4 py-2 bg-red-700 border-4 border-red-900 text-white font-bold hover:bg-red-600 transition-colors"
            >
              CLEAR ALL MODELS
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t-4 border-stone-950 flex justify-end bg-stone-700">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-stone-600 border-4 border-stone-950 text-white font-bold hover:bg-stone-500 transition-colors"
          >
            CLOSE
          </button>
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {showCancelConfirm && (
        <div
          className="fixed inset-0 flex items-center justify-center z-[250]"
          style={{
            backgroundColor: "rgba(0, 0, 0, 0.8)"
          }}
        >
          <div
            className="bg-stone-800 border-4 border-stone-950 p-6 max-w-md"
            style={{ fontFamily: "Minecraft, monospace" }}
          >
            <h3 className="text-white text-xl font-bold mb-4">Cancel Download?</h3>
            <p className="text-stone-300 mb-6">
              Are you sure you want to cancel the model download? You can resume later by trying to download again.
            </p>
            <div className="flex gap-3">
              <button
                onClick={confirmCancelDownload}
                className="flex-1 px-4 py-2 bg-red-700 border-4 border-red-900 text-white font-bold hover:bg-red-600 transition-colors"
              >
                YES, CANCEL
              </button>
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 px-4 py-2 bg-stone-700 border-4 border-stone-950 text-white font-bold hover:bg-stone-600 transition-colors"
              >
                NO, CONTINUE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
