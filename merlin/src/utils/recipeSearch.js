// Client-side recipe search utility
// Load recipe index (generated at build time)
let recipeIndex = null;

async function loadRecipeIndex() {
  if (recipeIndex) return recipeIndex;

  try {
    const response = await fetch('/recipes/_index.json');
    if (!response.ok) {
      throw new Error('Failed to load recipe index');
    }

    recipeIndex = await response.json();
    return recipeIndex;
  } catch (error) {
    console.error('[ERROR] Failed to load recipe index:', error.message);
    throw error;
  }
}

// Tool definition (same as backend)
export const recipeSearchTool = {
  name: 'recipe_search',
  description: `Search for Minecraft crafting recipes by item name and optionally filter by crafting station type.

CRITICAL BEHAVIOR:
- Calling this tool AUTOMATICALLY displays the recipe visually to the user
- The user sees a beautiful visual representation (crafting grid, furnace, smithing table, etc.)
- NEVER describe recipes in text - always use this tool to show them visually
- ALWAYS prefer showing recipes over text explanations

WHEN TO USE:
- ANY question about crafting/making/smelting/cooking an item
- When discussing generic topics (show examples: "armor trims" → show a trim recipe)
- When mentioning craftable items (show the recipe even if not explicitly asked)
- For multiple items, call this tool multiple times to show all recipes
- When user asks for specific crafting method (e.g., "using a stonecutter", "in a furnace")

Supports all recipe types: crafting (shaped/shapless), smelting, blasting, smoking, stonecutting, smithing (transform/trim).`,
  input_schema: {
    type: 'object',
    properties: {
      item_name: {
        type: 'string',
        description: 'The name of the Minecraft item to search for (e.g., "diamond_sword", "cookie", "iron_ingot"). Use underscores instead of spaces. Remove "minecraft:" prefix if present.',
      },
      recipe_type: {
        type: 'string',
        description: 'Optional: Filter by crafting station/recipe type. Valid values: "crafting_table", "furnace", "blast_furnace", "smoker", "stonecutter", "smithing_table". Use when user specifies a particular crafting method.',
        enum: ['crafting_table', 'furnace', 'blast_furnace', 'smoker', 'stonecutter', 'smithing_table'],
      },
    },
    required: ['item_name'],
  },
};

/**
 * Map friendly recipe type names to Minecraft recipe type IDs
 */
const recipeTypeMapping = {
  crafting_table: ['minecraft:crafting_shaped', 'minecraft:crafting_shapeless'],
  furnace: ['minecraft:smelting'],
  blast_furnace: ['minecraft:blasting'],
  smoker: ['minecraft:smoking'],
  stonecutter: ['minecraft:stonecutting'],
  smithing_table: ['minecraft:smithing_transform', 'minecraft:smithing_trim'],
};

/**
 * Search for a recipe by item name and optionally filter by recipe type
 * @param {string} itemName - The item name to search for
 * @param {string} recipeType - Optional recipe type filter (crafting_table, furnace, etc.)
 * @returns {Object} - Recipe data or error
 */
export async function executeRecipeSearch(itemName, recipeType = null) {
  try {
    // Load recipe index
    const index = await loadRecipeIndex();

    // Normalize item name (remove minecraft: prefix if present, convert to lowercase)
    const normalizedName = itemName
      .toLowerCase()
      .replace('minecraft:', '')
      .replace(/ /g, '_');

    // Helper function to check if a recipe matches the requested type
    const matchesRecipeType = (recipe, requestedType) => {
      if (!requestedType) return true; // No filter specified
      const allowedTypes = recipeTypeMapping[requestedType] || [];
      return allowedTypes.includes(recipe.type);
    };

    // Try exact match first
    const exactMatch = `${normalizedName}.json`;

    if (index.files.includes(exactMatch)) {
      try {
        const response = await fetch(`/recipes/${exactMatch}`);
        if (response.ok) {
          const recipe = await response.json();

          // Check if recipe matches the requested type
          if (!matchesRecipeType(recipe, recipeType)) {
            throw new Error('Recipe type mismatch');
          }

          return {
            success: true,
            recipe: recipe,
            filename: exactMatch,
            message: `Found recipe for ${normalizedName}`,
          };
        }
      } catch (err) {
        console.log(`  [Recipe Search] Exact match failed, trying fuzzy search...`);
      }
    }

    // Exact match failed, try fuzzy search
    let matches = index.files.filter((filename) =>
      filename.toLowerCase().includes(normalizedName)
    );

    console.log(`  [Recipe Search] Found ${matches.length} fuzzy matches by name`);

    // Filter by recipe type if specified
    if (recipeType && matches.length > 0) {
      const typeFilteredMatches = [];
      for (const filename of matches) {
        try {
          const response = await fetch(`/recipes/${filename}`);
          if (response.ok) {
            const recipe = await response.json();
            if (matchesRecipeType(recipe, recipeType)) {
              typeFilteredMatches.push(filename);
            }
          }
        } catch (err) {
          // Skip invalid recipes
          continue;
        }
      }
      matches = typeFilteredMatches;
      console.log(`  [Recipe Search] After type filter (${recipeType}): ${matches.length} matches`);
    }

    if (matches.length === 0) {
      console.log(`  [Recipe Search] ✗ No recipes found`);
      const typeMsg = recipeType ? ` using ${recipeType.replace('_', ' ')}` : '';
      return {
        success: false,
        message: `No recipe found for "${itemName}"${typeMsg}. The item might not have a recipe for this crafting method, or it might be spelled differently.`,
        suggestions: `Try searching without the recipe type filter or use the wiki_search tool for more information.`,
      };
    }

    // If multiple matches, try to find the best one
    let bestMatch = matches[0];

    // Prefer exact basename match
    const exactBasename = matches.find(
      (f) => f.replace('.json', '') === normalizedName
    );
    if (exactBasename) {
      bestMatch = exactBasename;
      console.log(`  [Recipe Search] Found exact basename match: ${bestMatch}`);
    } else {
      console.log(`  [Recipe Search] Using first match: ${bestMatch}`);
    }

    const response = await fetch(`/recipes/${bestMatch}`);
    const recipe = await response.json();

    return {
      success: true,
      recipe: recipe,
      filename: bestMatch,
      message: `Found recipe for ${bestMatch.replace('.json', '')}${
        matches.length > 1
          ? ` (${matches.length - 1} other similar recipes available)`
          : ''
      }`,
      alternativeMatches: matches.slice(0, 5).map((f) => f.replace('.json', '')),
    };
  } catch (error) {
    console.error('  [Recipe Search] ✗ ERROR:', error.message);
    return {
      success: false,
      message: `Error searching for recipe: ${error.message}`,
    };
  }
}
