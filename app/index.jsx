import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  StatusBar,
  Alert,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import * as Linking from "expo-linking";
import { Wallet, Shield, Zap, ArrowRight } from "lucide-react-native";
import FirebasePermission from "./components/firebasePermission";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Animatable from "react-native-animatable";
import * as LocalAuthentication from "expo-local-authentication";

export default function SplashScreen() {
  const [showGetStarted, setShowGetStarted] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isSecurityEnabled, setIsSecurityEnabled] = useState(false);
  const router = useRouter();
  const url = Linking.useURL();
  const deepLinkHandled = useRef(false);

  // ---------- Biometric / security functions ----------
  const checkBiometricSupport = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) return false;
      return true;
    } catch (error) {
      console.error("Error checking biometric support:", error);
      return false;
    }
  };

  const authenticateUser = async () => {
    try {
      setIsAuthenticating(true);
      const isBiometricAvailable = await checkBiometricSupport();
      const options = {
        promptMessage: "Verify your identity to access Aqua Credit",
        fallbackLabel: "Use device passcode",
        cancelLabel: "Cancel",
        disableDeviceFallback: false,
      };
      const result = isBiometricAvailable
        ? await LocalAuthentication.authenticateAsync(options)
        : await LocalAuthentication.authenticateAsync({
            ...options,
            promptMessage: "Authenticate to access Aqua Credit",
          });
      setIsAuthenticating(false);
      return result.success;
    } catch (error) {
      console.error("Authentication error:", error);
      setIsAuthenticating(false);
      return false;
    }
  };

  const checkSecurityEnabled = async () => {
    try {
      const securityEnabled = await AsyncStorage.getItem("isSecurityEnabled");
      const isEnabled = securityEnabled === "true";
      setIsSecurityEnabled(isEnabled);
      return isEnabled;
    } catch (error) {
      console.error("Error checking security status:", error);
      return false;
    }
  };

  const navigateToDashboard = async () => {
    const isSecurityEnabledFlag = await checkSecurityEnabled();
    if (isSecurityEnabledFlag) {
      router.replace("/dashboard");
    } else {
      router.replace("/dashboard");
    }
  };

  // ---------- Deep link extraction ----------
  const extractInviteCodeFromURL = (incomingUrl) => {
    if (!incomingUrl) return null;

    try {
      const parsedUrl = new URL(incomingUrl);
      const inviteCodeParam = parsedUrl.searchParams.get("inviteCode");
      if (inviteCodeParam) return inviteCodeParam;

      const pathSegments = parsedUrl.pathname.split("/").filter((seg) => seg.length > 0);
      if (pathSegments.length > 0) {
        const lastSegment = pathSegments[pathSegments.length - 1];
        if (!lastSegment.match(/Screen$/i) && lastSegment.length > 3) {
          return lastSegment;
        }
      }
      return null;
    } catch (error) {
      if (incomingUrl.includes("://")) {
        const [scheme, rest] = incomingUrl.split("://");
        const [hostAndPath, query] = rest.split("?");
        if (query) {
          const params = new URLSearchParams(query);
          const inviteCode = params.get("inviteCode");
          if (inviteCode) return inviteCode;
        }
        const pathParts = hostAndPath.split("/");
        const lastPart = pathParts[pathParts.length - 1];
        if (lastPart && !lastPart.match(/Screen$/i) && lastPart.length > 3) {
          return lastPart;
        }
      }
      return null;
    }
  };

  // ---------- Initial setup ----------
  useEffect(() => {
    const getToken = async () => {
      await FirebasePermission();
      const storedToken = await AsyncStorage.getItem("UserFCMToken");
      if (storedToken) setShowGetStarted(true);
    };
    getToken();
    checkSecurityEnabled();
  }, []);

  // ---------- Navigation logic ----------
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (deepLinkHandled.current) return;

      const inviteCode = extractInviteCodeFromURL(url);

      if (inviteCode) {
        deepLinkHandled.current = true;
        router.push({
          pathname: "/login",
          params: { inviteCode },
        });
        return;
      }

      const isLogin = await AsyncStorage.getItem("isLogin");
      if (isLogin === "true") {
        await navigateToDashboard();
      } else {
        router.push("/login");
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [url]);

  const handleGetStarted = async () => {
    const isLogin = await AsyncStorage.getItem("isLogin");
    if (isLogin === "true") {
      await navigateToDashboard();
    } else {
      router.push("/login");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#071E16" />

      {isAuthenticating && (
        <View style={styles.overlay}>
          <View style={styles.overlayContent}>
            <Animatable.View
              animation="rotate"
              iterationCount="infinite"
              duration={1000}
              style={styles.loadingSpinner}
            >
              <View style={styles.spinnerInner} />
            </Animatable.View>
            <Text style={styles.overlayText}>Authenticating...</Text>
          </View>
        </View>
      )}

      <View style={styles.content}>
        {/* --- Logo Section --- */}
        <Animatable.View
          animation="fadeInDown"
          duration={1000}
          style={styles.logoSection}
        >
          <View style={styles.logoContainer}>
            <Image
              source={require("../assets/images/aqualogo.png")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Animatable.Text
            animation="fadeInUp"
            delay={300}
            style={styles.appName}
          >
            Aqua Credit
          </Animatable.Text>
          <Animatable.Text
            animation="fadeInUp"
            delay={500}
            style={styles.tagline}
          >
            Digital Khata for Modern Business
          </Animatable.Text>
        </Animatable.View>

        {/* --- Features Section --- */}
        <Animatable.View
          animation="fadeInUp"
          delay={800}
          style={styles.featuresSection}
        >
          <View style={styles.featureItem}>
            <View style={styles.featureIconWrapper}>
              <Wallet size={28} color="#10B981" strokeWidth={2.5} />
            </View>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Digital Khata</Text>
              <Text style={styles.featureDesc}>
                Easy customer ledger management
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIconWrapper}>
              <Zap size={28} color="#10B981" strokeWidth={2.5} />
            </View>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Instant Updates</Text>
              <Text style={styles.featureDesc}>
                Real-time transaction tracking
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIconWrapper}>
              <Shield size={28} color="#10B981" strokeWidth={2.5} />
            </View>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Secure & Private</Text>
              <Text style={styles.featureDesc}>
                Bank-level data protection
              </Text>
            </View>
          </View>
        </Animatable.View>

        {/* --- Button Section --- */}
        <Animatable.View
          animation="fadeInUp"
          delay={1100}
          style={styles.buttonSection}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleGetStarted}
            style={styles.getStartedButton}
          >
            <Text style={styles.buttonText}>Get Started</Text>
            <ArrowRight size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.footerText}>
            Trusted by 10,000+ businesses
          </Text>
        </Animatable.View>
      </View>

      <View style={styles.loadingContainer}>
        <Animatable.View
          animation="slideInLeft"
          duration={2000}
          iterationCount="infinite"
          style={[styles.loadingBar, { backgroundColor: "#10B981" }]}
        />
      </View>
    </View>
  );
}

// ---------- PREMIUM STYLES ----------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#071E16",
    overflow: "hidden",
  },
  content: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 50,
    zIndex: 1,
  },
  logoSection: {
    alignItems: "center",
  },
  logoContainer: {
    marginBottom: 20,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  logoImage: {
    width: 150, // Increased logo size
    height: 150, // Increased logo size
  },
  appName: {
    fontSize: 38,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 1.5,
    marginBottom: 8,
    textAlign: "center",
  },
  tagline: {
    fontSize: 15,
    color: "rgba(255,255,255,0.6)",
    fontWeight: "500",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  featuresSection: {
    marginVertical: 30,
    width: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  featureIconWrapper: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  featureTextContainer: {
    flex: 1,
    justifyContent: "center",
  },
  featureTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  featureDesc: {
    fontSize: 13,
    color: "rgba(255,255,255,0.55)",
    lineHeight: 18,
  },
  buttonSection: {
    alignItems: "center",
    width: "100%",
  },
  getStartedButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#10B981",
    paddingVertical: 18,
    borderRadius: 50, // Changed back to pill/round shape
    width: "100%",
    marginBottom: 20,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
    marginRight: 10,
    letterSpacing: 0.5,
  },
  footerText: {
    fontSize: 13,
    color: "rgba(255,255,255,0.4)",
    fontWeight: "500",
    textAlign: "center",
  },
  loadingContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  loadingBar: {
    width: "30%",
    height: "100%",
    borderRadius: 2,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(7, 30, 22, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  overlayContent: {
    backgroundColor: "#FFFFFF",
    padding: 24,
    borderRadius: 20,
    alignItems: "center",
    minWidth: 200,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  loadingSpinner: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  spinnerInner: {
    width: 32,
    height: 32,
    borderWidth: 3,
    borderColor: "#10B981",
    borderTopColor: "transparent",
    borderRadius: 16,
  },
  overlayText: {
    fontSize: 16,
    color: "#0A4D3C",
    fontWeight: "700",
  },
});