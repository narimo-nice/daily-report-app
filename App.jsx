import { useState, useRef, useCallback, useEffect } from "react";

// ============================================================
// 専門工事業 職人向け 音声入力日報アプリ（試作検証版）
// プランA：ガイド型ステップ入力
// ============================================================

const SAMPLE_SITES = [
  { id: 1, customer: "株式会社伊藤工務店", project: "元町）ＧＰＣ工場 間仕切壁改修工事" },
  { id: 2, customer: "三和建設株式会社 東京本店", project: "ＧＦＦ本庄児玉工場増築改修工事（フェーズ４）" },
  { id: 3, customer: "大林組", project: "新宿駅南口再開発ビル内装工事" },
  { id: 4, customer: "清水建設", project: "横浜みなとみらい21地区オフィスビル改修" },
  { id: 5, customer: "鹿島建設", project: "品川新駅周辺地区空調設備工事" },
];

const SAMPLE_WORKERS = [
  { id: 16, name: "杉田 好野有" },
  { id: 71, name: "林本 陸" },
  { id: 23, name: "田中 一郎" },
  { id: 45, name: "佐藤 健二" },
  { id: 58, name: "山田 太郎" },
  { id: 12, name: "高橋 誠" },
  { id: 33, name: "渡辺 大輔" },
  { id: 44, name: "伊藤 翔太" },
  { id: 55, name: "中村 拓也" },
  { id: 66, name: "小林 和也" },
  { id: 77, name: "加藤 裕介" },
  { id: 88, name: "吉田 健太" },
  { id: 91, name: "松本 龍一" },
  { id: 14, name: "井上 慎吾" },
  { id: 25, name: "木村 雅人" },
  { id: 36, name: "清水 正樹" },
  { id: 47, name: "森 達也" },
  { id: 59, name: "池田 光男" },
  { id: 62, name: "橋本 浩二" },
  { id: 73, name: "阿部 勇気" },
  { id: 84, name: "石川 徹" },
  { id: 95, name: "前田 康平" },
  { id: 17, name: "藤田 義明" },
  { id: 28, name: "岡田 真一" },
  { id: 39, name: "後藤 秀樹" },
];

// 前回選択メンバーの模擬データ（実際にはlocalStorageから復元）
const LAST_USED_WORKER_IDS = [16, 71];

// ── Design Tokens ──
const theme = {
  bg: "#0F1419",
  surface: "#1A2332",
  surfaceLight: "#243447",
  accent: "#FF6B35",
  accentGlow: "rgba(255, 107, 53, 0.3)",
  success: "#2ECC71",
  successGlow: "rgba(46, 204, 113, 0.2)",
  warning: "#F39C12",
  danger: "#E74C3C",
  text: "#E8ECF1",
  textMuted: "#8899AA",
  textDim: "#556677",
  border: "#2A3A4A",
  cardBg: "linear-gradient(135deg, #1A2332 0%, #1E2D3D 100%)",
};

// ── Voice Hook ──
function useVoiceInput() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      return;
    }
    const recognition = new SR();
    recognition.lang = "ja-JP";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (e) => {
      const result = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("");
      setTranscript(result);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognitionRef.current = recognition;
  }, []);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      setTranscript("");
      setIsListening(true);
      recognitionRef.current.start();
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, [isListening]);

  return { isListening, transcript, supported, startListening, stopListening, setTranscript };
}

// ── Time Parser ──
function parseTimeFromVoice(text) {
  if (!text) return "";
  let t = text.replace(/\s/g, "");
  // 「8時30分」→「08:30」
  const m1 = t.match(/(\d{1,2})時(\d{1,2})分?/);
  if (m1) return `${m1[1].padStart(2, "0")}:${m1[2].padStart(2, "0")}`;
  // 「8時半」→「08:30」
  const m2 = t.match(/(\d{1,2})時半/);
  if (m2) return `${m2[1].padStart(2, "0")}:30`;
  // 「8時」→「08:00」
  const m3 = t.match(/(\d{1,2})時/);
  if (m3) return `${m3[1].padStart(2, "0")}:00`;
  // 「830」→「08:30」
  const m4 = t.match(/^(\d{1,2})(\d{2})$/);
  if (m4) return `${m4[1].padStart(2, "0")}:${m4[2]}`;
  return t;
}

// ── Mic Button ──
function MicButton({ isListening, onPress, size = 56 }) {
  return (
    <button
      onClick={onPress}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        border: "none",
        background: isListening
          ? `radial-gradient(circle, ${theme.danger} 0%, #C0392B 100%)`
          : `radial-gradient(circle, ${theme.accent} 0%, #E55A2B 100%)`,
        color: "#fff",
        fontSize: size * 0.4,
        cursor: "pointer",
        boxShadow: isListening
          ? `0 0 0 6px rgba(231,76,60,0.3), 0 4px 15px rgba(231,76,60,0.4)`
          : `0 4px 15px ${theme.accentGlow}`,
        transition: "all 0.3s ease",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        animation: isListening ? "pulse-ring 1.5s ease-in-out infinite" : "none",
      }}
    >
      {isListening ? "⏹" : "🎤"}
    </button>
  );
}

// ── Voice Input Field ──
function VoiceField({ label, value, onChange, placeholder, type = "text" }) {
  const voice = useVoiceInput();

  const handleMic = () => {
    if (voice.isListening) {
      voice.stopListening();
    } else {
      voice.startListening();
    }
  };

  useEffect(() => {
    if (!voice.isListening && voice.transcript) {
      const parsed = type === "time" ? parseTimeFromVoice(voice.transcript) : voice.transcript;
      onChange(parsed);
    }
  }, [voice.isListening, voice.transcript]);

  return (
    <div style={{ marginBottom: 16 }}>
      <label
        style={{
          display: "block",
          fontSize: 13,
          color: theme.textMuted,
          marginBottom: 6,
          fontWeight: 600,
          letterSpacing: "0.5px",
          textTransform: "uppercase",
        }}
      >
        {label}
      </label>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <input
          type={type === "time" ? "time" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            flex: 1,
            padding: "14px 16px",
            borderRadius: 12,
            border: `1px solid ${theme.border}`,
            background: theme.surface,
            color: theme.text,
            fontSize: 17,
            outline: "none",
            transition: "border-color 0.2s",
          }}
          onFocus={(e) => (e.target.style.borderColor = theme.accent)}
          onBlur={(e) => (e.target.style.borderColor = theme.border)}
        />
        {voice.supported && <MicButton isListening={voice.isListening} onPress={handleMic} size={48} />}
      </div>
      {voice.isListening && (
        <div
          style={{
            marginTop: 8,
            padding: "8px 12px",
            background: "rgba(255,107,53,0.1)",
            borderRadius: 8,
            fontSize: 14,
            color: theme.accent,
            border: `1px solid rgba(255,107,53,0.2)`,
          }}
        >
          🎙 認識中... {voice.transcript && `「${voice.transcript}」`}
        </div>
      )}
    </div>
  );
}

// ── Step Indicator ──
function StepIndicator({ steps, currentStep }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        gap: 4,
        padding: "16px 0",
        marginBottom: 8,
      }}
    >
      {steps.map((s, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <div
            style={{
              width: i === currentStep ? 32 : 10,
              height: 10,
              borderRadius: 5,
              background:
                i < currentStep
                  ? theme.success
                  : i === currentStep
                  ? theme.accent
                  : theme.surfaceLight,
              transition: "all 0.4s ease",
            }}
          />
        </div>
      ))}
    </div>
  );
}

// ── Worker Selection Step (Smart Search) ──
function WorkerSelectionStep({ allWorkers, selectedWorkers, onToggle, onBulkSet }) {
  const [searchText, setSearchText] = useState("");
  const voice = useVoiceInput();
  const lastUsedWorkers = allWorkers.filter((w) => LAST_USED_WORKER_IDS.includes(w.id));
  const isLastUsedApplied =
    lastUsedWorkers.length > 0 &&
    lastUsedWorkers.every((lw) => selectedWorkers.find((sw) => sw.id === lw.id)) &&
    selectedWorkers.length === lastUsedWorkers.length;

  // 音声で名前を検索
  const handleVoiceMic = () => {
    if (voice.isListening) {
      voice.stopListening();
    } else {
      voice.startListening();
    }
  };

  useEffect(() => {
    if (!voice.isListening && voice.transcript) {
      setSearchText(voice.transcript.replace(/\s/g, ""));
    }
  }, [voice.isListening, voice.transcript]);

  // 検索フィルタ（ひらがな・カタカナ・漢字・ID対応）
  const normalize = (s) => s.replace(/\s/g, "").toLowerCase();
  const filteredWorkers = searchText
    ? allWorkers.filter((w) => {
        const q = normalize(searchText);
        return (
          normalize(w.name).includes(q) ||
          String(w.id).includes(q) ||
          w.name.split(" ").some((part) => normalize(part).startsWith(q))
        );
      })
    : [];

  // 表示リスト：検索中は検索結果、それ以外は選択済み＋前回メンバーのみ（全件は出さない）
  const showingSearch = searchText.length > 0;

  // 選択済みメンバー（常に上部に表示）
  const selectedIds = selectedWorkers.map((w) => w.id);

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8, marginTop: 0 }}>
        作業メンバー
      </h2>
      <p style={{ color: theme.textMuted, fontSize: 14, marginBottom: 20, marginTop: 0 }}>
        名前を検索するか、前回のメンバーをそのまま使えます
      </p>

      {/* ── 前回メンバー一括ボタン ── */}
      {lastUsedWorkers.length > 0 && (
        <button
          onClick={() => {
            if (isLastUsedApplied) {
              onBulkSet([]);
            } else {
              onBulkSet([...lastUsedWorkers]);
            }
          }}
          style={{
            width: "100%",
            padding: "14px 18px",
            borderRadius: 14,
            border: `2px solid ${isLastUsedApplied ? theme.success : "rgba(46,204,113,0.3)"}`,
            background: isLastUsedApplied
              ? "rgba(46,204,113,0.12)"
              : "rgba(46,204,113,0.05)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 20,
            transition: "all 0.2s ease",
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: isLastUsedApplied
                ? `linear-gradient(135deg, ${theme.success}, #27AE60)`
                : "rgba(46,204,113,0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              color: isLastUsedApplied ? "#fff" : theme.success,
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            {isLastUsedApplied ? "✓" : "⟳"}
          </div>
          <div style={{ textAlign: "left", flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: theme.text }}>
              前回のメンバーで入力
            </div>
            <div style={{ fontSize: 13, color: theme.textMuted, marginTop: 2 }}>
              {lastUsedWorkers.map((w) => w.name).join("、")}
            </div>
          </div>
        </button>
      )}

      {/* ── 検索バー（音声付き） ── */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16 }}>
        <div style={{ flex: 1, position: "relative" }}>
          <span
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              fontSize: 18,
              color: theme.textDim,
              pointerEvents: "none",
            }}
          >
            🔍
          </span>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="名前 または ID で検索"
            style={{
              width: "100%",
              padding: "14px 16px 14px 42px",
              borderRadius: 12,
              border: `1px solid ${searchText ? theme.accent : theme.border}`,
              background: theme.surface,
              color: theme.text,
              fontSize: 16,
              outline: "none",
              transition: "border-color 0.2s",
            }}
          />
          {searchText && (
            <button
              onClick={() => setSearchText("")}
              style={{
                position: "absolute",
                right: 12,
                top: "50%",
                transform: "translateY(-50%)",
                background: theme.surfaceLight,
                border: "none",
                color: theme.textMuted,
                width: 24,
                height: 24,
                borderRadius: "50%",
                fontSize: 12,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ✕
            </button>
          )}
        </div>
        {voice.supported && (
          <MicButton isListening={voice.isListening} onPress={handleVoiceMic} size={48} />
        )}
      </div>
      {voice.isListening && (
        <div
          style={{
            marginBottom: 16,
            padding: "8px 12px",
            background: "rgba(255,107,53,0.1)",
            borderRadius: 8,
            fontSize: 14,
            color: theme.accent,
            border: `1px solid rgba(255,107,53,0.2)`,
          }}
        >
          🎙 名前を話してください... {voice.transcript && `「${voice.transcript}」`}
        </div>
      )}

      {/* ── 選択済みメンバー（チップ表示） ── */}
      {selectedWorkers.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 12,
              color: theme.textMuted,
              fontWeight: 700,
              marginBottom: 8,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            選択中（{selectedWorkers.length}名）
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {selectedWorkers.map((w) => (
              <button
                key={w.id}
                onClick={() => onToggle(w)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 20,
                  border: "none",
                  background: `linear-gradient(135deg, ${theme.accent}, #E55A2B)`,
                  color: "#fff",
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: `0 2px 8px ${theme.accentGlow}`,
                }}
              >
                {w.name}
                <span style={{ opacity: 0.7, fontSize: 12 }}>✕</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── 検索結果 ── */}
      {showingSearch && (
        <div>
          <div
            style={{
              fontSize: 12,
              color: theme.textMuted,
              fontWeight: 700,
              marginBottom: 8,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            検索結果（{filteredWorkers.length}件）
          </div>
          {filteredWorkers.length === 0 ? (
            <div
              style={{
                padding: "24px",
                textAlign: "center",
                color: theme.textDim,
                fontSize: 14,
              }}
            >
              「{searchText}」に該当する職人が見つかりません
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {filteredWorkers.map((w) => {
                const isSelected = selectedIds.includes(w.id);
                return (
                  <button
                    key={w.id}
                    onClick={() => onToggle(w)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 16px",
                      borderRadius: 12,
                      border: `1.5px solid ${isSelected ? theme.accent : theme.border}`,
                      background: isSelected ? "rgba(255,107,53,0.08)" : theme.surface,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        background: isSelected
                          ? `linear-gradient(135deg, ${theme.accent}, #E55A2B)`
                          : theme.surfaceLight,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 15,
                        fontWeight: 800,
                        color: isSelected ? "#fff" : theme.textMuted,
                        flexShrink: 0,
                      }}
                    >
                      {isSelected ? "✓" : w.name[0]}
                    </div>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: theme.text }}>
                        {w.name}
                      </span>
                      <span style={{ fontSize: 12, color: theme.textDim, marginLeft: 8 }}>
                        ID:{w.id}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── 未検索時のヒント ── */}
      {!showingSearch && selectedWorkers.length === 0 && (
        <div
          style={{
            padding: "32px 20px",
            textAlign: "center",
            color: theme.textDim,
            fontSize: 14,
            lineHeight: 1.8,
          }}
        >
          上の「前回のメンバーで入力」をタップするか、
          <br />
          検索バーで名前・IDを入力してください
        </div>
      )}
    </div>
  );
}

// ── Work Block Component ──
function WorkBlockCard({ block, index, onUpdate, onRemove }) {
  const updateField = (field, value) => {
    onUpdate(index, { ...block, [field]: value });
  };

  return (
    <div
      style={{
        background: theme.cardBg,
        border: `1px solid ${theme.border}`,
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: `linear-gradient(135deg, ${theme.accent}, #E55A2B)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
              fontWeight: 800,
              color: "#fff",
            }}
          >
            {index + 1}
          </div>
          <span style={{ fontSize: 16, fontWeight: 700, color: theme.text }}>
            現場 {index + 1}
          </span>
        </div>
        {index > 0 && (
          <button
            onClick={() => onRemove(index)}
            style={{
              background: "rgba(231,76,60,0.15)",
              border: `1px solid rgba(231,76,60,0.3)`,
              color: theme.danger,
              borderRadius: 8,
              padding: "6px 12px",
              fontSize: 13,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            削除
          </button>
        )}
      </div>

      {/* 現場選択 */}
      <div style={{ marginBottom: 16 }}>
        <label
          style={{
            display: "block",
            fontSize: 13,
            color: theme.textMuted,
            marginBottom: 6,
            fontWeight: 600,
            letterSpacing: "0.5px",
            textTransform: "uppercase",
          }}
        >
          顧客名 ～ 工事名称
        </label>
        <select
          value={block.siteId || ""}
          onChange={(e) => {
            const site = SAMPLE_SITES.find((s) => s.id === Number(e.target.value));
            updateField("siteId", site ? site.id : "");
            updateField("siteName", site ? `${site.customer} ～ ${site.project}` : "");
          }}
          style={{
            width: "100%",
            padding: "14px 16px",
            borderRadius: 12,
            border: `1px solid ${theme.border}`,
            background: theme.surface,
            color: theme.text,
            fontSize: 15,
            outline: "none",
            appearance: "none",
            cursor: "pointer",
          }}
        >
          <option value="">現場を選択してください</option>
          {SAMPLE_SITES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.customer} ～ {s.project}
            </option>
          ))}
        </select>
      </div>

      {/* 移動時間 */}
      <div
        style={{
          background: "rgba(255,255,255,0.03)",
          borderRadius: 12,
          padding: 16,
          marginBottom: 12,
          border: `1px solid ${theme.border}`,
        }}
      >
        <div style={{ fontSize: 13, color: theme.textMuted, fontWeight: 700, marginBottom: 10 }}>
          🚗 移動
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <VoiceField label="開始" value={block.moveStart || ""} onChange={(v) => updateField("moveStart", v)} placeholder="8:00" type="time" />
          </div>
          <div style={{ flex: 1 }}>
            <VoiceField label="終了" value={block.moveEnd || ""} onChange={(v) => updateField("moveEnd", v)} placeholder="8:30" type="time" />
          </div>
        </div>
      </div>

      {/* 作業時間 */}
      <div
        style={{
          background: "rgba(255,255,255,0.03)",
          borderRadius: 12,
          padding: 16,
          marginBottom: 12,
          border: `1px solid ${theme.border}`,
        }}
      >
        <div style={{ fontSize: 13, color: theme.textMuted, fontWeight: 700, marginBottom: 10 }}>
          🔨 作業
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <VoiceField label="開始" value={block.workStart || ""} onChange={(v) => updateField("workStart", v)} placeholder="8:30" type="time" />
          </div>
          <div style={{ flex: 1 }}>
            <VoiceField label="終了" value={block.workEnd || ""} onChange={(v) => updateField("workEnd", v)} placeholder="17:00" type="time" />
          </div>
        </div>
      </div>

      {/* 作業内容 */}
      <div
        style={{
          background: "rgba(255,255,255,0.03)",
          borderRadius: 12,
          padding: 16,
          marginBottom: 12,
          border: `1px solid ${theme.border}`,
        }}
      >
        <div style={{ fontSize: 13, color: theme.textMuted, fontWeight: 700, marginBottom: 10 }}>
          📝 作業内容
        </div>
        <VoiceField
          label=""
          value={block.workDescription || ""}
          onChange={(v) => updateField("workDescription", v)}
          placeholder="例：間仕切壁のボード貼り、コーキング処理"
          type="text"
        />
      </div>

      {/* 休憩 */}
      {(block.breaks || [{ start: "", end: "" }]).map((brk, bi) => (
        <div
          key={bi}
          style={{
            background: "rgba(255,255,255,0.03)",
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            border: `1px solid ${theme.border}`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <div style={{ fontSize: 13, color: theme.textMuted, fontWeight: 700 }}>
              ☕ 休憩 {bi + 1}
            </div>
            {bi > 0 && (
              <button
                onClick={() => {
                  const newBreaks = [...(block.breaks || [])];
                  newBreaks.splice(bi, 1);
                  updateField("breaks", newBreaks);
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: theme.danger,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                ✕ 削除
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <VoiceField
                label="開始"
                value={brk.start}
                onChange={(v) => {
                  const newBreaks = [...(block.breaks || [{ start: "", end: "" }])];
                  newBreaks[bi] = { ...newBreaks[bi], start: v };
                  updateField("breaks", newBreaks);
                }}
                placeholder="12:00"
                type="time"
              />
            </div>
            <div style={{ flex: 1 }}>
              <VoiceField
                label="終了"
                value={brk.end}
                onChange={(v) => {
                  const newBreaks = [...(block.breaks || [{ start: "", end: "" }])];
                  newBreaks[bi] = { ...newBreaks[bi], end: v };
                  updateField("breaks", newBreaks);
                }}
                placeholder="13:00"
                type="time"
              />
            </div>
          </div>
        </div>
      ))}
      <button
        onClick={() => {
          const newBreaks = [...(block.breaks || [{ start: "", end: "" }]), { start: "", end: "" }];
          updateField("breaks", newBreaks);
        }}
        style={{
          width: "100%",
          padding: "10px",
          borderRadius: 10,
          border: `1px dashed ${theme.border}`,
          background: "transparent",
          color: theme.textMuted,
          fontSize: 14,
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        + 休憩を追加
      </button>
    </div>
  );
}

// ── Preview Component ──
function ReportPreview({ data, onBack, onSubmit }) {
  const today = new Date();
  const dateStr = `${today.getMonth() + 1}月${today.getDate()}日`;
  const workerNames = data.workers.map((w) => `${w.name}（${w.id}）`).join("　");

  return (
    <div>
      <div
        style={{
          background: theme.cardBg,
          border: `1px solid ${theme.border}`,
          borderRadius: 16,
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "linear-gradient(135deg, #FF6B35, #E55A2B)",
            padding: "16px 20px",
          }}
        >
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", fontWeight: 600 }}>日 報</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginTop: 4 }}>
            {dateStr}　　{workerNames}
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: 20 }}>
          {data.blocks.map((block, i) => (
            <div key={i}>
              {/* 移動 */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "10px 0",
                  borderBottom: `1px solid ${theme.border}`,
                }}
              >
                <span style={{ color: theme.textMuted, fontSize: 14 }}>🚗 移動</span>
                <span style={{ color: theme.text, fontSize: 14 }}>
                  {block.moveStart || "--:--"} ～ {block.moveEnd || "--:--"}
                </span>
              </div>

              {/* 現場 */}
              <div
                style={{
                  padding: "12px 0 8px",
                  borderBottom: `1px solid ${theme.border}`,
                }}
              >
                <div style={{ color: theme.accent, fontSize: 15, fontWeight: 700 }}>
                  {block.siteName || "（未選択）"}
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: 8,
                  }}
                >
                  <span style={{ color: theme.textMuted, fontSize: 14 }}>🔨 作業</span>
                  <span style={{ color: theme.text, fontSize: 14 }}>
                    {block.workStart || "--:--"} ～ {block.workEnd || "--:--"}
                  </span>
                </div>
                {block.workDescription && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: "8px 12px",
                      background: "rgba(255,255,255,0.03)",
                      borderRadius: 8,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    <span style={{ color: theme.textMuted, fontSize: 12 }}>📝 作業内容：</span>
                    <div style={{ color: theme.text, fontSize: 14, marginTop: 4, lineHeight: 1.5 }}>
                      {block.workDescription}
                    </div>
                  </div>
                )}
                {(block.breaks || []).map((brk, bi) => (
                  <div
                    key={bi}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: 6,
                    }}
                  >
                    <span style={{ color: theme.textMuted, fontSize: 14 }}>
                      ☕ 休憩{bi + 1}
                    </span>
                    <span style={{ color: theme.text, fontSize: 14 }}>
                      {brk.start || "--:--"} ～ {brk.end || "--:--"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
        <button
          onClick={onBack}
          style={{
            flex: 1,
            padding: "16px",
            borderRadius: 14,
            border: `1px solid ${theme.border}`,
            background: theme.surface,
            color: theme.text,
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          ← 修正する
        </button>
        <button
          onClick={onSubmit}
          style={{
            flex: 1,
            padding: "16px",
            borderRadius: 14,
            border: "none",
            background: `linear-gradient(135deg, ${theme.success}, #27AE60)`,
            color: "#fff",
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: `0 4px 15px ${theme.successGlow}`,
          }}
        >
          提出する ✓
        </button>
      </div>
    </div>
  );
}

// ── Main App ──
export default function DailyReportApp() {
  const STEPS = ["職人", "作業", "確認"];
  const [step, setStep] = useState(0);
  const [selectedWorkers, setSelectedWorkers] = useState([]);
  const [blocks, setBlocks] = useState([
    { siteId: "", siteName: "", moveStart: "", moveEnd: "", workStart: "", workEnd: "", workDescription: "", breaks: [{ start: "", end: "" }] },
  ]);
  const [submitted, setSubmitted] = useState(false);

  const toggleWorker = (worker) => {
    setSelectedWorkers((prev) =>
      prev.find((w) => w.id === worker.id)
        ? prev.filter((w) => w.id !== worker.id)
        : [...prev, worker]
    );
  };

  const updateBlock = (index, newBlock) => {
    const newBlocks = [...blocks];
    newBlocks[index] = newBlock;
    setBlocks(newBlocks);
  };

  const removeBlock = (index) => {
    setBlocks(blocks.filter((_, i) => i !== index));
  };

  const addBlock = () => {
    setBlocks([
      ...blocks,
      { siteId: "", siteName: "", moveStart: "", moveEnd: "", workStart: "", workEnd: "", workDescription: "", breaks: [{ start: "", end: "" }] },
    ]);
  };

  if (submitted) {
    return (
      <div style={{ minHeight: "100vh", background: theme.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "'Noto Sans JP', 'Hiragino Sans', sans-serif" }}>
        <div style={{ textAlign: "center", maxWidth: 400 }}>
          <div style={{ fontSize: 72, marginBottom: 20 }}>✅</div>
          <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 800, marginBottom: 12 }}>
            日報を提出しました
          </h2>
          <p style={{ color: theme.textMuted, fontSize: 15, lineHeight: 1.6, marginBottom: 30 }}>
            お疲れ様でした。日報が正常に送信されました。
          </p>
          <button
            onClick={() => {
              setSubmitted(false);
              setStep(0);
              setSelectedWorkers([]);
              setBlocks([{ siteId: "", siteName: "", moveStart: "", moveEnd: "", workStart: "", workEnd: "", workDescription: "", breaks: [{ start: "", end: "" }] }]);
            }}
            style={{
              padding: "16px 40px",
              borderRadius: 14,
              border: "none",
              background: `linear-gradient(135deg, ${theme.accent}, #E55A2B)`,
              color: "#fff",
              fontSize: 16,
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: `0 4px 15px ${theme.accentGlow}`,
            }}
          >
            新しい日報を作成
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: theme.bg,
        fontFamily: "'Noto Sans JP', 'Hiragino Sans', sans-serif",
        color: theme.text,
        maxWidth: 480,
        margin: "0 auto",
        padding: "0 0 100px 0",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700;800;900&display=swap');
        @keyframes pulse-ring {
          0% { box-shadow: 0 0 0 0 rgba(231,76,60,0.5), 0 4px 15px rgba(231,76,60,0.4); }
          70% { box-shadow: 0 0 0 12px rgba(231,76,60,0), 0 4px 15px rgba(231,76,60,0.4); }
          100% { box-shadow: 0 0 0 0 rgba(231,76,60,0), 0 4px 15px rgba(231,76,60,0.4); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        * { box-sizing: border-box; }
        input, select, button { font-family: inherit; }
        select option { background: ${theme.surface}; color: ${theme.text}; }
      `}</style>

      {/* ── Header ── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(255,107,53,0.12) 0%, transparent 100%)",
          padding: "20px 20px 12px",
          position: "sticky",
          top: 0,
          zIndex: 10,
          backdropFilter: "blur(20px)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: `linear-gradient(135deg, ${theme.accent}, #E55A2B)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 20,
            }}
          >
            📋
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.5px" }}>日報入力</div>
            <div style={{ fontSize: 12, color: theme.textMuted }}>
              {new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric", weekday: "short" })}
            </div>
          </div>
        </div>
        <StepIndicator steps={STEPS} currentStep={step} />
        <div style={{ textAlign: "center", fontSize: 13, color: theme.textMuted, fontWeight: 600 }}>
          STEP {step + 1} / {STEPS.length}　—　{STEPS[step]}
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ padding: "20px", animation: "slideUp 0.4s ease" }} key={step}>
        {/* STEP 0: 職人選択 */}
        {step === 0 && (
          <WorkerSelectionStep
            allWorkers={SAMPLE_WORKERS}
            selectedWorkers={selectedWorkers}
            onToggle={toggleWorker}
            onBulkSet={setSelectedWorkers}
          />
        )}

        {/* STEP 1: 作業入力 */}
        {step === 1 && (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8, marginTop: 0 }}>
              作業内容
            </h2>
            <p style={{ color: theme.textMuted, fontSize: 14, marginBottom: 24, marginTop: 0 }}>
              現場ごとに移動・作業・休憩の時間を入力してください。
              <br />
              🎤ボタンで音声入力できます（例：「8時30分」）
            </p>

            {blocks.map((block, i) => (
              <WorkBlockCard
                key={i}
                block={block}
                index={i}
                onUpdate={updateBlock}
                onRemove={removeBlock}
              />
            ))}

            <button
              onClick={addBlock}
              style={{
                width: "100%",
                padding: "16px",
                borderRadius: 14,
                border: `2px dashed ${theme.border}`,
                background: "transparent",
                color: theme.accent,
                fontSize: 16,
                fontWeight: 700,
                cursor: "pointer",
                marginTop: 8,
              }}
            >
              + 現場を追加
            </button>
          </div>
        )}

        {/* STEP 2: 確認 */}
        {step === 2 && (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8, marginTop: 0 }}>
              日報プレビュー
            </h2>
            <p style={{ color: theme.textMuted, fontSize: 14, marginBottom: 24, marginTop: 0 }}>
              内容を確認して提出してください
            </p>
            <ReportPreview
              data={{ workers: selectedWorkers, blocks }}
              onBack={() => setStep(1)}
              onSubmit={() => setSubmitted(true)}
            />
          </div>
        )}
      </div>

      {/* ── Bottom Navigation ── */}
      {step < 2 && (
        <div
          style={{
            position: "fixed",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            width: "100%",
            maxWidth: 480,
            padding: "16px 20px",
            background: "linear-gradient(180deg, transparent, rgba(15,20,25,0.95) 30%)",
            backdropFilter: "blur(20px)",
            zIndex: 20,
          }}
        >
          <div style={{ display: "flex", gap: 12 }}>
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                style={{
                  flex: 1,
                  padding: "16px",
                  borderRadius: 14,
                  border: `1px solid ${theme.border}`,
                  background: theme.surface,
                  color: theme.text,
                  fontSize: 16,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ← 戻る
              </button>
            )}
            <button
              onClick={() => setStep(step + 1)}
              disabled={step === 0 && selectedWorkers.length === 0}
              style={{
                flex: step === 0 ? 1 : 2,
                padding: "16px",
                borderRadius: 14,
                border: "none",
                background:
                  step === 0 && selectedWorkers.length === 0
                    ? theme.surfaceLight
                    : `linear-gradient(135deg, ${theme.accent}, #E55A2B)`,
                color: step === 0 && selectedWorkers.length === 0 ? theme.textDim : "#fff",
                fontSize: 16,
                fontWeight: 700,
                cursor: step === 0 && selectedWorkers.length === 0 ? "not-allowed" : "pointer",
                boxShadow:
                  step === 0 && selectedWorkers.length === 0
                    ? "none"
                    : `0 4px 15px ${theme.accentGlow}`,
              }}
            >
              次へ →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
