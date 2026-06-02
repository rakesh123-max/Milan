import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  StatusBar
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Explicitly target your computer's physical local Wi-Fi IP address where the Vite dev server is running
  const localDevUrl = 'http://192.168.151.46:3000';

  // Watchdog timer: If loading is still active after 5 seconds, show troubleshooting guide
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        console.warn("Connection timeout. Showing local network guide.");
        setError(true);
        setLoading(false);
      }
    }, 6000);

    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#121214" />

        {error ? (
          <View style={styles.errorContainer}>
            <View style={styles.badgeContainer}>
              <Text style={styles.badgeText}>⚠️ CONNECTION TIMEOUT</Text>
            </View>

            <Text style={styles.errorText}>Failed to Connect to Curation Sanctuary</Text>

            <Text style={styles.errorSubtext}>
              Your phone could not reach the server running on your computer. Let's fix this:
            </Text>

            <View style={styles.stepsBox}>
              <Text style={styles.stepItem}>1. Confirm Vite is active on your computer (port 3000).</Text>
              <Text style={styles.stepItem}>2. Ensure your phone and computer are on the EXACT same Wi-Fi network.</Text>
              <Text style={styles.stepItem}>3. Check if Windows Firewall is blocking incoming connections on port 3000.</Text>
            </View>

            <Text style={styles.urlLabel}>Target Server Address:</Text>
            <Text style={styles.urlText}>{localDevUrl}</Text>

            <TouchableOpacity
              onPress={() => {
                setError(false);
                setLoading(true);
              }}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Retry Connection</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <WebView
              source={{ uri: localDevUrl }}
              onLoadStart={() => {
                setLoading(true);
                setError(false);
              }}
              onLoadEnd={() => {
                setLoading(false);
                setError(false);
              }}
              onError={() => {
                setError(true);
                setLoading(false);
              }}
              allowsInlineMediaPlayback={true}
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              style={styles.webview}
            />

            {loading && (
              <View style={styles.loaderContainer}>
                <View style={styles.loaderBadge}>
                  <Text style={styles.loaderBadgeText}>SECURE CONNECT</Text>
                </View>
                <ActivityIndicator size="large" color="#FF7E5F" style={styles.spinner} />
                <Text style={styles.loadingText}>Connecting to Sanctuary...</Text>
                <Text style={styles.loadingSubtext}>Target: {localDevUrl}</Text>
              </View>
            )}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121214',
  },
  webview: {
    flex: 1,
    backgroundColor: '#121214',
  },
  loaderContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#121214',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loaderBadge: {
    backgroundColor: 'rgba(255, 126, 95, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 126, 95, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 20,
  },
  loaderBadgeText: {
    color: '#FF7E5F',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  spinner: {
    transform: [{ scale: 1.1 }],
    marginBottom: 15,
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 5,
  },
  loadingSubtext: {
    color: '#8e8d9a',
    fontSize: 10,
    fontFamily: 'monospace',
  },
  badgeContainer: {
    backgroundColor: 'rgba(255, 71, 71, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 71, 71, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 15,
  },
  badgeText: {
    color: '#FF4747',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#121214',
  },
  errorText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  errorSubtext: {
    color: '#8e8d9a',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    maxWidth: 300,
  },
  stepsBox: {
    backgroundColor: '#161619',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#242429',
    width: '100%',
    maxWidth: 340,
    marginBottom: 24,
  },
  stepItem: {
    color: '#c5c5d2',
    fontSize: 11,
    lineHeight: 18,
    marginBottom: 8,
  },
  urlLabel: {
    color: '#8e8d9a',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  urlText: {
    color: '#FF7E5F',
    fontSize: 11,
    fontFamily: 'monospace',
    backgroundColor: 'rgba(255,126,95,0.05)',
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,126,95,0.15)',
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#FF7E5F',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 24,
    shadowColor: '#FF7E5F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  retryText: {
    color: '#121214',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
