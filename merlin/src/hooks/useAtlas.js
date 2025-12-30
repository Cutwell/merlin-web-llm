import { useState, useEffect } from 'react';

// Cache for atlas data
const atlasCache = {
  items: null,
  blocks: null,
};

/**
 * Hook to load and access texture atlas data
 * @returns {Object} Atlas lookup functions and loading state
 */
export function useAtlas() {
  const [loading, setLoading] = useState(!atlasCache.items || !atlasCache.blocks);

  useEffect(() => {
    const loadAtlases = async () => {
      if (atlasCache.items && atlasCache.blocks) {
        setLoading(false);
        return;
      }

      try {
        const [itemsData, blocksData] = await Promise.all([
          fetch('/atlas/minecraft_textures_atlas_items.png.json').then(r => r.json()),
          fetch('/atlas/minecraft_textures_atlas_blocks.png.json').then(r => r.json()),
        ]);

        atlasCache.items = itemsData;
        atlasCache.blocks = blocksData;
        setLoading(false);
      } catch (error) {
        console.error('Failed to load texture atlases:', error);
      }
    };

    loadAtlases();
  }, []);

  /**
   * Get sprite coordinates for an item or block
   * @param {string} id - The minecraft ID (e.g., "minecraft:diamond_sword")
   * @param {string} variant - Optional variant (e.g., "_top", "_side")
   * @returns {Object|null} Sprite coordinates {x, y, w, h} or null if not found
   */
  const getSprite = (id, variant = '') => {
    if (!id || typeof id !== 'string') return null;

    // Normalize the ID
    const normalizedId = id.startsWith('minecraft:') ? id : `minecraft:${id}`;

    // Try item atlas first
    const itemKey = `${normalizedId.replace('minecraft:', 'minecraft:item/')}${variant}`;
    if (atlasCache.items?.[itemKey]) {
      const spriteData = atlasCache.items[itemKey];
      return {
        ...spriteData,
        atlas: 'items',
        atlasUrl: spriteData.use_mc_wiki
          ? '/atlas/InvSprite.png'
          : '/atlas/minecraft_textures_atlas_items.png_0.png',
      };
    }

    // Try block atlas
    const blockKey = `${normalizedId.replace('minecraft:', 'minecraft:block/')}${variant}`;
    if (atlasCache.blocks?.[blockKey]) {
      const spriteData = atlasCache.blocks[blockKey];
      return {
        ...spriteData,
        atlas: 'blocks',
        atlasUrl: spriteData.use_mc_wiki
          ? '/atlas/InvSprite.png'
          : '/atlas/minecraft_textures_atlas_blocks.png_0.png',
      };
    }

    return null;
  };

  /**
   * Get sprite from block atlas only (no item atlas)
   * @param {string} blockName - Block name without minecraft: prefix
   * @param {string} suffix - Suffix like '_top', '_side', '_front', or ''
   * @returns {Object|null} Sprite data or null
   */
  const getBlockSprite = (blockName, suffix = '') => {
    if (!atlasCache.blocks) return null;

    const key = `minecraft:block/${blockName}${suffix}`;
    if (atlasCache.blocks[key]) {
      const spriteData = atlasCache.blocks[key];
      return {
        ...spriteData,
        atlas: 'blocks',
        atlasUrl: spriteData.use_mc_wiki
          ? '/atlas/InvSprite.png'
          : '/atlas/minecraft_textures_atlas_blocks.png_0.png',
      };
    }
    return null;
  };

  /**
   * Get all available face textures for a block
   * Handles three cases:
   * 1. Single texture for all faces (e.g., cyan_wool)
   * 2. Different textures per face (e.g., crafting_table_top, crafting_table_front, crafting_table_side)
   * 3. Base texture with specific overrides (e.g., creaking_heart with creaking_heart_top override)
   *
   * @param {string} blockName - Block name without minecraft: prefix
   * @returns {Object} Object with top, front, side sprite data
   */
  const getBlockFaces = (blockName) => {
    if (!blockName || typeof blockName !== 'string') return null;

    let actualBlockName = blockName;

    // Handle slabs - they use their parent block's texture
    if (blockName.includes('_slab')) {
      const slabToParent = {
        'stone_slab': 'stone',
        'smooth_stone_slab': 'smooth_stone',
        'oak_slab': 'oak_planks',
        'spruce_slab': 'spruce_planks',
        'birch_slab': 'birch_planks',
        'jungle_slab': 'jungle_planks',
        'acacia_slab': 'acacia_planks',
        'dark_oak_slab': 'dark_oak_planks',
        'cherry_slab': 'cherry_planks',
        'pale_oak_slab': 'pale_oak_planks',
        'mangrove_slab': 'mangrove_planks',
        'bamboo_slab': 'bamboo_planks',
        'crimson_slab': 'crimson_planks',
        'warped_slab': 'warped_planks',
        'stone_brick_slab': 'stone_bricks',
        'cobblestone_slab': 'cobblestone',
        'brick_slab': 'bricks',
        'nether_brick_slab': 'nether_bricks',
        'red_nether_brick_slab': 'red_nether_bricks',
        'sandstone_slab': 'sandstone',
        'red_sandstone_slab': 'red_sandstone',
        'quartz_slab': 'quartz_block',
        'purpur_slab': 'purpur_block',
      };
      actualBlockName = slabToParent[blockName] || blockName.replace('_slab', '');
    }

    // Handle bookshelf tops - use oak_planks
    let topOverride = null;
    let frontOverride = null;
    let sideOverride = null;

    if (blockName === 'bookshelf' || blockName === 'chiseled_bookshelf') {
      topOverride = getBlockSprite('oak_planks', '');
    }

    // Handle grindstone - uses special textures
    if (blockName === 'grindstone') {
      topOverride = getBlockSprite('grindstone', '_pivot');
      frontOverride = getBlockSprite('grindstone', '_side');
      sideOverride = getBlockSprite('grindstone', '_round');
    }

    // Try to get base texture (used for all faces if no variants exist)
    const base = getBlockSprite(actualBlockName, '');

    // Try to get specific face textures
    const top = topOverride || getBlockSprite(actualBlockName, '_top');
    const front = frontOverride || getBlockSprite(actualBlockName, '_front');
    const side = sideOverride || getBlockSprite(actualBlockName, '_side');

    // Build final face mapping with fallbacks
    return {
      top: top || base,
      front: front || side || base,
      side: side || base,
      base,
    };
  };

  return {
    loading,
    getSprite,
    getBlockFaces,
    atlasData: {
      items: atlasCache.items,
      blocks: atlasCache.blocks,
    },
  };
}
