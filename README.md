# Voice Recorder Teleprompter — MVP 1.0

App mobile (React Native + Expo) que combina teleprompter e gravador de voz
em uma única tela, conforme o PRD `PRDVoiceRecorderTeleprompterMVP.md`.

## Stack

- Expo SDK 51 + `expo-router` (file-based routing)
- `expo-av` para gravação e playback
- `expo-file-system` + `expo-media-library` para exportação local
- `@react-native-async-storage/async-storage` para o flag de onboarding

## Como rodar

```bash
npm install
npx expo start
```

Abra no dispositivo físico (recomendado) via Expo Go ou build de
desenvolvimento — gravação em segundo plano e exportação de arquivos
funcionam melhor em hardware real.

## Estrutura

```
app/
  _layout.tsx     # Stack + provider de estado global
  onboarding.tsx  # F4 — tela de boas-vindas (1x)
  index.tsx       # F1 + F2 — teleprompter e gravação
  review.tsx      # F3 — revisão, playback e exportação
contexts/
  AppStateContext.tsx  # texto, fonte, modo leitura, gravação atual
hooks/
  useAudioRecorder.ts  # máquina de estados IDLE/GRAVANDO/PAUSADO
constants/
  theme.ts        # cores e tamanhos de fonte
utils/
  format.ts       # timer (mm:ss) e timestamp de arquivo
```

## Funcionalidades implementadas (F1–F4)

- **F1**: editor de texto com 3 tamanhos de fonte, modo leitura
  (fundo escuro), scroll manual, edição bloqueada durante gravação,
  teclado fecha ao iniciar a gravação.
- **F2**: gravar/pausar/retomar/concluir em um único arquivo contínuo,
  timer em tempo real, indicador visual piscando, permissão de
  microfone com fallback para configurações, áudio em segundo plano
  (`staysActiveInBackground`), qualidade 44.1kHz/128kbps (`HIGH_QUALITY`).
- **F3**: playback com play/pause, barra de progresso (com seek),
  exportação para a galeria/arquivos com nome `gravacao_AAAA-MM-DD_HHhMM`,
  "Gravar novamente" (mantém o texto) e "Nova gravação" (limpa tudo),
  ambos com modal de confirmação.
- **F4**: onboarding de 1 tela exibido apenas na primeira abertura,
  permissão de microfone solicitada apenas ao tocar em "Gravar".
