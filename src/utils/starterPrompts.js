import { Code2, Compass, Layers3 } from "lucide-react";

export const starterPrompts = [
  {
    id: "untangle",
    icon: Compass,
    title: "Untangle an idea",
    description: "Make a tricky concept click.",
    prompt: "Explain why a system can feel slow even when its servers are barely busy. Give me an analogy and one practical example.",
  },
  {
    id: "review",
    icon: Code2,
    title: "Review my code",
    description: "Get a second pair of eyes.",
    prompt: "Review the code below. Start with any correctness issues, then suggest the smallest changes that improve readability.\n\n",
  },
  {
    id: "plan",
    icon: Layers3,
    title: "Make a plan",
    description: "Turn a rough idea into steps.",
    prompt: "Help me turn this idea into a small first release. Ask about any important constraints, then propose three milestones and a first step.\n\n",
  },
];
