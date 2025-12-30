// Client-side wiki search utility
// In-memory cache (same as backend)
const wikiCache = new Map();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

// Tool definition (same as backend)
export const wikiSearchTool = {
  name: 'wiki_search',
  description: `Search the Minecraft Wiki (minecraft.wiki) for detailed information about Minecraft items, blocks, mobs, mechanics, and gameplay features.

CRITICAL RULES:
- This tool fetches CURRENT information from the official wiki
- The wiki is the ONLY source of truth for factual information
- ALWAYS use this tool when users ask "what/where/how/when/why" questions

WHEN TO USE:
- What does X do?
- Where is X found?
- How does X work?
- What are X's properties? (damage, spawn rates, drop rates, etc.)
- How to obtain X? (if not a recipe question)
- Gameplay mechanics and strategies

ITERATIVE NAVIGATION:
- If first search fails (404), try related/broader terms
- Use relatedPages in results to navigate to specific subtopics
- Chain multiple searches for comprehensive information

Example flow:
1. wiki_search("enchanting") → Get overview
2. Read relatedPages → Find "Enchantment_Table"
3. wiki_search("Enchantment_Table") → Get details`,
  input_schema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'The search term or page name to look up on the Minecraft Wiki. Can use underscores for exact page names (e.g., "Diamond_Sword") or spaces for general searches (e.g., "diamond sword").',
      },
    },
    required: ['query'],
  },
};

// Recommended page mappings for common topics
const recommendedPages = {
  crafting: 'Crafting',
  smelting: 'Smelting',
  brewing: 'Brewing',
  enchanting: 'Enchanting',
  farming: 'Farming',
  mining: 'Mining',
  redstone: 'Redstone',
  nether: 'The_Nether',
  end: 'The_End',
  overworld: 'Overworld',
  mobs: 'Mob',
  biomes: 'Biome',
  structures: 'Generated_structures',
  potions: 'Potion',
  status_effects: 'Status_effect',
  commands: 'Commands',
};

/**
 * Execute wiki search
 * @param {string} query - Search term or page name
 * @returns {Object} - Wiki search results
 */
export async function executeWikiSearch(query) {
  try {
    // Step 1: Search the wiki
    const searchUrl = `https://minecraft.wiki/?search=${encodeURIComponent(query)}&title=Special%3ASearch&profile=advanced&fulltext=1&ns0=1&ns10010=1`;

    // Check cache
    const cacheKey = `search:${query.toLowerCase()}`;
    const cached = wikiCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return { ...cached.data, cached: true };
    }

    console.log(`[WIKI_SEARCH] Step 1: Searching for "${query}"`);

    // Fetch search results page
    const searchResponse = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'MerlinMinecraftBot/1.0',
      },
      mode: 'cors',
    });

    if (!searchResponse.ok) {
      throw new Error(`Search failed: HTTP ${searchResponse.status}`);
    }

    const searchHtml = await searchResponse.text();

    // Parse search results
    const parser = new DOMParser();
    const searchDoc = parser.parseFromString(searchHtml, 'text/html');

    // Extract search result links
    const searchResults = [];
    const resultElements = searchDoc.querySelectorAll('.mw-search-result-heading a');

    for (const link of Array.from(resultElements).slice(0, 10)) {
      const title = link.textContent.trim();
      const href = link.getAttribute('href');
      if (title && href) {
        const url = href.startsWith('http') ? href : `https://minecraft.wiki${href}`;
        searchResults.push({ title, url });
      }
    }

    if (searchResults.length === 0) {
      console.log(`[WIKI_SEARCH] No results found for "${query}"`);
      return {
        success: false,
        message: `No wiki results found for "${query}".`,
        url: null,
        title: query,
      };
    }

    console.log(`[WIKI_SEARCH] Found ${searchResults.length} results`);

    // Step 2: Use LLM to pick the best result
    console.log(`[WIKI_SEARCH] Step 2: LLM selecting best result...`);

    const { webLLMManager } = await import('./webLLM.js');

    const selectionPrompt = `You are selecting the best Minecraft Wiki page from search results.

User's search query: "${query}"

Search results:
${searchResults.map((r, i) => `${i + 1}. ${r.title} - ${r.url}`).join('\n')}

Respond with ONLY the number (1-${searchResults.length}) of the best matching result.`;

    const selectionResponse = await webLLMManager.engine.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are a helpful assistant that picks the most relevant search result.' },
        { role: 'user', content: selectionPrompt }
      ],
      temperature: 0.3,
      max_tokens: 10,
    });

    const selectionText = selectionResponse.choices[0]?.message?.content?.trim() || '1';
    const selectedIndex = parseInt(selectionText) - 1;
    const validIndex = Math.max(0, Math.min(selectedIndex, searchResults.length - 1));
    const selectedResult = searchResults[validIndex];

    console.log(`[WIKI_SEARCH] Selected: ${selectedResult.title}`);

    // Step 3: Fetch the selected page
    console.log(`[WIKI_SEARCH] Step 3: Fetching selected page...`);

    const pageResponse = await fetch(selectedResult.url, {
      headers: {
        'User-Agent': 'MerlinMinecraftBot/1.0',
      },
      mode: 'cors',
    });

    if (!pageResponse.ok) {
      throw new Error(`Page fetch failed: HTTP ${pageResponse.status}`);
    }

    const pageHtml = await pageResponse.text();
    const pageDoc = parser.parseFromString(pageHtml, 'text/html');

    // Extract page content
    const titleElement = pageDoc.querySelector('h1.firstHeading, h1#firstHeading');
    const title = titleElement?.textContent?.trim() || selectedResult.title;

    // Extract first 3 meaningful paragraphs
    const paragraphs = [];
    const pElements = pageDoc.querySelectorAll('#mw-content-text .mw-parser-output > p');

    for (const p of Array.from(pElements).slice(0, 3)) {
      const text = p.textContent.trim();
      if (text.length > 50) {
        paragraphs.push(text);
      }
    }

    const contentText = paragraphs.join('\n\n');

    const result = {
      success: true,
      url: selectedResult.url,
      title: title,
      content: contentText.substring(0, 2000),
      message: `Found information about "${title}" on the Minecraft Wiki.`,
    };

    // Cache result
    wikiCache.set(cacheKey, {
      data: result,
      timestamp: Date.now(),
    });

    console.log(`[WIKI_SEARCH] Success: "${title}" (${contentText.length} chars)`);

    return result;
  } catch (error) {
    console.error('❌ [Wiki Search] Error:', error.message);

    // Handle CORS errors gracefully
    if (error.message.includes('CORS') || error.name === 'TypeError') {
      return {
        success: false,
        message: `Unable to fetch wiki page due to browser restrictions. The Minecraft Wiki information for "${query}" cannot be accessed directly from the browser. Try asking about crafting recipes instead, which I can provide offline!`,
        url: null,
        title: query,
        suggestions: [
          'Ask about crafting recipes (available offline)',
          'Visit minecraft.wiki directly in a new tab',
        ],
      };
    }

    return {
      success: false,
      message: `Could not fetch wiki page: ${error.message}`,
      url: null,
      title: query,
    };
  }
}
