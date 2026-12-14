import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { HomeScreen } from './src/screens/HomeScreen';
import ToolScreen from './src/screens/ToolScreen';
import type { Tool } from './src/tools';
import { colors } from './src/theme';

export default function App() {
  const [tool, setTool] = useState<Tool | null>(null);
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {tool ? (
        <SafeAreaView style={styles.root}>
          <ToolScreen key={tool.id} tool={tool} onBack={() => setTool(null)} />
        </SafeAreaView>
      ) : (
        <HomeScreen onOpen={setTool} />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bg } });
