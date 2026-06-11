import { useCallback } from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { DARK_THEME } from "@/constants/theme";

export const ONBOARDING_STORAGE_KEY = "@voice_recorder_onboarding_seen";

export default function OnboardingScreen() {
  const handleStart = useCallback(async () => {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, "true");
    router.replace("/");
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Voice Recorder Teleprompter</Text>
        <Text style={styles.subtitle}>
          Grave sua voz enquanto lê seu texto, sem trocar de app.
        </Text>
      </View>
      <Pressable
        style={styles.button}
        onPress={handleStart}
        accessibilityRole="button"
        accessibilityLabel="Começar"
      >
        <Text style={styles.buttonText}>Começar</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK_THEME.background,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    color: DARK_THEME.text,
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 16,
  },
  subtitle: {
    color: DARK_THEME.subtleText,
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },
  button: {
    backgroundColor: DARK_THEME.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
});
