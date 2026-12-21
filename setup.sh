#!/usr/bin/env bash
set -e
SRC="$(cd "$(dirname "$0")" && pwd)"
npx create-expo-app@latest "$SRC/../givnpass-app" --template blank-typescript
cp -r "$SRC/App.tsx" "$SRC/src" "$SRC/mock-server" "$SRC/README.md" "$SRC/.env.example" "$SRC/../givnpass-app/"
cd "$SRC/../givnpass-app"
cp .env.example .env
npx expo install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context expo-secure-store zustand @tanstack/react-query axios react-hook-form zod @hookform/resolvers
