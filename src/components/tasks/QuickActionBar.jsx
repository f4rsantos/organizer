import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/store/useStore";
import { getStrings, useStrings } from "@/lib/strings";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import { useMergedKanbanBoard } from "@/hooks/useMergedKanbanBoard";
import { useCollabActions } from "@/hooks/useCollabActions";
import { useQuickActionHistory } from "@/hooks/useQuickActionHistory";
import { parseWithFallback } from "@/lib/quickAction/parseWithFallback";
import { previewQuickAction } from "@/lib/quickAction/preview";
import { canUndo, executeQuickAction, quickActionScope, storeQuickActionContext } from "@/lib/quickAction/execute";
import { cn } from "@/lib/utils";
import { QuickActionPreview } from "./quickAction/QuickActionPreview";

const MAX_TEXTAREA_PX = 160;
const FALLBACK_LANG = "en";

function AutoTextarea({ value, onChange, onKeyDown, placeholder }) {
  const textareaRef = useRef(null);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "auto";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, MAX_TEXTAREA_PX)}px`;
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      autoFocus
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      rows={1}
      data-own-focus=""
      aria-label={placeholder}
      className="flex w-full resize-none overflow-y-auto border-0 bg-transparent px-1 py-2 text-lg leading-snug outline-none placeholder:text-muted-foreground/60"
      style={{ maxHeight: `${MAX_TEXTAREA_PX}px` }}
    />
  );
}

function useMergedTasks(semesterId, localTasks) {
  const { cards: mergedCards } = useMergedKanbanBoard(semesterId);
  return useMemo(() => {
    const byId = new Map((localTasks ?? []).map((task) => [task.id, task]));
    for (const card of mergedCards) if (!byId.has(card.id)) byId.set(card.id, card);
    return [...byId.values()];
  }, [localTasks, mergedCards]);
}

function parseText(text, { scope, state, t, lang, now }) {
  if (!text.trim()) return [];
  return parseWithFallback(text, {
    classes: scope.classes,
    now,
    t,
    columns: scope.columns,
    teams: state.collabRuntime?.teams ?? {},
    lang,
    apps: state.settings?.apps ?? {},
    navbar: state.settings?.navbar ?? {},
  }, { lang: FALLBACK_LANG, t: getStrings(FALLBACK_LANG) });
}

export function QuickActionBar({ onDone, onCancel }) {
  const lang = useStore((s) => s.lang ?? "en");
  const t = useStrings(lang);
  const state = useStore((s) => s);
  const setQuickActionUndo = useStore((s) => s.setQuickActionUndo);
  const scope = quickActionScope(state);
  const tasks = useMergedTasks(scope.semesterId, state.tasks);
  const shared = useCollabActions();
  const [text, setText] = useState("");
  const [historyIndex, setHistoryIndex] = useState(-1);
  const { history, remember } = useQuickActionHistory();
  const deferredText = useDeferredValue(text);

  const { isSupported, isListening, start, stop } = useSpeechInput({ lang, onResult: (value) => setText(value) });

  const rows = useMemo(() => {
    const now = new Date();
    const items = parseText(deferredText, { scope, state, t, lang, now });
    if (!items.length) return [];
    return previewQuickAction(items, { ...storeQuickActionContext(useStore, { t, now, tasks, shared }), classes: scope.classes, columns: scope.columns });
  }, [deferredText, scope, state, t, lang, tasks, shared]);

  const runParse = () => {
    if (!text.trim()) return;
    const now = new Date();
    const items = parseText(text, { scope, state, t, lang, now });
    const result = executeQuickAction(items, storeQuickActionContext(useStore, { t, now, tasks, shared }));
    remember(text);
    if (canUndo(result.effects)) setQuickActionUndo({ ...result, at: Date.now() });
    setText("");
    setHistoryIndex(-1);
    onDone?.();
  };

  const recall = (delta) => {
    const next = Math.max(-1, Math.min(history.length - 1, historyIndex + delta));
    setHistoryIndex(next);
    setText(next === -1 ? "" : history[next]);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape" && onCancel) {
      e.preventDefault();
      onCancel();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      runParse();
      return;
    }
    if (text.includes("\n") || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    recall(e.key === "ArrowUp" ? 1 : -1);
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-start gap-2 px-3 pt-2">
        <AutoTextarea
          placeholder={t.quickActionPlaceholder}
          value={text}
          onChange={(e) => { setText(e.target.value); setHistoryIndex(-1); }}
          onKeyDown={onKeyDown}
        />
        {isSupported && (
          <Button type="button" variant="ghost" size="icon" aria-label={isListening ? t.voiceInputStopAria : t.voiceInputAria}
            className={cn("mt-1 h-9 w-9 shrink-0 rounded-full text-muted-foreground", isListening && "bg-accent text-accent-foreground")}
            onClick={() => (isListening ? stop() : start())}>
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
        )}
      </div>
      <div className="mx-3 h-px bg-border" />
      <QuickActionPreview rows={rows} t={t} />
      <div className="flex items-center gap-3 px-3 pb-3 pt-3">
        <p className="text-xs text-muted-foreground">{t.quickActionKeysHint}</p>
        <Button type="button" className="ml-auto h-9 rounded-full px-4" disabled={!rows.length} onClick={runParse}>
          {t.quickActionCreate}
        </Button>
      </div>
    </div>
  );
}
