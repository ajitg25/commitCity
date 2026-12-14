"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Ghost, LogIn, X } from "lucide-react";
import {
  HAIR_COLORS,
  RESIDENT_ARCHETYPES,
  SHIRT_COLORS,
  SKIN_COLORS,
} from "@/lib/residents/rules";
import { guestAvatarDefaults, saveLocalAvatar } from "@/lib/residents/local";
import type { LocalAvatarConfig } from "@/types/resident";

interface AvatarPickerProps {
  open: boolean;
  onClose: () => void;
  /** Called with the freshly chosen look once the visitor becomes visible. */
  onSaved: (config: LocalAvatarConfig) => void;
  /** Optional GitHub link-up shown as a secondary action for later. */
  onSignIn?: () => void;
}

/**
 * "Become visible" flow for every visitor — no login needed. They pick an
 * archetype and colours, land on the street next to the plaza as their own
 * avatar, and can roam the city in Walk mode. Linking GitHub is offered as an
 * optional next step.
 */
export function AvatarPicker({
  open,
  onClose,
  onSaved,
  onSignIn,
}: AvatarPickerProps) {
  const [archetype, setArchetype] = useState<LocalAvatarConfig["archetype"]>(
    guestAvatarDefaults().archetype,
  );
  const [shirtColor, setShirtColor] = useState(guestAvatarDefaults().shirtColor);
  const [hairColor, setHairColor] = useState(guestAvatarDefaults().hairColor);
  const [skinColor, setSkinColor] = useState(guestAvatarDefaults().skinColor);

  const save = () => {
    const config: LocalAvatarConfig = {
      archetype,
      shirtColor,
      hairColor,
      skinColor,
      username: null,
      statusEmoji: null,
      statusText: null,
    };
    saveLocalAvatar(config);
    onSaved(config);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[#04091a]/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.94, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="w-full max-w-md rounded-2xl border border-emerald-400/25 bg-[#070f20]/97 p-5 text-slate-100 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <Ghost className="h-5 w-5 text-emerald-300" />
                  Become visible on the street
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Choose your avatar — no sign-in needed. You land next to the
                  plaza and can roam the city right away.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close avatar picker"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Archetype
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {RESIDENT_ARCHETYPES.map((spec) => (
                    <button
                      key={spec.id}
                      type="button"
                      title={spec.blurb}
                      onClick={() => setArchetype(spec.id)}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                        archetype === spec.id
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                      }`}
                    >
                      {spec.emoji} {spec.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ["Shirt", SHIRT_COLORS, shirtColor, setShirtColor],
                    ["Hair", HAIR_COLORS, hairColor, setHairColor],
                    ["Skin", SKIN_COLORS, skinColor, setSkinColor],
                  ] as const
                ).map(([label, palette, value, setter]) => (
                  <div key={label}>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {label}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {palette.map((color) => (
                        <button
                          key={color}
                          type="button"
                          aria-label={`${label} ${color}`}
                          onClick={() => setter(color)}
                          className={`h-6 w-6 rounded-lg border transition ${
                            value === color
                              ? "border-white ring-2 ring-emerald-400"
                              : "border-white/15 hover:border-white/40"
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2 border-t border-slate-400/15 pt-4">
                <button
                  type="button"
                  onClick={save}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                >
                  Get my avatar & roam the street
                </button>
                {onSignIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-400/25 bg-slate-800/80 px-3.5 py-2 text-[11px] font-medium text-slate-300 transition hover:bg-slate-700"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Later: link GitHub to keep this avatar everywhere
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
