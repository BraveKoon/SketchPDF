import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ContinueScreen } from './src/screens/ContinueScreen';
import { FilesScreen } from './src/screens/FilesScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import ToolScreen from './src/screens/ToolScreen';
import { ToolsScreen } from './src/screens/ToolsScreen';
import { TabBar, type TabId } from './src/components/TabBar';
import type { PickedPdf } from './src/files';
import { loadRecent, type RecentItem } from './src/recent';
import { TOOLS, type Tool } from './src/tools';
import { colors } from './src/theme';

export default function App() {
  const [tool, setTool] = useState<Tool | null>(null);
  const [initial, setInitial] = useState<PickedPdf>();
  const [current, setCurrent] = useState<RecentItem | null>(null);
  const [tab, setTab] = useState<TabId>('home');
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const refresh = useCallback(() => { loadRecent().then(setRecent); }, []);
  useEffect(refresh, [refresh]);

  const open = (t: Tool, file?: PickedPdf) => { setInitial(file); setTool(t); };
  const continueWith = (item: RecentItem) => { setTool(null); setCurrent(item); };
  const actions = { onContinue: continueWith, onChanged: refresh };
  const images = TOOLS.find((t) => t.id === 'images');

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {tool ? (
        <SafeAreaView style={s.root}>
          <ToolScreen key={tool.id} tool={tool} initial={initial} onBack={() => setTool(null)} onSaved={refresh} onContinue={continueWith} />
        </SafeAreaView>
      ) : current ? (
        <SafeAreaView style={s.root}>
          <ContinueScreen key={current.id} item={current} onBack={() => setCurrent(null)} onOpen={open} />
        </SafeAreaView>
      ) : (
        <View style={s.root}>
          {tab === 'home' && <HomeScreen recent={recent} onOpen={open} {...actions} />}
          {tab === 'files' && <FilesScreen recent={recent} {...actions} onRecent={() => setTab('home')} onPhotos={() => images && open(images)} />}
          {tab === 'search' && <SearchScreen recent={recent} onOpen={open} {...actions} />}
          {tab === 'tools' && <ToolsScreen onOpen={open} />}
          <TabBar tab={tab} onChange={setTab} />
        </View>
      )}
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bg } });
