import { webLLMManager } from './webLLM.js';
import {
  TOOL_IDENTIFICATION_PROMPT,
  WIKI_SEARCH_ARGS_PROMPT,
  RECIPE_SEARCH_ARGS_PROMPT,
  RESPONSE_GENERATION_PROMPT,
  SUGGESTION_GENERATION_PROMPT
} from './stepPrompts.js';

/**
 * Execute multi-step chat flow:
 * 1. Always search wiki first
 * 2. Based on wiki content, decide if recipe is needed
 * 3. If needed, search for recipe
 * 4. Generate response
 * 5. Generate suggestions (with wiki content)
 */
export async function executeMultiStepChat(conversationHistory, userMessage, callbacks) {
  const { onToolUse, onText, onComplete, onWikiResult, onRecipeResult, onStatusUpdate } = callbacks;

  console.log('[USER]', userMessage);

  // Build conversation context
  const contextMessages = conversationHistory.map(msg => ({
    role: msg.role,
    content: msg.content
  }));

  const toolResults = {
    wiki: null,
    recipes: []
  };

  // ============================================================================
  // STEP 1: Always search wiki first
  // ============================================================================
  console.log('[STEP 1] Formulating wiki search...');
  if (onStatusUpdate) onStatusUpdate('Searching wiki...');

  const wikiArgsMessages = [
    { role: 'system', content: WIKI_SEARCH_ARGS_PROMPT },
    ...contextMessages,
    { role: 'user', content: userMessage }
  ];

  const wikiArgsResponse = await webLLMManager.engine.chat.completions.create({
    messages: wikiArgsMessages,
    temperature: 0.3,
    max_tokens: 50,
  });

  const wikiArgs = parseJSON(wikiArgsResponse.choices[0]?.message?.content || '{"query":""}');
  console.log('[TOOL] wiki_search:', wikiArgs);

  // Execute wiki search
  if (onToolUse && wikiArgs.query) {
    const result = await onToolUse({
      name: 'wiki_search',
      input: wikiArgs
    });
    console.log('[TOOL_RESPONSE]', result);
    if (result.success) {
      toolResults.wiki = result;
      // Show wiki result immediately
      if (onWikiResult) {
        await onWikiResult(result);
      }
    }
  }

  // ============================================================================
  // STEP 2: Based on wiki content, decide if recipe is needed
  // ============================================================================
  if (toolResults.wiki && toolResults.wiki.content) {
    console.log('[STEP 2] Analyzing if recipe is needed...');
    if (onStatusUpdate) onStatusUpdate('Checking for recipes...');

    const recipeDecisionPrompt = `Based on the user's question and wiki article, determine if a crafting recipe should be shown.

User question: "${userMessage}"

Wiki article snippet:
${toolResults.wiki.content.substring(0, 500)}

Respond with ONLY a JSON object:
{"needs_recipe": true, "item_name": "diamond_sword"}
or
{"needs_recipe": false}

IMPORTANT - Only set needs_recipe to true if ALL conditions are met:
1. The user EXPLICITLY asks how to make/craft/smelt/cook/obtain something (uses words like "make", "craft", "create", "get recipe")
2. The wiki article confirms the item is craftable/smeltable (not just obtainable by finding/mining)
3. The query is DIRECTLY about creating the item, not about its properties, uses, or general information

Examples:
- "How do I make a diamond sword?" → {"needs_recipe": true, "item_name": "diamond_sword"}
- "What does a diamond sword do?" → {"needs_recipe": false} (asking about function, not crafting)
- "Tell me about diamonds" → {"needs_recipe": false} (general info, not crafting)
- "Where do I find diamonds?" → {"needs_recipe": false} (finding, not crafting)
- "How do I get iron ingots?" → {"needs_recipe": true, "item_name": "iron_ingot"} (explicitly asking how to get)
- "What is enchanting?" → {"needs_recipe": false} (general mechanics question)
- "Craft a cake" → {"needs_recipe": true, "item_name": "cake"} (explicit crafting request)

Use snake_case for item_name (e.g., "diamond_sword" not "diamond sword")`;

    const recipeDecisionResponse = await webLLMManager.engine.chat.completions.create({
      messages: [
        { role: 'system', content: 'You determine if a recipe is needed based on context.' },
        { role: 'user', content: recipeDecisionPrompt }
      ],
      temperature: 0.3,
      max_tokens: 100,
    });

    const recipeDecision = parseJSON(recipeDecisionResponse.choices[0]?.message?.content || '{"needs_recipe":false}');
    console.log('[RECIPE_DECISION]', recipeDecision);

    // ============================================================================
    // STEP 3: If needed, search for recipe
    // ============================================================================
    if (recipeDecision.needs_recipe && recipeDecision.item_name) {
      console.log('[STEP 3] Searching for recipe...');
      if (onStatusUpdate) onStatusUpdate('Finding recipe...');

      const result = await onToolUse({
        name: 'recipe_search',
        input: { item_name: recipeDecision.item_name }
      });
      console.log('[TOOL_RESPONSE]', result);
      if (result.success && result.recipe) {
        toolResults.recipes.push(result.recipe);
        // Show recipe immediately
        if (onRecipeResult) {
          await onRecipeResult(result.recipe);
        }
      }
    }
  }

  // ============================================================================
  // STEP 4: Generate response with tool results as context
  // ============================================================================
  console.log('[STEP 4] Generating response...');
  if (onStatusUpdate) onStatusUpdate('Generating response...');

  const responseMessages = [
    { role: 'system', content: RESPONSE_GENERATION_PROMPT },
    ...contextMessages,
    { role: 'user', content: userMessage }
  ];

  // Add tool results as context
  if (toolResults.wiki || toolResults.recipes.length > 0) {
    let toolContext = '\n\n[Tool Results Available]:\n';
    if (toolResults.wiki) {
      toolContext += `- Wiki: "${toolResults.wiki.title}" info displayed above\n`;
    }
    if (toolResults.recipes.length > 0) {
      toolContext += `- Recipes: ${toolResults.recipes.length} recipe(s) displayed below\n`;
    }
    responseMessages[responseMessages.length - 1].content += toolContext;
  }

  const responseCompletion = await webLLMManager.engine.chat.completions.create({
    messages: responseMessages,
    temperature: 0.7,
    max_tokens: 256,
  });

  const responseText = responseCompletion.choices[0]?.message?.content || "";
  console.log('[MERLIN]', responseText);

  // Simulate streaming for smooth appearance
  if (onText) {
    const words = responseText.split(' ');
    for (let i = 0; i < words.length; i++) {
      await onText(words[i] + (i < words.length - 1 ? ' ' : ''));
      await new Promise(resolve => setTimeout(resolve, 20));
    }
  }

  // ============================================================================
  // STEP 5: Generate follow-up suggestions (with wiki content)
  // ============================================================================
  console.log('[STEP 5] Generating suggestions...');
  if (onStatusUpdate) onStatusUpdate('Generating suggestions...');

  // Include wiki content and response text as context
  let suggestionContext = userMessage + '\n\n[Assistant Response]: ' + responseText;

  if (toolResults.wiki && toolResults.wiki.content) {
    suggestionContext += '\n\n[Wiki Article Content]:\n' + toolResults.wiki.content.substring(0, 1000);
  }

  const suggestionMessages = [
    { role: 'system', content: SUGGESTION_GENERATION_PROMPT + '\n\nIMPORTANT: Base suggestions on the wiki article content provided. Only suggest questions about topics mentioned in the wiki article.' },
    ...contextMessages,
    { role: 'user', content: suggestionContext }
  ];

  const suggestionsCompletion = await webLLMManager.engine.chat.completions.create({
    messages: suggestionMessages,
    temperature: 0.8,
    max_tokens: 50,
  });

  const suggestionsText = suggestionsCompletion.choices[0]?.message?.content || "{}";
  const suggestionObj = parseJSON(suggestionsText, {});
  const suggestions = suggestionObj.question ? [suggestionObj.question] : [];

  // Return complete results
  return {
    responseText,
    suggestions,
    toolResults
  };
}

/**
 * Safely parse JSON with fallback
 */
function parseJSON(text, fallback = null) {
  try {
    // Extract JSON from text if it's wrapped in markdown code blocks
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/```\s*([\s\S]*?)\s*```/);
    const cleanText = jsonMatch ? jsonMatch[1] : text;
    return JSON.parse(cleanText.trim());
  } catch (error) {
    // Special handling for suggestion arrays - try to extract questions from plain text
    if (Array.isArray(fallback)) {
      // Split by newlines and filter for question-like lines
      const lines = text.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0 && line.includes('?'));

      if (lines.length > 0) {
        console.log('[PARSE_JSON] Extracted questions from plain text:', lines);
        return lines.slice(0, 3); // Max 3 suggestions
      }
    }

    console.error('[ERROR] Failed to parse JSON:', text.substring(0, 100));
    return fallback;
  }
}
