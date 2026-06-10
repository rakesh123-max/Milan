import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Text, ScrollView } from 'react-native';
import { firebaseStartupError } from '../src/firebase';
import { supabaseStartupError } from '../src/supabase';
import { storeStartupError } from '../src/store';

function StartupCrashScreen({ error }: { error: any }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#7f1d1d', padding: 24, justifyContent: 'center' }}>
      <StatusBar style="light" />
      <Text style={{ color: 'white', fontSize: 24, fontWeight: 'bold', marginBottom: 16 }}>Startup Crash Intercepted</Text>
      <Text style={{ color: '#fca5a5', fontSize: 16, marginBottom: 8 }}>Failing Module: <Text style={{ color: 'white', fontWeight: 'bold' }}>{error.module}</Text></Text>
      <View style={{ backgroundColor: '#450a0a', padding: 16, borderRadius: 8, marginBottom: 16 }}>
        <Text style={{ color: '#fca5a5', fontFamily: 'monospace' }}>
          {error.error?.message || String(error.error)}
        </Text>
      </View>
      <Text style={{ color: 'white', fontSize: 14, marginBottom: 8, fontWeight: 'bold' }}>Stack Trace:</Text>
      <ScrollView style={{ flex: 1, backgroundColor: '#450a0a', padding: 16, borderRadius: 8 }}>
        <Text style={{ color: '#fca5a5', fontFamily: 'monospace', fontSize: 12 }}>
          {error.error?.stack || 'No stack trace available.'}
        </Text>
      </ScrollView>
    </View>
  );
}

export default function RootLayout() {
  console.log("Navigation Ready");
  
  const fatalError = firebaseStartupError || supabaseStartupError || storeStartupError;
  if (fatalError) {
    return <StartupCrashScreen error={fatalError} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </View>
  );
}
