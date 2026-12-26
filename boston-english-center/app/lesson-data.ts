export type DialogueLine = {
  speaker: "Customer" | "Waiter";
  text: string;
};

export type QuizQuestion = {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type VocabularyItem = {
  word: string;
  meaning: string;
  illustration: string;
};

export type LessonSlide = {
  title: string;
  eyebrow: string;
  kind:
    | "cover"
    | "objectives"
    | "warmup"
    | "discussion"
    | "dialogue"
    | "vocabulary"
    | "quiz"
    | "matching"
    | "language"
    | "phrases"
    | "conversation"
    | "roleplay"
    | "writing"
    | "reflection";
  section: string;
};

export const lessonSlides: LessonSlide[] = [
  { title: "Restaurant complaints", eyebrow: "Lesson 2 · Unit 4", kind: "cover", section: "Start here" },
  { title: "Learning objectives", eyebrow: "Today you will…", kind: "objectives", section: "Get ready" },
  { title: "Neighbour complaints", eyebrow: "Practice 1 · Warm-up", kind: "warmup", section: "Get ready" },
  { title: "Let’s talk restaurants", eyebrow: "Discussion", kind: "discussion", section: "Get ready" },
  { title: "Cold chicken pasta", eyebrow: "Listen · Read · Repeat", kind: "dialogue", section: "Listen & learn" },
  { title: "New vocabulary", eyebrow: "Word bank 1", kind: "vocabulary", section: "Listen & learn" },
  { title: "Check your understanding", eyebrow: "Practice 2 · Quick quiz", kind: "quiz", section: "Listen & learn" },
  { title: "Match the meaning", eyebrow: "Practice 2 · Vocabulary", kind: "matching", section: "Listen & learn" },
  { title: "A mix-up with an order", eyebrow: "Listen · Read · Role-play", kind: "dialogue", section: "Listen & learn" },
  { title: "Undercooked steak surprise", eyebrow: "Listening · Practice 3", kind: "quiz", section: "Listen & learn" },
  { title: "New vocabulary", eyebrow: "Word bank 2", kind: "vocabulary", section: "Listen & learn" },
  { title: "Apologies & resolutions", eyebrow: "New language", kind: "language", section: "Speak with confidence" },
  { title: "Describe the problem", eyebrow: "Practice 3 · Sentence builder", kind: "phrases", section: "Speak with confidence" },
  { title: "Sort the complaints", eyebrow: "Practice 4 · Phrase purpose", kind: "conversation", section: "Speak with confidence" },
  { title: "Your turn at the table", eyebrow: "Practice 5 · Role-play", kind: "roleplay", section: "Speak with confidence" },
  { title: "Write a complaint email", eyebrow: "Writing · 40–60 words", kind: "writing", section: "Put it together" },
  { title: "One last thought", eyebrow: "Lesson complete", kind: "reflection", section: "Put it together" },
];

export const objectives = [
  "Describe problems with products or services.",
  "Make complaints politely in shops or restaurants.",
  "Ask for help or solutions.",
  "Use customer service vocabulary.",
  "Role-play customer complaint situations.",
];

export const neighbourDialoguePairs = [
  {
    prompt: "Tenant: Hi, excuse me. Your music is very loud at night. Could you please turn it down?",
    answer: "Neighbour: Sorry! I’m having a small party tonight, but I’ll lower the music.",
  },
  {
    prompt: "Tenant: Your dog keeps barking very early in the morning. I can’t sleep well.",
    answer: "Neighbour: I’m sorry about that. I’ll try to keep the dog inside at night.",
  },
  {
    prompt: "Tenant: There is a bad smell coming from your apartment sometimes.",
    answer: "Neighbour: Oh, I didn’t realize that. I’ll check the problem.",
  },
  {
    prompt: "Tenant: Could you please stop parking in front of my garage?",
    answer: "Neighbour: I’m really sorry. I’ll park somewhere else from now on.",
  },
  {
    prompt: "Tenant: The washing machine is very loud every evening. Can you do the laundry earlier?",
    answer: "Neighbour: Of course. That is a good idea. I will try to finish before 8 p.m.",
  },
];

export const sentenceOrderExercises = [
  {
    tokens: ["This", "dish", "is", "too", "spicy"],
    scrambledTokens: ["spicy", "is", "dish", "This", "too"],
  },
  {
    tokens: ["There's", "a", "mistake", "with", "my", "order"],
    scrambledTokens: ["order", "with", "my", "There's", "mistake", "a"],
  },
  {
    tokens: ["The", "chicken", "sandwich", "is", "too", "spicy"],
    scrambledTokens: ["too", "chicken", "The", "spicy", "sandwich", "is"],
  },
  {
    tokens: ["The", "food", "is", "completely", "cold"],
    scrambledTokens: ["cold", "The", "completely", "food", "is"],
  },
  {
    tokens: ["The", "steak", "is", "overcooked"],
    scrambledTokens: ["overcooked", "The", "steak", "is"],
  },
  {
    tokens: ["The", "steak", "is", "undercooked"],
    scrambledTokens: ["steak", "undercooked", "The", "is"],
  },
  {
    tokens: ["This", "is", "the", "wrong", "order"],
    scrambledTokens: ["order", "the", "This", "wrong", "is"],
  },
];

export const phrasePurposeCategories = [
  { name: "Explaining the problem", hint: "Say what is wrong." },
  { name: "Making a request", hint: "Ask politely for help." },
  { name: "Responding to the apology", hint: "Accept or respond to sorry." },
  { name: "Making an apology", hint: "Say sorry for a problem." },
];

export const phrasePurposeItems = [
  { text: "There seems to be a mistake.", category: 0 },
  { text: "I’m afraid I can’t eat this.", category: 0 },
  { text: "Would you mind waiting?", category: 1 },
  { text: "Could you possibly bring me a cloth?", category: 1 },
  { text: "I’d like to order something else, please.", category: 1 },
  { text: "It’s not your fault.", category: 2 },
  { text: "Don’t worry about it.", category: 2 },
  { text: "I’m terribly sorry.", category: 3 },
  { text: "I do apologize.", category: 3 },
];

export const situationResponseMatches = [
  {
    situation: "I’ve been waiting for the waiter for too long",
    responses: [
      "Sorry, could you check on our order, please?",
      "Sorry, could you tell us how long our order will take?",
    ],
  },
  {
    situation: "The waiter doesn’t notice you",
    responses: [
      "Excuse me, could you help us, please?",
      "Sorry, could we have a moment?",
    ],
  },
  {
    situation: "I want to take the rest of the food home",
    responses: [
      "Could I get this to go, please?",
      "Can I have a box for the rest of the food?",
    ],
  },
  {
    situation: "I need more time to decide what to order",
    responses: [
      "Could you give us a few more minutes, please?",
      "Sorry, I’m not ready yet. Give me a bit more time, please.",
    ],
  },
  {
    situation: "I’m not sure if this sauce is included in the price",
    responses: [
      "Is the sauce included in the price?",
      "Do I need to pay extra for the sauce?",
    ],
  },
  {
    situation: "The music is too loud in the restaurant",
    responses: [
      "Excuse me, the music is a bit loud. Could you turn it down, please?",
      "Could you turn the music down, please?",
    ],
  },
  {
    situation: "My soup is cold",
    responses: [
      "Excuse me, the soup is cold, could you heat it, please?",
      "Could you please warm up my soup?",
    ],
  },
];

export const discussionPrompts = [
  "What problems can people have in restaurants?",
  "Have you ever received cold or bad food in a restaurant?",
  "What do you usually do when there is a problem with your order?",
  "Is it important for waiters to be polite? Why?",
  "How should restaurants respond to customer complaints?",
];

export const coldPastaDialogue: DialogueLine[] = [
  { speaker: "Customer", text: "Excuse me. Could I tell you something about my food?" },
  { speaker: "Waiter", text: "Of course. What’s the problem?" },
  { speaker: "Customer", text: "My chicken pasta is cold and the chicken looks a little undercooked." },
  { speaker: "Waiter", text: "I’m very sorry about that. That shouldn’t happen. Let me take it back to the kitchen." },
  { speaker: "Customer", text: "Thank you." },
  { speaker: "Waiter", text: "Would you like the same dish again or something different?" },
  { speaker: "Customer", text: "The same dish is fine, but please make sure it’s cooked well." },
  { speaker: "Waiter", text: "No problem. I’ll tell the chef. Thank you for your patience." },
  { speaker: "Customer", text: "Thanks for helping." },
  { speaker: "Waiter", text: "While you wait, can I offer you a free drink? Maybe a soft drink or some water?" },
  { speaker: "Customer", text: "A glass of water would be great. Thank you." },
  { speaker: "Waiter", text: "Of course. I’ll bring that right away." },
  { speaker: "Waiter", text: "Here is your new chicken pasta. Could you check if it’s okay now?" },
  { speaker: "Customer", text: "Yes, it’s hot and tastes good now." },
  { speaker: "Waiter", text: "Wonderful. We also removed it from your bill." },
  { speaker: "Customer", text: "Oh, thank you very much." },
  { speaker: "Waiter", text: "You’re welcome. Enjoy the rest of your meal." },
];

export const teachingVideos = [
  {
    title: "Restaurant Complaints",
    description: "Complaining at a Restaurant · Real English Conversations for Intermediate Learners",
    url: "https://www.youtube.com/watch?v=xrjELw1ZKe8",
  },
  {
    title: "Handling Complaints About Food Orders",
    description: "Wrong Food Order · English for Diners · English is Fun",
    url: "https://www.youtube.com/shorts/sHpARrjhGj4",
  },
];

export const firstVocabulary: VocabularyItem[] = [
  { word: "undercooked", meaning: "Not cooked enough.", illustration: "🥩" },
  { word: "dish", meaning: "A type of prepared food.", illustration: "🍽️" },
  { word: "kitchen", meaning: "The place where food is cooked.", illustration: "🍳" },
  { word: "chef", meaning: "The main cook in a restaurant.", illustration: "👨‍🍳" },
  { word: "patience", meaning: "The ability to wait calmly.", illustration: "⏳" },
  { word: "offer", meaning: "To give or provide something.", illustration: "🎁" },
  { word: "free drink", meaning: "A drink with no cost.", illustration: "🥤" },
  { word: "bill", meaning: "The paper showing the total cost.", illustration: "🧾" },
  { word: "remove from the bill", meaning: "Not charge money for something.", illustration: "🧾" },
  { word: "make sure", meaning: "Check carefully that something is right.", illustration: "🔍" },
];

export const firstQuiz: QuizQuestion[] = [
  {
    prompt: "What was wrong with the pasta?",
    options: ["It was too spicy.", "It was cold.", "It was expensive."],
    answer: 1,
    explanation: "The customer said the chicken pasta was cold.",
  },
  {
    prompt: "What did the waiter offer the customer?",
    options: ["A dessert.", "A free drink.", "Another table."],
    answer: 1,
    explanation: "The waiter offered a free drink while the customer waited.",
  },
  {
    prompt: "What happened at the end?",
    options: ["The customer left angry.", "The food stayed cold.", "The dish was removed from the bill."],
    answer: 2,
    explanation: "The restaurant removed the dish from the customer’s bill.",
  },
  {
    prompt: "Complete: The chicken pasta was _____.",
    options: ["cold", "warm", "too spicy"],
    answer: 0,
    explanation: "The chicken pasta was cold.",
  },
  {
    prompt: "Complete: The waiter offered a free _____.",
    options: ["dessert", "drink", "meal"],
    answer: 1,
    explanation: "The waiter offered a free drink.",
  },
  {
    prompt: "True or false: The customer asked for a different dish.",
    options: ["True", "False"],
    answer: 1,
    explanation: "The customer asked for the same dish, cooked well.",
  },
  {
    prompt: "True or false: The waiter listened politely and solved the problem.",
    options: ["True", "False"],
    answer: 0,
    explanation: "The waiter listened, replaced the meal, and removed it from the bill.",
  },
];

export const matchingVocabulary = [
  { word: "undercooked", meaning: "The main cook in a restaurant." },
  { word: "chef", meaning: "Waiting calmly." },
  { word: "patience", meaning: "Not cooked enough." },
  { word: "offer", meaning: "To give something." },
  { word: "bill", meaning: "The paper showing the total cost." },
];

export const orderDialogue: DialogueLine[] = [
  { speaker: "Customer", text: "Excuse me. I think there’s a mistake with my order." },
  { speaker: "Waiter", text: "I’m sorry about that. What seems to be the problem?" },
  { speaker: "Customer", text: "I ordered the chicken sandwich, but this looks like beef." },
  { speaker: "Waiter", text: "Let me check your order. You’re right. That is beef. I apologize." },
  { speaker: "Customer", text: "It’s okay. Can I please get the chicken sandwich instead?" },
  { speaker: "Waiter", text: "Of course. I’ll take this back and bring the correct one right away." },
  { speaker: "Customer", text: "Also, could I get some extra napkins, please?" },
  { speaker: "Waiter", text: "Sure. I’ll bring napkins with your sandwich." },
  { speaker: "Customer", text: "Is the chicken sandwich spicy?" },
  { speaker: "Waiter", text: "No, it’s not spicy. It’s made with a mild sauce." },
  { speaker: "Customer", text: "That sounds good. I’m looking forward to it." },
];

export const steakDialogue: DialogueLine[] = [
  { speaker: "Customer", text: "Excuse me, I ordered my steak medium, but it’s almost rare." },
  { speaker: "Waiter", text: "I apologize for that. Would you like me to have it cooked a bit more?" },
  { speaker: "Customer", text: "Yes, I would appreciate that. Thank you." },
  { speaker: "Waiter", text: "No problem. I’ll take it back to the kitchen right away." },
  { speaker: "Customer", text: "Thanks. While you’re at it, could you also bring me some fresh fries?" },
  { speaker: "Waiter", text: "Certainly. I’ll have everything sorted for you as quickly as possible." },
];

export const steakQuiz: QuizQuestion[] = [
  {
    prompt: "How did the customer want the steak cooked?",
    options: ["Rare.", "Medium.", "Well done."],
    answer: 1,
    explanation: "The customer ordered the steak medium.",
  },
  {
    prompt: "What was wrong with the steak?",
    options: ["It was cold.", "It was burned.", "It was almost rare."],
    answer: 2,
    explanation: "The steak was almost rare, not medium.",
  },
  {
    prompt: "What did the waiter do?",
    options: ["Ignored the customer.", "Apologized and offered help.", "Changed the table."],
    answer: 1,
    explanation: "The waiter apologized and offered to cook it a little more.",
  },
  {
    prompt: "What else did the customer ask for?",
    options: ["Salad.", "Soup.", "Fresh fries."],
    answer: 2,
    explanation: "The customer asked for some fresh fries.",
  },
  {
    prompt: "Where would the waiter take the steak?",
    options: ["To the manager.", "To the kitchen.", "To another customer."],
    answer: 1,
    explanation: "The waiter would take the steak back to the kitchen.",
  },
];

export const secondVocabulary: VocabularyItem[] = [
  { word: "medium", meaning: "Steak cooked between rare and well done.", illustration: "🥩" },
  { word: "rare", meaning: "Meat that is cooked very lightly.", illustration: "🥩" },
  { word: "apologize", meaning: "To say sorry.", illustration: "🙏" },
  { word: "appreciate", meaning: "To be thankful for something.", illustration: "💙" },
  { word: "kitchen", meaning: "The place where food is prepared.", illustration: "🍳" },
  { word: "fresh fries", meaning: "Newly cooked potato fries.", illustration: "🍟" },
  { word: "certainly", meaning: "Of course; definitely.", illustration: "✅" },
  { word: "sorted", meaning: "Fixed or arranged correctly.", illustration: "🗂️" },
  { word: "right away", meaning: "Immediately.", illustration: "⚡" },
  { word: "as quickly as possible", meaning: "Very fast; without delay.", illustration: "⏱️" },
];

export const apologyStages = [
  {
    title: "Apologizing",
    note: "The staff recognizes the problem.",
    color: "red",
    examples: ["I’m very sorry for the inconvenience.", "I apologize for the mistake.", "That shouldn’t have happened."],
  },
  {
    title: "Accepting an apology",
    note: "The customer accepts the response.",
    color: "blue",
    examples: ["That’s okay. Thank you.", "I appreciate your apology.", "Thanks for helping."],
  },
  {
    title: "Refusing an apology",
    note: "The customer is not satisfied and does not accept the apology yet.",
    color: "purple",
    examples: ["I’m still not happy with this.", "That’s not acceptable.", "I don’t think that’s enough."],
  },
];
