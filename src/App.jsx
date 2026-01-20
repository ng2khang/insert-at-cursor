import React, { useMemo, useRef, useState } from "react";
import {
  Layout,
  Card,
  Typography,
  List,
  Button,
  Input,
  Space,
  Divider,
  Tag,
  message,
  InputNumber,
  Radio,
} from "antd";

const { Header, Content } = Layout;
const { Title, Text } = Typography;

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

/**
 * Insert helper for plain textarea
 * - respects selectionStart/End
 * - if not focused and selection is 0/0 => append to end (airbag)
 * - normalizes newline (optional, tuned for OTA blocks)
 */
function insertIntoTextarea({
  el,
  currentValue,
  insertText,
  onNextValue,
  onInsertedRange,
  normalizeNewline = true,
}) {
  if (!el) {
    // no DOM -> append end
    const normalizedBlock = (currentValue.endsWith("\n") ? "" : "\n") + insertText + "\n";
    const next = currentValue + normalizedBlock;
    const start = next.length - normalizedBlock.length;
    const end = next.length;
    onNextValue(next);
    onInsertedRange({ start, end, caret: end });
    return;
  }

  const hasSelection =
    typeof el.selectionStart === "number" &&
    typeof el.selectionEnd === "number" &&
    el.selectionEnd >= el.selectionStart;

  let start = hasSelection ? el.selectionStart : currentValue.length;
  let end = hasSelection ? el.selectionEnd : currentValue.length;

  // Airbag: if not focused AND selection is 0/0 but value exists, treat as append
  const isFocused = document.activeElement === el;
  if (!isFocused && start === 0 && end === 0 && currentValue.length > 0) {
    start = currentValue.length;
    end = currentValue.length;
  }

  const prefix = currentValue.slice(0, start);
  const suffix = currentValue.slice(end);

  let normalized = insertText;

  if (normalizeNewline) {
    // keep OTA blocks clean: put on new line boundary
    const needsLeadingNewline = prefix.length > 0 && !prefix.endsWith("\n");
    normalized =
      (needsLeadingNewline ? "\n" : "") + insertText + (insertText.endsWith("\n") ? "" : "\n");
  }

  const next = prefix + normalized + suffix;

  const insertStart = prefix.length;
  const insertEnd = insertStart + normalized.length;

  onNextValue(next);

  // After state update, move caret to end of inserted block
  requestAnimationFrame(() => {
    el.focus();
    const caretPos = clamp(insertEnd, 0, next.length);
    el.setSelectionRange(caretPos, caretPos);
    onInsertedRange({ start: insertStart, end: insertEnd, caret: caretPos });

    // Rough scroll (good enough for demo)
    const before = next.slice(0, insertStart);
    const line = before.split("\n").length;
    const approxLineHeight = 20;
    el.scrollTop = Math.max(0, (line - 3) * approxLineHeight);
  });
}

export default function App() {
  // 2 textareas
  const [titleValue, setTitleValue] = useState("【プランタイトル】\n[CURSOR_TEST_START]\n[CURSOR_TEST_END]\n");
  const [contentValue, setContentValue] = useState(
    "【プラン内容】\nここに文章を入力します。\n\n- Amenity\n- Sauna\n- Workspace\n"
  );

  // which textbox to insert into
  const [target, setTarget] = useState("content"); // "title" | "content"

  // selection inputs (apply to the current target field)
  const [selStart, setSelStart] = useState(0);
  const [selEnd, setSelEnd] = useState(0);

  // highlight preview (for last inserted field)
  const [lastInsert, setLastInsert] = useState(null);
  // lastInsert: { field: "title"|"content", start, end }

  const titleRef = useRef(null);
  const contentRef = useRef(null);

  const mTexts = useMemo(
    () => [
      {
        key: "building",
        label: "建築について",
        body:
          "<<<M_TEXT_START>>>\n建築・Design：落ち着いたトーンの空間設計で、長期滞在でも疲れにくい設計です。\n<<<M_TEXT_END>>>",
      },
      {
        key: "sauna",
        label: "サウナについて",
        body:
          "<<<M_TEXT_START>>>\nサウナ・Sauna：仕事終わりに整える静かなサウナ。混雑しない時間帯の案内も可能です。\n<<<M_TEXT_END>>>",
      },
      {
        key: "breakfast",
        label: "朝食について",
        body:
          "<<<M_TEXT_START>>>\n朝食・Meal：シンプルなセットメニューをご用意。毎日安定したクオリティで提供します。\n<<<M_TEXT_END>>>",
      },
      {
        key: "vi",
        label: "VI (Vietnamese)",
        body:
          "<<<M_TEXT_START>>>\nKhông gian yên tĩnh, phù hợp lưu trú dài ngày. Bàn làm việc rộng và ánh sáng tốt.\n<<<M_TEXT_END>>>",
      },
    ],
    []
  );

  const getEl = (field) => {
    const ref = field === "title" ? titleRef.current : contentRef.current;
    return ref?.resizableTextArea?.textArea || null;
  };

  const getValue = (field) => (field === "title" ? titleValue : contentValue);
  const setValue = (field, next) => (field === "title" ? setTitleValue(next) : setContentValue(next));

  const focusField = (field) => {
    const el = getEl(field);
    if (el) el.focus();
  };

  // When user clicks/selects in either textarea => sync target + S/E
  const syncSelectionFromDom = (field) => {
    const el = getEl(field);
    if (!el) return;

    setTarget(field);

    if (typeof el.selectionStart === "number" && typeof el.selectionEnd === "number") {
      setSelStart(el.selectionStart);
      setSelEnd(el.selectionEnd);
    }
  };

  const applySelection = () => {
    const el = getEl(target);
    if (!el) return;

    const current = getValue(target);
    const start = clamp(Number(selStart) || 0, 0, current.length);
    const end = clamp(Number(selEnd) || 0, 0, current.length);
    const a = Math.min(start, end);
    const b = Math.max(start, end);

    el.focus();
    el.setSelectionRange(a, b);
    message.success(`Applied selection on ${target}: ${a} → ${b}`);
  };

  const insertAtCursor = (insertText) => {
    const field = target;
    const el = getEl(field);
    const current = getValue(field);

    insertIntoTextarea({
      el,
      currentValue: current,
      insertText,
      onNextValue: (next) => setValue(field, next),
      onInsertedRange: ({ start, end, caret }) => {
        setLastInsert({ field, start, end });
        setSelStart(caret);
        setSelEnd(caret);
      },
      normalizeNewline: true,
    });
  };

  const insertTestMarker = () => {
    insertAtCursor("[INSERT_TEST_MARKER]");
    message.success(`Inserted marker into: ${target}`);
  };

  const highlightPreview = () => {
    if (!lastInsert) return null;
    const { field, start, end } = lastInsert;
    const v = getValue(field);

    const before = v.slice(0, start);
    const mid = v.slice(start, end);
    const after = v.slice(end);

    return (
      <Card size="small" title={`Preview highlight (${field})`} style={{ marginTop: 12 }}>
        <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {before}
          <span style={{ background: "rgba(255, 230, 0, 0.35)" }}>{mid}</span>
          {after}
        </pre>
      </Card>
    );
  };

  const currentLen = getValue(target).length;

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Header style={{ background: "#fff", borderBottom: "1px solid #eee" }}>
        <Space>
          <Title level={4} style={{ margin: 0 }}>
            Insert at Cursor Demo (2 textareas)
          </Title>
          <Tag color="blue">AntD</Tag>
          <Tag color="green">Insert at cursor</Tag>
          <Tag color="orange">2 textbox</Tag>
        </Space>
      </Header>

      <Content style={{ padding: 16 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 0.8fr",
            gap: 12,
            alignItems: "start",
          }}
        >
          {/* Left: Editors */}
          <Card
            title={
              <Space wrap split={<Divider type="vertical" />}>
                <Text strong>Target</Text>
                <Radio.Group value={target} onChange={(e) => setTarget(e.target.value)}>
                  <Radio.Button value="title">プランタイトル</Radio.Button>
                  <Radio.Button value="content">プラン内容</Radio.Button>
                </Radio.Group>

                <Button onClick={() => focusField(target)}>Focus target</Button>
                <Button onClick={insertTestMarker}>Insert marker</Button>

                <Divider type="vertical" />

                <Text type="secondary">Selection (for target)</Text>
                <InputNumber
                  size="small"
                  min={0}
                  max={currentLen}
                  value={selStart}
                  onChange={(v) => setSelStart(v ?? 0)}
                  style={{ width: 120 }}
                  addonBefore="S"
                />
                <InputNumber
                  size="small"
                  min={0}
                  max={currentLen}
                  value={selEnd}
                  onChange={(v) => setSelEnd(v ?? 0)}
                  style={{ width: 120 }}
                  addonBefore="E"
                />
                <Button onClick={applySelection}>Apply</Button>

                <Button
                  onClick={() => {
                    setSelStart(0);
                    setSelEnd(0);
                    requestAnimationFrame(applySelection);
                  }}
                >
                  Go 0
                </Button>

                <Button
                  onClick={() => {
                    setSelStart(currentLen);
                    setSelEnd(currentLen);
                    requestAnimationFrame(applySelection);
                  }}
                >
                  Go End
                </Button>
              </Space>
            }
          >
            <Text type="secondary">
              Tip: Click/drag inside either textarea to set target + update S/E automatically. Or type S/E → Apply.
              Then click a m_text “← Insert”.
            </Text>

            <Divider />

            <Text strong>プランタイトル</Text>
            <div style={{ marginTop: 8, marginBottom: 16 }}>
              <Input.TextArea
                ref={titleRef}
                value={titleValue}
                onChange={(e) => setTitleValue(e.target.value)}
                onClick={() => syncSelectionFromDom("title")}
                onSelect={() => syncSelectionFromDom("title")}
                onKeyUp={() => syncSelectionFromDom("title")}
                autoSize={{ minRows: 4, maxRows: 8 }}
                placeholder="Title textarea..."
              />
            </div>

            <Text strong>プラン内容</Text>
            <div style={{ marginTop: 8 }}>
              <Input.TextArea
                ref={contentRef}
                value={contentValue}
                onChange={(e) => setContentValue(e.target.value)}
                onClick={() => syncSelectionFromDom("content")}
                onSelect={() => syncSelectionFromDom("content")}
                onKeyUp={() => syncSelectionFromDom("content")}
                autoSize={{ minRows: 12, maxRows: 20 }}
                placeholder="Content textarea..."
              />
            </div>

            {highlightPreview()}
          </Card>

          {/* Right: m_text list */}
          <Card title="m_text modules (source)">
            <Text type="secondary">
              Current target: <b>{target}</b>. Click “← Insert” to insert at cursor/selection of that target textarea.
            </Text>

            <List
              style={{ marginTop: 12 }}
              itemLayout="vertical"
              dataSource={mTexts}
              renderItem={(item) => (
                <List.Item
                  key={item.key}
                  actions={[
                    <Button key="insert" type="primary" onClick={() => insertAtCursor(item.body)}>
                      ← Insert
                    </Button>,
                    <Button
                      key="copy"
                      onClick={async () => {
                        await navigator.clipboard.writeText(item.body);
                        message.success("Copied to clipboard");
                      }}
                    >
                      Copy
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    title={<Text strong>{item.label}</Text>}
                    description={<Text type="secondary">Insert block with markers to validate UX.</Text>}
                  />
                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      margin: 0,
                      background: "#fafafa",
                      padding: 10,
                      borderRadius: 8,
                    }}
                  >
                    {item.body}
                  </pre>
                </List.Item>
              )}
            />
          </Card>
        </div>
      </Content>
    </Layout>
  );
}
