"use client";

export default function ConversationSelectionCheckbox({ value, label }: { value: string; label: string }) {
  return (
    <input
      data-conversation-select="true"
      type="checkbox"
      value={value}
      aria-label={label}
      onChange={(event) => {
        event.currentTarget.dispatchEvent(new CustomEvent("conversation-selection-change", { bubbles: true }));
      }}
      className="h-4 w-4 shrink-0 rounded border-slate-300 accent-[#1E40AF]"
    />
  );
}
