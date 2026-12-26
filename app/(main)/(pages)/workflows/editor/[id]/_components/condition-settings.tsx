"use client";
import { describeRule, FILE_TYPES, type Rule, RULE_KINDS } from "@/lib/engine/rules";
import React from "react";

const field = "h-9 rounded-lg border border-input bg-background px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function ConditionSettings({ rule, onChange }: { rule?: Rule; onChange: (rule: Rule) => void }) {
  const kind = rule?.kind ?? "type_is";
  const value = rule?.value ?? "";

  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex flex-col gap-1.5">
        Only continue if
        <select
          className={field}
          value={kind}
          onChange={(e) => onChange({ kind: e.target.value, value: "" })}
        >
          {RULE_KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label.toLowerCase()}
            </option>
          ))}
        </select>
      </label>
      {kind === "type_is" ? (
        <select aria-label="File type" className={field} value={value} onChange={(e) => onChange({ kind, value: e.target.value })}>
          <option value="" disabled>
            Choose a type
          </option>
          {FILE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          aria-label="Text to look for"
          placeholder="invoice"
          maxLength={100}
          className={field}
          value={value}
          onChange={(e) => onChange({ kind, value: e.target.value })}
        />
      )}
      <p className="text-muted-foreground">
        {describeRule(rule)
          ? "Blocks below this one run only for matching files. Capital letters don't matter."
          : "Until this is filled in, nothing below this block runs."}
      </p>
    </div>
  );
}
