import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  LayoutChangeEvent,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { Audio, AVPlaybackStatus } from "expo-av";
import * as FileSystem from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAppState } from "@/contexts/AppStateContext";
import { DARK_THEME } from "@/constants/theme";
import { formatDuration, formatFileTimestamp } from "@/utils/format";

type ConfirmAction = "rerecord" | "newRecording" | null;

export default function ReviewScreen() {
  const { recordingUri, recordingDurationMillis, setRecordingUri, setText } =
    useAppState();

  const soundRef = useRef<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(recordingDurationMillis);
  const [barWidth, setBarWidth] = useState(0);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!recordingUri) {
      router.replace("/");
    }
  }, [recordingUri]);

  useEffect(() => {
    let isMounted = true;

    async function loadSound() {
      if (!recordingUri) return;
      const { sound, status } = await Audio.Sound.createAsync(
        { uri: recordingUri },
        { shouldPlay: false }
      );
      if (!isMounted) {
        await sound.unloadAsync();
        return;
      }
      soundRef.current = sound;
      if (status.isLoaded && status.durationMillis) {
        setDurationMillis(status.durationMillis);
      }
      sound.setOnPlaybackStatusUpdate(onPlaybackStatusUpdate);
    }

    loadSound();

    return () => {
      isMounted = false;
      soundRef.current?.unloadAsync();
      soundRef.current = null;
    };
  }, [recordingUri]);

  const onPlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    setPositionMillis(status.positionMillis);
    if (status.durationMillis) {
      setDurationMillis(status.durationMillis);
    }
    setIsPlaying(status.isPlaying);
    if (status.didJustFinish) {
      soundRef.current?.setPositionAsync(0);
      setPositionMillis(0);
      setIsPlaying(false);
    }
  }, []);

  const togglePlayback = useCallback(async () => {
    const sound = soundRef.current;
    if (!sound) return;
    const status = await sound.getStatusAsync();
    if (!status.isLoaded) return;
    if (status.isPlaying) {
      await sound.pauseAsync();
    } else {
      if (status.positionMillis >= (status.durationMillis ?? 0)) {
        await sound.setPositionAsync(0);
      }
      await sound.playAsync();
    }
  }, []);

  const handleSeek = useCallback(
    async (event: { nativeEvent: { locationX: number } }) => {
      const sound = soundRef.current;
      if (!sound || barWidth === 0 || durationMillis === 0) return;
      const ratio = Math.min(
        Math.max(event.nativeEvent.locationX / barWidth, 0),
        1
      );
      const newPosition = ratio * durationMillis;
      await sound.setPositionAsync(newPosition);
      setPositionMillis(newPosition);
    },
    [barWidth, durationMillis]
  );

  const onBarLayout = useCallback((event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  }, []);

  const handleSave = useCallback(async () => {
    if (!recordingUri) return;
    setSaving(true);
    setSavedMessage(null);
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permissão necessária",
          "Conceda acesso à galeria/arquivos para salvar a gravação."
        );
        return;
      }

      const extension = recordingUri.split(".").pop() ?? "m4a";
      const fileName = `gravacao_${formatFileTimestamp(new Date())}.${extension}`;
      const destination = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.copyAsync({ from: recordingUri, to: destination });
      await MediaLibrary.createAssetAsync(destination);

      setSavedMessage(`Salvo como ${fileName}`);
    } catch (error) {
      Alert.alert("Erro ao salvar", "Não foi possível salvar a gravação.");
    } finally {
      setSaving(false);
    }
  }, [recordingUri]);

  const cleanupRecording = useCallback(async () => {
    await soundRef.current?.unloadAsync();
    soundRef.current = null;
    if (recordingUri) {
      await FileSystem.deleteAsync(recordingUri, { idempotent: true });
    }
    setRecordingUri(null);
  }, [recordingUri, setRecordingUri]);

  const handleConfirm = useCallback(async () => {
    const action = confirmAction;
    setConfirmAction(null);
    await cleanupRecording();
    if (action === "newRecording") {
      setText("");
    }
    router.replace("/");
  }, [confirmAction, cleanupRecording, setText]);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Revisão da gravação</Text>

      <View style={styles.player}>
        <Pressable
          onPress={togglePlayback}
          style={styles.playButton}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "Pausar reprodução" : "Reproduzir"}
        >
          <Ionicons
            name={isPlaying ? "pause" : "play"}
            size={32}
            color="#FFFFFF"
          />
        </Pressable>

        <Pressable
          style={styles.progressBar}
          onLayout={onBarLayout}
          onPress={handleSeek}
          accessibilityRole="adjustable"
          accessibilityLabel="Barra de progresso da reprodução"
        >
          <View
            style={[
              styles.progressFill,
              {
                width: `${
                  durationMillis > 0
                    ? Math.min((positionMillis / durationMillis) * 100, 100)
                    : 0
                }%`,
              },
            ]}
          />
        </Pressable>

        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatDuration(positionMillis)}</Text>
          <Text style={styles.timeText}>{formatDuration(durationMillis)}</Text>
        </View>
      </View>

      {savedMessage && <Text style={styles.savedMessage}>{savedMessage}</Text>}

      <View style={styles.actions}>
        <Pressable
          style={[styles.actionButton, styles.primaryAction]}
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="Salvar arquivo no dispositivo"
        >
          <Ionicons name="save-outline" size={20} color="#FFFFFF" />
          <Text style={styles.primaryActionText}>
            {saving ? "Salvando..." : "Salvar arquivo"}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.actionButton, styles.secondaryAction]}
          onPress={() => setConfirmAction("rerecord")}
          accessibilityRole="button"
          accessibilityLabel="Gravar novamente"
        >
          <Ionicons name="refresh-outline" size={20} color={DARK_THEME.text} />
          <Text style={styles.secondaryActionText}>Gravar novamente</Text>
        </Pressable>

        <Pressable
          style={[styles.actionButton, styles.dangerAction]}
          onPress={() => setConfirmAction("newRecording")}
          accessibilityRole="button"
          accessibilityLabel="Nova gravação"
        >
          <Ionicons name="close-outline" size={20} color={DARK_THEME.accent} />
          <Text style={styles.dangerActionText}>Nova gravação</Text>
        </Pressable>
      </View>

      <Modal
        visible={confirmAction !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmAction(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Tem certeza?</Text>
            <Text style={styles.modalBody}>
              {confirmAction === "newRecording"
                ? "A gravação atual e o texto serão descartados."
                : "A gravação atual será descartada. O texto será mantido."}
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancel}
                onPress={() => setConfirmAction(null)}
                accessibilityRole="button"
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={styles.modalConfirm}
                onPress={handleConfirm}
                accessibilityRole="button"
              >
                <Text style={styles.modalConfirmText}>Descartar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK_THEME.background,
    padding: 24,
  },
  title: {
    color: DARK_THEME.text,
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 24,
  },
  player: {
    backgroundColor: DARK_THEME.surface,
    borderRadius: 12,
    padding: 16,
  },
  playButton: {
    alignSelf: "center",
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: DARK_THEME.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: DARK_THEME.border,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: DARK_THEME.accent,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  timeText: {
    color: DARK_THEME.subtleText,
    fontVariant: ["tabular-nums"],
  },
  savedMessage: {
    color: "#34C759",
    marginTop: 16,
    textAlign: "center",
  },
  actions: {
    marginTop: "auto",
    gap: 12,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
  },
  primaryAction: {
    backgroundColor: DARK_THEME.accent,
  },
  primaryActionText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  secondaryAction: {
    backgroundColor: DARK_THEME.surface,
  },
  secondaryActionText: {
    color: DARK_THEME.text,
    fontWeight: "600",
    fontSize: 16,
  },
  dangerAction: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: DARK_THEME.accent,
  },
  dangerActionText: {
    color: DARK_THEME.accent,
    fontWeight: "600",
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: DARK_THEME.surface,
    borderRadius: 12,
    padding: 20,
    width: "100%",
  },
  modalTitle: {
    color: DARK_THEME.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  modalBody: {
    color: DARK_THEME.subtleText,
    marginBottom: 20,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 16,
  },
  modalCancel: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalCancelText: {
    color: DARK_THEME.subtleText,
    fontWeight: "600",
  },
  modalConfirm: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalConfirmText: {
    color: DARK_THEME.accent,
    fontWeight: "700",
  },
});
