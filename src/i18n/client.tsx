"use client";

import React, { createContext, useContext } from "react";
import type { AppLocale, Dictionary } from "./types";
import { bn } from "./bn";
import { en } from "./en";

interface I18nContextValue {
  locale: AppLocale;
  t: Dictionary;
}

const I18nContext = createContext<I18nContextValue>({ locale: "bn", t: bn });

export function I18nProvider({
  locale,
  children,
}: {
  locale: AppLocale;
  children: React.ReactNode;
}) {
  const value: I18nContextValue = {
    locale,
    t: locale === "en" ? en : bn,
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
