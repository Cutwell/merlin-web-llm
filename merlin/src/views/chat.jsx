import { useEffect, useRef, useState, useMemo } from "react";
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useAnimation } from '../contexts/AnimationContext'
import { useAtlas } from '../hooks/useAtlas'
import { ItemSlot, InlineItem } from '../components/ItemSlot'
import { webLLMManager } from '../utils/webLLM'
import { executeRecipeSearch } from '../utils/recipeSearch'
import { executeWikiSearch } from '../utils/wikiSearch'
import { executeMultiStepChat } from '../utils/multiStepChat'
import { getSettings, isFirstVisit, completeFirstVisit } from '../utils/settings'
import { SettingsModal } from '../components/SettingsModal'
import { WelcomeModal } from '../components/WelcomeModal'

// Component to process text and render inline items
const ProcessedText = ({ children, getSprite, getBlockFaces }) => {
  // Handle arrays of children
  if (Array.isArray(children)) {
    return children.map((child, i) => (
      <ProcessedText key={i} getSprite={getSprite} getBlockFaces={getBlockFaces}>
        {child}
      </ProcessedText>
    ));
  }

  // Handle non-string children (like React elements)
  if (typeof children !== 'string') return children;

  // Pattern to match :minecraft:item_name: or :item_name:
  const pattern = /:(?:minecraft:)?([a-z_]+):/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(children)) !== null) {
    // Add text before the match
    if (match.index > lastIndex) {
      parts.push(children.slice(lastIndex, match.index));
    }

    // Add the inline item
    const itemName = match[1];
    const itemId = `minecraft:${itemName}`;
    parts.push(
      <InlineItem
        key={`${match.index}-${itemName}`}
        itemId={itemId}
        getSprite={getSprite}
        getBlockFaces={getBlockFaces}
      />
    );

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < children.length) {
    parts.push(children.slice(lastIndex));
  }

  return parts.length > 0 ? <>{parts}</> : children;
};

// Shared arrow icon
const ArrowIcon = () => {
  return <img className="h-6" src="/arrow.svg"></img>
};

const FlamesIcon = () => {
  return <img className="w-9 h-9" src="/flames.svg"></img>
}

// Tool Use Indicator Component
const ToolUseIndicator = ({ tool, input }) => {
  const toolIcons = {
    recipe_search: "🔍",
    wiki_search: "📚",
  };

  const toolNames = {
    recipe_search: "Recipe Search",
    wiki_search: "Wiki Search",
  };

  return (
    <div className="inline-block bg-stone-700 border-2 border-stone-600 px-3 py-2 mb-2">
      <div className="text-amber-400 text-xs font-mono flex items-center gap-2">
        <span>{toolIcons[tool] || "🔧"}</span>
        <span>
          {toolNames[tool] || tool}: {JSON.stringify(input)}
        </span>
      </div>
    </div>
  );
};

// Wiki Result Component - Compact pill style
const WikiResult = ({ url, title }) => {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="ml-10 inline-flex items-center gap-2 px-3 py-1.5 bg-stone-700 hover:bg-stone-600 border border-stone-600 rounded-full text-sm text-blue-400 hover:text-blue-300 transition-colors no-underline"
      title={`Read about ${title} on the Minecraft Wiki`}
    >
      <img
        src="/minecraft-wiki-favicon.ico"
        alt="Wiki"
        className="w-4 h-4"
        onError={(e) => { e.target.style.display = 'none'; }}
      />
      <span className="font-medium">{title}</span>
      <span className="text-stone-400">→</span>
    </a>
  );
};

// Suggested Messages Component
const SuggestedMessages = ({ suggestions, onSelect }) => {
  return (
    <div className="flex flex-col gap-2 items-end">
      {suggestions.map((suggestion, index) => (
        <button
          key={index}
          onClick={() => onSelect(suggestion)}
          className="px-4 py-2 bg-cyan-700 hover:bg-cyan-600 border-4 border-cyan-900 text-white transition-colors max-w-md text-left cursor-pointer"
          style={{ fontFamily: "Minecraft, monospace" }}
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
};

// Smelting Recipe Component (Furnace)
const SmeltingRecipe = ({ recipe, getSprite, getBlockFaces }) => {
  const { ingredient, result } = recipe;
  const ingredientId =
    typeof ingredient === "string"
      ? ingredient
      : ingredient?.item || ingredient?.[0]?.item;

  return (
    <div className="inline-block bg-[#c2c2c2] p-3">
      <div className="text-[#515151] font-bold mb-2 text-sm font-mono">
        Furnace
      </div>
      <div className="flex items-center gap-3">
        <div className="grid grid-cols-1">
          <ItemSlot itemId={ingredientId} getSprite={getSprite} getBlockFaces={getBlockFaces} />
          <FlamesIcon />
          <ItemSlot itemId="minecraft:lava_bucket" getSprite={getSprite} getBlockFaces={getBlockFaces} />
        </div>

        {/* Arrow */}
        <ArrowIcon />

        {/* Result */}
        <ItemSlot itemId={result?.id || result} count={result?.count} getSprite={getSprite} getBlockFaces={getBlockFaces} />
      </div>
    </div>
  );
};

// Blasting Recipe Component (Blast Furnace)
const BlastingRecipe = ({ recipe, getSprite, getBlockFaces }) => {
  const { ingredient, result } = recipe;
  const ingredientId =
    typeof ingredient === "string"
      ? ingredient
      : ingredient?.item || ingredient?.[0]?.item;

  return (
    <div className="inline-block bg-[#c2c2c2] p-3">
      <div className="text-[#515151] font-bold mb-2">Blast Furnace</div>
      <div className="flex items-center gap-3">
        {/* Input */}
        <div className="grid grid-cols-1">
          <ItemSlot itemId={ingredientId} getSprite={getSprite} getBlockFaces={getBlockFaces} />
          <FlamesIcon />
          <ItemSlot itemId="minecraft:lava_bucket" getSprite={getSprite} getBlockFaces={getBlockFaces} />
        </div>

        {/* Arrow */}
        <ArrowIcon />

        {/* Result */}
        <ItemSlot itemId={result?.id || result} count={result?.count} getSprite={getSprite} getBlockFaces={getBlockFaces} />
      </div>
    </div>
  );
};

// Smoking Recipe Component (Smoker)
const SmokingRecipe = ({ recipe, getSprite, getBlockFaces }) => {
  const { ingredient, result } = recipe;
  const ingredientId =
    typeof ingredient === "string"
      ? ingredient
      : ingredient?.item || ingredient?.[0]?.item;

  return (
    <div className="inline-block bg-[#c2c2c2] p-3">
      <div className="text-[#515151] font-bold mb-2 text-sm">Smoker</div>
      <div className="flex items-center gap-3">
        {/* Input */}
        <div className="grid grid-cols-1">
          <ItemSlot itemId={ingredientId} getSprite={getSprite} getBlockFaces={getBlockFaces} />
          <FlamesIcon />
          <ItemSlot itemId="minecraft:lava_bucket" getSprite={getSprite} getBlockFaces={getBlockFaces} />
        </div>

        {/* Arrow */}
        <ArrowIcon />

        {/* Result */}
        <ItemSlot itemId={result?.id || result} count={result?.count} getSprite={getSprite} getBlockFaces={getBlockFaces} />
      </div>
    </div>
  );
};

// Stonecutting Recipe Component
const StonecuttingRecipe = ({ recipe, getSprite, getBlockFaces }) => {
  const { ingredient, result } = recipe;
  const ingredientId =
    typeof ingredient === "string"
      ? ingredient
      : ingredient?.item || ingredient?.[0]?.item;

  return (
    <div className="inline-block bg-[#c2c2c2] p-3">
      <div className="text-[#515151] font-bold mb-2 text-sm">Stonecutter</div>
      <div className="flex items-center gap-3">
        {/* Input */}
        <ItemSlot itemId={ingredientId} getSprite={getSprite} getBlockFaces={getBlockFaces} />

        {/* Arrow */}
        <ArrowIcon />

        {/* Result */}
        <ItemSlot itemId={result?.id || result} count={result?.count} getSprite={getSprite} getBlockFaces={getBlockFaces} />
      </div>
    </div>
  );
};

// Smithing Transform Recipe Component
const SmithingTransformRecipe = ({ recipe, getSprite, getBlockFaces }) => {
  const { template, base, addition, result } = recipe;
  const templateId = typeof template === "string" ? template : template?.item;
  const baseId = typeof base === "string" ? base : base?.item;
  const additionId = typeof addition === "string" ? addition : addition?.item;

  return (
    <div className="inline-block bg-[#c2c2c2] p-3">
      <div className="text-[#515151] font-bold mb-2 text-sm">Upgrade Table</div>
      <div className="flex items-center gap-2">
        {/* Template */}
        <ItemSlot itemId={templateId} getSprite={getSprite} getBlockFaces={getBlockFaces} />

        {/* Base */}
        <ItemSlot itemId={baseId} getSprite={getSprite} getBlockFaces={getBlockFaces} />

        {/* Addition */}
        <ItemSlot itemId={additionId} getSprite={getSprite} getBlockFaces={getBlockFaces} />

        {/* Arrow */}
        <ArrowIcon />

        {/* Result */}
        <ItemSlot itemId={result?.id || result} count={result?.count} getSprite={getSprite} getBlockFaces={getBlockFaces} />
      </div>
    </div>
  );
};

// Smithing Trim Recipe Component
const SmithingTrimRecipe = ({ recipe, getSprite, getBlockFaces }) => {
  const { template, base, addition } = recipe;
  const templateId = typeof template === "string" ? template : template?.item;
  const baseId = typeof base === "string" ? base : base?.item;
  const additionId = typeof addition === "string" ? addition : addition?.item;

  return (
    <div className="inline-block bg-[#c2c2c2] p-3">
      <div className="text-[#515151] font-bold mb-2 text-sm">Upgrade Table</div>
      <div className="flex items-center gap-2">
        {/* Template */}
        <ItemSlot itemId={templateId} getSprite={getSprite} getBlockFaces={getBlockFaces} />

        {/* Base Armor */}
        <ItemSlot itemId={baseId} getSprite={getSprite} getBlockFaces={getBlockFaces} />

        {/* Material */}
        <ItemSlot itemId={additionId} getSprite={getSprite} getBlockFaces={getBlockFaces} />

        {/* Arrow */}
        <ArrowIcon />

        {/* Result (trimmed armor) */}
        <ItemSlot itemId={baseId} getSprite={getSprite} getBlockFaces={getBlockFaces} />
      </div>
    </div>
  );
};

// Minecraft Crafting Recipe Component
const CraftingRecipe = ({ recipe, getSprite, getBlockFaces }) => {
  const { key, pattern, ingredients, result } = recipe;

  // Create 3x3 grid from pattern
  const grid = Array(3)
    .fill(null)
    .map(() => Array(3).fill(null));

  if (pattern && pattern.length > 0) {
    // Shaped recipe: use pattern and key
    pattern.forEach((row, rowIndex) => {
      for (let colIndex = 0; colIndex < row.length; colIndex++) {
        const char = row[colIndex];
        if (char !== " ") {
          grid[rowIndex][colIndex] = key[char];
        }
      }
    });
  } else if (ingredients && ingredients.length > 0) {
    // Shapeless recipe: fill from top-left onwards
    ingredients.forEach((ingredient, index) => {
      const rowIndex = Math.floor(index / 3);
      const colIndex = index % 3;
      if (rowIndex < 3 && colIndex < 3) {
        grid[rowIndex][colIndex] = ingredient;
      }
    });
  }

  return (
    <div className="inline-block bg-[#c2c2c2] p-3">
      <div className="text-[#515151] font-bold mb-2 text-sm">
        Crafting
      </div>
      <div className="flex items-center gap-3">
        {/* Crafting Grid */}
        <div className="grid grid-cols-3">
          {grid.map((row, rowIndex) =>
            row.map((item, colIndex) => (
              <ItemSlot key={`${rowIndex}-${colIndex}`} itemId={item} getSprite={getSprite} getBlockFaces={getBlockFaces} />
            ))
          )}
        </div>

        {/* Arrow */}
        <ArrowIcon />

        {/* Result */}
        <div className="">
          <ItemSlot itemId={result?.id || result} count={result?.count} getSprite={getSprite} getBlockFaces={getBlockFaces} />
        </div>
      </div>
    </div>
  );
};

// Cookie helper functions
const getEmojiUsage = () => {
  try {
    const cookie = document.cookie
      .split('; ')
      .find(row => row.startsWith('minecraft_emoji_usage='));
    if (cookie) {
      const data = JSON.parse(decodeURIComponent(cookie.split('=')[1]));
      return data;
    }
  } catch (e) {
    console.error('Error reading emoji usage cookie:', e);
  }
  return {};
};

const saveEmojiUsage = (usage) => {
  try {
    const expires = new Date();
    expires.setFullYear(expires.getFullYear() + 1); // 1 year expiry
    document.cookie = `minecraft_emoji_usage=${encodeURIComponent(JSON.stringify(usage))}; expires=${expires.toUTCString()}; path=/`;
  } catch (e) {
    console.error('Error saving emoji usage cookie:', e);
  }
};

const incrementEmojiUsage = (itemName) => {
  const usage = getEmojiUsage();
  usage[itemName] = (usage[itemName] || 0) + 1;
  saveEmojiUsage(usage);
};

// Emoji Picker Component
const EmojiPicker = ({ isOpen, onClose, onSelect, getSprite, getBlockFaces, atlasData, inputRef }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [initialUsage, setInitialUsage] = useState({});
  const pickerRef = useRef(null);
  const ITEMS_PER_PAGE = 64; // 8x8 grid

  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
      setCurrentPage(0);
      // Capture usage snapshot when opening - won't update until reopened
      setInitialUsage(getEmojiUsage());
    }
  }, [isOpen]);

  // Close on click outside (but not on input box)
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      const isClickInPicker = pickerRef.current && pickerRef.current.contains(event.target);
      const isClickInInput = inputRef.current && inputRef.current.contains(event.target);

      if (!isClickInPicker && !isClickInInput) {
        onClose();
      }
    };

    // Add event listener with slight delay to prevent immediate closing
    const timeoutId = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, inputRef]);

  if (!isOpen) return null;

  const handleMouseEnter = (itemName, event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltipPosition({
      x: rect.left + rect.width / 2,
      y: rect.top - 8
    });
    setHoveredItem(itemName);
  };

  const handleMouseLeave = () => {
    setHoveredItem(null);
  };

  // Extract all item/block IDs from atlas data (memoized)
  const allItems = useMemo(() => {
    const items = new Set();

    if (atlasData.items) {
      Object.keys(atlasData.items).forEach(key => {
        // Extract item name from key like "minecraft:item/diamond_sword"
        // Only match base names (no variants like _top, _side, etc.)
        const match = key.match(/^minecraft:item\/([a-z_]+)$/);
        if (match) {
          items.add(match[1]);
        }
      });
    }

    if (atlasData.blocks) {
      Object.keys(atlasData.blocks).forEach(key => {
        // Extract block name from key, excluding variants like "_top", "_side"
        const match = key.match(/^minecraft:block\/([a-z_]+)$/);
        if (match) {
          items.add(match[1]);
        }
      });
    }

    return Array.from(items).sort();
  }, [atlasData]);

  // Determine what items to display (memoized to prevent cycling)
  const { displayItems, totalPages, isSearching } = useMemo(() => {
    const isSearching = searchQuery.length > 0;
    let displayItems;
    let totalPages;

    if (isSearching) {
      // Search mode: show all matches, no pagination
      displayItems = allItems.filter(item =>
        item.includes(searchQuery.toLowerCase().replace(/\s+/g, '_'))
      );
      totalPages = 1;
    } else if (currentPage === 0) {
      // Page 0: Popular/suggestions (frozen at open time)
      const usageCount = Object.keys(initialUsage).length;

      if (usageCount >= 8) {
        displayItems = Object.entries(initialUsage)
          .sort((a, b) => b[1] - a[1])
          .map(([item]) => item)
          .filter(item => allItems.includes(item))
          .slice(0, ITEMS_PER_PAGE);
      } else {
        // Random suggestions
        const suggestions = [...allItems];
        for (let i = suggestions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [suggestions[i], suggestions[j]] = [suggestions[j], suggestions[i]];
        }
        displayItems = suggestions.slice(0, ITEMS_PER_PAGE);
      }
      totalPages = Math.ceil(allItems.length / ITEMS_PER_PAGE) + 1;
    } else {
      // Page 1+: Full list paginated
      const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
      displayItems = allItems.slice(startIdx, startIdx + ITEMS_PER_PAGE);
      totalPages = Math.ceil(allItems.length / ITEMS_PER_PAGE) + 1;
    }

    return { displayItems, totalPages, isSearching };
  }, [searchQuery, currentPage, allItems, ITEMS_PER_PAGE, initialUsage]);

  const handleSelect = (itemName) => {
    incrementEmojiUsage(itemName);
    onSelect(itemName);
  };

  const hasUsageData = Object.keys(initialUsage).length >= 8;

  const headerTitle = isSearching ? "Search Results" : "Item Emojis";

  const getSubtext = () => {
    if (isSearching) return null;
    if (currentPage === 0) {
      return hasUsageData ? "Popular" : "Suggestions";
    }
    return `All Items (${currentPage}/${totalPages - 1})`;
  };

  return (
    <div ref={pickerRef} className="absolute bottom-full right-0 mb-2 w-96 bg-stone-800 border-4 border-stone-950 z-[100] overflow-visible">
      {/* Header */}
      <div className="p-3 border-b-2 border-stone-950 flex justify-between items-center">
        <span className="text-white font-bold" style={{ fontFamily: "Minecraft, monospace" }}>
          {headerTitle}
        </span>
        <div className="flex items-center gap-2">
          {getSubtext() && (
            <span className="text-stone-400 text-xs" style={{ fontFamily: "Minecraft, monospace" }}>
              {getSubtext()}
            </span>
          )}
          <button
            onClick={onClose}
            className="text-white hover:text-red-400 px-2"
            style={{ fontFamily: "Minecraft, monospace" }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(0);
          }}
          placeholder="Search items..."
          className="w-full px-3 py-2 bg-stone-900 text-white border-2 border-stone-950 focus:outline-none focus:border-green-700"
          style={{ fontFamily: "Minecraft, monospace" }}
          autoFocus
        />
      </div>

      {/* Items Grid */}
      <div className="h-96 overflow-y-auto p-2 grid grid-cols-8 gap-1 content-start">
        {displayItems.map((itemName) => {
          const itemId = `minecraft:${itemName}`;

          return (
            <div
              key={itemName}
              onClick={() => handleSelect(itemName)}
              onMouseEnter={(e) => handleMouseEnter(itemName, e)}
              onMouseLeave={handleMouseLeave}
              className="cursor-pointer hover:scale-110 transition-transform [&>*]:pointer-events-none"
            >
              <ItemSlot
                itemId={itemId}
                getSprite={getSprite}
                getBlockFaces={getBlockFaces}
                size="normal"
              />
            </div>
          );
        })}
      </div>

      {/* Fixed Position Tooltip */}
      {hoveredItem && (
        <div
          className="fixed px-2 py-1 bg-stone-900 bg-opacity-95 text-white text-xs rounded whitespace-nowrap border border-stone-700 pointer-events-none z-[9999]"
          style={{
            left: `${tooltipPosition.x}px`,
            top: `${tooltipPosition.y}px`,
            transform: 'translate(-50%, -100%)',
            fontFamily: "Minecraft, monospace"
          }}
        >
          {hoveredItem.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
        </div>
      )}

      {/* Pagination Controls */}
      {!isSearching && (
        <div className="p-2 border-t-2 border-stone-950 flex justify-between items-center">
          <button
            onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
            disabled={currentPage === 0}
            className={`px-3 py-1 border-2 ${
              currentPage === 0
                ? "bg-stone-700 border-stone-800 text-stone-500 cursor-not-allowed"
                : "bg-stone-700 border-stone-950 text-white hover:bg-stone-600"
            }`}
            style={{ fontFamily: "Minecraft, monospace" }}
          >
            ‹ Prev
          </button>

          <span className="text-stone-400 text-xs" style={{ fontFamily: "Minecraft, monospace" }}>
            Page {currentPage === 0 ? "★" : currentPage} of {totalPages - 1}
          </span>

          <button
            onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
            disabled={currentPage === totalPages - 1}
            className={`px-3 py-1 border-2 ${
              currentPage === totalPages - 1
                ? "bg-stone-700 border-stone-800 text-stone-500 cursor-not-allowed"
                : "bg-stone-700 border-stone-950 text-white hover:bg-stone-600"
            }`}
            style={{ fontFamily: "Minecraft, monospace" }}
          >
            Next ›
          </button>
        </div>
      )}
    </div>
  );
};

// Legacy API base - now using WebLLM instead
// const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const Chat = () => {
  const { playThinking, playIdle } = useAnimation();
  const { loading: atlasLoading, getSprite, getBlockFaces, atlasData } = useAtlas();

  // New state for WebLLM integration
  const [systemPrompt, setSystemPrompt] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "text",
      content: "Hey! Welcome to Minecraft! 👋 I'm Merlin, and I'm here to help you craft, build, and survive. Whether you're wondering how to make something or need tips on game mechanics, just ask!",
      sender: "system",
    },
    {
      id: 2,
      type: "suggestions",
      suggestions: [
        "How do I make a diamond sword?",
        "What does a creeper do?",
        "How does enchanting work?",
      ],
      sender: "system",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [streamingMessage, setStreamingMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState("");
  const [modelInitProgress, setModelInitProgress] = useState(null);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [pendingSuggestions, setPendingSuggestions] = useState(null);
  const [pendingWikiResult, setPendingWikiResult] = useState(null);
  const [pendingRecipes, setPendingRecipes] = useState([]);
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage]);

  // Load system prompt on mount
  useEffect(() => {
    fetch('/prompts/system-prompt.md')
      .then(res => res.text())
      .then(text => {
        setSystemPrompt(text);
      })
      .catch(err => console.error('[ERROR] Failed to load system prompt:', err));
  }, []);

  // Show welcome modal on first visit
  useEffect(() => {
    if (isFirstVisit()) {
      setShowWelcome(true);
      completeFirstVisit();
    }
  }, []);

  const handleSendMessage = async (messageText = null) => {
    const textToSend = messageText || inputText;
    if (textToSend.trim() === "" || isLoading) return;

    const userMessage = textToSend;
    const newMessage = {
      id: Date.now(),
      type: "text",
      content: userMessage,
      sender: "user",
    };

    console.log('[USER]', userMessage);

    setMessages((prev) => {
      const filtered = prev.filter(msg => msg.type !== "suggestions");
      return [...filtered, newMessage];
    });
    setPendingSuggestions(null);
    setPendingWikiResult(null);
    setPendingRecipes([]);
    setInputText("");
    setIsLoading(true);
    setLoadingStatus("");
    setStreamingMessage("");
    playThinking();

    try {
      if (!webLLMManager.isInitialized) {
        const settings = getSettings();
        if (!settings.selectedModel) {
          throw new Error('No model selected. Please open settings (⚙️ icon) and download a model first.');
        }

        // Show model loading progress in chat
        await webLLMManager.initialize(settings.selectedModel, (progress) => {
          setModelInitProgress(progress);
        });

        // Clear progress indicator once model is loaded
        setModelInitProgress(null);
      }

      // Build conversation history for context
      const conversationHistory = messages
        .filter(m => m.sender !== 'system' && m.type === 'text')
        .map(m => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.content
        }));

      // Execute multi-step chat flow
      const result = await executeMultiStepChat(
        conversationHistory,
        userMessage,
        {
          onStatusUpdate: (status) => {
            setLoadingStatus(status);
          },

          onText: async (chunk) => {
            setStreamingMessage((prev) => prev + chunk);
          },

          onWikiResult: async (wikiResult) => {
            // Show wiki result immediately
            const wikiMessage = {
              id: Date.now() + Math.random(),
              type: "wiki",
              url: wikiResult.url,
              title: wikiResult.title,
              sender: "assistant",
            };

            setMessages((prev) => {
              const filtered = prev.filter(msg => msg.type !== "suggestions");
              return [...filtered, wikiMessage];
            });
          },

          onRecipeResult: async (recipe) => {
            // Show recipe immediately
            const recipeMessage = {
              id: Date.now() + Math.random(),
              type: "recipe",
              content: recipe,
              sender: "assistant",
            };

            setMessages((prev) => {
              const filtered = prev.filter(msg => msg.type !== "suggestions");
              return [...filtered, recipeMessage];
            });
          },

          onToolUse: async (toolCall) => {
            const { name, input } = toolCall;

            if (name === 'recipe_search') {
              return await executeRecipeSearch(input.item_name, input.recipe_type);
            } else if (name === 'wiki_search') {
              return await executeWikiSearch(input.query);
            }

            return { success: false };
          }
        }
      );

      // Show text response (wiki and recipes already shown via callbacks)
      if (result.responseText.trim()) {
        setMessages((prev) => {
          const filtered = prev.filter(msg => msg.type !== "suggestions");
          return [...filtered, {
            id: Date.now() + Math.random(),
            type: "text",
            content: result.responseText,
            sender: "assistant",
          }];
        });
      }

      // Clear streaming message
      setStreamingMessage("");

      // 3. Add suggestions last (if any)
      if (result.suggestions.length > 0) {
        setMessages((prev) => {
          const filtered = prev.filter(msg => msg.type !== "suggestions");
          return [...filtered, {
            id: Date.now() + Math.random(),
            type: "suggestions",
            suggestions: result.suggestions,
            sender: "system",
          }];
        });
      }

      // Clear pending states
      setPendingWikiResult(null);
      setPendingRecipes([]);
    } catch (error) {
      console.error('[ERROR]', error.message);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          type: "text",
          content: `Error: ${error.message}`,
          sender: "system",
        },
      ]);
      setStreamingMessage("");
      setPendingSuggestions(null);
    } finally {
      setIsLoading(false);
      setLoadingStatus("");
      playIdle();
    }
  };

  // Old demo code removed - now using real API
  const handleDemoRecipes = async () => {
    // Demo recipes for all types (for testing UI without API)
    const demoRecipes = [
      {
        text: "Here's how to craft cookies!",
        recipe: {
          type: "minecraft:crafting_shaped",
          category: "misc",
          key: {
            "#": "minecraft:wheat",
            X: "minecraft:cocoa_beans",
          },
          pattern: ["#X#"],
          result: {
            count: 8,
            id: "minecraft:cookie",
          },
        },
      },
      {
        text: "You can smelt iron ore in a furnace:",
        recipe: {
          type: "minecraft:smelting",
          ingredient: "minecraft:iron_ore",
          result: {
            id: "minecraft:iron_ingot",
            count: 1,
          },
        },
      },
      {
        text: "Use a blast furnace for faster ore processing:",
        recipe: {
          type: "minecraft:blasting",
          ingredient: "minecraft:gold_ore",
          result: {
            id: "minecraft:gold_ingot",
            count: 1,
          },
        },
      },
      {
        text: "Cook food quickly in a smoker:",
        recipe: {
          type: "minecraft:smoking",
          ingredient: "minecraft:beef",
          result: {
            id: "minecraft:cooked_beef",
            count: 1,
          },
        },
      },
      {
        text: "Use the stonecutter for precise stone cutting:",
        recipe: {
          type: "minecraft:stonecutting",
          ingredient: "minecraft:stone",
          result: {
            id: "minecraft:stone_bricks",
            count: 1,
          },
        },
      },
      {
        text: "Upgrade your diamond gear to netherite:",
        recipe: {
          type: "minecraft:smithing_transform",
          template: "minecraft:netherite_upgrade_smithing_template",
          base: "minecraft:diamond_sword",
          addition: "minecraft:netherite_ingot",
          result: {
            id: "minecraft:netherite_sword",
          },
        },
      },
      {
        text: "Add armor trims for customization:",
        recipe: {
          type: "minecraft:smithing_trim",
          template: "minecraft:coast_armor_trim_smithing_template",
          base: "minecraft:diamond_chestplate",
          addition: "minecraft:emerald",
          result: {
            id: "minecraft:diamond_chestplate",
          },
        },
      },
    ];

    let delay = 300;

    // Show each recipe with streaming effect
    for (const demo of demoRecipes) {
      // Stream the text
      const words = demo.text.split(" ");
      for (let i = 0; i < words.length; i++) {
        setTimeout(() => {
          setStreamingMessage(words.slice(0, i + 1).join(" "));
        }, delay);
        delay += 100;
      }

      // Complete the text message
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + Math.random(),
            type: "text",
            content: demo.text,
            sender: "assistant",
          },
        ]);
        setStreamingMessage("");
      }, delay);
      delay += 200;

      // Show the recipe
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + Math.random(),
            type: "recipe",
            content: demo.recipe,
            sender: "assistant",
          },
        ]);
      }, delay);
      delay += 800;
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSendMessage();
    }
  };

  const handleSuggestionSelect = (suggestion) => {
    handleSendMessage(suggestion);
  };

  const handleClearChat = () => {
    if (confirm('Clear all chat messages? This cannot be undone.')) {
      setMessages([
        {
          id: 1,
          type: "text",
          content: "Hey! Welcome to Minecraft! 👋 I'm Merlin, and I'm here to help you craft, build, and survive. Whether you're wondering how to make something or need tips on game mechanics, just ask!",
          sender: "system",
        },
        {
          id: 2,
          type: "suggestions",
          suggestions: [
            "How do I make a diamond sword?",
            "What does a creeper do?",
            "How does enchanting work?",
          ],
          sender: "system",
        },
      ]);
      setStreamingMessage("");
      setPendingSuggestions(null);
      setPendingWikiResult(null);
      setPendingRecipes([]);
    }
  };

  const handleEmojiSelect = (itemName) => {
    const input = inputRef.current;
    if (!input) return;

    // Get cursor position
    const cursorPos = input.selectionStart || inputText.length;

    // Insert emoji at cursor position
    const emojiText = `:${itemName}:`;
    const newText =
      inputText.slice(0, cursorPos) +
      emojiText +
      inputText.slice(cursorPos);

    setInputText(newText);

    // Restore focus and set cursor after inserted emoji (keep picker open)
    setTimeout(() => {
      input.focus();
      const newCursorPos = cursorPos + emojiText.length;
      input.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const getMinecraftHead = (sender) => {
    // Using placeholder Minecraft head images
    const heads = {
      user: "/alex.png",
      assistant: "/merlin-icon.png",
      system: "/merlin-icon.png",
    };
    return heads[sender] || heads.system;
  };

  const getRecipeIcon = (recipeType) => {
    // Map recipe types to their crafting station texture paths
    const icons = {
      "minecraft:crafting_shaped": "/assets/textures/block/crafting_table_top.png",
      "minecraft:crafting_shapeless": "/assets/textures/block/crafting_table_top.png",
      "minecraft:smelting": "/assets/textures/block/furnace_front.png",
      "minecraft:blasting": "/assets/textures/block/blast_furnace_front.png",
      "minecraft:smoking": "/assets/textures/block/smoker_front.png",
      "minecraft:stonecutting": "/assets/textures/block/stonecutter_top.png",
      "minecraft:smithing_transform": "/assets/textures/block/smithing_table_front.png",
      "minecraft:smithing_trim": "/assets/textures/block/smithing_table_front.png",
    };
    return icons[recipeType] || "/assets/textures/block/crafting_table_top.png";
  };

  return (
    <div className="flex flex-col h-full bg-stone-900">
      {/* Header Bar */}
      <div className="bg-stone-800 p-2 flex justify-end items-center">
        <div className="flex gap-2">
          <button
            onClick={handleClearChat}
            className="px-3 py-1 bg-stone-600 border-2 border-stone-950 text-white hover:bg-stone-500 transition-colors flex items-center gap-1"
            style={{ fontFamily: "Minecraft, monospace" }}
            title="Clear chat history"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span className="text-sm">CLEAR</span>
          </button>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="px-3 py-1 bg-stone-600 border-2 border-stone-950 text-white hover:bg-stone-500 transition-colors flex items-center gap-1"
            style={{ fontFamily: "Minecraft, monospace" }}
            title="Language Model Settings"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="text-sm">SETTINGS</span>
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-stone-800">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${
              msg.sender === "user" || msg.type === "suggestions" ? "flex-row-reverse mr-6" : "flex-row ml-2"
            }`}
          >
            {/* Minecraft Head or Recipe Icon */}
            {msg.type === "text" || (msg.type === "tool_use" && msg.tool == "wiki_search") ? (
              <img
                src={getMinecraftHead(msg.sender)}
                alt={msg.sender}
                className="w-8 h-8 pixelated"
                style={{ imageRendering: "pixelated" }}
              />
            ) : msg.type === "recipe" ? (
              <img
                src={getRecipeIcon(msg.content.type)}
                alt="recipe"
                className="w-8 h-8 pixelated"
                style={{ imageRendering: "pixelated" }}
              />
            ) : msg.type === "suggestions" ? (
              null
            ) : null}

            {/* Message Content */}
            <div
              className={`max-w-4xl ${
                msg.sender === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`${
                  msg.type === "text"
                    ? `px-4 py-2 border-4 ${
                        msg.sender === "user"
                          ? "bg-green-700 border-green-900 text-white"
                          : "bg-stone-700 border-stone-900 text-white"
                      }`
                    : msg.type === "tool_use"
                    ? ""
                    : msg.type === "wiki"
                    ? ""
                    : msg.type === "recipe"
                    ? ""
                    : `ml-12`
                }`}
                style={{ fontFamily: "Minecraft, monospace" }}
              >
                {msg.type === "text" ? (
                  <div className="markdown-content">
                    <Markdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        p: ({ children }) => (
                          <p>
                            <ProcessedText getSprite={getSprite} getBlockFaces={getBlockFaces}>
                              {children}
                            </ProcessedText>
                          </p>
                        ),
                        li: ({ children }) => (
                          <li>
                            <ProcessedText getSprite={getSprite} getBlockFaces={getBlockFaces}>
                              {children}
                            </ProcessedText>
                          </li>
                        ),
                        strong: ({ children }) => (
                          <strong>
                            <ProcessedText getSprite={getSprite} getBlockFaces={getBlockFaces}>
                              {children}
                            </ProcessedText>
                          </strong>
                        ),
                        em: ({ children }) => (
                          <em>
                            <ProcessedText getSprite={getSprite} getBlockFaces={getBlockFaces}>
                              {children}
                            </ProcessedText>
                          </em>
                        ),
                      }}
                    >
                      {msg.content}
                    </Markdown>
                  </div>
                ) : msg.type === "tool_use" && msg.tool == "wiki_search" ? (
                  <ToolUseIndicator tool={msg.tool} input={msg.input} />
                ) : msg.type === "wiki" ? (
                  <WikiResult url={msg.url} title={msg.title} />
                ) : msg.type === "recipe" ? (
                  msg.content.type === "minecraft:smelting" ? (
                    <SmeltingRecipe recipe={msg.content} getSprite={getSprite} getBlockFaces={getBlockFaces} />
                  ) : msg.content.type === "minecraft:blasting" ? (
                    <BlastingRecipe recipe={msg.content} getSprite={getSprite} getBlockFaces={getBlockFaces} />
                  ) : msg.content.type === "minecraft:smoking" ? (
                    <SmokingRecipe recipe={msg.content} getSprite={getSprite} getBlockFaces={getBlockFaces} />
                  ) : msg.content.type === "minecraft:stonecutting" ? (
                    <StonecuttingRecipe recipe={msg.content} getSprite={getSprite} getBlockFaces={getBlockFaces} />
                  ) : msg.content.type === "minecraft:smithing_transform" ? (
                    <SmithingTransformRecipe recipe={msg.content} getSprite={getSprite} getBlockFaces={getBlockFaces} />
                  ) : msg.content.type === "minecraft:smithing_trim" ? (
                    <SmithingTrimRecipe recipe={msg.content} getSprite={getSprite} getBlockFaces={getBlockFaces} />
                  ) : (
                    <CraftingRecipe recipe={msg.content} getSprite={getSprite} getBlockFaces={getBlockFaces} />
                  )
                ) : msg.type === "suggestions" ? (
                  <SuggestedMessages suggestions={msg.suggestions} onSelect={handleSuggestionSelect} />
                ) : null}
              </div>
            </div>
          </div>
        ))}

        {/* Loading Indicator */}
        {isLoading && !streamingMessage && (
          <div className="flex gap-3 flex-row ml-2">
            <img
              src={getMinecraftHead("assistant")}
              alt="assistant"
              className="w-8 h-8 pixelated"
              style={{ imageRendering: "pixelated" }}
            />
            <div className="max-w-4xl">
              {modelInitProgress ? (
                // Model initialization progress
                <div
                  className="px-4 py-3 border-4 bg-stone-700 border-stone-900 text-white"
                  style={{ fontFamily: "Minecraft, monospace", minWidth: "400px" }}
                >
                  <p className="text-sm mb-2 font-bold text-green-400">
                    {modelInitProgress.text || 'Loading model...'}
                  </p>
                  <div className="w-full bg-stone-900 h-6 border-2 border-stone-950">
                    <div
                      className="bg-green-700 h-full transition-all duration-300"
                      style={{ width: `${Math.min((modelInitProgress.progress || 0) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-stone-400 text-xs mt-1">
                    {Math.round((modelInitProgress.progress || 0) * 100)}%
                  </p>
                </div>
              ) : (
                // Pipeline status indicator
                <div
                  className="px-4 py-2 border-4 bg-stone-700 border-stone-900 text-white"
                  style={{ fontFamily: "Minecraft, monospace" }}
                >
                  <span className="text-green-400 mr-2">●</span>
                  {loadingStatus || 'Processing...'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Streaming Message */}
        {streamingMessage && (
          <div className="flex gap-3 flex-row ml-2">
            <img
              src={getMinecraftHead("assistant")}
              alt="assistant"
              className="w-8 h-8 pixelated"
              style={{ imageRendering: "pixelated" }}
            />
            <div className="max-w-4xl">
              <div
                className="px-4 py-2 border-4 bg-stone-700 border-stone-900 text-white"
                style={{ fontFamily: "Minecraft, monospace" }}
              >
                <div className="markdown-content inline">
                  <Markdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ children }) => (
                        <p>
                          <ProcessedText getSprite={getSprite} getBlockFaces={getBlockFaces}>
                            {children}
                          </ProcessedText>
                        </p>
                      ),
                      li: ({ children }) => (
                        <li>
                          <ProcessedText getSprite={getSprite} getBlockFaces={getBlockFaces}>
                            {children}
                          </ProcessedText>
                        </li>
                      ),
                      strong: ({ children }) => (
                        <strong>
                          <ProcessedText getSprite={getSprite} getBlockFaces={getBlockFaces}>
                            {children}
                          </ProcessedText>
                        </strong>
                      ),
                      em: ({ children }) => (
                        <em>
                          <ProcessedText getSprite={getSprite} getBlockFaces={getBlockFaces}>
                            {children}
                          </ProcessedText>
                        </em>
                      ),
                    }}
                  >
                    {streamingMessage}
                  </Markdown>
                </div>
                <span className="animate-pulse">▊</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - Minecraft Style */}
      <div className="border-t-4 border-stone-950 p-4 bg-stone-700 relative">
        {/* Emoji Picker */}
        <EmojiPicker
          isOpen={isEmojiPickerOpen}
          onClose={() => setIsEmojiPickerOpen(false)}
          onSelect={handleEmojiSelect}
          getSprite={getSprite}
          getBlockFaces={getBlockFaces}
          atlasData={atlasData}
          inputRef={inputRef}
        />

        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="flex-1 px-4 py-3 bg-stone-900 text-white border-4 border-stone-950 focus:outline-none focus:border-green-700"
            style={{ fontFamily: "Minecraft, monospace" }}
          />
          <button
            onClick={() => setIsEmojiPickerOpen(!isEmojiPickerOpen)}
            disabled={isLoading}
            className={`px-4 py-3 border-4 transition-colors relative ${
              isLoading
                ? "bg-gray-600 border-gray-800 cursor-not-allowed"
                : "bg-amber-800 border-amber-950 hover:bg-amber-700"
            }`}
            title="Insert item emoji"
          >
            <div
              className="w-6 h-6 flex items-center justify-center"
              style={{
                backgroundImage: "url(/assets/textures/item/book.png)",
                backgroundSize: "24px 24px",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
                imageRendering: "pixelated",
              }}
            />
          </button>
          <button
            onClick={handleSendMessage}
            disabled={isLoading}
            className={`px-6 py-3 text-white border-4 font-bold transition-colors ${
              isLoading
                ? "bg-gray-600 border-gray-800 cursor-not-allowed"
                : "bg-green-700 border-green-900 hover:bg-green-600"
            }`}
            style={{ fontFamily: "Minecraft, monospace" }}
          >
            {isLoading ? "..." : "SEND"}
          </button>
        </div>
      </div>

      {/* Modals */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onModelChange={(modelId) => {
          console.log('Model changed to:', modelId);
        }}
      />

      <WelcomeModal
        isOpen={showWelcome}
        onClose={() => setShowWelcome(false)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
    </div>
  );
};

export default Chat;
