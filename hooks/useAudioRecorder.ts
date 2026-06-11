import { useCallback, useEffect, useRef, useState } from "react";
import { Audio } from "expo-av";
import { Linking } from "react-native";

export type RecorderState = "idle" | "recording" | "paused";

export function useAudioRecorder() {
  const [recorderState, setRecorderState] = useState<RecorderState>("idle");
  const [durationMillis, setDurationMillis] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const baseDurationRef = useRef(0);
  const segmentStartRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    segmentStartRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - segmentStartRef.current;
      setDurationMillis(baseDurationRef.current + elapsed);
    }, 250);
  }, [clearTimer]);

  useEffect(() => {
    return () => {
      clearTimer();
      recordingRef.current?.stopAndUnloadAsync().catch(() => {});
    };
  }, [clearTimer]);

  const requestPermission = useCallback(async () => {
    const { status } = await Audio.requestPermissionsAsync();
    if (status !== "granted") {
      setPermissionDenied(true);
      return false;
    }
    setPermissionDenied(false);
    return true;
  }, []);

  const openSettings = useCallback(() => {
    Linking.openSettings();
  }, []);

  const start = useCallback(async () => {
    const granted = await requestPermission();
    if (!granted) {
      return false;
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
    });

    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    );

    recordingRef.current = recording;
    baseDurationRef.current = 0;
    setDurationMillis(0);
    setRecorderState("recording");
    startTimer();
    return true;
  }, [requestPermission, startTimer]);

  const pause = useCallback(async () => {
    if (!recordingRef.current) return;
    await recordingRef.current.pauseAsync();
    clearTimer();
    baseDurationRef.current = durationMillis;
    setRecorderState("paused");
  }, [clearTimer, durationMillis]);

  const resume = useCallback(async () => {
    if (!recordingRef.current) return;
    await recordingRef.current.startAsync();
    startTimer();
    setRecorderState("recording");
  }, [startTimer]);

  const stop = useCallback(async () => {
    if (!recordingRef.current) return null;
    clearTimer();
    await recordingRef.current.stopAndUnloadAsync();
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: false,
    });
    const uri = recordingRef.current.getURI();
    recordingRef.current = null;
    setRecorderState("idle");
    baseDurationRef.current = 0;
    return uri;
  }, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    setDurationMillis(0);
    baseDurationRef.current = 0;
    setRecorderState("idle");
  }, [clearTimer]);

  return {
    recorderState,
    durationMillis,
    permissionDenied,
    start,
    pause,
    resume,
    stop,
    reset,
    openSettings,
  };
}
