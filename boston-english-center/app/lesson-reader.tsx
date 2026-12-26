"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  apologyStages,
  coldPastaDialogue,
  discussionPrompts,
  firstQuiz,
  firstVocabulary,
  lessonSlides,
  matchingVocabulary,
  neighbourDialoguePairs,
  objectives,
  orderDialogue,
  phrasePurposeCategories,
  phrasePurposeItems,
  sentenceOrderExercises,
  situationResponseMatches,
  secondVocabulary,
  steakDialogue,
  steakQuiz,
  teachingVideos,
  type DialogueLine,
  type QuizQuestion,
  type VocabularyItem,
} from "./lesson-data";

type Theme = "dark" | "light";

type QuizProgress = {
  questionIndex: number;
  selected: number | null;
  checked: boolean;
  score: number;
  complete: boolean;
};

type MatchingProgress = {
  answers: (number | null)[];
  selectedCard: number | null;
  checked: boolean;
};

type VocabularyProgress = {
  active: number;
  seenWords: number[];
};

type SentenceBuilderProgress = {
  sentenceIndex: number;
  placedTokens: number[];
  checked: boolean;
  complete: boolean;
};

type CategoryProgress = {
  phraseIndex: number;
  phraseOrder: number[];
  orderRandomized: boolean;
  selectedCategory: number | null;
  checked: boolean;
  complete: boolean;
};

type ReflectionProgress = {
  text: string;
  celebrate: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(isNonNegativeInteger);
}

function isPhraseOrder(value: unknown): value is number[] {
  return (
    isNumberArray(value) &&
    value.length === phrasePurposeItems.length &&
    value.every((index) => index < phrasePurposeItems.length) &&
    new Set(value).size === phrasePurposeItems.length
  );
}

function shuffleIndices(length: number) {
  const indices = Array.from({ length }, (_, index) => index);
  for (let index = indices.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [indices[index], indices[swapIndex]] = [indices[swapIndex], indices[index]];
  }
  if (indices.length > 1 && indices.every((value, index) => value === index)) {
    [indices[0], indices[1]] = [indices[1], indices[0]];
  }
  return indices;
}

function isNullableIndexArray(value: unknown): value is (number | null)[] {
  return (
    Array.isArray(value) &&
    value.every((entry) => entry === null || isNonNegativeInteger(entry))
  );
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

function isSlideIndex(value: unknown): value is number {
  return isNonNegativeInteger(value) && value < lessonSlides.length;
}

function isCompletedExerciseArray(value: unknown): value is number[] {
  return (
    isNumberArray(value) &&
    value.every(
      (index) =>
        isSlideIndex(index) &&
        [
          "warmup",
          "quiz",
          "matching",
          "phrases",
          "conversation",
          "roleplay",
          "writing",
          "reflection",
        ].includes(lessonSlides[index].kind),
    )
  );
}

function isListeningTab(value: unknown): value is "listen" | "quiz" {
  return value === "listen" || value === "quiz";
}

function isQuizProgress(value: unknown): value is QuizProgress {
  return (
    isRecord(value) &&
    isNonNegativeInteger(value.questionIndex) &&
    (value.selected === null || isNonNegativeInteger(value.selected)) &&
    isBoolean(value.checked) &&
    isNonNegativeInteger(value.score) &&
    isBoolean(value.complete)
  );
}

function isMatchingProgress(
  value: unknown,
  promptCount: number,
  choiceCount: number,
  slotsPerPrompt: number,
): value is MatchingProgress {
  return (
    isRecord(value) &&
    isNullableIndexArray(value.answers) &&
    value.answers.length === promptCount * slotsPerPrompt &&
    value.answers.every((answer) => answer === null || answer < choiceCount) &&
    (value.selectedCard === null ||
      (isNonNegativeInteger(value.selectedCard) &&
        value.selectedCard < choiceCount)) &&
    isBoolean(value.checked)
  );
}

function isVocabularyProgress(value: unknown): value is VocabularyProgress {
  return (
    isRecord(value) &&
    isNonNegativeInteger(value.active) &&
    isNumberArray(value.seenWords)
  );
}

function isSentenceBuilderProgress(
  value: unknown,
): value is SentenceBuilderProgress {
  if (
    !isRecord(value) ||
    !isNonNegativeInteger(value.sentenceIndex) ||
    value.sentenceIndex >= sentenceOrderExercises.length ||
    !isNumberArray(value.placedTokens)
  )
    return false;
  const tokenCount =
    sentenceOrderExercises[value.sentenceIndex].scrambledTokens.length;
  return (
    value.placedTokens.length <= tokenCount &&
    value.placedTokens.every((index) => index < tokenCount) &&
    new Set(value.placedTokens).size === value.placedTokens.length &&
    isBoolean(value.checked) &&
    isBoolean(value.complete)
  );
}

function isCategoryProgress(value: unknown): value is CategoryProgress {
  return (
    isRecord(value) &&
    isNonNegativeInteger(value.phraseIndex) &&
    value.phraseIndex < phrasePurposeItems.length &&
    isPhraseOrder(value.phraseOrder) &&
    isBoolean(value.orderRandomized) &&
    (value.selectedCategory === null ||
      (isNonNegativeInteger(value.selectedCategory) &&
        value.selectedCategory < phrasePurposeCategories.length)) &&
    isBoolean(value.checked) &&
    isBoolean(value.complete)
  );
}

function isReflectionProgress(value: unknown): value is ReflectionProgress {
  return isRecord(value) && isString(value.text) && isBoolean(value.celebrate);
}

function useSavedState<T>(
  key: string,
  initialValue: T,
  validate: (value: unknown) => value is T,
) {
  const storageKey = `bec-restaurant-complaints:v2:${key}`;
  const [value, setValue] = useState(initialValue);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        if (validate(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setValue(parsed);
        } else {
          localStorage.removeItem(storageKey);
        }
      }
    } catch (error) {
      console.error(`Could not restore lesson progress for "${key}".`, error);
    } finally {
      setReady(true);
    }
  }, [key, storageKey, validate]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch (error) {
      console.error(`Could not save lesson progress for "${key}".`, error);
    }
  }, [key, ready, storageKey, value]);

  return [value, setValue, ready] as const;
}

type IconName =
  | "check"
  | "chevron"
  | "close"
  | "headphones"
  | "menu"
  | "moon"
  | "play"
  | "speaker"
  | "stop"
  | "sun";

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  const common = {
    className,
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.8,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
  };

  const paths: Record<IconName, ReactNode> = {
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
    headphones: (
      <>
        <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
        <path d="M5 14h2v6H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2ZM19 14h-2v6h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2ZM17 20a5 5 0 0 1-5 2" />
      </>
    ),
    menu: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </>
    ),
    moon: <path d="M20.5 14.2A8 8 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />,
    play: <path d="m8 5 12 7-12 7z" />,
    speaker: (
      <>
        <path d="M11 5 6 9H3v6h3l5 4z" />
        <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
      </>
    ),
    stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
      </>
    ),
  };

  return <svg {...common}>{paths[name]}</svg>;
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-6">
      <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {title}
      </h2>
      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  variant = "primary",
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: "primary" | "secondary" | "quiet";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const style =
    variant === "primary"
      ? "bg-blue text-white shadow-sm hover:bg-blue-dark"
      : variant === "secondary"
        ? "border border-line bg-white text-ink hover:border-blue/35 hover:bg-soft"
        : "text-muted hover:bg-soft hover:text-ink";

  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${style}`}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}

function ListenButton({
  speaking,
  onListen,
  onStop,
  label = "Listen",
}: {
  speaking: boolean;
  onListen: () => void;
  onStop: () => void;
  label?: string;
}) {
  return (
    <button
      aria-label={speaking ? "Stop audio" : label}
      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-blue transition hover:border-blue/35 hover:bg-soft"
      onClick={speaking ? onStop : onListen}
      type="button"
    >
      <Icon className="h-4 w-4" name={speaking ? "stop" : "speaker"} />
      {speaking ? "Stop" : label}
    </button>
  );
}

function Dialogue({
  lines,
  speak,
}: {
  lines: DialogueLine[];
  speak: (text: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const conversationVariants: Variants = {
    hidden: {},
    visible: { transition: { delayChildren: 0.04, staggerChildren: 0.075 } },
  };
  const messageVariants: Variants = {
    hidden: { opacity: 0, y: 10, scale: 0.985 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.22, ease: "easeOut" },
    },
  };

  return (
    <motion.div
      animate="visible"
      className="space-y-3"
      initial={reduceMotion ? false : "hidden"}
      variants={conversationVariants}
    >
      {lines.map((line, index) => (
        <motion.div
          className={`flex ${line.speaker === "Customer" ? "justify-start" : "justify-end"}`}
          key={`${line.speaker}-${index}`}
          variants={messageVariants}
        >
          <button
            className={`group max-w-[92%] rounded-2xl px-4 py-3 text-left shadow-sm transition hover:-translate-y-0.5 sm:max-w-[82%] ${
              line.speaker === "Customer"
                ? "rounded-bl-md bg-white text-ink"
                : "rounded-br-md bg-blue text-white"
            }`}
            onClick={() => speak(`${line.speaker}: ${line.text}`)}
            title="Click to hear this line"
            type="button"
          >
            <span
              className={`mb-1 block text-[11px] font-bold uppercase tracking-[0.12em] ${line.speaker === "Customer" ? "text-muted" : "text-white/70"}`}
            >
              {line.speaker}
            </span>
            <span className="text-sm leading-6 sm:text-base">{line.text}</span>
          </button>
        </motion.div>
      ))}
    </motion.div>
  );
}

function CoverSlide({ onStart }: { onStart: () => void }) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-12">
      <div className="order-2 lg:order-1">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue/15 bg-blue-wash px-3 py-1.5 text-xs font-bold uppercase tracking-[0.13em] text-blue">
          <span className="h-2 w-2 rounded-full bg-cyan" />
          A2 Advanced · Unit 4
        </div>
        <h1 className="max-w-xl text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
          Restaurant
          <br />
          <span className="text-blue">complaints.</span>
        </h1>
        <p className="mt-5 max-w-lg text-base leading-7 text-muted sm:text-lg">
          Speak up with confidence, find the right words, and turn a tricky meal
          into a better conversation.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <ActionButton onClick={onStart}>
            Start the lesson <Icon name="chevron" />
          </ActionButton>
          <span className="text-sm text-muted">
            17 short, interactive slides
          </span>
        </div>
      </div>
      <div className="order-1 flex min-h-[245px] items-center justify-center rounded-[2rem] bg-blue-wash p-6 sm:min-h-[330px] lg:order-2">
        <div className="relative flex h-52 w-52 items-center justify-center rounded-full border-[18px] border-white bg-surface-alt shadow-[0_24px_60px_-30px_rgba(28,67,51,.45)] sm:h-64 sm:w-64">
          <div className="absolute inset-5 rounded-full border border-dashed border-[#c3cec3]" />
          <div
            className="relative flex h-28 w-28 items-center justify-center rounded-full bg-[#f0d9a9] text-5xl shadow-inner sm:h-36 sm:w-36 sm:text-6xl"
            aria-hidden="true"
          >
            🍝
          </div>
          <span className="absolute -right-2 top-7 rounded-full bg-white px-3 py-2 text-xs font-bold text-blue shadow-md sm:-right-8">
            Is it cooked?
          </span>
          <span className="absolute -bottom-3 -left-5 rounded-full bg-blue px-3 py-2 text-xs font-bold text-white shadow-md sm:-left-9">
            Let me help.
          </span>
        </div>
      </div>
      <div className="order-3 flex flex-wrap gap-2 lg:col-span-2">
        {["Listen", "Learn useful phrases", "Practice a polite complaint"].map(
          (item, index) => (
            <span
              className="rounded-full border border-line bg-white px-3 py-2 text-xs font-medium text-muted sm:text-sm"
              key={item}
            >
              <span className="mr-2 font-bold text-cyan">0{index + 1}</span>
              {item}
            </span>
          ),
        )}
      </div>
    </div>
  );
}

function ObjectivesSlide({ onStart }: { onStart: () => void }) {
  return (
    <>
      <SectionHeading
        title="By the end of this lesson, you can…"
        description="A few practical skills for handling a problem politely and clearly."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {objectives.map((objective, index) => (
          <div
            className="flex min-h-20 items-start gap-4 rounded-2xl border border-line bg-white p-4"
            key={objective}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-wash text-sm font-bold text-blue">
              {String(index + 1).padStart(2, "0")}
            </span>
            <p className="pt-1 text-sm font-medium leading-6 text-ink">
              {objective}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <ActionButton onClick={onStart}>
          Let’s begin <Icon name="chevron" />
        </ActionButton>
      </div>
    </>
  );
}

function DraggableCard({
  id,
  children,
  selected,
  onSelect,
}: {
  id: UniqueIdentifier;
  children: ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  const { attributes, isDragging, listeners, setNodeRef } = useDraggable({
    id,
  });

  return (
    <button
      {...attributes}
      {...listeners}
      aria-pressed={selected}
      className={`flex min-h-14 w-full touch-none items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${
        selected
          ? "border-blue bg-blue-wash text-ink ring-2 ring-blue/20"
          : "border-line bg-surface text-ink hover:border-blue/50"
      } ${isDragging ? "pointer-events-none opacity-0 shadow-none ring-0" : ""}`}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      ref={setNodeRef}
      type="button"
    >
      <span aria-hidden="true" className="shrink-0 text-muted">
        ⠿
      </span>
      {children}
    </button>
  );
}

function DropArea({
  id,
  label,
  className,
  children,
  onClick,
  onKeyDown,
}: {
  id: UniqueIdentifier;
  label: string;
  className: string;
  children: ReactNode;
  onClick?: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id });

  return (
    <div
      aria-label={label}
      className={className}
      data-over={isOver}
      onClick={onClick}
      onKeyDown={onKeyDown}
      ref={setNodeRef}
      role="group"
      tabIndex={onKeyDown ? 0 : undefined}
    >
      {children}
    </div>
  );
}

function readDragIndex(id: UniqueIdentifier, prefix: string, length: number) {
  const value = String(id);
  if (!value.startsWith(prefix)) return null;
  const index = Number(value.slice(prefix.length));
  return Number.isInteger(index) && index >= 0 && index < length ? index : null;
}

function MatchingCardActivity({
  title,
  description,
  prompts,
  choices,
  correctAnswers,
  storageKey,
  checkLabel,
  onComplete,
  slotsPerPrompt = 1,
}: {
  title: string;
  description: string;
  prompts: string[];
  choices: string[];
  correctAnswers: number[][];
  storageKey: string;
  checkLabel: string;
  onComplete: () => void;
  slotsPerPrompt?: number;
}) {
  const validateProgress = useCallback(
    (value: unknown): value is MatchingProgress =>
      isMatchingProgress(value, prompts.length, choices.length, slotsPerPrompt),
    [choices.length, prompts.length, slotsPerPrompt],
  );
  const [progress, setProgress] = useSavedState<MatchingProgress>(
    storageKey,
    {
      answers: Array.from(
        { length: prompts.length * slotsPerPrompt },
        () => null,
      ),
      selectedCard: null,
      checked: false,
    },
    validateProgress,
  );
  const [activeChoice, setActiveChoice] = useState<number | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );
  const responseCount = prompts.length * slotsPerPrompt;
  const score = progress.answers.filter(
    (answer, index) =>
      answer !== null &&
      correctAnswers[Math.floor(index / slotsPerPrompt)].includes(answer),
  ).length;
  const assigned = new Set(
    progress.answers.filter((answer): answer is number => answer !== null),
  );
  const availableChoices = choices
    .map((_, index) => choices.length - index - 1)
    .filter((choiceIndex) => !assigned.has(choiceIndex));

  const assignCard = (
    promptIndex: number,
    slotIndex: number,
    cardIndex: number,
  ) => {
    setProgress((current) => {
      const nextAnswers = [...current.answers];
      const targetIndex = promptIndex * slotsPerPrompt + slotIndex;
      const previousIndex = nextAnswers.indexOf(cardIndex);
      if (previousIndex !== -1)
        nextAnswers[previousIndex] = nextAnswers[targetIndex];
      nextAnswers[targetIndex] = cardIndex;
      return { answers: nextAnswers, selectedCard: null, checked: false };
    });
  };

  const returnCard = (cardIndex: number) => {
    setProgress((current) => {
      const answerIndex = current.answers.indexOf(cardIndex);
      if (answerIndex === -1) return { ...current, selectedCard: null };
      return {
        ...current,
        answers: current.answers.map((answer, index) =>
          index === answerIndex ? null : answer,
        ),
        selectedCard: null,
        checked: false,
      };
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const cardIndex = readDragIndex(event.active.id, "choice-", choices.length);
    if (cardIndex !== null && event.over !== null) {
      if (String(event.over.id) === "choice-bank") {
        returnCard(cardIndex);
      } else {
        const answerIndex = readDragIndex(
          event.over.id,
          "prompt-",
          responseCount,
        );
        if (answerIndex !== null) {
          assignCard(
            Math.floor(answerIndex / slotsPerPrompt),
            answerIndex % slotsPerPrompt,
            cardIndex,
          );
        }
      }
    }
    setActiveChoice(null);
  };

  return (
    <>
      <SectionHeading title={title} description={description} />
      <p className="mb-4 text-xs font-medium text-muted">
        Drag a card to its match, or tap a card and then its matching space.
      </p>
      <DndContext
        collisionDetection={closestCenter}
        onDragCancel={() => setActiveChoice(null)}
        onDragEnd={handleDragEnd}
        onDragStart={(event) =>
          setActiveChoice(
            readDragIndex(event.active.id, "choice-", choices.length),
          )
        }
        sensors={sensors}
      >
        <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
          <DropArea
            className="drop-zone space-y-2 rounded-2xl border border-dashed border-line bg-surface-alt/50 p-3"
            id="choice-bank"
            label="Answer cards. Drop a placed card here to return it."
            onClick={() => {
              if (progress.selectedCard !== null)
                returnCard(progress.selectedCard);
            }}
            onKeyDown={(event) => {
              if (
                (event.key === "Enter" || event.key === " ") &&
                progress.selectedCard !== null
              ) {
                event.preventDefault();
                returnCard(progress.selectedCard);
              }
            }}
          >
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
              Answer cards
            </h3>
            {availableChoices.length > 0 ? (
              availableChoices.map((choiceIndex) => (
                <DraggableCard
                  id={`choice-${choiceIndex}`}
                  key={choiceIndex}
                  onSelect={() =>
                    setProgress((current) => ({
                      ...current,
                      selectedCard:
                        current.selectedCard === choiceIndex
                          ? null
                          : choiceIndex,
                    }))
                  }
                  selected={progress.selectedCard === choiceIndex}
                >
                  {choices[choiceIndex]}
                </DraggableCard>
              ))
            ) : (
              <p className="rounded-xl bg-surface px-3 py-2 text-xs text-muted">
                All cards are placed. Drag one here to return it.
              </p>
            )}
          </DropArea>
          <div aria-label="Matching prompts" className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
              Find each match
            </h3>
            {prompts.map((prompt, promptIndex) => (
              <div
                className="rounded-2xl border border-line bg-surface-alt p-3"
                key={prompt}
              >
                <p className="mb-2 text-sm font-semibold text-ink">{prompt}</p>
                <div
                  className={
                    slotsPerPrompt > 1
                      ? "grid gap-2 sm:grid-cols-2"
                      : "space-y-2"
                  }
                >
                  {Array.from({ length: slotsPerPrompt }, (_, slotIndex) => {
                    const answerIndex =
                      promptIndex * slotsPerPrompt + slotIndex;
                    const answer = progress.answers[answerIndex];
                    const correct =
                      progress.checked &&
                      answer !== null &&
                      correctAnswers[promptIndex].includes(answer);
                    const incorrect =
                      progress.checked &&
                      answer !== null &&
                      !correctAnswers[promptIndex].includes(answer);
                    const dropLabel =
                      slotsPerPrompt === 1
                        ? `Drop a match for: ${prompt}`
                        : `Drop response ${slotIndex + 1} of ${slotsPerPrompt} for: ${prompt}`;

                    return (
                      <div key={slotIndex}>
                        <DropArea
                          className={`drop-zone min-h-16 rounded-xl border border-dashed border-line p-2 ${
                            correct
                              ? "bg-success-wash"
                              : incorrect
                                ? "bg-danger-wash"
                                : "bg-surface"
                          }`}
                          id={`prompt-${answerIndex}`}
                          label={dropLabel}
                          onClick={() => {
                            if (progress.selectedCard !== null) {
                              assignCard(
                                promptIndex,
                                slotIndex,
                                progress.selectedCard,
                              );
                            }
                          }}
                          onKeyDown={(event) => {
                            if (
                              (event.key === "Enter" || event.key === " ") &&
                              progress.selectedCard !== null
                            ) {
                              event.preventDefault();
                              assignCard(
                                promptIndex,
                                slotIndex,
                                progress.selectedCard,
                              );
                            }
                          }}
                        >
                          {answer === null ? (
                            <p className="px-2 py-3 text-sm text-muted">
                              {slotsPerPrompt === 1
                                ? "Drop or tap a card here"
                                : `Place response ${slotIndex + 1} here`}
                            </p>
                          ) : (
                            <DraggableCard
                              id={`choice-${answer}`}
                              onSelect={() => {
                                if (
                                  progress.selectedCard !== null &&
                                  progress.selectedCard !== answer
                                ) {
                                  assignCard(
                                    promptIndex,
                                    slotIndex,
                                    progress.selectedCard,
                                  );
                                } else {
                                  setProgress((current) => ({
                                    ...current,
                                    selectedCard:
                                      current.selectedCard === answer
                                        ? null
                                        : answer,
                                  }));
                                }
                              }}
                              selected={progress.selectedCard === answer}
                            >
                              {choices[answer]}
                            </DraggableCard>
                          )}
                        </DropArea>
                        {answer !== null && (
                          <div className="mt-1 flex items-center justify-between gap-2">
                            {progress.checked && (
                              <span
                                className={`text-xs font-semibold ${correct ? "text-success" : "text-danger"}`}
                              >
                                {correct
                                  ? "A good match"
                                  : `Good responses: ${correctAnswers[promptIndex].map((index) => choices[index]).join(" / ")}`}
                              </span>
                            )}
                            <button
                              aria-label={`Remove response ${slotIndex + 1} for: ${prompt}`}
                              className="ml-auto rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-soft hover:text-ink"
                              onClick={(event) => {
                                event.stopPropagation();
                                returnCard(answer);
                              }}
                              type="button"
                            >
                              Return card
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <DragOverlay dropAnimation={null}>
          {activeChoice === null ? null : (
            <div
              aria-hidden="true"
              className="rounded-2xl border border-blue bg-blue-wash px-4 py-3 text-sm font-semibold text-ink shadow-none ring-0 drop-shadow-none"
              style={{ boxShadow: "none", filter: "none" }}
            >
              {choices[activeChoice]}
            </div>
          )}
        </DragOverlay>
      </DndContext>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <ActionButton
          disabled={progress.answers.some((answer) => answer === null)}
          onClick={() => {
            setProgress((current) => ({ ...current, checked: true }));
            onComplete();
          }}
        >
          {checkLabel}
        </ActionButton>
        <ActionButton
          onClick={() =>
            setProgress({
              answers: Array.from({ length: responseCount }, () => null),
              selectedCard: null,
              checked: false,
            })
          }
          variant="quiet"
        >
          Try again
        </ActionButton>
        {progress.checked && (
          <span
            aria-live="polite"
            className={`text-sm font-semibold ${score === responseCount ? "text-success" : "text-danger"}`}
          >
            You matched {score} of {responseCount}{" "}
            {slotsPerPrompt === 1 ? "matches" : "responses"}.
          </span>
        )}
      </div>
    </>
  );
}

function WarmupSlide({ onComplete }: { onComplete: () => void }) {
  const responseCards = neighbourDialoguePairs.map((item) => item.answer);
  return (
    <MatchingCardActivity
      checkLabel="Check the conversation"
      choices={responseCards}
      correctAnswers={neighbourDialoguePairs.map((_, index) => [index])}
      description="Match each tenant’s line with the neighbour’s reply to rebuild their conversation."
      onComplete={onComplete}
      prompts={neighbourDialoguePairs.map((item) => item.prompt)}
      storageKey="neighbour-dialogue-matching-v3"
      title="Complete the neighbour conversation."
    />
  );
}

function DiscussionSlide() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <SectionHeading
        title="Let’s talk restaurants."
        description="Think, then share your idea with a partner or write a quick note."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {discussionPrompts.map((prompt, index) => (
          <motion.article
            animate={{ opacity: 1, y: 0 }}
            className="flex min-h-36 flex-col rounded-2xl border border-line bg-blue-wash p-5 sm:p-6"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            key={prompt}
            transition={{
              delay: reduceMotion ? 0 : index * 0.045,
              duration: reduceMotion ? 0 : 0.24,
            }}
          >
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-blue">
              Question {String(index + 1).padStart(2, "0")}
            </span>
            <p className="mt-3 text-lg font-semibold leading-7 text-ink sm:text-xl">
              {prompt}
            </p>
          </motion.article>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted">
        There’s no written answer to submit—use the questions to start a
        conversation.
      </p>
    </>
  );
}

function DialogueSlide({
  lines,
  speaking,
  onListen,
  onStop,
  speak,
  heading,
  note,
  video,
}: {
  lines: DialogueLine[];
  speaking: boolean;
  onListen: () => void;
  onStop: () => void;
  speak: (text: string) => void;
  heading: string;
  note: string;
  video: (typeof teachingVideos)[number];
}) {
  return (
    <>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading title={heading} description={note} />
        <ListenButton
          label="Play the dialogue"
          onListen={onListen}
          onStop={onStop}
          speaking={speaking}
        />
      </div>
      <a
        aria-label={`Watch ${video.title} on YouTube (opens in a new tab)`}
        className="mb-5 flex items-center gap-4 rounded-2xl border border-line bg-surface-alt p-4 transition hover:border-blue/50"
        href={video.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue text-white">
          <Icon className="h-5 w-5" name="play" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold uppercase tracking-wide text-blue">
            Teaching video from the PDF
          </span>
          <span className="mt-1 block text-sm font-semibold text-ink">
            {video.title}
          </span>
          <span className="mt-1 block text-xs leading-5 text-muted">
            {video.description}
          </span>
        </span>
        <span className="shrink-0 text-xs font-semibold text-blue">
          Watch on YouTube <span aria-hidden="true">↗</span>
        </span>
      </a>
      <div className="rounded-3xl bg-surface-alt p-4 sm:p-6">
        <Dialogue lines={lines} speak={speak} />
      </div>
      <p className="mt-4 text-xs leading-5 text-muted">
        Tip: click any speech bubble to hear just that line. Listen first, then
        read it aloud with a partner.
      </p>
    </>
  );
}

function VocabularySlide({
  words,
  speak,
}: {
  words: VocabularyItem[];
  speak: (text: string) => void;
}) {
  const [progress, setProgress] = useSavedState<VocabularyProgress>(
    `vocabulary-${words[0].word}`,
    { active: 0, seenWords: [0] },
    isVocabularyProgress,
  );
  const active = progress.active % words.length;
  const item = words[active];

  const move = (direction: number) => {
    const nextWord = (active + direction + words.length) % words.length;
    setProgress((current) => ({
      active: nextWord,
      seenWords: Array.from(new Set([...current.seenWords, nextWord])),
    }));
  };

  return (
    <>
      <SectionHeading
        title="Build your restaurant vocabulary."
        description="Learn each useful word with a clear meaning and visual cue."
      />
      <div className="mx-auto max-w-2xl">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.13em] text-muted">
          <span>
            Word {active + 1} of {words.length}
          </span>
          <span>
            Word {progress.seenWords.length} of {words.length} explored
          </span>
        </div>
        <div className="vocabulary-illustration relative flex min-h-72 flex-col items-center justify-center overflow-hidden rounded-[2rem] border border-line px-6 py-9 text-center shadow-sm sm:min-h-80">
          <svg
            aria-hidden="true"
            className="absolute -bottom-10 -right-5 h-60 w-60 opacity-35 sm:h-72 sm:w-72"
            viewBox="0 0 240 240"
          >
            <circle
              cx="145"
              cy="120"
              r="100"
              fill="var(--blue)"
              fillOpacity=".22"
            />
            <circle
              cx="145"
              cy="120"
              r="74"
              fill="none"
              stroke="var(--cyan)"
              strokeOpacity=".55"
              strokeWidth="2"
            />
            <text
              dominantBaseline="middle"
              fontSize="104"
              textAnchor="middle"
              x="145"
              y="125"
            >
              {item.illustration}
            </text>
          </svg>
          <div className="relative z-10 max-w-lg rounded-2xl border border-line bg-surface/85 px-6 py-5 shadow-sm backdrop-blur-sm">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue">
              Useful word
            </span>
            <h3 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {item.word}
            </h3>
            <p className="mt-3 text-base leading-7 text-muted sm:text-lg">
              {item.meaning}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <ActionButton onClick={() => speak(item.word)} variant="secondary">
              <Icon name="speaker" /> Hear the word
            </ActionButton>
          </div>
          <div className="flex gap-2">
            <ActionButton onClick={() => move(-1)} variant="secondary">
              Back
            </ActionButton>
            <ActionButton onClick={() => move(1)}>
              Next word <Icon name="chevron" />
            </ActionButton>
          </div>
        </div>
      </div>
    </>
  );
}

function QuizActivity({
  questions,
  speak,
  storageKey,
  onComplete,
}: {
  questions: QuizQuestion[];
  speak: (text: string) => void;
  storageKey: string;
  onComplete: () => void;
}) {
  const [progress, setProgress] = useSavedState<QuizProgress>(
    storageKey,
    {
      questionIndex: 0,
      selected: null,
      checked: false,
      score: 0,
      complete: false,
    },
    isQuizProgress,
  );
  const questionIndex = Math.min(progress.questionIndex, questions.length - 1);
  const { selected, checked, score, complete } = progress;
  const question = questions[questionIndex];
  const correct = selected === question.answer;

  const check = () => {
    if (selected === null) return;
    setProgress((current) => ({
      ...current,
      checked: true,
      score: current.score + (selected === question.answer ? 1 : 0),
    }));
  };

  const advance = () => {
    if (questionIndex === questions.length - 1) {
      setProgress((current) => ({ ...current, complete: true }));
      onComplete();
      return;
    }
    setProgress((current) => ({
      ...current,
      questionIndex: questionIndex + 1,
      selected: null,
      checked: false,
    }));
  };

  const restart = () => {
    setProgress({
      questionIndex: 0,
      selected: null,
      checked: false,
      score: 0,
      complete: false,
    });
  };

  if (complete) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-white p-7 text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-wash text-blue">
          <Icon className="h-7 w-7" name="check" />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.15em] text-blue">
          Practice complete
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink">
          You scored {score} of {questions.length}.
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Review the answers, then try again to improve your score.
        </p>
        <div className="mt-6">
          <ActionButton onClick={restart}>Try again</ActionButton>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-ink">
          Question {questionIndex + 1}{" "}
          <span className="text-muted">of {questions.length}</span>
        </span>
        <button
          className="rounded-lg p-2 text-muted hover:bg-soft hover:text-blue"
          onClick={() => speak(question.prompt)}
          type="button"
          aria-label="Listen to the question"
        >
          <Icon name="speaker" />
        </button>
      </div>
      <div
        className="mb-5 h-2 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-valuenow={questionIndex + 1}
        aria-valuemin={1}
        aria-valuemax={questions.length}
      >
        <div
          className="h-full rounded-full bg-cyan transition-all duration-300"
          style={{
            width: `${((questionIndex + 1) / questions.length) * 100}%`,
          }}
        />
      </div>
      <h2 className="mb-5 text-xl font-bold leading-8 text-ink sm:text-2xl">
        {question.prompt}
      </h2>
      <div className="space-y-3">
        {question.options.map((option, index) => {
          const isAnswer = checked && index === question.answer;
          const isWrong = checked && selected === index && !correct;
          return (
            <button
              aria-pressed={selected === index}
              className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
                isAnswer
                  ? "border-success bg-success-wash text-success"
                  : isWrong
                    ? "border-danger bg-danger-wash text-danger"
                    : selected === index
                      ? "border-blue bg-white text-ink ring-2 ring-blue/10"
                      : "border-line bg-white text-ink hover:border-blue/30"
              }`}
              disabled={checked}
              key={option}
              onClick={() =>
                setProgress((current) => ({ ...current, selected: index }))
              }
              type="button"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/[0.04] text-xs font-bold">
                {String.fromCharCode(65 + index)}
              </span>
              {option}
              {isAnswer && <Icon className="ml-auto h-5 w-5" name="check" />}
            </button>
          );
        })}
      </div>
      {checked && (
        <p
          aria-live="polite"
          className={`mt-4 rounded-xl px-4 py-3 text-sm leading-6 ${correct ? "bg-success-wash text-success" : "bg-danger-wash text-danger"}`}
        >
          {question.explanation}
        </p>
      )}
      <div className="mt-5">
        {checked ? (
          <ActionButton onClick={advance}>
            {questionIndex === questions.length - 1
              ? "See my score"
              : "Next question"}{" "}
            <Icon name="chevron" />
          </ActionButton>
        ) : (
          <ActionButton disabled={selected === null} onClick={check}>
            Check answer
          </ActionButton>
        )}
      </div>
    </div>
  );
}

function MatchingSlide({ onComplete }: { onComplete: () => void }) {
  return (
    <MatchingCardActivity
      checkLabel="Check matches"
      choices={matchingVocabulary.map((item) => item.meaning)}
      correctAnswers={[[2], [0], [1], [3], [4]]}
      description="Drag each definition to its word, or tap the two cards to match them."
      onComplete={onComplete}
      prompts={matchingVocabulary.map((item) => item.word)}
      storageKey="vocabulary-matching"
      title="Match the words with their definitions."
    />
  );
}

function LanguageSlide({ speak }: { speak: (text: string) => void }) {
  const [active, setActive] = useSavedState(
    "apology-stage",
    0,
    isNonNegativeInteger,
  );
  const activeStage = active % apologyStages.length;
  return (
    <>
      <SectionHeading
        title="A helpful apology can change the whole conversation."
        description="Notice how the response changes as the customer feels heard—or still needs help."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {apologyStages.map((stage, index) => (
          <button
            aria-pressed={activeStage === index}
            className={`flex h-full flex-col rounded-3xl border p-5 text-left transition sm:p-6 ${
              activeStage === index
                ? "border-blue/30 bg-surface shadow-md ring-2 ring-blue/10"
                : "border-line bg-surface hover:-translate-y-1 hover:shadow-sm"
            }`}
            key={stage.title}
            onClick={() => setActive(index)}
            type="button"
          >
            <span
              className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold ${
                stage.color === "red"
                  ? "bg-danger-wash text-danger"
                  : stage.color === "blue"
                    ? "bg-blue-wash text-blue"
                    : "bg-purple-wash text-purple"
              }`}
            >
              0{index + 1}
            </span>
            <span className="text-lg font-bold text-ink">{stage.title}</span>
            <span className="mt-1 text-sm leading-6 text-muted">
              {stage.note}
            </span>
            <span className="mt-5 space-y-2">
              {stage.examples.map((example) => (
                <span
                  className="flex items-start justify-between gap-3 border-t border-line py-3 text-sm leading-5 text-ink"
                  key={example}
                >
                  “{example}”
                  <span
                    aria-label={`Listen to ${example}`}
                    className="shrink-0 rounded-lg p-1 text-muted hover:bg-soft hover:text-blue"
                    onClick={(event) => {
                      event.stopPropagation();
                      speak(example);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        speak(example);
                      }
                    }}
                  >
                    <Icon className="h-4 w-4" name="speaker" />
                  </span>
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-4 text-sm text-muted">
        Selected:{" "}
        <span className="font-semibold text-ink">
          {apologyStages[activeStage].title}
        </span>
      </p>
    </>
  );
}

function PhrasesSlide({
  speak,
  onComplete,
}: {
  speak: (text: string) => void;
  onComplete: () => void;
}) {
  const initialProgress: SentenceBuilderProgress = {
    sentenceIndex: 0,
    placedTokens: [],
    checked: false,
    complete: false,
  };
  const [progress, setProgress] = useSavedState<SentenceBuilderProgress>(
    "sentence-builder-v3",
    initialProgress,
    isSentenceBuilderProgress,
  );
  const exercise = sentenceOrderExercises[progress.sentenceIndex];
  const sentence = exercise.tokens.join(" ").replace(/\s+([,.!?])/g, "$1");
  const correct =
    progress.placedTokens.length === exercise.tokens.length &&
    progress.placedTokens.every(
      (tokenIndex, index) =>
        exercise.scrambledTokens[tokenIndex] === exercise.tokens[index],
    );

  const resetSentence = () =>
    setProgress((current) => ({
      ...current,
      placedTokens: [],
      checked: false,
    }));
  const advance = () => {
    if (progress.sentenceIndex === sentenceOrderExercises.length - 1) {
      setProgress((current) => ({ ...current, complete: true }));
      onComplete();
      return;
    }
    setProgress((current) => ({
      ...current,
      sentenceIndex: current.sentenceIndex + 1,
      placedTokens: [],
      checked: false,
    }));
  };

  if (progress.complete) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-surface p-7 text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-wash text-blue">
          <Icon className="h-7 w-7" name="check" />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.15em] text-blue">
          Sentence practice complete
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink">
          You can describe the problem clearly.
        </h2>
        <div className="mt-6">
          <ActionButton onClick={() => setProgress(initialProgress)}>
            Practise again
          </ActionButton>
        </div>
      </div>
    );
  }

  return (
    <>
      <SectionHeading
        title="Put the words in the right order."
        description="Build a clear restaurant complaint. Tap each word in order; tap a placed word to take it back."
      />
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-ink">
            Sentence {progress.sentenceIndex + 1}{" "}
            <span className="text-muted">
              of {sentenceOrderExercises.length}
            </span>
          </span>
        </div>
        <div
          aria-valuemax={sentenceOrderExercises.length}
          aria-valuemin={1}
          aria-valuenow={progress.sentenceIndex + 1}
          className="mb-5 h-2 overflow-hidden rounded-full bg-line"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-blue transition-all duration-300"
            style={{
              width: `${((progress.sentenceIndex + 1) / sentenceOrderExercises.length) * 100}%`,
            }}
          />
        </div>
        <div className="rounded-3xl border border-line bg-surface p-4 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-blue">
            Your sentence
          </p>
          <div
            aria-label="Your sentence so far"
            aria-live="polite"
            className="mt-3 flex min-h-16 flex-wrap items-center gap-2 rounded-2xl border border-dashed border-line bg-surface-alt p-3"
          >
            {progress.placedTokens.map((tokenIndex, position) => (
              <button
                aria-label={`Remove word ${exercise.scrambledTokens[tokenIndex]}`}
                className="rounded-xl border border-blue/30 bg-blue-wash px-3 py-2 text-sm font-semibold text-ink hover:border-blue"
                disabled={progress.checked}
                key={`${tokenIndex}-${position}`}
                onClick={() =>
                  setProgress((current) => ({
                    ...current,
                    placedTokens: current.placedTokens.filter(
                      (_, index) => index !== position,
                    ),
                    checked: false,
                  }))
                }
                type="button"
              >
                {exercise.scrambledTokens[tokenIndex]}
              </button>
            ))}
            {exercise.tokens
              .slice(progress.placedTokens.length)
              .map((_, index) => (
                <span
                  aria-hidden="true"
                  className="h-9 min-w-12 rounded-xl border border-dashed border-line/80"
                  key={index}
                />
              ))}
          </div>
          <p className="mb-3 mt-5 text-xs font-bold uppercase tracking-[0.12em] text-muted">
            Word tiles
          </p>
          <div className="flex flex-wrap gap-2">
            {exercise.scrambledTokens.map((token, index) => {
              const placed = progress.placedTokens.includes(index);
              return (
                <button
                  aria-label={`Add word ${token}`}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    placed
                      ? "border-line bg-surface-alt text-muted/50"
                      : "border-line bg-surface-alt text-ink hover:border-blue/50 hover:bg-blue-wash"
                  }`}
                  disabled={placed || progress.checked}
                  key={`${token}-${index}`}
                  onClick={() =>
                    setProgress((current) => ({
                      ...current,
                      placedTokens: [...current.placedTokens, index],
                    }))
                  }
                  type="button"
                >
                  {token}
                </button>
              );
            })}
          </div>
          {progress.checked && (
            <p
              aria-live="polite"
              className={`mt-4 rounded-xl px-4 py-3 text-sm leading-6 ${correct ? "bg-success-wash text-success" : "bg-danger-wash text-danger"}`}
            >
              {correct
                ? `That’s right: “${sentence}”`
                : `The correct sentence is: “${sentence}”`}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            {progress.checked ? (
              correct ? (
                <>
                  <ActionButton
                    onClick={() => speak(sentence)}
                    variant="secondary"
                  >
                    <Icon className="h-4 w-4" name="speaker" /> Listen
                  </ActionButton>
                  <ActionButton onClick={advance}>
                    {progress.sentenceIndex ===
                    sentenceOrderExercises.length - 1
                      ? "Finish exercise"
                      : "Next sentence"}
                    <Icon name="chevron" />
                  </ActionButton>
                </>
              ) : (
                <ActionButton onClick={resetSentence} variant="secondary">
                  Try again
                </ActionButton>
              )
            ) : (
              <ActionButton
                disabled={
                  progress.placedTokens.length !== exercise.tokens.length
                }
                onClick={() =>
                  setProgress((current) => ({ ...current, checked: true }))
                }
              >
                Check sentence
              </ActionButton>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function CategorySortSlide({ onComplete }: { onComplete: () => void }) {
  const initialProgress: CategoryProgress = {
    phraseIndex: 0,
    phraseOrder: phrasePurposeItems.map((_, index) => index),
    orderRandomized: false,
    selectedCategory: null,
    checked: false,
    complete: false,
  };
  const [progress, setProgress, ready] = useSavedState<CategoryProgress>(
    "phrase-purpose-practice-v3",
    initialProgress,
    isCategoryProgress,
  );
  useEffect(() => {
    if (!ready || progress.orderRandomized) return;
    setProgress((current) =>
      current.orderRandomized
        ? current
        : {
            ...current,
            phraseOrder: shuffleIndices(phrasePurposeItems.length),
            orderRandomized: true,
          },
    );
  }, [progress.orderRandomized, ready, setProgress]);
  const phrase = phrasePurposeItems[progress.phraseOrder[progress.phraseIndex]];
  const correct = progress.selectedCategory === phrase.category;

  const retry = () =>
    setProgress((current) => ({
      ...current,
      selectedCategory: null,
      checked: false,
    }));
  const advance = () => {
    if (progress.phraseIndex === phrasePurposeItems.length - 1) {
      setProgress((current) => ({ ...current, complete: true }));
      onComplete();
      return;
    }
    setProgress((current) => ({
      ...current,
      phraseIndex: current.phraseIndex + 1,
      selectedCategory: null,
      checked: false,
    }));
  };

  if (progress.complete) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-surface p-7 text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-wash text-blue">
          <Icon className="h-7 w-7" name="check" />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.15em] text-blue">
          Exercise complete
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink">
          You know what each phrase is for.
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          You practised explaining a problem, making a request, responding to an
          apology, and apologizing.
        </p>
        <div className="mt-6">
          <ActionButton onClick={() => setProgress(initialProgress)}>
            Practise again
          </ActionButton>
        </div>
      </div>
    );
  }

  return (
    <>
      <SectionHeading
        title="What is the purpose of this phrase?"
        description="Read one phrase and choose its purpose. You’ll work through the phrases one at a time."
      />
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-ink">
            Phrase {progress.phraseIndex + 1}{" "}
            <span className="text-muted">of {phrasePurposeItems.length}</span>
          </span>
          <span className="text-xs font-medium text-muted">
            Choose one purpose
          </span>
        </div>
        <div
          aria-valuemax={phrasePurposeItems.length}
          aria-valuemin={1}
          aria-valuenow={progress.phraseIndex + 1}
          className="mb-5 h-2 overflow-hidden rounded-full bg-line"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-blue transition-all duration-300"
            style={{
              width: `${((progress.phraseIndex + 1) / phrasePurposeItems.length) * 100}%`,
            }}
          />
        </div>
        <div className="rounded-3xl border border-line bg-surface p-4 sm:p-6">
          <div className="rounded-2xl bg-blue-wash px-5 py-7 text-center sm:py-9">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue">
              Phrase to classify
            </p>
            <p className="mt-3 text-xl font-bold leading-8 text-ink sm:text-2xl">
              “{phrase.text}”
            </p>
          </div>
          <fieldset className="mt-5">
            <legend className="mb-3 text-sm font-semibold text-ink">
              What is the speaker doing?
            </legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {phrasePurposeCategories.map((category, index) => {
                const selected = progress.selectedCategory === index;
                const isCorrect = progress.checked && phrase.category === index;
                const isWrong = progress.checked && selected && !isCorrect;
                return (
                  <button
                    aria-pressed={selected}
                    className={`rounded-2xl border p-4 text-left transition ${
                      isCorrect
                        ? "border-success bg-success-wash text-success"
                        : isWrong
                          ? "border-danger bg-danger-wash text-danger"
                          : selected
                            ? "border-blue bg-blue-wash text-ink ring-2 ring-blue/10"
                            : "border-line bg-surface-alt hover:border-blue/40"
                    }`}
                    disabled={progress.checked}
                    key={category.name}
                    onClick={() =>
                      setProgress((current) => ({
                        ...current,
                        selectedCategory: index,
                      }))
                    }
                    type="button"
                  >
                    <span className="block text-sm font-bold">
                      {category.name}
                    </span>
                    <span
                      className={`mt-1 block text-xs leading-5 ${isCorrect ? "text-success/80" : isWrong ? "text-danger/80" : "text-muted"}`}
                    >
                      {category.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          {progress.checked && (
            <p
              aria-live="polite"
              className={`mt-4 rounded-xl px-4 py-3 text-sm leading-6 ${correct ? "bg-success-wash text-success" : "bg-danger-wash text-danger"}`}
            >
              {correct
                ? "That’s right."
                : `This phrase is for: ${phrasePurposeCategories[phrase.category].name}.`}
            </p>
          )}
          <div className="mt-5">
            {progress.checked && correct ? (
              <ActionButton onClick={advance}>
                {progress.phraseIndex === phrasePurposeItems.length - 1
                  ? "Finish exercise"
                  : "Next phrase"}
                <Icon name="chevron" />
              </ActionButton>
            ) : progress.checked ? (
              <ActionButton onClick={retry} variant="secondary">
                Try again
              </ActionButton>
            ) : (
              <ActionButton
                disabled={progress.selectedCategory === null}
                onClick={() =>
                  setProgress((current) => ({ ...current, checked: true }))
                }
              >
                Check purpose
              </ActionButton>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function PhraseMatchSlide({ onComplete }: { onComplete: () => void }) {
  const choices = useMemo(
    () =>
      Array.from(
        new Set(situationResponseMatches.flatMap((item) => item.responses)),
      ),
    [],
  );
  const correctAnswers = useMemo(
    () =>
      situationResponseMatches.map((item) =>
        item.responses.map((response) => choices.indexOf(response)),
      ),
    [choices],
  );

  return (
    <MatchingCardActivity
      checkLabel="Check my matches"
      choices={choices}
      correctAnswers={correctAnswers}
      description="Place both suitable response cards in every restaurant situation."
      onComplete={onComplete}
      prompts={situationResponseMatches.map((item) => item.situation)}
      slotsPerPrompt={2}
      storageKey="restaurant-situation-matching-v2"
      title="What could you say?"
    />
  );
}

function WritingSlide({
  draft,
  setDraft,
  onComplete,
}: {
  draft: string;
  setDraft: (value: string) => void;
  onComplete: () => void;
}) {
  const [showStarters, setShowStarters] = useState(false);
  const [checked, setChecked] = useSavedState(
    "email-word-count-checked",
    false,
    isBoolean,
  );
  const words = draft.trim().split(/\s+/).filter(Boolean);
  const inRange = words.length >= 40 && words.length <= 60;
  const outline = [
    "Where you went",
    "What the problem was",
    "What the waiter did",
    "What you would like",
  ];

  return (
    <>
      <SectionHeading
        title="Write to the restaurant manager."
        description="You had a problem at a restaurant last weekend. Write a short complaint email in 40–60 words."
      />
      <div className="grid gap-5 lg:grid-cols-[.75fr_1.25fr]">
        <aside className="rounded-3xl bg-surface-alt p-5 sm:p-6">
          <h3 className="text-sm font-bold text-ink">Include these details</h3>
          <ul className="mt-4 space-y-3">
            {outline.map((item) => (
              <li
                className="flex items-start gap-2.5 text-sm leading-5 text-muted"
                key={item}
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-blue">
                  <Icon className="h-3.5 w-3.5" name="check" />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <button
            className="mt-5 text-sm font-semibold text-blue underline decoration-blue/30 underline-offset-4 hover:decoration-blue"
            onClick={() => setShowStarters(!showStarters)}
            type="button"
          >
            {showStarters
              ? "Hide useful expressions"
              : "Show useful expressions"}
          </button>
          {showStarters && (
            <div className="mt-3 space-y-2 rounded-2xl border border-line bg-white p-4 text-sm leading-6 text-muted">
              <p>“I visited your restaurant on…”</p>
              <p>“There was a problem with…”</p>
              <p>“The food was…”</p>
              <p>“The waiter…”</p>
              <p>“I would like…”</p>
            </div>
          )}
        </aside>
        <label className="flex flex-col">
          <span className="mb-2 text-sm font-semibold text-ink">
            Your email
          </span>
          <textarea
            className="min-h-64 flex-1 rounded-2xl border border-line bg-white p-4 text-sm leading-7 text-ink outline-none transition placeholder:text-muted/60 focus:border-blue/50 focus:ring-4 focus:ring-blue/10"
            onChange={(event) => {
              setDraft(event.target.value);
              setChecked(false);
            }}
            placeholder={
              "Dear Restaurant Manager,\n\nI visited your restaurant last weekend…"
            }
            value={draft}
          />
          <span
            className={`mt-2 text-sm font-semibold ${inRange ? "text-blue" : "text-muted"}`}
          >
            {words.length} / 40–60 words {inRange && "· In range"}
          </span>
          {checked && (
            <p
              aria-live="polite"
              className={`mt-2 text-sm ${inRange ? "text-blue" : "text-danger"}`}
            >
              {inRange
                ? "Great work—your email meets the word count."
                : "Your email needs 40–60 words. Add or remove a little more detail."}
            </p>
          )}
          <span className="mt-4">
            <ActionButton
              onClick={() => {
                setChecked(true);
                if (inRange) onComplete();
              }}
            >
              Check word count
            </ActionButton>
          </span>
        </label>
      </div>
    </>
  );
}

function ReflectionSlide({
  speak,
  onComplete,
}: {
  speak: (text: string) => void;
  onComplete: () => void;
}) {
  const [reflection, setReflection] = useSavedState<ReflectionProgress>(
    "reflection",
    { text: "", celebrate: false },
    isReflectionProgress,
  );
  return (
    <div className="mx-auto max-w-2xl py-4 text-center sm:py-8">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-wash text-blue">
        <Icon className="h-8 w-8" name="check" />
      </span>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-blue">
        You made it to the end
      </p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        What’s one new word or expression you learned?
      </h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted">
        Write it down, then say it out loud. Small practice makes a big
        difference.
      </p>
      <div className="mx-auto mt-6 flex max-w-lg flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="reflection-word">
          A new word or expression
        </label>
        <input
          className="min-h-12 flex-1 rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none placeholder:text-muted/65 focus:border-blue/50 focus:ring-4 focus:ring-blue/10"
          id="reflection-word"
          onChange={(event) =>
            setReflection((current) => ({
              ...current,
              text: event.target.value,
              celebrate: false,
            }))
          }
          placeholder="e.g. I appreciate that…"
          value={reflection.text}
        />
        <ActionButton
          disabled={!reflection.text.trim()}
          onClick={() => {
            setReflection((current) => ({ ...current, celebrate: true }));
            speak(reflection.text);
            onComplete();
          }}
        >
          Say it & finish <Icon name="speaker" className="h-4 w-4" />
        </ActionButton>
      </div>
      {reflection.celebrate && (
        <p
          aria-live="polite"
          className="mt-5 rounded-2xl bg-blue-wash px-5 py-4 text-sm font-semibold text-blue"
        >
          Lesson complete. You’re ready to handle a restaurant complaint with
          confidence!
        </p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {[
          "I’m sorry about that.",
          "Could you help me?",
          "I would appreciate that.",
        ].map((phrase) => (
          <button
            className="rounded-full border border-line bg-white px-3 py-2 text-xs font-semibold text-blue transition hover:border-blue/30"
            key={phrase}
            onClick={() => speak(phrase)}
            type="button"
          >
            {phrase}
          </button>
        ))}
      </div>
    </div>
  );
}

function SteakListeningSlide({
  speaking,
  onListen,
  onStop,
  speak,
  onComplete,
}: {
  speaking: boolean;
  onListen: () => void;
  onStop: () => void;
  speak: (text: string) => void;
  onComplete: () => void;
}) {
  const [tab, setTab] = useSavedState<"listen" | "quiz">(
    "steak-listening-tab",
    "listen",
    isListeningTab,
  );
  return (
    <>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          title="Undercooked steak surprise."
          description="Listen for what went wrong, what the customer asked for, and how the waiter responded."
        />
        <ListenButton
          label="Play the dialogue"
          onListen={onListen}
          onStop={onStop}
          speaking={speaking}
        />
      </div>
      <div className="mb-5 flex w-fit gap-1 rounded-xl bg-surface-alt p-1">
        {(["listen", "quiz"] as const).map((item) => (
          <button
            aria-pressed={tab === item}
            className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${tab === item ? "bg-white text-blue shadow-sm" : "text-muted hover:text-ink"}`}
            key={item}
            onClick={() => setTab(item)}
            type="button"
          >
            {item === "listen" ? "Listen & read" : "Check what you heard"}
          </button>
        ))}
      </div>
      {tab === "listen" ? (
        <div className="rounded-3xl bg-surface-alt p-4 sm:p-6">
          <Dialogue lines={steakDialogue} speak={speak} />
        </div>
      ) : (
        <QuizActivity
          key="steak-quiz"
          onComplete={onComplete}
          questions={steakQuiz}
          speak={speak}
          storageKey="quiz-steak"
        />
      )}
    </>
  );
}

function SlideBody({
  index,
  speaking,
  speak,
  stopSpeaking,
  goTo,
  onComplete,
  writingDraft,
  setWritingDraft,
}: {
  index: number;
  speaking: boolean;
  speak: (text: string) => void;
  stopSpeaking: () => void;
  goTo: (index: number) => void;
  onComplete: () => void;
  writingDraft: string;
  setWritingDraft: (value: string) => void;
}) {
  const slide = lessonSlides[index];
  const allColdPasta = coldPastaDialogue
    .map((line) => `${line.speaker}. ${line.text}`)
    .join(" ");
  const allOrder = orderDialogue
    .map((line) => `${line.speaker}. ${line.text}`)
    .join(" ");

  switch (slide.kind) {
    case "cover":
      return <CoverSlide onStart={() => goTo(1)} />;
    case "objectives":
      return <ObjectivesSlide onStart={() => goTo(2)} />;
    case "warmup":
      return <WarmupSlide onComplete={onComplete} />;
    case "discussion":
      return <DiscussionSlide />;
    case "dialogue":
      if (index === 4) {
        return (
          <DialogueSlide
            heading="A cold meal, handled well."
            lines={coldPastaDialogue}
            note="Listen to a complete restaurant conversation. Notice how the customer explains the problem and asks politely."
            onListen={() => speak(allColdPasta)}
            onStop={stopSpeaking}
            speak={speak}
            speaking={speaking}
            video={teachingVideos[0]}
          />
        );
      }
      return (
        <DialogueSlide
          heading="A mix-up with an order."
          lines={orderDialogue}
          note="Follow the conversation from the first polite complaint to a helpful solution."
          onListen={() => speak(allOrder)}
          onStop={stopSpeaking}
          speak={speak}
          speaking={speaking}
          video={teachingVideos[1]}
        />
      );
    case "vocabulary":
      return (
        <VocabularySlide
          key={index}
          speak={speak}
          words={index === 5 ? firstVocabulary : secondVocabulary}
        />
      );
    case "quiz":
      if (index === 9) {
        return (
          <SteakListeningSlide
            onComplete={onComplete}
            onListen={() =>
              speak(
                steakDialogue
                  .map((line) => `${line.speaker}. ${line.text}`)
                  .join(" "),
              )
            }
            onStop={stopSpeaking}
            speak={speak}
            speaking={speaking}
          />
        );
      }
      return (
        <QuizActivity
          onComplete={onComplete}
          questions={firstQuiz}
          speak={speak}
          storageKey="quiz-pasta"
        />
      );
    case "matching":
      return <MatchingSlide onComplete={onComplete} />;
    case "language":
      return <LanguageSlide speak={speak} />;
    case "phrases":
      return <PhrasesSlide onComplete={onComplete} speak={speak} />;
    case "conversation":
      return <CategorySortSlide onComplete={onComplete} />;
    case "roleplay":
      return <PhraseMatchSlide onComplete={onComplete} />;
    case "writing":
      return (
        <WritingSlide
          draft={writingDraft}
          onComplete={onComplete}
          setDraft={setWritingDraft}
        />
      );
    case "reflection":
      return <ReflectionSlide onComplete={onComplete} speak={speak} />;
  }
}

export default function LessonReader() {
  const [currentSlide, setCurrentSlide] = useSavedState(
    "current-slide",
    0,
    isSlideIndex,
  );
  const [slideDirection, setSlideDirection] = useState(1);
  const [theme, setTheme] = useSavedState<Theme>("theme", "dark", isTheme);
  const [menuOpen, setMenuOpen] = useState(false);
  const [completedSlides, setCompletedSlides] = useSavedState(
    "completed-exercises",
    [],
    isCompletedExerciseArray,
  );
  const [speaking, setSpeaking] = useState(false);
  const [writingDraft, setWritingDraft] = useSavedState(
    "email-draft",
    "",
    isString,
  );
  const [feedback, setFeedback] = useState("");
  const reduceMotion = useReducedMotion();
  const slide = lessonSlides[currentSlide];
  const exerciseIndexes = useMemo(
    () =>
      lessonSlides.flatMap((item, index) =>
        [
          "warmup",
          "quiz",
          "matching",
          "phrases",
          "conversation",
          "roleplay",
          "writing",
          "reflection",
        ].includes(item.kind)
          ? [index]
          : [],
      ),
    [],
  );
  const completedExerciseCount = exerciseIndexes.filter((index) =>
    completedSlides.includes(index),
  ).length;
  const progress = Math.round(
    (completedExerciseCount / exerciseIndexes.length) * 100,
  );

  const markExerciseComplete = useCallback(
    (index: number) => {
      setCompletedSlides((current) =>
        current.includes(index) ? current : [...current, index],
      );
    },
    [setCompletedSlides],
  );

  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (!("speechSynthesis" in window)) {
      setFeedback(
        "Audio playback is not available in this browser. You can still read and practice every line.",
      );
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.88;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
    setFeedback("");
  }, []);

  const goTo = useCallback(
    (nextSlide: number) => {
      const bounded = Math.max(0, Math.min(lessonSlides.length - 1, nextSlide));
      if (bounded !== currentSlide)
        setSlideDirection(bounded > currentSlide ? 1 : -1);
      setCurrentSlide(bounded);
      setMenuOpen(false);
      stopSpeaking();
    },
    [currentSlide, setCurrentSlide, stopSpeaking],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(currentSlide + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(currentSlide - 1);
      } else if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentSlide, goTo]);

  useEffect(
    () => () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );

  const pageTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: "easeOut" as const };

  return (
    <div
      className="lesson-shell flex min-h-dvh flex-col bg-canvas text-ink"
      data-theme={theme}
    >
      <header className="reader-header sticky top-0 z-40 flex h-[68px] items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
          <div
            aria-label="Boston English Center"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue text-white"
            role="img"
          >
            <svg
              aria-hidden="true"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="M4 4.75h16a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-8.5L6 21v-2.75H4a2 2 0 0 1-2-2v-9.5a2 2 0 0 1 2-2Z"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
              <path
                d="M7 9h10M7 12.5h10M7 16h6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.7"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-ink sm:text-base">
              Boston English Center
            </p>
            <p className="hidden text-[11px] font-medium text-muted sm:block">
              A2 Advanced <span className="mx-1 text-cyan">·</span> Unit 4
            </p>
          </div>
          <div className="hidden min-w-0 items-center gap-2 md:flex">
            <span className="max-w-[180px] truncate text-xs font-semibold text-ink">
              Restaurant complaints
            </span>
            <span
              aria-label={`Slide ${currentSlide + 1} of ${lessonSlides.length}`}
              className="shrink-0 rounded-lg bg-soft px-2.5 py-1.5 text-[11px] font-bold tabular-nums text-blue"
            >
              {String(currentSlide + 1).padStart(2, "0")} /{" "}
              {String(lessonSlides.length).padStart(2, "0")}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span
            aria-label={`${completedExerciseCount} of ${exerciseIndexes.length} practices complete`}
            className="hidden text-xs font-semibold text-muted md:block lg:hidden"
          >
            {completedExerciseCount}/{exerciseIndexes.length} practices
          </span>
          <button
            aria-expanded={menuOpen}
            aria-label={
              menuOpen ? "Close lesson navigation" : "Open lesson navigation"
            }
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink transition hover:bg-soft lg:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            type="button"
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
          <div className="hidden w-40 items-center gap-2 lg:flex">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-cyan transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="w-9 text-right text-xs font-bold tabular-nums text-muted">
              {progress}%
            </span>
          </div>
          <button
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-alt text-blue transition hover:border-blue/40"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            type="button"
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </div>
      </header>

      {menuOpen && (
        <button
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-ink/30 lg:hidden"
          onClick={() => setMenuOpen(false)}
          type="button"
        />
      )}

      <div className="reader-layout mx-auto flex w-full max-w-[1600px]">
        <aside
          className={`reader-sidebar ${menuOpen ? "sidebar-open" : ""}`}
          aria-label="Lesson slide navigation"
        >
          <div className="flex items-center justify-between px-4 pb-4 pt-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-muted">
                Your lesson
              </p>
              <p className="mt-1 text-sm font-bold text-ink">17 short slides</p>
            </div>
            <span className="rounded-lg bg-blue-wash px-2.5 py-1.5 text-xs font-bold text-blue">
              {completedExerciseCount} / {exerciseIndexes.length} practices
            </span>
          </div>
          <nav
            className="space-y-5 overflow-y-auto px-3 pb-6"
            aria-label="Slides"
          >
            {Array.from(new Set(lessonSlides.map((item) => item.section))).map(
              (section) => (
                <div key={section}>
                  <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted/80">
                    {section}
                  </p>
                  <ol className="space-y-1">
                    {lessonSlides.map((item, index) =>
                      item.section === section ? (
                        <li key={`${index}-${item.title}`}>
                          <button
                            aria-current={
                              index === currentSlide ? "step" : undefined
                            }
                            className={`group flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition ${index === currentSlide ? "bg-blue-wash text-blue" : "text-muted hover:bg-soft hover:text-ink"}`}
                            onClick={() => goTo(index)}
                            type="button"
                          >
                            <span
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${index === currentSlide ? "bg-blue text-white" : completedSlides.includes(index) ? "bg-blue-wash text-blue" : "bg-surface-alt text-muted"}`}
                            >
                              {completedSlides.includes(index) ? (
                                <Icon name="check" className="h-3.5 w-3.5" />
                              ) : (
                                String(index + 1).padStart(2, "0")
                              )}
                            </span>
                            <span className="min-w-0 pt-0.5">
                              <span className="block text-xs font-semibold leading-4">
                                {item.title}
                              </span>
                              <span
                                className={`mt-0.5 block text-[10px] ${index === currentSlide ? "text-blue/70" : "text-muted/75"}`}
                              >
                                {item.eyebrow}
                              </span>
                            </span>
                          </button>
                        </li>
                      ) : null,
                    )}
                  </ol>
                </div>
              ),
            )}
          </nav>
          <div className="mx-3 mb-4 rounded-2xl bg-surface-alt p-3.5">
            <div className="flex items-center gap-2 text-blue">
              <Icon className="h-4 w-4" name="headphones" />
              <span className="text-xs font-bold">Practice out loud</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-4 text-muted">
              Click speech bubbles and vocabulary cards to hear them.
            </p>
          </div>
        </aside>

        <main
          className="reader-main min-w-0 flex-1 px-4 pb-8 pt-5 sm:px-7 sm:pt-8 lg:px-10 lg:pb-10 lg:pt-9"
          id="main-content"
        >
          <div className="mx-auto w-full max-w-[1040px]">
            <div className="mb-4 flex items-center justify-between gap-4 sm:mb-6">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan sm:text-xs">
                  {slide.eyebrow}
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-muted sm:text-base">
                  {slide.title}
                </p>
              </div>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-muted md:hidden">
                {String(currentSlide + 1).padStart(2, "0")} /{" "}
                {String(lessonSlides.length).padStart(2, "0")}
              </span>
            </div>

            <section
              aria-label={`Slide ${currentSlide + 1}: ${slide.title}`}
              aria-live="polite"
              className={`slide-card rounded-[1.5rem] border border-line bg-white p-5 shadow-[0_12px_42px_-30px_rgba(20,43,32,.35)] sm:rounded-[2rem] sm:p-8 lg:p-10 ${slide.kind === "cover" ? "overflow-hidden" : ""}`}
            >
              <motion.div
                animate={{ opacity: 1, x: 0, y: 0 }}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: slideDirection * 18, y: 6 }
                }
                key={currentSlide}
                transition={pageTransition}
              >
                <SlideBody
                  goTo={goTo}
                  index={currentSlide}
                  onComplete={() => markExerciseComplete(currentSlide)}
                  setWritingDraft={setWritingDraft}
                  speak={speak}
                  speaking={speaking}
                  stopSpeaking={stopSpeaking}
                  writingDraft={writingDraft}
                />
              </motion.div>
            </section>

            {feedback && (
              <p
                aria-live="polite"
                className="mt-3 rounded-xl bg-blue-wash px-4 py-3 text-sm text-ink"
              >
                {feedback}
              </p>
            )}

            <div className="mt-4 hidden items-center justify-between text-[11px] text-muted lg:flex">
              <span>Use your arrow keys to move between slides</span>
              <span>Take your time—practice at your own pace.</span>
            </div>

            <footer className="reader-footer mt-6 w-full">
              <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-line bg-clip-padding bg-surface-alt/60 p-2 sm:gap-3 sm:p-2.5">
                <button
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition hover:border-blue/35 hover:bg-soft disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
                  disabled={currentSlide === 0}
                  onClick={() => goTo(currentSlide - 1)}
                  type="button"
                >
                  <span aria-hidden="true">←</span>
                  <span className="hidden sm:inline">Previous</span>
                  <span className="sm:hidden">Back</span>
                </button>
                <div
                  aria-label={`Slide ${currentSlide + 1} of ${lessonSlides.length}`}
                  className="flex min-w-0 flex-1 flex-col items-center px-1 text-center lg:hidden"
                >
                  <span className="max-w-full truncate text-xs font-semibold text-ink">
                    {slide.title}
                  </span>
                  <span className="text-[10px] text-muted">
                    {currentSlide + 1} / {lessonSlides.length}
                  </span>
                </div>
                <div
                  aria-label={`Slide ${currentSlide + 1} of ${lessonSlides.length}`}
                  className="hidden min-w-0 flex-1 items-center justify-center gap-3 px-4 lg:flex"
                >
                  <span className="shrink-0 text-xs font-bold tabular-nums text-blue">
                    {String(currentSlide + 1).padStart(2, "0")}
                    <span className="font-medium text-muted">
                      {" "}
                      / {String(lessonSlides.length).padStart(2, "0")}
                    </span>
                  </span>
                  <div
                    aria-label="Slide navigation progress"
                    aria-valuemax={lessonSlides.length}
                    aria-valuemin={0}
                    aria-valuenow={currentSlide + 1}
                    className="h-1.5 w-full max-w-56 overflow-hidden rounded-full bg-line"
                    role="progressbar"
                  >
                    <div
                      className="h-full rounded-full bg-blue transition-all duration-300"
                      style={{
                        width: `${((currentSlide + 1) / lessonSlides.length) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                <button
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white transition hover:bg-blue-dark sm:px-5"
                  disabled={currentSlide === lessonSlides.length - 1}
                  onClick={() => goTo(currentSlide + 1)}
                  type="button"
                >
                  <span>
                    {currentSlide === lessonSlides.length - 1
                      ? "Finished"
                      : "Continue"}
                  </span>
                  <Icon className="h-4 w-4" name="chevron" />
                </button>
              </div>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
