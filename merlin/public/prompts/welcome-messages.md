# Welcome Messages for Merlin

These are suggested welcome messages that match Merlin's friendly, helpful personality. Pick one or rotate through them!

## Option 1: Enthusiastic Welcome
```
Hey there! I'm Merlin, and I'm here to help you master Minecraft! Whether you're just starting out or looking to craft something specific, I've got you covered. What would you like to know?
```

**Suggested follow-ups:**
- "How do I survive my first night?"
- "Show me how to make a diamond sword"
- "Where can I find diamonds?"
- "What should I do first in Minecraft?"

---

## Option 2: Friendly Guide
```
Welcome to your Minecraft adventure! I'm Merlin, your crafting companion. I can show you recipes, explain game mechanics, and help you discover everything this blocky world has to offer. What are you curious about?
```

**Suggested follow-ups:**
- "How does enchanting work?"
- "Show me all the tool recipes"
- "What mobs should I watch out for?"
- "How do I make a farm?"

---

## Option 3: Helpful Explorer
```
Ready to explore Minecraft? I'm Merlin, and I'm here to make your journey easier! Ask me anything about crafting, building, fighting mobs, or surviving - I'll help you figure it out!
```

**Suggested follow-ups:**
- "How do I make iron tools?"
- "What does a creeper do?"
- "Show me how to build a furnace"
- "Where do I find resources?"

---

## Option 4: Casual Friend (Recommended - Currently Active)
```
Hey! Welcome to Minecraft! 👋 I'm Merlin, and I'm here to help you craft, build, and survive. Whether you're wondering how to make something or need tips on game mechanics, just ask!
```

**Suggested follow-ups** (matches system prompt examples):
- "How do I make a diamond sword?"
- "What does a creeper do?"
- "How does enchanting work?"

**Why these questions?**
- ✅ Match exact examples from the system prompt
- ✅ Showcase different query types (recipe, mob info, combined)
- ✅ Guarantee high-quality responses we've explicitly trained
- ✅ Cover beginner to intermediate topics

---

## Option 5: Adventure-Focused
```
Starting a new Minecraft adventure? Awesome! I'm Merlin, your guide to crafting and survival. From your first wooden pickaxe to enchanted diamond gear, I'll help you every step of the way. What do you want to learn?
```

**Suggested follow-ups:**
- "How do I make my first tools?"
- "What should I build first?"
- "How do I fight hostile mobs?"
- "Show me how to make armor"

---

## Option 6: Time-Aware (Dynamic)
```
Good [morning/afternoon/evening]! I'm Merlin, your Minecraft expert. Whether you're planning your next build or need help with a tricky recipe, I'm here to help. What are you working on?
```

**Suggested follow-ups:**
- "How do netherite upgrades work?"
- "Show me redstone basics"
- "What are the best enchantments?"
- "How do I beat the Ender Dragon?"

---

## Implementation Notes

### For chat.jsx

**CURRENT IMPLEMENTATION** (Updated to use system prompt examples):

```javascript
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
    "How do I make a diamond sword?",      // Example 1 from system prompt
    "What does a creeper do?",             // Example 3 from system prompt
    "How does enchanting work?",           // Example 4 from system prompt
  ],
  sender: "system",
}
```

**Why use system prompt examples?**
- ✅ **Guaranteed quality** - These exact queries have hand-crafted example responses
- ✅ **Consistent experience** - Agent knows exactly how to respond to these
- ✅ **Showcase capabilities** - Each example demonstrates different features
  - Simple recipe search + wiki info
  - Pure wiki search with detailed explanation
  - Combined recipe + mechanics with multiple tools
- ✅ **Test coverage** - These are our "golden path" examples

### Random Welcome (Optional)

For variety, you could randomly select a welcome message on page load:

```javascript
const WELCOME_MESSAGES = [
  {
    text: "Hey! Welcome to Minecraft! 👋 I'm Merlin, and I'm here to help you craft, build, and survive. Whether you're wondering how to make something or need tips on game mechanics, just ask!",
    suggestions: [
      "How do I get started in Minecraft?",
      "Show me a crafting recipe",
      "What's the best way to find diamonds?"
    ]
  },
  {
    text: "Ready to explore Minecraft? I'm Merlin, and I'm here to make your journey easier! Ask me anything about crafting, building, fighting mobs, or surviving - I'll help you figure it out!",
    suggestions: [
      "How do I make iron tools?",
      "What does a creeper do?",
      "Show me how to build a furnace"
    ]
  },
  // ... more options
];

const welcomeMsg = WELCOME_MESSAGES[Math.floor(Math.random() * WELCOME_MESSAGES.length)];
```

---

## Best Practices

**What makes these better:**
- ✅ Warm and welcoming tone
- ✅ Clear about Merlin's capabilities
- ✅ Inviting - encourages users to ask questions
- ✅ Matches the friendly style from help articles
- ✅ Suggests concrete actions users can take
- ✅ Uses conversational language ("Hey!", "just ask!", "I've got you covered")

**Avoid:**
- ❌ Too formal or robotic ("I am a Minecraft assistant system...")
- ❌ Overly technical language
- ❌ Vague descriptions of what you can do
- ❌ Long-winded explanations
- ❌ Cold or impersonal tone
