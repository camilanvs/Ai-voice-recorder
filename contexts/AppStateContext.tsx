import React, { createContext, useContext, useState, useMemo } from "react";
import { FontSizeOption } from "@/constants/theme";

type AppStateContextValue = {
  text: string;
  setText: (text: string) => void;
  fontSize: FontSizeOption;
  setFontSize: (size: FontSizeOption) => void;
  readingMode: boolean;
  setReadingMode: (value: boolean) => void;
  recordingUri: string | null;
  setRecordingUri: (uri: string | null) => void;
  recordingDurationMillis: number;
  setRecordingDurationMillis: (millis: number) => void;
};

const AppStateContext = createContext<AppStateContextValue | undefined>(
  undefined
);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [text, setText] = useState("");
  const [fontSize, setFontSize] = useState<FontSizeOption>("medium");
  const [readingMode, setReadingMode] = useState(false);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [recordingDurationMillis, setRecordingDurationMillis] = useState(0);

  const value = useMemo(
    () => ({
      text,
      setText,
      fontSize,
      setFontSize,
      readingMode,
      setReadingMode,
      recordingUri,
      setRecordingUri,
      recordingDurationMillis,
      setRecordingDurationMillis,
    }),
    [text, fontSize, readingMode, recordingUri, recordingDurationMillis]
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}
