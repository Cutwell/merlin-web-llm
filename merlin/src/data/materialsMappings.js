/**
 * Mappings from Minecraft recipe tag IDs to actual item IDs
 * These are used for recipes that accept multiple possible items
 */

export const MATERIALS_MAPPINGS = {
  // Tool materials
  '#minecraft:wooden_tool_materials': [
    'minecraft:oak_planks',
    'minecraft:spruce_planks',
    'minecraft:birch_planks',
    'minecraft:jungle_planks',
    'minecraft:acacia_planks',
    'minecraft:dark_oak_planks',
    'minecraft:mangrove_planks',
    'minecraft:cherry_planks',
    'minecraft:pale_oak_planks',
    'minecraft:bamboo_planks',
    'minecraft:crimson_planks',
    'minecraft:warped_planks',
  ],

  '#minecraft:stone_tool_materials': [
    'minecraft:cobblestone',
    'minecraft:blackstone',
    'minecraft:cobbled_deepslate',
  ],

  '#minecraft:stone_crafting_materials': [
    'minecraft:cobblestone',
    'minecraft:blackstone',
    'minecraft:cobbled_deepslate',
  ],

  '#minecraft:iron_tool_materials': [
    'minecraft:iron_ingot',
  ],

  '#minecraft:copper_tool_materials': [
    'minecraft:copper_ingot',
  ],

  '#minecraft:gold_tool_materials': [
    'minecraft:gold_ingot',
  ],

  '#minecraft:diamond_tool_materials': [
    'minecraft:diamond',
  ],

  '#minecraft:netherite_tool_materials': [
    'minecraft:netherite_ingot',
  ],

  // Armor trim materials
  '#minecraft:trim_materials': [
    'minecraft:iron_ingot',
    'minecraft:copper_ingot',
    'minecraft:gold_ingot',
    'minecraft:lapis_lazuli',
    'minecraft:emerald',
    'minecraft:diamond',
    'minecraft:netherite_ingot',
    'minecraft:redstone',
    'minecraft:quartz',
    'minecraft:amethyst_shard',
  ],

  // Trimmable armor
  '#minecraft:trimmable_armor': [
    'minecraft:leather_helmet',
    'minecraft:leather_chestplate',
    'minecraft:leather_leggings',
    'minecraft:leather_boots',
    'minecraft:chainmail_helmet',
    'minecraft:chainmail_chestplate',
    'minecraft:chainmail_leggings',
    'minecraft:chainmail_boots',
    'minecraft:iron_helmet',
    'minecraft:iron_chestplate',
    'minecraft:iron_leggings',
    'minecraft:iron_boots',
    'minecraft:golden_helmet',
    'minecraft:golden_chestplate',
    'minecraft:golden_leggings',
    'minecraft:golden_boots',
    'minecraft:diamond_helmet',
    'minecraft:diamond_chestplate',
    'minecraft:diamond_leggings',
    'minecraft:diamond_boots',
    'minecraft:netherite_helmet',
    'minecraft:netherite_chestplate',
    'minecraft:netherite_leggings',
    'minecraft:netherite_boots',
    'minecraft:turtle_helmet',
  ],

  // Planks
  '#minecraft:planks': [
    'minecraft:oak_planks',
    'minecraft:spruce_planks',
    'minecraft:birch_planks',
    'minecraft:jungle_planks',
    'minecraft:acacia_planks',
    'minecraft:dark_oak_planks',
    'minecraft:mangrove_planks',
    'minecraft:cherry_planks',
    'minecraft:pale_oak_planks',
    'minecraft:bamboo_planks',
    'minecraft:crimson_planks',
    'minecraft:warped_planks',
  ],

  // Logs
  '#minecraft:logs': [
    'minecraft:oak_log',
    'minecraft:spruce_log',
    'minecraft:birch_log',
    'minecraft:jungle_log',
    'minecraft:acacia_log',
    'minecraft:dark_oak_log',
    'minecraft:mangrove_log',
    'minecraft:cherry_log',
    'minecraft:pale_oak_log',
    'minecraft:bamboo_block',
    'minecraft:crimson_stem',
    'minecraft:warped_stem',
  ],

  '#minecraft:oak_logs': ['minecraft:oak_log', 'minecraft:oak_wood', 'minecraft:stripped_oak_log', 'minecraft:stripped_oak_wood'],
  '#minecraft:spruce_logs': ['minecraft:spruce_log', 'minecraft:spruce_wood', 'minecraft:stripped_spruce_log', 'minecraft:stripped_spruce_wood'],
  '#minecraft:birch_logs': ['minecraft:birch_log', 'minecraft:birch_wood', 'minecraft:stripped_birch_log', 'minecraft:stripped_birch_wood'],
  '#minecraft:jungle_logs': ['minecraft:jungle_log', 'minecraft:jungle_wood', 'minecraft:stripped_jungle_log', 'minecraft:stripped_jungle_wood'],
  '#minecraft:acacia_logs': ['minecraft:acacia_log', 'minecraft:acacia_wood', 'minecraft:stripped_acacia_log', 'minecraft:stripped_acacia_wood'],
  '#minecraft:dark_oak_logs': ['minecraft:dark_oak_log', 'minecraft:dark_oak_wood', 'minecraft:stripped_dark_oak_log', 'minecraft:stripped_dark_oak_wood'],
  '#minecraft:mangrove_logs': ['minecraft:mangrove_log', 'minecraft:mangrove_wood', 'minecraft:stripped_mangrove_log', 'minecraft:stripped_mangrove_wood'],
  '#minecraft:cherry_logs': ['minecraft:cherry_log', 'minecraft:cherry_wood', 'minecraft:stripped_cherry_log', 'minecraft:stripped_cherry_wood'],
  '#minecraft:pale_oak_logs': ['minecraft:pale_oak_log', 'minecraft:pale_oak_wood', 'minecraft:stripped_pale_oak_log', 'minecraft:stripped_pale_oak_wood'],

  // Slabs
  '#minecraft:wooden_slabs': [
    'minecraft:oak_slab',
    'minecraft:spruce_slab',
    'minecraft:birch_slab',
    'minecraft:jungle_slab',
    'minecraft:acacia_slab',
    'minecraft:dark_oak_slab',
    'minecraft:mangrove_slab',
    'minecraft:cherry_slab',
    'minecraft:pale_oak_slab',
    'minecraft:bamboo_slab',
    'minecraft:crimson_slab',
    'minecraft:warped_slab',
  ],

  // Shulker boxes
  '#minecraft:shulker_boxes': [
    'minecraft:shulker_box',
    'minecraft:white_shulker_box',
    'minecraft:orange_shulker_box',
    'minecraft:magenta_shulker_box',
    'minecraft:light_blue_shulker_box',
    'minecraft:yellow_shulker_box',
    'minecraft:lime_shulker_box',
    'minecraft:pink_shulker_box',
    'minecraft:gray_shulker_box',
    'minecraft:light_gray_shulker_box',
    'minecraft:cyan_shulker_box',
    'minecraft:purple_shulker_box',
    'minecraft:blue_shulker_box',
    'minecraft:brown_shulker_box',
    'minecraft:green_shulker_box',
    'minecraft:red_shulker_box',
    'minecraft:black_shulker_box',
  ],

  // Bundles
  '#minecraft:bundles': [
    'minecraft:bundle',
    'minecraft:white_bundle',
    'minecraft:orange_bundle',
    'minecraft:magenta_bundle',
    'minecraft:light_blue_bundle',
    'minecraft:yellow_bundle',
    'minecraft:lime_bundle',
    'minecraft:pink_bundle',
    'minecraft:gray_bundle',
    'minecraft:light_gray_bundle',
    'minecraft:cyan_bundle',
    'minecraft:purple_bundle',
    'minecraft:blue_bundle',
    'minecraft:brown_bundle',
    'minecraft:green_bundle',
    'minecraft:red_bundle',
    'minecraft:black_bundle',
  ],

  // Coals
  '#minecraft:coals': [
    'minecraft:coal',
    'minecraft:charcoal',
  ],

  // Soul fire base blocks
  '#minecraft:soul_fire_base_blocks': [
    'minecraft:soul_sand',
    'minecraft:soul_soil',
  ],

  // Smelts to glass
  '#minecraft:smelts_to_glass': [
    'minecraft:sand',
    'minecraft:red_sand',
  ],
};

/**
 * Check if an item ID is a material tag
 */
export function isMaterialTag(itemId) {
  return typeof itemId === 'string' && itemId.startsWith('#minecraft:');
}

/**
 * Get the list of items for a material tag
 */
export function getMaterialItems(tagId) {
  return MATERIALS_MAPPINGS[tagId] || [tagId];
}
