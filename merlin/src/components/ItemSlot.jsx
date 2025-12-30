import { useState, useEffect } from 'react';
import { isMaterialTag, getMaterialItems } from '../data/materialsMappings';

/**
 * Inline Item Component (no slot background, text-sized)
 * Renders Minecraft items inline with text
 */
export const InlineItem = ({ itemId, getSprite, getBlockFaces }) => {
  if (!itemId || typeof itemId !== 'string') return null;

  const itemName = itemId.replace("minecraft:", "").replace("#minecraft:", "");

  let sprite = null;
  let isBlock = false;

  // Priority 1: Try atlas sprite lookup (same as ItemSlot)
  sprite = getSprite(itemId);
  isBlock = sprite?.atlas === 'blocks';

  // Priority 2: If no sprite, try to get block faces
  if (!sprite) {
    const faces = getBlockFaces(itemName);
    if (faces && (faces.base || faces.top || faces.front || faces.side)) {
      sprite = faces.base || faces.top || faces.front || faces.side;
      isBlock = true;
    }
  }

  // Priority 3: Try fallback textures
  if (!sprite) {
    const itemTexturePath = `/assets/textures/item/${itemName}.png`;
    sprite = {
      atlasUrl: itemTexturePath,
      x: 0,
      y: 0,
      w: 16,
      h: 16,
      use_mc_wiki: false,
      atlas: 'fallback',
      render_as_item: true
    };
  }

  if (!sprite) return null;

  // Helper to create inline sprite style (matches ItemSlot logic)
  const getInlineSpriteStyle = (spriteData) => {
    if (!spriteData || !spriteData.atlasUrl) return {};

    let x = spriteData.x;
    let y = spriteData.y;

    // Add offset for block atlas sprites (not MC wiki sprites)
    const shouldOffset = isBlock && !spriteData.use_mc_wiki;
    if (shouldOffset) {
      x += 16;
      y += 16;
    }

    // Determine dimensions and scale based on sprite type (same as ItemSlot)
    let width, height, scale;

    if (spriteData.use_mc_wiki) {
      // MC Wiki sprites are 32x32, no scaling
      width = 32;
      height = 32;
      scale = 1;
    } else if (spriteData.atlas === 'fallback') {
      // Fallback textures: use actual dimensions from the image
      width = spriteData.w || 16;
      height = spriteData.h || 16;
      // Scale 16x16 images to 22x22 (1.375x)
      scale = (width === 16 && height === 16) ? 1.375 : 1;
    } else {
      // Atlas sprites are 16x16, scale to 22x22
      width = spriteData.w || 16;
      height = spriteData.h || 16;
      scale = 1.375; // 22/16 = 1.375
    }

    return {
      display: 'inline-block',
      backgroundImage: `url(${spriteData.atlasUrl})`,
      backgroundPosition: `-${x}px -${y}px`,
      backgroundSize: 'auto',
      backgroundRepeat: 'no-repeat',
      width: `${width}px`,
      height: `${height}px`,
      imageRendering: 'pixelated',
      verticalAlign: 'middle',
      margin: '0 2px',
      transform: `scale(${scale})`,
      transformOrigin: 'center center',
    };
  };

  const displayName = itemName
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return (
    <span className="inline-block relative group">
      <span style={getInlineSpriteStyle(sprite)} />
      {/* Tooltip */}
      <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 px-2 py-1 bg-stone-900 bg-opacity-95 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-[9999] border border-stone-700">
        {displayName}
      </span>
    </span>
  );
};

// Helper function to determine if a block should render as flat 2D instead of 3D cube
export const shouldRenderBlockFlat = (blockName) => {
  // Blocks that should always render as flat sprites, not 3D cubes
  const flatBlockPatterns = [
    // Rails
    'rail', 'powered_rail', 'detector_rail', 'activator_rail',
    // Redstone components
    'redstone', 'repeater', 'comparator', 'lever', 'button',
    // Torches
    'torch', 'lantern', 'soul_lantern',
    // Plants and flowers
    'sapling', 'flower', 'grass', 'fern', 'vine', 'lily_pad',
    'mushroom', 'fungus', 'roots', 'sprouts', 'wart',
    'wheat', 'carrots', 'potatoes', 'beetroots', 'melon_stem', 'pumpkin_stem',
    'sweet_berry', 'cocoa', 'kelp', 'seagrass', 'sugar_cane',
    'cactus', 'chorus', 'dripleaf', 'moss_carpet',
    'azalea_plant', 'spore_blossom', 'hanging_roots', 'cave_vines',
    'tulip', 'orchid', 'allium', 'bluet', 'daisy', 'poppy', 'dandelion',
    'cornflower', 'lily', 'rose', 'peony', 'lilac', 'sunflower',
    'pink_petals', 'torchflower', 'pitcher',
    // Carpet and thin layers
    'carpet', 'snow', 'pressure_plate',
    // Signs and item frames
    'sign', 'item_frame', 'glow_item_frame', 'painting',
    // Ladders and scaffolding
    'ladder', 'scaffolding',
    // Fire and portal
    'fire', 'portal',
    // Candles
    'candle',
    // Crops and plants
    'crop', 'bush', 'sapling', 'propagule', 'pod',
    // Coral
    'coral_fan',
    // Misc flat blocks
    'web', 'tripwire', 'string', 'chain', 'end_rod',
    'lightning_rod', 'brewing_stand', 'cauldron', 'hopper',
  ];

  // Special cases for specific block names
  if (blockName === 'bamboo' || blockName === 'bamboo_stage0' || blockName === 'bamboo_stalk') {
    return true; // Bamboo plant should be flat, but not bamboo_block
  }

  // Doors should be flat, but not trapdoors
  if (blockName.includes('_door') && !blockName.includes('trapdoor')) {
    return true;
  }

  return flatBlockPatterns.some(pattern => blockName.includes(pattern));
};

/**
 * Shared Item Slot Component
 * Renders Minecraft items and blocks with support for:
 * - 2D flat sprites for items
 * - 3D isometric blocks
 * - Material tags with rotation
 * - MC Wiki spritesheet support
 * - Tooltips
 */
export const ItemSlot = ({ itemId, count, size = "normal", getSprite, getBlockFaces }) => {
  // Handle arrays and material tags with rotation
  const isArray = Array.isArray(itemId);
  const isMaterialTagId = isMaterialTag(itemId);

  // Get list of items to rotate through
  const materialItems = isArray
    ? itemId  // Use array directly
    : isMaterialTagId
      ? getMaterialItems(itemId)  // Expand material tag
      : [itemId];  // Single item

  const [currentIndex, setCurrentIndex] = useState(0);

  // Track fallback texture dimensions for dynamic scaling
  const [fallbackDimensions, setFallbackDimensions] = useState(null);

  // Rotate through material items every 2 seconds
  useEffect(() => {
    if ((!isArray && !isMaterialTagId) || materialItems.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % materialItems.length);
    }, 2000);

    return () => clearInterval(interval);
  }, [isMaterialTagId, materialItems.length]);

  // Get the current item to display
  const displayItemId = materialItems[currentIndex];

  // Check dimensions of fallback textures
  useEffect(() => {
    if (!displayItemId || typeof displayItemId !== 'string') return;

    const itemName = displayItemId.replace("minecraft:", "").replace("#minecraft:", "");

    // Skip fallback texture loading for wood blocks - they use log textures from atlas
    if (itemName.endsWith('_wood')) {
      setFallbackDimensions(null);
      return;
    }

    const itemTexturePath = `/assets/textures/item/${itemName}.png`;
    const blockTexturePath = `/assets/textures/block/${itemName}.png`;

    // Priority 1: Try item texture first
    const itemImg = new Image();
    itemImg.onload = () => {
      // Found in item directory - use it and stop checking
      setFallbackDimensions({
        width: itemImg.naturalWidth,
        height: itemImg.naturalHeight,
        path: itemTexturePath
      });
    };
    itemImg.onerror = () => {
      // Priority 2: Item not found, try block texture
      const mightBeBlock = !shouldRenderBlockFlat(itemName);
      if (mightBeBlock) {
        const blockImg = new Image();
        blockImg.onload = () => {
          setFallbackDimensions({
            width: blockImg.naturalWidth,
            height: blockImg.naturalHeight,
            path: blockTexturePath
          });
        };
        blockImg.onerror = () => {
          // No valid texture found - set to null to use atlas
          setFallbackDimensions(null);
        };
        blockImg.src = blockTexturePath;
      } else {
        // Not a block - set to null to use atlas
        setFallbackDimensions(null);
      }
    };
    itemImg.src = itemTexturePath;
  }, [displayItemId]);

  const getItemDisplayName = (itemId) => {
    if (!itemId || typeof itemId !== 'string') return "";
    return itemId
      .replace("minecraft:", "")
      .replace(/_/g, " ")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  };

  const getItemName = (itemId) => {
    if (!itemId || typeof itemId !== 'string') return "";
    return itemId.replace("minecraft:", "").replace("#minecraft:", "");
  };

  const sizeClasses = {
    normal: "w-10 h-10",
    large: "w-12 h-12",
  };

  if (!itemId) {
    return (
      <div
        className={`${sizeClasses[size]} bg-[#8a8a8a] border-2 border-l-[#333333] border-t-[#333333] border-r-[#ffffff] border-b-[#ffffff] relative group`}
        title="Empty Slot"
      >
        {/* Tooltip */}
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-stone-900 bg-opacity-95 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 border border-stone-700">
          Empty Slot
        </div>
      </div>
    );
  }

  const itemName = getItemName(displayItemId);

  let sprite = null;
  let faceSprites = null;
  let isBlock = false;

  // Priority 1: Try individual item texture from /assets/textures/item/
  const itemTexturePath = `/assets/textures/item/${itemName}.png`;
  const blockTexturePath = `/assets/textures/block/${itemName}.png`;
  const isFromItemDir = fallbackDimensions?.path?.includes('/item/') ?? false;
  const isFromBlockDir = fallbackDimensions?.path?.includes('/block/') ?? false;

  // Special handling for wood blocks - use log textures
  if (itemName.endsWith('_wood')) {
    const woodType = itemName.replace('_wood', '');
    const logFaces = getBlockFaces(woodType + '_log');
    if (logFaces && logFaces.side) {
      // Use the log's side texture for all faces
      sprite = logFaces.side;
      isBlock = true;
      faceSprites = {
        base: logFaces.side,
        top: logFaces.side,
        front: logFaces.side,
        side: logFaces.side
      };
    }
  } else if (fallbackDimensions && isFromItemDir) {
    // Use individual item texture
    sprite = {
      atlasUrl: fallbackDimensions.path,
      x: 0,
      y: 0,
      w: fallbackDimensions.width,
      h: fallbackDimensions.height,
      use_mc_wiki: false,
      atlas: 'fallback',
      render_as_item: true
    };
  } else {
    // Priority 2: Try atlas
    sprite = getSprite(displayItemId);
    isBlock = sprite?.atlas === 'blocks';

    // For blocks, also try to get face sprites
    if (!sprite) {
      const faces = getBlockFaces(itemName);
      if (faces && (faces.base || faces.top || faces.front || faces.side)) {
        sprite = faces.base || faces.top || faces.front || faces.side;
        isBlock = true;
        faceSprites = faces;
      }
    } else if (isBlock) {
      const faces = getBlockFaces(itemName);
      if (faces && (faces.base || faces.top || faces.front || faces.side)) {
        faceSprites = faces;
      }
    }

    // Priority 3: Try individual block texture from /assets/textures/block/
    if (!sprite && fallbackDimensions && isFromBlockDir) {
      isBlock = true;
      const fallbackBlockSprite = {
        atlasUrl: fallbackDimensions.path,
        x: 0,
        y: 0,
        w: fallbackDimensions.width,
        h: fallbackDimensions.height,
        use_mc_wiki: false,
        atlas: 'fallback'
      };

      sprite = fallbackBlockSprite;
      const mightBeBlock = !shouldRenderBlockFlat(itemName);
      if (mightBeBlock) {
        faceSprites = {
          base: fallbackBlockSprite,
          top: fallbackBlockSprite,
          front: fallbackBlockSprite,
          side: fallbackBlockSprite
        };
      }
    }

    // Final fallback: Use InvSprite.png at (0, 0) for missing textures
    if (!sprite) {
      sprite = {
        atlasUrl: '/atlas/InvSprite.png',
        x: 0,
        y: 0,
        w: 16,
        h: 16,
        use_mc_wiki: true,
        atlas: 'fallback',
        render_as_item: true
      };
    }
  }

  // Determine if this should render as a 3D block
  // Check for render_as_item flag or use_mc_wiki flag to force 2D rendering
  // MC Wiki sprites always render as 2D items (no multi-face textures)
  const forceRenderAsItem = sprite?.render_as_item === true || sprite?.use_mc_wiki === true;
  const shouldRender3D = isBlock && !shouldRenderBlockFlat(itemName) && faceSprites && !forceRenderAsItem;
  const isSlab = itemName.includes('_slab');
  const isChiseledBookshelf = itemName.includes('chiseled_bookshelf');
  const isCarvedPumpkin = itemName === 'carved_pumpkin';
  const isWoodBlock = itemName.endsWith('_wood');
  const isTrapdoor = itemName.includes('trapdoor');
  const isHalfHeight = isSlab;

  // Helper to create background style from sprite data
  // NOTE: Atlas coordinates are offset by +16,+16 for local textures, but NOT for MC Wiki sprites
  // NOTE: MC Wiki sprites are 32x32px (no scaling needed), local sprites are 16x16px (scaled 2x)
  // NOTE: Fallback textures can be 16x16 or 32x32 - only scale if 16x16
  const getSpriteStyle = (spriteData, shouldOffset, scale = 2) => {
    if (!spriteData || !spriteData.atlasUrl) {
      return {
        width: '16px',
        height: '16px',
        backgroundColor: 'transparent'
      };
    }
    let x = spriteData.x;
    let y = spriteData.y;
    if (shouldOffset) {
      x += 16;
      y += 16;
    }

    // Determine dimensions and scale based on sprite type
    let width, height, finalScale;

    if (spriteData.use_mc_wiki) {
      // MC Wiki sprites are always 32x32 with no scaling
      width = 32;
      height = 32;
      finalScale = 1;
    } else if (spriteData.atlas === 'fallback') {
      // Fallback textures: use actual dimensions from the image
      width = spriteData.w || 16;
      height = spriteData.h || 16;
      // Only scale 2x if the texture is 16x16; larger textures use 1x scale
      finalScale = (width === 16 && height === 16) ? scale : 1;
    } else {
      // Atlas sprites are 16x16 with 2x scale
      width = spriteData.w || 16;
      height = spriteData.h || 16;
      finalScale = scale;
    }

    return {
      backgroundImage: `url(${spriteData.atlasUrl})`,
      backgroundPosition: `-${x}px -${y}px`,
      backgroundSize: 'auto',
      backgroundRepeat: 'no-repeat',
      width: `${width}px`,
      height: `${height}px`,
      imageRendering: 'pixelated',
      transform: `scale(${finalScale})`,
      transformOrigin: 'center center',
    };
  };

  return (
    <div
      className={`relative ${sizeClasses[size]} bg-[#8a8a8a] border-2 border-l-[#333333] border-t-[#333333] border-r-[#ffffff] border-b-[#ffffff] group cursor-pointer`}
      style={{ perspective: '500px' }}
    >
      {shouldRender3D ? (
        // Render isometric 3D cube for blocks
        <div className="w-full h-full flex items-center justify-center" style={{ transformStyle: 'preserve-3d', pointerEvents: 'none' }}>
          <div className="relative" style={{
            width: '16px',
            height: '16px',
            transformStyle: 'preserve-3d',
            transform: 'rotateX(-35deg) rotateY(45deg)',
            transformOrigin: 'center center',
            pointerEvents: 'none'
          }}>
            {(() => {
              const baseSprite = faceSprites.base || faceSprites.top || faceSprites.front || faceSprites.side;
              if (!baseSprite) return null;

              const cubeSize = baseSprite.w;
              const halfSize = cubeSize / 2;
              const slabHeight = isHalfHeight ? cubeSize / 2 : cubeSize;

              let topFaceZ = halfSize;
              if (isSlab) {
                topFaceZ = halfSize / 30;
              } else if (isTrapdoor) {
                topFaceZ = 1;
              }

              return (
                <>
                  {/* Top face */}
                  {(faceSprites.top || faceSprites.base) && (() => {
                    // Use oak planks for chiseled bookshelf top face
                    // Use regular pumpkin for carved pumpkin top face
                    // Use log side texture for wood blocks
                    let sprite = faceSprites.top || faceSprites.base;
                    if (isChiseledBookshelf) {
                      const oakPlanksSprite = getSprite('minecraft:oak_planks');
                      if (oakPlanksSprite) {
                        sprite = oakPlanksSprite;
                      }
                    } else if (isCarvedPumpkin) {
                      const pumpkinSprite = getSprite('minecraft:pumpkin');
                      if (pumpkinSprite) {
                        sprite = pumpkinSprite;
                      }
                    } else if (isWoodBlock) {
                      const woodType = itemName.replace('_wood', '');
                      const logFaces = getBlockFaces(woodType + '_log');
                      if (logFaces?.side) {
                        sprite = logFaces.side;
                      }
                    }
                    const offset = sprite.use_mc_wiki ? 0 : 16;
                    return (
                      <div style={{
                        position: 'absolute',
                        left: '0px',
                        top: '0px',
                        width: `${cubeSize}px`,
                        height: `${cubeSize}px`,
                        backgroundImage: `url(${sprite.atlasUrl})`,
                        backgroundPosition: `-${sprite.x + offset}px -${sprite.y + offset}px`,
                        backgroundSize: 'auto',
                        backgroundRepeat: 'no-repeat',
                        imageRendering: 'pixelated',
                        transform: `rotateX(90deg) translateZ(${topFaceZ}px)`,
                        transformOrigin: 'center center',
                        filter: 'brightness(1.2)'
                      }} />
                    );
                  })()}

                  {/* Front face */}
                  {!isTrapdoor && (faceSprites.front || faceSprites.side || faceSprites.base) && (() => {
                    // Use log side texture for wood blocks
                    let sprite = faceSprites.front || faceSprites.side || faceSprites.base;
                    if (isWoodBlock) {
                      const woodType = itemName.replace('_wood', '');
                      const logFaces = getBlockFaces(woodType + '_log');
                      if (logFaces?.side) {
                        sprite = logFaces.side;
                      }
                    }
                    const offset = sprite.use_mc_wiki ? 0 : 16;
                    return (
                      <div style={{
                        position: 'absolute',
                        left: '0px',
                        top: isHalfHeight ? `${cubeSize / 2}px` : '0px',
                        width: `${cubeSize}px`,
                        height: `${slabHeight}px`,
                        backgroundImage: `url(${sprite.atlasUrl})`,
                        backgroundPosition: isHalfHeight
                          ? `-${sprite.x + offset}px -${sprite.y + offset + cubeSize / 2}px`
                          : `-${sprite.x + offset}px -${sprite.y + offset}px`,
                        backgroundSize: 'auto',
                        backgroundRepeat: 'no-repeat',
                        imageRendering: 'pixelated',
                        transform: `translateZ(${halfSize}px)`,
                        transformOrigin: 'center center',
                        filter: 'brightness(0.85)'
                      }} />
                    );
                  })()}

                  {/* Right side face */}
                  {!isTrapdoor && (faceSprites.side || faceSprites.base) && (() => {
                    // Use regular pumpkin for carved pumpkin side faces
                    // Use log side texture for wood blocks
                    let sprite = faceSprites.side || faceSprites.base;
                    if (isCarvedPumpkin) {
                      const pumpkinSprite = getSprite('minecraft:pumpkin');
                      if (pumpkinSprite) {
                        sprite = pumpkinSprite;
                      }
                    } else if (isWoodBlock) {
                      const woodType = itemName.replace('_wood', '');
                      const logFaces = getBlockFaces(woodType + '_log');
                      if (logFaces?.side) {
                        sprite = logFaces.side;
                      }
                    }
                    const offset = sprite.use_mc_wiki ? 0 : 16;
                    return (
                      <div style={{
                        position: 'absolute',
                        left: '0px',
                        top: isHalfHeight ? `${cubeSize / 2}px` : '0px',
                        width: `${cubeSize}px`,
                        height: `${slabHeight}px`,
                        backgroundImage: `url(${sprite.atlasUrl})`,
                        backgroundPosition: isHalfHeight
                          ? `-${sprite.x + offset}px -${sprite.y + offset + cubeSize / 2}px`
                          : `-${sprite.x + offset}px -${sprite.y + offset}px`,
                        backgroundSize: 'auto',
                        backgroundRepeat: 'no-repeat',
                        imageRendering: 'pixelated',
                        transform: `rotateY(90deg) translateZ(${halfSize}px)`,
                        transformOrigin: 'center center',
                        filter: 'brightness(0.65)'
                      }} />
                    );
                  })()}

                  {/* Left side face */}
                  {!isTrapdoor && (faceSprites.side || faceSprites.base) && (() => {
                    // Use regular pumpkin for carved pumpkin side faces
                    // Use log side texture for wood blocks
                    let sprite = faceSprites.side || faceSprites.base;
                    if (isCarvedPumpkin) {
                      const pumpkinSprite = getSprite('minecraft:pumpkin');
                      if (pumpkinSprite) {
                        sprite = pumpkinSprite;
                      }
                    } else if (isWoodBlock) {
                      const woodType = itemName.replace('_wood', '');
                      const logFaces = getBlockFaces(woodType + '_log');
                      if (logFaces?.side) {
                        sprite = logFaces.side;
                      }
                    }
                    const offset = sprite.use_mc_wiki ? 0 : 16;
                    return (
                      <div style={{
                        position: 'absolute',
                        left: '0px',
                        top: isHalfHeight ? `${cubeSize / 2}px` : '0px',
                        width: `${cubeSize}px`,
                        height: `${slabHeight}px`,
                        backgroundImage: `url(${sprite.atlasUrl})`,
                        backgroundPosition: isHalfHeight
                          ? `-${sprite.x + offset}px -${sprite.y + offset + cubeSize / 2}px`
                          : `-${sprite.x + offset}px -${sprite.y + offset}px`,
                        backgroundSize: 'auto',
                        backgroundRepeat: 'no-repeat',
                        imageRendering: 'pixelated',
                        transform: `rotateY(-90deg) translateZ(${halfSize}px)`,
                        transformOrigin: 'center center',
                        filter: 'brightness(0.55)'
                      }} />
                    );
                  })()}
                </>
              );
            })()}
          </div>
        </div>
      ) : sprite ? (
        // Render flat 2D sprite for items (or blocks that should be flat)
        <div className="w-full h-full flex items-center justify-center overflow-hidden" style={{ pointerEvents: 'none' }}>
          <div style={{ ...getSpriteStyle(sprite, (isBlock && !sprite.use_mc_wiki)), pointerEvents: 'none' }} />
        </div>
      ) : (
        // No sprite found - render placeholder with red background
        <div className="w-full h-full flex items-center justify-center bg-red-900" style={{ pointerEvents: 'none' }}>
          <span className="text-white text-xs" style={{ pointerEvents: 'none' }}>?</span>
        </div>
      )}
      {count > 1 && (
        <div
          className="absolute bottom-0 right-0 text-white text-xs font-bold px-1 pointer-events-none"
          style={{ textShadow: "1px 1px 0px #000" }}
        >
          {count}
        </div>
      )}
      {/* Hover tooltip - attached to container, not content */}
      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-stone-900 bg-opacity-95 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-[9999] border border-stone-700">
        {(isArray || isMaterialTagId) && materialItems.length > 1 ? "Any: " : ""}
        {getItemDisplayName(displayItemId)}
        {!sprite && " (Missing Texture)"}
      </div>
    </div>
  );
};
