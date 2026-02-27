import { useState, useMemo, useEffect, useCallback } from "react";
import type { Agent, Task, Department, SubTask } from "../types";
import * as api from "../api";
import type { OAuthStatus, OAuthAccountInfo } from "../api";
import AgentAvatar from "./AgentAvatar";

interface SubAgent {
  id: string;
  parentAgentId: string;
  task: string;
  status: "working" | "done";
}

interface AgentDetailProps {
  agent: Agent;
  agents: Agent[];
  department: Department | undefined;
  departments: Department[];
  tasks: Task[];
  subAgents: SubAgent[];
  subtasks: SubTask[];
  onClose: () => void;
  onChat: (agent: Agent) => void;
  onAssignTask: (agentId: string) => void;
  onOpenTerminal?: (taskId: string) => void;
  onAgentUpdated?: () => void;
}

type Locale = "ko" | "en" | "ja" | "zh";
type TFunction = (messages: Record<Locale, string>) => string;

const LANGUAGE_STORAGE_KEY = "climpire.language";
const LOCALE_TAGS: Record<Locale, string> = {
  ko: "ko-KR",
  en: "en-US",
  ja: "ja-JP",
  zh: "zh-CN",
};

function normalizeLocale(value: string | null | undefined): Locale | null {
  const code = (value ?? "").toLowerCase();
  if (code.startsWith("ko")) return "ko";
  if (code.startsWith("en")) return "en";
  if (code.startsWith("ja")) return "ja";
  if (code.startsWith("zh")) return "zh";
  return null;
}

function detectLocale(): Locale {
  if (typeof window === "undefined") return "en";
  return (
    normalizeLocale(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)) ??
    normalizeLocale(window.navigator.language) ??
    "en"
  );
}

function useI18n(preferredLocale?: string) {
  const [locale, setLocale] = useState<Locale>(
    () => normalizeLocale(preferredLocale) ?? detectLocale()
  );

  useEffect(() => {
    const preferred = normalizeLocale(preferredLocale);
    if (preferred) setLocale(preferred);
  }, [preferredLocale]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sync = () => {
      setLocale(normalizeLocale(preferredLocale) ?? detectLocale());
    };
    window.addEventListener("storage", sync);
    window.addEventListener("climpire-language-change", sync as EventListener);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(
        "climpire-language-change",
        sync as EventListener
      );
    };
  }, [preferredLocale]);

  const t = useCallback(
    (messages: Record<Locale, string>) => messages[locale] ?? messages.en,
    [locale]
  );

  return { locale, localeTag: LOCALE_TAGS[locale], t };
}

function roleLabel(role: string, t: TFunction) {
  switch (role) {
    case "team_leader":
      return t({ ko: "?€??, en: "Team Leader", ja: "?ãƒ¼? ãƒª?¼ã???, zh: "ç»„é•¿" });
    case "senior":
      return t({ ko: "?œë‹ˆ??, en: "Senior", ja: "?·ãƒ‹??, zh: "é«˜çº§" });
    case "junior":
      return t({ ko: "ì£¼ë‹ˆ??, en: "Junior", ja: "?¸ãƒ¥?‹ã‚¢", zh: "?çº§" });
    case "intern":
      return t({ ko: "?¸í„´", en: "Intern", ja: "?¤ãƒ³?¿ãƒ¼??, zh: "å®ä¹ ?? });
    default:
      return role;
  }
}

function hashSubAgentId(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getSubAgentSpriteNum(subAgentId: string): number {
  return (hashSubAgentId(`${subAgentId}:clone`) % 12) + 1;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  idle: { label: "idle", color: "text-green-400", bg: "bg-green-500/20" },
  working: { label: "working", color: "text-blue-400", bg: "bg-blue-500/20" },
  break: { label: "break", color: "text-yellow-400", bg: "bg-yellow-500/20" },
  offline: {
    label: "offline",
    color: "text-slate-400",
    bg: "bg-slate-500/20",
  },
};

const CLI_LABELS: Record<string, string> = {
  claude: "Claude Code",
  codex: "Codex CLI",
  gemini: "Gemini CLI",
  opencode: "OpenCode",
  copilot: "GitHub Copilot",
  antigravity: "Antigravity",
  api: "API Provider",
};

const SUBTASK_STATUS_ICON: Record<string, string> = {
  pending: '\u23F3',
  in_progress: '\uD83D\uDD28',
  done: '\u2705',
  blocked: '\uD83D\uDEAB',
};

function oauthAccountLabel(account: OAuthAccountInfo): string {
  return account.label || account.email || account.id.slice(0, 8);
}

function statusLabel(status: string, t: TFunction) {
  switch (status) {
    case "idle":
      return t({ ko: "?€ê¸°ì¤‘", en: "Idle", ja: "å¾…æ©Ÿä¸?, zh: "ç©ºé—²" });
    case "working":
      return t({ ko: "ê·¼ë¬´ì¤?, en: "Working", ja: "ä½œæ?ä¸?, zh: "å·¥ä½œä¸? });
    case "break":
      return t({ ko: "?´ì‹ì¤?, en: "Break", ja: "ä¼‘æ†©ä¸?, zh: "ä¼‘æ¯ä¸? });
    case "offline":
      return t({ ko: "?¤í”„?¼ì¸", en: "Offline", ja: "?ªãƒ•?©ã‚¤??, zh: "ç¦»çº¿" });
    default:
      return status;
  }
}

function taskStatusLabel(status: string, t: TFunction) {
  switch (status) {
    case "inbox":
      return t({ ko: "?˜ì‹ ??, en: "Inbox", ja: "?—ä¿¡ç®?, zh: "?¶ä»¶ç®? });
    case "planned":
      return t({ ko: "ê³„íš??, en: "Planned", ja: "è¨ˆç”»æ¸ˆã¿", zh: "å·²è??? });
    case "in_progress":
      return t({ ko: "ì§„í–‰ ì¤?, en: "In Progress", ja: "?²è¡Œä¸?, zh: "è¿›è¡Œä¸? });
    case "review":
      return t({ ko: "ê²€??, en: "Review", ja: "?¬ãƒ“?¥ãƒ¼", zh: "å®¡æ ¸" });
    case "done":
      return t({ ko: "?„ë£Œ", en: "Done", ja: "å®Œäº†", zh: "å®Œæˆ" });
    case "pending":
      return t({ ko: "ë³´ë¥˜", en: "Pending", ja: "ä¿ç•™", zh: "å¾…å¤„?? });
    case "cancelled":
      return t({ ko: "ì·¨ì†Œ", en: "Cancelled", ja: "??ƒ£?³ã‚»??, zh: "å·²å–æ¶? });
    default:
      return status;
  }
}

function taskTypeLabel(type: string, t: TFunction) {
  switch (type) {
    case "general":
      return t({ ko: "?¼ë°˜", en: "General", ja: "ä¸€??, zh: "?šç”¨" });
    case "development":
      return t({ ko: "ê°œë°œ", en: "Development", ja: "?‹ç™º", zh: "å¼€?? });
    case "design":
      return t({ ko: "?”ì??, en: "Design", ja: "?‡ã‚¶?¤ãƒ³", zh: "è®¾è?" });
    case "analysis":
      return t({ ko: "ë¶„ì„", en: "Analysis", ja: "?†æ", zh: "?†æ" });
    case "presentation":
      return t({ ko: "ë°œí‘œ", en: "Presentation", ja: "?—ãƒ¬?¼ãƒ³", zh: "æ¼”ç¤º" });
    case "documentation":
      return t({ ko: "ë¬¸ì„œ??, en: "Documentation", ja: "?‰ã‚­?¥ãƒ¡?³ãƒˆ", zh: "?‡æ¡£" });
    default:
      return type;
  }
}

export default function AgentDetail({
  agent,
  agents,
  department,
  departments,
  tasks,
  subAgents,
  subtasks,
  onClose,
  onChat,
  onAssignTask,
  onOpenTerminal,
  onAgentUpdated,
}: AgentDetailProps) {
  const { t, locale } = useI18n();
  const [tab, setTab] = useState<"info" | "tasks" | "alba">("info");
  const [editingName, setEditingName] = useState(false);
  const [selectedName, setSelectedName] = useState(agent.name);
  const [selectedNameKo, setSelectedNameKo] = useState(agent.name_ko ?? "");
  const [savingName, setSavingName] = useState(false);
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [selectedEmoji, setSelectedEmoji] = useState(agent.avatar_emoji ?? "?¤–");
  const [selectedSpriteId, setSelectedSpriteId] = useState<number | null>(agent.sprite_number ?? null);
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState(agent.avatar_url ?? "");
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [editingRole, setEditingRole] = useState(false);
  const [selectedRole, setSelectedRole] = useState(agent.role);
  const [savingRole, setSavingRole] = useState(false);
  const [editingCli, setEditingCli] = useState(false);
  const [selectedCli, setSelectedCli] = useState(agent.cli_provider);
  const [selectedOAuthAccountId, setSelectedOAuthAccountId] = useState(agent.oauth_account_id ?? "");
  const [selectedApiProviderId, setSelectedApiProviderId] = useState(agent.api_provider_id ?? "");
  const [selectedApiModel, setSelectedApiModel] = useState(agent.api_model ?? "");
  const [savingCli, setSavingCli] = useState(false);
  const [oauthStatus, setOauthStatus] = useState<OAuthStatus | null>(null);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const agentTasks = tasks.filter((t) => t.assigned_agent_id === agent.id);

  const subtasksByTask = useMemo(() => {
    const map: Record<string, SubTask[]> = {};
    for (const st of subtasks) {
      if (!map[st.task_id]) map[st.task_id] = [];
      map[st.task_id].push(st);
    }
    return map;
  }, [subtasks]);
  const agentSubAgents = subAgents.filter(
    (s) => s.parentAgentId === agent.id
  );
  const statusCfg = STATUS_CONFIG[agent.status] ?? STATUS_CONFIG.idle;
  const doneTasks = agentTasks.filter((t) => t.status === "done").length;
  const oauthProviderKey =
    selectedCli === "copilot" ? "github-copilot" : selectedCli === "antigravity" ? "antigravity" : null;
  const activeOAuthAccounts = useMemo(() => {
    if (!oauthProviderKey || !oauthStatus) return [];
    return (oauthStatus.providers[oauthProviderKey]?.accounts ?? []).filter(
      (a) => a.active && a.status === "active",
    );
  }, [oauthProviderKey, oauthStatus]);
  const requiresOAuthAccount = selectedCli === "copilot" || selectedCli === "antigravity";
  const requiresApiProvider = selectedCli === "api";
  const canSaveCli = requiresApiProvider
    ? false  // API ?„ë¡œë°”ì´?”ëŠ” ?¤ì • > API ??—?œë§Œ ë°°ì •
    : (!requiresOAuthAccount || Boolean(selectedOAuthAccountId));

  const xpLevel = Math.floor(agent.stats_xp / 100) + 1;
  const xpProgress = agent.stats_xp % 100;

  useEffect(() => {
    setSelectedCli(agent.cli_provider);
    setSelectedOAuthAccountId(agent.oauth_account_id ?? "");
    setSelectedApiProviderId(agent.api_provider_id ?? "");
    setSelectedApiModel(agent.api_model ?? "");
  }, [agent.id, agent.cli_provider, agent.oauth_account_id, agent.api_provider_id, agent.api_model]);

  useEffect(() => {
    if (!editingCli || !requiresOAuthAccount) return;
    setOauthLoading(true);
    api.getOAuthStatus()
      .then(setOauthStatus)
      .catch((err) => console.error("Failed to load OAuth status:", err))
      .finally(() => setOauthLoading(false));
  }, [editingCli, requiresOAuthAccount]);

  useEffect(() => {
    if (!requiresOAuthAccount) {
      if (selectedOAuthAccountId) setSelectedOAuthAccountId("");
      return;
    }
    if (activeOAuthAccounts.length === 0) return;
    if (!selectedOAuthAccountId || !activeOAuthAccounts.some((a) => a.id === selectedOAuthAccountId)) {
      setSelectedOAuthAccountId(activeOAuthAccounts[0].id);
    }
  }, [requiresOAuthAccount, activeOAuthAccounts, selectedOAuthAccountId]);

  // API ?„ë¡œë°”ì´?”ëŠ” ?¤ì • > API ??—?œë§Œ ë°°ì •?˜ë?ë¡?ë³„ë„ ë¡œë”© ë¶ˆí•„??
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-[calc(100vw-1.5rem)] max-w-[480px] max-h-[85vh] overflow-hidden rounded-2xl border border-slate-700 bg-slate-800 shadow-2xl">
        {/* Header */}
        <div
          className="relative px-6 py-5 border-b border-slate-700"
          style={{
            background: department
              ? `linear-gradient(135deg, ${department.color}22, transparent)`
              : undefined,
          }}
        >
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-700/50 hover:bg-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            ??          </button>

          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="relative group">
              {editingAvatar ? (
                <div className="flex flex-col items-center gap-2">
                  {/* Sprite Grid */}
                  <div className="grid grid-cols-4 gap-1 p-2 bg-slate-700 rounded-lg">
                    {Array.from({ length: 15 }, (_, i) => i + 1).map((num) => (
                      <button
                        key={num}
                        onClick={() => {
                          setSelectedSpriteId(num);
                          setSelectedAvatarUrl("");
                        }}
                        className={`w-10 h-10 rounded overflow-hidden border-2 transition-all ${
                          selectedSpriteId === num && !selectedAvatarUrl
                            ? "border-blue-500 scale-110"
                            : "border-transparent hover:border-slate-500"
                        }`}
                      >
                        <img
                          src={`/sprites/${num}-D-1.png`}
                          alt={`Sprite ${num}`}
                          className="w-full h-full object-cover"
                          style={{ imageRendering: "pixelated" }}
                        />
                      </button>
                    ))}
                  </div>
                  {/* Custom Avatar Images */}
                  <div className="text-xs text-slate-400">{t({ ko: "ì»¤ìŠ¤?€ ?„ë¡œ??, en: "Custom Profile", ja: "?«ã‚¹?¿ãƒ ?—ãƒ­?•ã‚£?¼ãƒ«", zh: "?ªå®šä¹‰å¤´?? })}</div>
                  <div className="grid grid-cols-4 gap-1 p-2 bg-slate-700 rounded-lg">
                    {["/avatars/ceo-1.jpg", "/avatars/ceo-2.jpg", "/avatars/ceo-3.jpg", "/avatars/ceo-4.jpg", "/avatars/ceo-5.jpg", "/avatars/ceo-6.jpg", "/avatars/ceo-7.jpg", "/avatars/ceo-8.jpg", "/avatars/ceo-9.jpg", "/avatars/ceo-10.jpg", "/avatars/ceo-11.jpg", "/avatars/ceo-12.jpg", "/avatars/ceo-13.jpg", "/avatars/ceo-14.jpg", "/avatars/ceo-15.jpg", "/avatars/ceo-16.jpg", "/avatars/ceo-17.jpg", "/avatars/ceo-18.jpg"].map((url) => (
                      <button
                        key={url}
                        onClick={() => {
                          setSelectedAvatarUrl(url);
                        }}
                        className={`w-10 h-10 rounded overflow-hidden border-2 transition-all ${
                          selectedAvatarUrl === url
                            ? "border-blue-500 scale-110"
                            : "border-transparent hover:border-slate-500"
                        }`}
                      >
                        <img
                          src={url}
                          alt="Custom avatar"
                          className="w-full h-full object-cover"
                          style={{ objectPosition: "top" }}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    <button
                      disabled={savingAvatar || (selectedSpriteId === null && !selectedAvatarUrl)}
                      onClick={async () => {
                        setSavingAvatar(true);
                        try {
                          await api.updateAgent(agent.id, {
                            sprite_number: selectedAvatarUrl ? null : selectedSpriteId,
                            avatar_url: selectedAvatarUrl || null,
                          });
                          onAgentUpdated?.();
                          setEditingAvatar(false);
                        } catch (e) {
                          console.error("Failed to update avatar:", e);
                        } finally {
                          setSavingAvatar(false);
                        }
                      }}
                      className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded disabled:opacity-50"
                    >
                      {savingAvatar ? "..." : t({ ko: "?€??, en: "Save", ja: "ä¿å­˜", zh: "ä¿å­˜" })}
                    </button>
                    <button
                      onClick={() => {
                        setEditingAvatar(false);
                        setSelectedSpriteId(agent.sprite_number ?? null);
                        setSelectedAvatarUrl(agent.avatar_url ?? "");
                      }}
                      className="text-xs px-2 py-1 bg-slate-600 hover:bg-slate-500 text-slate-300 rounded"
                    >
                      {t({ ko: "ì·¨ì†Œ", en: "Cancel", ja: "??ƒ£?³ã‚»??, zh: "?–æ¶ˆ" })}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setEditingAvatar(true)}
                  className="relative"
                  title={t({ ko: "?´ë¦­?˜ì—¬ ?„ë°”?€ ë³€ê²?, en: "Click to change avatar", ja: "??ƒª?ƒã‚¯?—ã¦?¢ãƒ?¿ãƒ¼?’å¤‰??, zh: "?¹å‡»?´æ”¹å¤´åƒ" })}
                >
                  <AgentAvatar
                    agent={agent}
                    agents={agents}
                    size={128}
                    rounded="2xl"
                    className={agent.status === "working" ? "animate-agent-work" : ""}
                  />
                  <div className="absolute inset-0 bg-black/50 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="text-white text-xs">?ï¸</span>
                  </div>
                </button>
              )}
              <div
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-800 ${
                  agent.status === "working"
                    ? "bg-blue-500"
                    : agent.status === "idle"
                    ? "bg-green-500"
                    : agent.status === "break"
                    ? "bg-yellow-500"
                    : "bg-slate-500"
                }`}
              />
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-2">
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={selectedName}
                      onChange={(e) => setSelectedName(e.target.value)}
                      placeholder={t({ ko: "?ë¬¸ ?´ë¦„", en: "English name", ja: "?±èª??, zh: "?±æ–‡?? })}
                      className="bg-slate-700 text-white text-sm rounded px-2 py-1 border border-slate-600 focus:outline-none focus:border-blue-500 w-24"
                    />
                    <input
                      type="text"
                      value={selectedNameKo}
                      onChange={(e) => setSelectedNameKo(e.target.value)}
                      placeholder={t({ ko: "?œê? ?´ë¦„", en: "Korean name", ja: "?“å›½èªå", zh: "?©æ–‡?? })}
                      className="bg-slate-700 text-white text-sm rounded px-2 py-1 border border-slate-600 focus:outline-none focus:border-blue-500 w-24"
                    />
                    <button
                      disabled={savingName || !selectedName.trim()}
                      onClick={async () => {
                        setSavingName(true);
                        try {
                          await api.updateAgent(agent.id, {
                            name: selectedName.trim(),
                            name_ko: selectedNameKo.trim() || null,
                          });
                          onAgentUpdated?.();
                          setEditingName(false);
                        } catch (e) {
                          console.error("Failed to update name:", e);
                        } finally {
                          setSavingName(false);
                        }
                      }}
                      className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors disabled:opacity-50"
                    >
                      {savingName ? "..." : t({ ko: "?€??, en: "Save", ja: "ä¿å­˜", zh: "ä¿å­˜" })}
                    </button>
                    <button
                      onClick={() => {
                        setEditingName(false);
                        setSelectedName(agent.name);
                        setSelectedNameKo(agent.name_ko ?? "");
                      }}
                      className="text-xs px-2 py-1 bg-slate-600 hover:bg-slate-500 text-slate-300 rounded transition-colors"
                    >
                      {t({ ko: "ì·¨ì†Œ", en: "Cancel", ja: "??ƒ£?³ã‚»??, zh: "?–æ¶ˆ" })}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingName(true)}
                    className="flex items-center gap-1 group"
                    title={t({ ko: "?´ë¦­?˜ì—¬ ?´ë¦„ ë³€ê²?, en: "Click to rename", ja: "??ƒª?ƒã‚¯?—ã¦?å‰?’å¤‰??, zh: "?¹å‡»?´æ”¹?ç§°" })}
                  >
                    <h2 className="text-lg font-bold text-white group-hover:text-blue-300 transition-colors">
                      {locale === "ko" ? agent.name_ko ?? agent.name : agent.name ?? agent.name_ko}
                    </h2>
                    <span className="text-xs text-slate-500 group-hover:text-slate-300 transition-colors">?ï¸</span>
                  </button>
                )}
                <span className={`text-xs px-1.5 py-0.5 rounded ${statusCfg.bg} ${statusCfg.color}`}>
                  {statusLabel(statusCfg.label, t)}
                </span>
              </div>
              <div className="text-sm text-slate-400 mt-0.5 flex items-center gap-1">
                {department?.icon} {department ? (locale === "ko" ? department.name_ko : department.name) : ""} Â·{" "}
                {editingRole ? (
                  <>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as Agent["role"])}
                      className="bg-slate-700 text-slate-200 text-xs rounded px-1.5 py-0.5 border border-slate-600 focus:outline-none focus:border-blue-500"
                    >
                      <option value="team_leader">{t({ ko: "?€??, en: "Team Leader", ja: "?ãƒ¼? ãƒª?¼ã???, zh: "ç»„é•¿" })}</option>
                      <option value="senior">{t({ ko: "?œë‹ˆ??, en: "Senior", ja: "?·ãƒ‹??, zh: "é«˜çº§" })}</option>
                      <option value="junior">{t({ ko: "ì£¼ë‹ˆ??, en: "Junior", ja: "?¸ãƒ¥?‹ã‚¢", zh: "?çº§" })}</option>
                      <option value="intern">{t({ ko: "?¸í„´", en: "Intern", ja: "?¤ãƒ³?¿ãƒ¼??, zh: "å®ä¹ ?? })}</option>
                    </select>
                    <button
                      disabled={savingRole}
                      onClick={async () => {
                        setSavingRole(true);
                        try {
                          await api.updateAgent(agent.id, { role: selectedRole });
                          onAgentUpdated?.();
                          setEditingRole(false);
                        } catch (e) {
                          console.error("Failed to update role:", e);
                        } finally {
                          setSavingRole(false);
                        }
                      }}
                      className="text-xs px-1.5 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded disabled:opacity-50"
                    >
                      {savingRole ? "..." : t({ ko: "?€??, en: "Save", ja: "ä¿å­˜", zh: "ä¿å­˜" })}
                    </button>
                    <button
                      onClick={() => {
                        setEditingRole(false);
                        setSelectedRole(agent.role);
                      }}
                      className="text-xs px-1.5 py-0.5 bg-slate-600 hover:bg-slate-500 text-slate-300 rounded"
                    >
                      {t({ ko: "ì·¨ì†Œ", en: "Cancel", ja: "??ƒ£?³ã‚»??, zh: "?–æ¶ˆ" })}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setEditingRole(true)}
                    className="hover:text-slate-200 transition-colors"
                    title={t({ ko: "??•  ë³€ê²?, en: "Change role", ja: "å½¹å‰²?’å¤‰??, zh: "?´æ”¹è§’è‰²" })}
                  >
                    {roleLabel(agent.role, t)} ?ï¸
                  </button>
                )}
              </div>
              <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                {editingCli ? (
                  <>
                    <span>?”§</span>
                    <select
                      value={selectedCli}
                      onChange={(e) => setSelectedCli(e.target.value as Agent["cli_provider"])}
                      className="bg-slate-700 text-slate-200 text-xs rounded px-1.5 py-0.5 border border-slate-600 focus:outline-none focus:border-blue-500"
                    >
                      {Object.entries(CLI_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </select>
                    {requiresOAuthAccount && (
                      oauthLoading ? (
                        <span className="text-[10px] text-slate-400">
                          {t({ ko: "ê³„ì • ë¡œë”©...", en: "Loading accounts...", ja: "?¢ã‚«?¦ãƒ³?ˆèª­?¿è¾¼?¿ä¸­...", zh: "æ­£åœ¨? è½½è´?·..." })}
                        </span>
                      ) : activeOAuthAccounts.length > 0 ? (
                        <select
                          value={selectedOAuthAccountId}
                          onChange={(e) => setSelectedOAuthAccountId(e.target.value)}
                          className="bg-slate-700 text-slate-200 text-xs rounded px-1.5 py-0.5 border border-slate-600 focus:outline-none focus:border-blue-500 max-w-[170px]"
                        >
                          {activeOAuthAccounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {oauthAccountLabel(acc)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-[10px] text-amber-300">
                          {t({
                            ko: "?œì„± OAuth ê³„ì • ?†ìŒ",
                            en: "No active OAuth account",
                            ja: "?‰åŠ¹??OAuth ?¢ã‚«?¦ãƒ³?ˆãª??,
                            zh: "æ²¡æœ‰??”¨??OAuth è´?·",
                          })}
                        </span>
                      )
                    )}
                    {requiresApiProvider && (
                      <span className="text-[10px] text-amber-300">
                        {t({
                          ko: "?™ï¸ ?¤ì • > API ??—??ëª¨ë¸??ë°°ì •?˜ì„¸??,
                          en: "?™ï¸ Assign models in Settings > API tab",
                          ja: "?™ï¸ è¨?®š > API ?¿ãƒ–?§ãƒ¢?‡ãƒ«?’å‰²?Šå½“?¦ã¦?ã ?•ã„",
                          zh: "?™ï¸ è¯·åœ¨è®¾ç½® > API ?‡ç?é¡µä¸­?†é…æ¨¡å‹",
                        })}
                      </span>
                    )}
                    <button
                      disabled={savingCli || !canSaveCli}
                      onClick={async () => {
                        setSavingCli(true);
                        try {
                          await api.updateAgent(agent.id, {
                            cli_provider: selectedCli,
                            oauth_account_id: requiresOAuthAccount ? (selectedOAuthAccountId || null) : null,
                            api_provider_id: requiresApiProvider ? (selectedApiProviderId || null) : null,
                            api_model: requiresApiProvider ? (selectedApiModel || null) : null,
                          });
                          onAgentUpdated?.();
                          setEditingCli(false);
                        } catch (e) {
                          console.error("Failed to update CLI:", e);
                        } finally {
                          setSavingCli(false);
                        }
                      }}
                      className="text-[10px] px-1.5 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors disabled:opacity-50"
                    >
                      {savingCli ? "..." : t({ ko: "?€??, en: "Save", ja: "ä¿å­˜", zh: "ä¿å­˜" })}
                    </button>
                    <button
                      onClick={() => {
                        setEditingCli(false);
                        setSelectedCli(agent.cli_provider);
                        setSelectedOAuthAccountId(agent.oauth_account_id ?? "");
                        setSelectedApiProviderId(agent.api_provider_id ?? "");
                        setSelectedApiModel(agent.api_model ?? "");
                      }}
                      className="text-[10px] px-1.5 py-0.5 bg-slate-600 hover:bg-slate-500 text-slate-300 rounded transition-colors"
                    >
                      {t({ ko: "ì·¨ì†Œ", en: "Cancel", ja: "??ƒ£?³ã‚»??, zh: "?–æ¶ˆ" })}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setEditingCli(true)}
                    className="flex items-center gap-1 hover:text-slate-300 transition-colors"
                    title={t({ ko: "?´ë¦­?˜ì—¬ CLI ë³€ê²?, en: "Click to change CLI", ja: "??ƒª?ƒã‚¯?—ã¦ CLI ?’å¤‰??, zh: "?¹å‡»?´æ”¹ CLI" })}
                  >
                    ?”§ {agent.cli_provider === "api" && agent.api_model
                      ? `API: ${agent.api_model}`
                      : (CLI_LABELS[agent.cli_provider] ?? agent.cli_provider)}
                    <span className="text-[9px] text-slate-600 ml-0.5">?ï¸</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Level bar */}
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs text-yellow-400 font-bold">
              Lv.{xpLevel}
            </span>
            <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-yellow-500 to-amber-400 rounded-full transition-all"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500">
              {agent.stats_xp} XP
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-700">
          {[
            { key: "info", label: t({ ko: "?•ë³´", en: "Info", ja: "?…å ±", zh: "ä¿¡æ¯" }) },
            {
              key: "tasks",
              label: `${t({ ko: "?…ë¬´", en: "Tasks", ja: "?¿ã‚¹??, zh: "ä»»åŠ¡" })} (${agentTasks.length})`,
            },
            {
              key: "alba",
              label: `${t({ ko: "?Œë°”??, en: "Sub-agents", ja: "?µãƒ–?¨ãƒ¼?¸ã‚§?³ãƒˆ", zh: "å­ä»£?? })} (${agentSubAgents.length})`,
            },
          ].map((tabItem) => (
            <button
              key={tabItem.key}
              onClick={() => setTab(tabItem.key as typeof tab)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                tab === tabItem.key
                  ? "text-blue-400 border-b-2 border-blue-400"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-[40vh]">
          {tab === "info" && (
            <div className="space-y-3">
              <div className="bg-slate-700/30 rounded-lg p-3">
                <div className="text-xs text-slate-500 mb-1">
                  {t({ ko: "?±ê²©", en: "Personality", ja: "?§æ ¼", zh: "?§æ ¼" })}
                </div>
                <div className="text-sm text-slate-300">
                  {agent.personality ??
                    t({ ko: "?¤ì • ?†ìŒ", en: "Not set", ja: "?ªè¨­å®?, zh: "?ªè?ç½? })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-700/30 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-white">
                    {agent.stats_tasks_done}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {t({ ko: "?„ë£Œ ?…ë¬´", en: "Completed", ja: "å®Œäº†?¿ã‚¹??, zh: "å·²å®Œ?ä»»?? })}
                  </div>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-white">{xpLevel}</div>
                  <div className="text-[10px] text-slate-500">{t({ ko: "?ˆë²¨", en: "Level", ja: "?¬ãƒ™??, zh: "ç­‰çº§" })}</div>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-white">
                    {agentSubAgents.filter((s) => s.status === "working").length}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {t({ ko: "?Œë°”??, en: "Sub-agents", ja: "?µãƒ–?¨ãƒ¼?¸ã‚§?³ãƒˆ", zh: "å­ä»£?? })}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => onChat(agent)}
                  className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
                >
                  ?’¬ {t({ ko: "?€?”í•˜ê¸?, en: "Chat", ja: "?ãƒ£?ƒãƒˆ", zh: "å¯¹è¯" })}
                </button>
                <button
                  onClick={() => onAssignTask(agent.id)}
                  className="flex-1 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors"
                >
                  ?“‹ {t({ ko: "?…ë¬´ ë°°ì •", en: "Assign Task", ja: "?¿ã‚¹??‰²?Šå½“??, zh: "?†é…ä»»åŠ¡" })}
                </button>
              </div>
              {agent.status === "working" && agent.current_task_id && onOpenTerminal && (
                <button
                  onClick={() => onOpenTerminal(agent.current_task_id!)}
                  className="w-full mt-2 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium transition-colors flex items-center justify-center gap-1.5"
                >
                  &#128421; {t({ ko: "?°ë???ë³´ê¸°", en: "View Terminal", ja: "?¿ãƒ¼?ŸãƒŠ?«è¡¨ç¤?, zh: "?¥çœ‹ç»ˆç«¯" })}
                </button>
              )}
            </div>
          )}

          {tab === "tasks" && (
            <div className="space-y-2">
              {agentTasks.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  {t({ ko: "ë°°ì •???…ë¬´ê°€ ?†ìŠµ?ˆë‹¤", en: "No assigned tasks", ja: "?²ã‚Šå½“ã¦?‰ã‚Œ?Ÿã‚¿?¹ã‚¯??‚?Šã¾?›ã‚“", zh: "?‚æ— å·²åˆ†?ä»»?? })}
                </div>
              ) : (
                agentTasks.map((taskItem) => {
                  const tSubs = subtasksByTask[taskItem.id] ?? [];
                  const isExpanded = expandedTaskId === taskItem.id;
                  const subTotal = taskItem.subtask_total ?? tSubs.length;
                  const subDone = taskItem.subtask_done ?? tSubs.filter((s) => s.status === "done").length;
                  return (
                    <div key={taskItem.id} className="bg-slate-700/30 rounded-lg p-3">
                      <button
                        onClick={() => setExpandedTaskId(isExpanded ? null : taskItem.id)}
                        className="flex items-start gap-3 w-full text-left"
                      >
                        <div
                          className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                            taskItem.status === "done"
                              ? "bg-green-500"
                              : taskItem.status === "in_progress"
                              ? "bg-blue-500"
                              : "bg-slate-500"
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-white truncate">
                            {taskItem.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {taskStatusLabel(taskItem.status, t)} Â· {taskTypeLabel(taskItem.task_type, t)}
                          </div>
                          {subTotal > 0 && (
                            <div className="flex items-center gap-2 mt-1.5">
                              <div className="flex-1 h-1 bg-slate-600 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all"
                                  style={{ width: `${Math.round((subDone / subTotal) * 100)}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-slate-400 whitespace-nowrap">
                                {subDone}/{subTotal}
                              </span>
                            </div>
                          )}
                        </div>
                      </button>
                      {isExpanded && tSubs.length > 0 && (
                        <div className="mt-2 ml-5 space-y-1 border-l border-slate-600 pl-2">
                          {tSubs.map((st) => {
                            const targetDept = st.target_department_id
                              ? departments.find(d => d.id === st.target_department_id)
                              : null;
                            return (
                              <div key={st.id} className="flex items-center gap-1.5 text-xs">
                                <span>{SUBTASK_STATUS_ICON[st.status] || '\u23F3'}</span>
                                <span className={`flex-1 truncate ${st.status === 'done' ? 'line-through text-slate-500' : 'text-slate-300'}`}>
                                  {st.title}
                                </span>
                                {targetDept && (
                                  <span
                                    className="shrink-0 rounded px-1 py-0.5 text-[10px] font-medium"
                                    style={{ backgroundColor: targetDept.color + '30', color: targetDept.color }}
                                  >
                                    {targetDept.icon} {locale === "ko" ? targetDept.name_ko : targetDept.name}
                                  </span>
                                )}
                                {st.delegated_task_id && st.status !== 'done' && (
                                  <span
                                    className="text-blue-400 shrink-0"
                                    title={t({ ko: "?„ì„??, en: "Delegated", ja: "å§”ä»»æ¸ˆã¿", zh: "å·²å§”æ´? })}
                                  >
                                    ?”—
                                  </span>
                                )}
                                {st.status === 'blocked' && st.blocked_reason && (
                                  <span className="text-red-400 text-[10px] truncate max-w-[80px]" title={st.blocked_reason}>
                                    {st.blocked_reason}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === "alba" && (
            <div className="space-y-2">
              {agentSubAgents.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  <div className="text-3xl mb-2">?§‘?ğŸ’?/div>
                  {t({ ko: "?„ì¬ ?Œë°”?ì´ ?†ìŠµ?ˆë‹¤", en: "No sub-agents currently", ja: "?¾åœ¨?µãƒ–?¨ãƒ¼?¸ã‚§?³ãƒˆ??„?¾ã›??, zh: "å½“å‰æ²¡æœ‰å­ä»£?? })}
                  <div className="text-xs mt-1 text-slate-600">
                    {t({
                      ko: "ë³‘ë ¬ ì²˜ë¦¬ ???ë™?¼ë¡œ ?Œë°”?ì´ ?Œí™˜?©ë‹ˆ??,
                      en: "Sub-agents are spawned automatically during parallel work.",
                      ja: "ä¸?ˆ—??†?‚ã«?µãƒ–?¨ãƒ¼?¸ã‚§?³ãƒˆ?Œè‡ª?•ã§?Ÿæˆ?•ã‚Œ?¾ã™??,
                      zh: "å¹¶è¡Œå¤„ç†?¶ä¼š?ªåŠ¨?Ÿæˆå­ä»£?†ã€?,
                    })}
                  </div>
                </div>
              ) : (
                agentSubAgents.map((s) => (
                  <div
                    key={s.id}
                    className={`bg-slate-700/30 rounded-lg p-3 flex items-center gap-3 ${
                      s.status === "working" ? "animate-alba-spawn" : ""
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-500/20 overflow-hidden flex items-center justify-center">
                      <img
                        src={`/sprites/${getSubAgentSpriteNum(s.id)}-D-1.png`}
                        alt={t({ ko: "?Œë°”??, en: "Sub-agent", ja: "?µãƒ–?¨ãƒ¼?¸ã‚§?³ãƒˆ", zh: "å­ä»£?? })}
                        className="w-full h-full object-cover"
                        style={{ imageRendering: "pixelated" }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-white truncate flex items-center gap-1.5">
                        <span className="text-[10px] px-1 py-0.5 rounded bg-amber-500/20 text-amber-400">
                          {t({ ko: "?Œë°”", en: "Sub", ja: "?µãƒ–", zh: "å­ä»»?? })}
                        </span>
                        {s.task}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {s.status === "working"
                          ? `?”¨ ${t({ ko: "?‘ì—…ì¤?..", en: "Working...", ja: "ä½œæ?ä¸?..", zh: "å·¥ä½œä¸?.." })}`
                          : `??${t({ ko: "?„ë£Œ", en: "Done", ja: "å®Œäº†", zh: "å®Œæˆ" })}`}
                      </div>
                    </div>
                    {s.status === "working" && (
                      <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
