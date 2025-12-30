/**
 * Custom Tool Call Parser
 *
 * Parses text output from small models for tool calls using XML-like syntax.
 * This allows us to use smaller, faster models without built-in function calling.
 *
 * Format:
 * <tool_call>
 * <name>recipe_search</name>
 * <arguments>
 * {"item_name": "diamond_sword", "recipe_type": "crafting"}
 * </arguments>
 * </tool_call>
 */

/**
 * Extract tool calls from model text output
 * @param {string} text - Model's text output
 * @returns {Array<{name: string, arguments: Object}>} - Parsed tool calls
 */
export function parseToolCalls(text) {
  const toolCalls = [];

  // Regex to match tool_call blocks
  const toolCallRegex = /<tool_call>([\s\S]*?)<\/tool_call>/g;
  const matches = text.matchAll(toolCallRegex);

  for (const match of matches) {
    const content = match[1];

    // Extract name
    const nameMatch = content.match(/<name>(.*?)<\/name>/);
    if (!nameMatch) continue;
    const name = nameMatch[1].trim();

    // Extract arguments
    const argsMatch = content.match(/<arguments>([\s\S]*?)<\/arguments>/);
    let args = {};

    if (argsMatch) {
      try {
        // Parse JSON arguments
        const jsonStr = argsMatch[1].trim();
        args = JSON.parse(jsonStr);
      } catch (error) {
        console.error('Failed to parse tool arguments:', error);
        // Try to extract key-value pairs manually
        args = parseArgumentsManually(argsMatch[1]);
      }
    }

    toolCalls.push({ name, arguments: args });
  }

  return toolCalls;
}

/**
 * Fallback parser for malformed JSON arguments
 * @param {string} text - Arguments text
 * @returns {Object} - Parsed arguments
 */
function parseArgumentsManually(text) {
  const args = {};

  // Try to extract key: value pairs
  const patterns = [
    /"(\w+)":\s*"([^"]+)"/g,  // "key": "value"
    /'(\w+)':\s*'([^']+)'/g,  // 'key': 'value'
    /(\w+):\s*"([^"]+)"/g,    // key: "value"
    /(\w+):\s*'([^']+)'/g     // key: 'value'
  ];

  for (const pattern of patterns) {
    const matches = text.matchAll(pattern);
    for (const match of matches) {
      args[match[1]] = match[2];
    }
  }

  return args;
}

/**
 * Remove tool calls from text to get the clean message
 * @param {string} text - Text containing tool calls
 * @returns {string} - Text without tool calls
 */
export function removeToolCalls(text) {
  return text.replace(/<tool_call>[\s\S]*?<\/tool_call>/g, '').trim();
}

/**
 * Check if text contains tool calls
 * @param {string} text - Text to check
 * @returns {boolean} - True if tool calls found
 */
export function hasToolCalls(text) {
  return /<tool_call>/.test(text);
}

/**
 * Format tool result for injection back into conversation
 * @param {string} toolName - Name of the tool
 * @param {Object} result - Tool execution result
 * @returns {string} - Formatted result message
 */
export function formatToolResult(toolName, result) {
  return `<tool_result>
<name>${toolName}</name>
<result>
${JSON.stringify(result, null, 2)}
</result>
</tool_result>`;
}
