import { useState } from 'preact/hooks';
import { DEFAULT_MODEL, AVAILABLE_MODELS, MODEL_TIERS } from '../config/models';
import { updateSelectedModel } from '../utils/settings';

export const WelcomeModal = ({ isOpen, onClose, onOpenSettings }) => {
  const [selectedModel, setSelectedModel] = useState(DEFAULT_MODEL);

  if (!isOpen) return null;

  const selectedModelInfo = AVAILABLE_MODELS.find(m => m.id === selectedModel);

  const handleDownload = () => {
    // Save selected model to settings before opening settings modal
    updateSelectedModel(selectedModel);
    onOpenSettings();
    onClose();
  };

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
        className="bg-stone-800 border-4 border-stone-950 max-w-lg w-full p-6"
      >
        <h2 className="text-white text-2xl font-bold mb-4">Welcome to Merlin!</h2>

        <div className="text-white space-y-4 mb-6">
          <p>
            Merlin is your Minecraft crafting assistant powered by AI that runs entirely in your browser.
          </p>

          <p>
            To get started, you'll need to download a language model first. Don't worry - it only happens once and works offline afterwards!
          </p>

          <div>
            <label className="text-white font-bold block mb-2">Choose a model:</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full px-3 py-2 bg-stone-900 text-white border-4 border-stone-950 focus:outline-none focus:border-green-700"
            >
              {AVAILABLE_MODELS.map(model => (
                <option key={model.id} value={model.id}>
                  {MODEL_TIERS[model.tier]?.emoji || ''} {model.name} ({model.tier.toUpperCase()}) - {model.size}
                  {model.recommended && ' (RECOMMENDED)'}
                </option>
              ))}
            </select>
          </div>

          {selectedModelInfo && (
            <div className="bg-stone-900 border-4 border-stone-950 p-4">
              <p className="text-sm text-stone-400">
                <strong>Size:</strong> {selectedModelInfo.size}<br />
                <strong>Context:</strong> {selectedModelInfo.context}<br />
                <strong>Description:</strong> {selectedModelInfo.description}
              </p>
            </div>
          )}

          <div className="bg-stone-900 border-2 border-stone-950 p-3">
            <p className="text-sm text-stone-400">
              <strong>✓</strong> Runs completely offline after download<br />
              <strong>✓</strong> Your data never leaves your device<br />
              <strong>✓</strong> Free to use, no API keys needed<br />
              <strong>✓</strong> Access to 1,469 Minecraft recipes
            </p>
          </div>

          <p className="text-sm text-stone-400">
            <strong>Note:</strong> Requires a modern browser with WebGPU support (Chrome 113+, Edge 113+, Safari 18+).
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleDownload}
            className="flex-1 px-4 py-3 bg-green-700 border-4 border-green-900 text-white font-bold hover:bg-green-600 transition-colors"
          >
            DOWNLOAD MODEL
          </button>

          <button
            onClick={onClose}
            className="px-4 py-3 bg-stone-700 border-4 border-stone-950 text-white font-bold hover:bg-stone-600 transition-colors"
          >
            LATER
          </button>
        </div>
      </div>
    </div>
  );
};
