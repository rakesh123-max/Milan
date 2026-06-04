import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  StatusBar
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

// A wrapper component to access insets and render the WebView
const WebViewWrapper = ({ localDevUrl, loading, error, setLoading, setError }) => {
  const insets = useSafeAreaInsets();
  
  // Pass the exact native top inset to the web app via URL query parameter
  const targetUrl = `${localDevUrl}?topInset=${insets.top}`;

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
      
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
            source={{ uri: targetUrl }}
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
    </View>
  );
};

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
      <WebViewWrapper 
        localDevUrl={localDevUrl} 
        loading={loading} 
        error={error} 
        setLoading={setLoading} 
        setError={setError} 
      />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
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
    color: '#808080',
    fontSize: 11,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#1a1a1c',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  badgeContainer: {
    backgroundColor: 'rgba(255, 100, 100, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 100, 100, 0.3)',
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 25,
  },
  badgeText: {
    color: '#FF6464',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  errorText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  errorSubtext: {
    color: '#a0a0a0',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  stepsBox: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  stepItem: {
    color: '#e0e0e0',
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 20,
  },
  urlLabel: {
    color: '#808080',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 5,
  },
  urlText: {
    color: '#FF7E5F',
    fontSize: 13,
    fontFamily: 'monospace',
    fontWeight: 'bold',
    marginBottom: 30,
    backgroundColor: 'rgba(255, 126, 95, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  retryButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: 30,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  retryText: {
    color: '#1a1a1c',
    fontSize: 15,
    fontWeight: 'bold',
  }
});
