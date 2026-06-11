import { useCallback, useEffect, useRef, useState } from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAppState } from "@/contexts/AppStateContext";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { DARK_THEME, FONT_SIZES, FontSizeOption, LIGHT_THEME } from "@/constants/theme";
import { formatDuration } from "@/utils/format";
import { ONBOARDING_STORAGE_KEY } from "./onboarding";

const FONT_SIZE_OPTIONS: { key: FontSizeOption; label: string }[] = [
  { key: "small", label: "P" },
  { key: "medium", label: "M" },
  { key: "large", label: "G" },
];

export default function MainScreen() {
  const {
    text,
    setText,
    fontSize,
    setFontSize,
    readingMode,
    setReadingMode,
    setRecordingUri,
    setRecordingDurationMillis,
  } = useAppState();

  const {
    recorderState,
    durationMillis,
    permissionDenied,
    start,
    pause,
    resume,
    stop,
    reset,
    openSettings,
  } = useAudioRecorder();

  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const blinkOpacity = useRef(1);
  const [, forceBlinkRender] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_STORAGE_KEY).then((value) => {
      if (!value) {
        router.replace("/onboarding");
      } else {
        setCheckingOnboarding(false);
      }
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      reset();
    }, [reset])
  );

  useEffect(() => {
    if (recorderState !== "recording") return;
    const interval = setInterval(() => {
      blinkOpacity.current = blinkOpacity.current === 1 ? 0.2 : 1;
      forceBlinkRender((n) => n + 1);
    }, 600);
    return () => clearInterval(interval);
  }, [recorderState]);

  const isRecording = recorderState !== "idle";
  const theme = readingMode ? DARK_THEME : LIGHT_THEME;

  const handleStart = useCallback(async () => {
    Keyboard.dismiss();
    await start();
  }, [start]);

  const handleStop = useCallback(async () => {
    const uri = await stop();
    if (uri) {
      setRecordingUri(uri);
      setRecordingDurationMillis(durationMillis);
      router.push("/review");
    }
  }, [stop, durationMillis, setRecordingUri, setRecordingDurationMillis]);

  if (checkingOnboarding) {
    return <View style={[styles.container, { backgroundColor: theme.background }]} />;
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.toolbar}>
        <View style={styles.fontSizeGroup}>
          {FONT_SIZE_OPTIONS.map((option) => (
            <Pressable
              key={option.key}
              onPress={() => setFontSize(option.key)}
              disabled={isRecording}
              accessibilityRole="button"
              accessibilityLabel={`Tamanho da fonte ${option.label}`}
              style={[
                styles.fontSizeButton,
                {
                  borderColor: theme.border,
                  backgroundColor:
                    fontSize === option.key ? theme.accent : "transparent",
                },
                isRecording && styles.disabled,
              ]}
            >
              <Text
                style={{
                  color: fontSize === option.key ? "#FFFFFF" : theme.text,
                  fontWeight: "600",
                }}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() => setReadingMode(!readingMode)}
          disabled={isRecording}
          accessibilityRole="button"
          accessibilityLabel="Alternar modo leitura"
          style={[
            styles.readingModeButton,
            { borderColor: theme.border },
            isRecording && styles.disabled,
          ]}
        >
          <Ionicons
            name={readingMode ? "sunny-outline" : "moon-outline"}
            size={20}
            color={theme.text}
          />
        </Pressable>
      </View>

      <ScrollView
        style={styles.editorScroll}
        contentContainerStyle={styles.editorContent}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          style={[
            styles.editor,
            { color: theme.text, fontSize: FONT_SIZES[fontSize] },
          ]}
          multiline
          editable={!isRecording}
          placeholder="Cole ou digite seu texto aqui..."
          placeholderTextColor={theme.subtleText}
          value={text}
          onChangeText={setText}
          textAlignVertical="top"
          accessibilityLabel="Campo de texto do teleprompter"
        />
      </ScrollView>

      <View style={[styles.statusBar]}>
        {isRecording && (
          <View style={styles.recordingIndicator}>
            <View
              style={[
                styles.recordingDot,
                { opacity: blinkOpacity.current, backgroundColor: theme.accent },
              ]}
            />
            <Text style={[styles.recordingLabel, { color: theme.accent }]}>
              {recorderState === "paused" ? "PAUSADO" : "GRAVANDO"}
            </Text>
          </View>
        )}
        <Text style={[styles.timer, { color: theme.text }]}>
          {formatDuration(durationMillis)}
        </Text>
      </View>

      {permissionDenied && (
        <View style={[styles.permissionBanner, { backgroundColor: theme.surface }]}>
          <Text style={[styles.permissionText, { color: theme.text }]}>
            Permissão de microfone necessária para gravar.
          </Text>
          <Pressable onPress={openSettings} accessibilityRole="button">
            <Text style={[styles.permissionLink, { color: theme.accent }]}>
              Abrir configurações
            </Text>
          </Pressable>
        </View>
      )}

      <View style={styles.controls}>
        {recorderState === "idle" && (
          <Pressable
            onPress={handleStart}
            style={[styles.mainButton, { backgroundColor: theme.accent }]}
            accessibilityRole="button"
            accessibilityLabel="Gravar"
          >
            <Ionicons name="mic" size={32} color="#FFFFFF" />
          </Pressable>
        )}

        {recorderState === "recording" && (
          <View style={styles.controlsRow}>
            <Pressable
              onPress={pause}
              style={[styles.secondaryButton, { borderColor: theme.border }]}
              accessibilityRole="button"
              accessibilityLabel="Pausar"
            >
              <Ionicons name="pause" size={28} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={handleStop}
              style={[styles.mainButton, { backgroundColor: theme.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Concluir"
            >
              <Ionicons name="square" size={28} color="#FFFFFF" />
            </Pressable>
          </View>
        )}

        {recorderState === "paused" && (
          <View style={styles.controlsRow}>
            <Pressable
              onPress={resume}
              style={[styles.secondaryButton, { borderColor: theme.border }]}
              accessibilityRole="button"
              accessibilityLabel="Retomar"
            >
              <Ionicons name="play" size={28} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={handleStop}
              style={[styles.mainButton, { backgroundColor: theme.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Concluir"
            >
              <Ionicons name="square" size={28} color="#FFFFFF" />
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  fontSizeGroup: {
    flexDirection: "row",
    gap: 8,
  },
  fontSizeButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  readingModeButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.4,
  },
  editorScroll: {
    flex: 1,
  },
  editorContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  editor: {
    flex: 1,
    minHeight: 200,
    lineHeight: 32,
  },
  statusBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 8,
  },
  recordingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  recordingLabel: {
    fontWeight: "700",
    letterSpacing: 1,
  },
  timer: {
    fontSize: 24,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
  },
  permissionBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  permissionText: {
    flex: 1,
  },
  permissionLink: {
    fontWeight: "700",
  },
  controls: {
    alignItems: "center",
    paddingVertical: 24,
  },
  controlsRow: {
    flexDirection: "row",
    gap: 24,
    alignItems: "center",
  },
  mainButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
